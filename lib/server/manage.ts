import "server-only";
import { z } from "zod";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import {
  idSchema, projectSchema, serviceSchema, settingsSchema, statuses, mediaSchema, mediaPath, defaultServices,
} from "../schema";
import { readProject } from "./data";
import { db, bucket } from "./firebase";
import { ApiError } from "./http";

const id = z.strictObject({ id: idSchema });
const sort = z.strictObject({ ids: z.array(idSchema).min(1).max(400).refine(v => new Set(v).size === v.length) });
const mutation = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("project"), data: projectSchema }),
  z.strictObject({ action: z.literal("service"), data: serviceSchema }),
  z.strictObject({ action: z.literal("settings"), data: settingsSchema }),
  z.strictObject({ action: z.literal("deleteProject"), data: id }),
  z.strictObject({ action: z.literal("deleteMedia"), data: id }),
  z.strictObject({ action: z.literal("request"), data: id.extend({ status: z.enum(statuses) }) }),
  z.strictObject({ action: z.literal("media"), data: mediaSchema }),
  z.strictObject({ action: z.literal("sortProjects"), data: sort }),
  z.strictObject({ action: z.literal("sortServices"), data: sort }),
]);

const conflict = () => new ApiError(409, "تغيّرت البيانات. حدّث الصفحة وأعد المحاولة.");
const inUse = () => new ApiError(409, "هذا الملف مستخدم. أزل ارتباطه بالمشروع أو إعدادات الموقع أولاً.");

async function validateImages(tx: Transaction, urls: string[]) {
  for (const url of new Set(urls.filter(v => mediaPath.test(v)))) {
    const doc = await tx.get(db().collection("media").doc(url.split("/").pop()!));
    if (doc.data()?.url !== url || !doc.data()?.source) throw conflict();
  }
}

async function requireUnused(tx: Transaction, url: string) {
  const [projects, profile] = await Promise.all([
    tx.get(db().collection("projects")), tx.get(db().doc("siteSettings/public")),
  ]);
  if (profile.get("socialImage") === url || projects.docs.some(d => {
    const { image, socialImage, gallery, video } = d.data();
    return [image, socialImage, video].includes(url) || Array.isArray(gallery) && gallery.includes(url);
  })) throw inUse();
}

export async function manage(input: unknown) {
  const change = mutation.parse(input);
  const store = db();
  const result = await store.runTransaction(async tx => {
    let target = "";
    let removeObject = false;
    switch (change.action) {
      case "project": {
        const p = change.data;
        const collection = store.collection("projects");
        const ref = p.id ? collection.doc(p.id) : collection.doc();
        const all = await tx.get(collection);
        if (p.id && !all.docs.some(d => d.id === p.id)) throw conflict();
        if (all.docs.some(d => d.id !== p.id && readProject(d)?.slug === p.slug)) {
          throw new ApiError(409, "الرابط المختصر مستخدم في مشروع آخر.");
        }
        const mediaUrls = [p.image, p.socialImage, ...p.gallery].filter(v => mediaPath.test(v));
        await validateImages(tx, mediaUrls);
        target = ref.id;
        tx.set(ref, { ...p, id: target, mediaUrls, updated: FieldValue.serverTimestamp() });
        break;
      }
      case "settings": {
        target = "public";
        await validateImages(tx, [change.data.socialImage]);
        tx.set(store.doc("siteSettings/public"), change.data);
        break;
      }
      case "service": {
        const c = store.collection("services");
        const ref = change.data.id ? c.doc(change.data.id) : c.doc();
        target = ref.id;
        tx.set(ref, { ...change.data, id: target });
        break;
      }
      case "request":
        target = change.data.id;
        tx.update(store.collection("contactRequests").doc(target), { status: change.data.status });
        break;
      case "deleteProject":
        target = change.data.id;
        tx.delete(store.collection("projects").doc(target));
        break;
      case "sortProjects":
      case "sortServices": {
        const sortingServices = change.action === "sortServices";
        target = sortingServices ? "services" : "projects";
        const items = await tx.get(store.collection(target));
        const map = new Map(items.docs.map(d => [d.id, d]));
        change.data.ids.forEach((key, order) => {
          const doc = map.get(key);
          const ref = store.collection(target).doc(key);
          if (sortingServices) {
            const fallback = defaultServices.find(s => s.id === key);
            if (!doc && !fallback) throw conflict();
            if (doc) tx.update(ref, { order });
            else tx.create(ref, { ...fallback, order });
          } else {
            const p = doc && readProject(doc);
            if (!p) throw conflict();
            // Sorting an old record upgrades its shape without changing visibility.
            tx.set(ref, { ...p, order }, { merge: true });
          }
        });
        break;
      }
      case "media": {
        const data = change.data;
        const c = store.collection("media");
        const ref = data.id ? c.doc(data.id) : c.doc();
        target = ref.id;
        const old = data.id ? (await tx.get(ref)).data() : undefined;
        if (data.id && !old) throw conflict();
        if (old?.source && (data.url !== old.url || data.type !== old.type)) throw conflict();
        if (!old?.source && mediaPath.test(data.url)) throw conflict();
        if (old && old.url !== data.url) await requireUnused(tx, old.url);
        tx.set(ref, { ...data, id: target, createdAt: old?.createdAt ?? Date.now() }, { merge: true });
        break;
      }
      case "deleteMedia": {
        target = change.data.id;
        const ref = store.collection("media").doc(target);
        const old = (await tx.get(ref)).data();
        if (!old) throw conflict();
        await requireUnused(tx, old.url);
        removeObject = old.source === "bucket";
        if (old.source === "firestore") tx.delete(store.collection("mediaBlobs").doc(target));
        if (removeObject) tx.set(store.collection("pendingDeletes").doc(target), { createdAt: Date.now() });
        tx.delete(ref);
        break;
      }
    }
    tx.create(store.collection("auditLogs").doc(), { action: change.action, target, createdAt: Date.now() });
    return { target, removeObject };
  });
  // Object storage cannot participate in a Firestore transaction. Remove
  // access first and retain a private cleanup record if physical removal fails.
  if (result.removeObject) {
    try {
      await bucket().file("studio/" + result.target + ".webp").delete({ ignoreNotFound: true });
      await store.collection("pendingDeletes").doc(result.target).delete();
    } catch {
      throw new ApiError(503, "أزيل الملف من المكتبة. يتطلب حذفه من التخزين مراجعة سجل pendingDeletes.");
    }
  }
  return { ok: true, id: result.target };
}
