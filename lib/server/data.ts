import "server-only";
import { cache } from "react";
import type { DocumentSnapshot } from "firebase-admin/firestore";
import {
  defaultServices, defaultSettings, projectSchema, serviceSchema, settingsSchema, isPublicLink,
  type Project, type Service, type Settings, type DashboardData, type ContactRequest, type Media, type AuditLog,
} from "../schema";
import { db, isConfigured } from "./firebase";

export function readProject(doc: Pick<DocumentSnapshot, "id" | "data">): Project | null {
  const row = doc.data();
  if (!row) return null;
  const { updated, mediaUrls, ...fields } = row;
  // The former Vite client published every record on save. Only its exact
  // shape is eligible for this exception. Unknown shapes stay private.
  const legacy = Object.keys(row).sort().join() === "description,image,title,updated,url"
    && typeof updated?.toMillis === "function" && typeof row.url === "string" && isPublicLink(row.url);
  const parsed = projectSchema.safeParse(legacy ? {
    id: doc.id, ...fields,
    slug: "legacy-" + doc.id.toLowerCase().replace(/[^a-z0-9]/g, ""),
    fullDescription: "", category: "web", alt: row.title, gallery: [], video: "", github: "",
    technologies: [], date: "", featured: false, order: 10000, seoTitle: "", seoDescription: "",
    socialImage: "", published: true, challenge: "", solution: "", implementation: "", result: "",
  } : { ...fields, id: doc.id });
  return parsed.success ? parsed.data : null;
}

const byOrder = (a: Service | Project, b: Service | Project) => a.order - b.order;
async function content(owner: boolean) {
  const [rows, services, profile, old] = await Promise.all([
    db().collection("projects").get(), db().collection("services").get(),
    db().doc("siteSettings/public").get(), db().doc("site/profile").get(),
  ]);
  const projects = rows.docs
    .sort((a, b) => (b.updateTime?.toMillis() ?? 0) - (a.updateTime?.toMillis() ?? 0))
    .map(readProject).filter((p): p is Project => Boolean(p && (owner || p.published))).sort(byOrder);
  const items = new Map(defaultServices.map(s => [s.id, s]));
  for (const doc of services.docs) {
    const parsed = serviceSchema.safeParse({ ...doc.data(), id: doc.id });
    if (parsed.success) items.set(doc.id, parsed.data);
  }
  const candidate = settingsSchema.safeParse(profile.exists ? profile.data() : {
    ...defaultSettings, contact: old.data()?.contact ?? "",
  });
  return {
    projects, services: [...items.values()].filter(s => owner || !s.hidden).sort(byOrder),
    settings: candidate.success ? candidate.data : defaultSettings,
  };
}

export type PublicData = { projects: Project[]; services: Service[]; settings: Settings; configured: boolean };
export const getPublicData = cache(async (): Promise<PublicData> => {
  if (isConfigured()) {
    try { return { ...await content(false), configured: true }; }
    catch { console.error("Public content unavailable. Check Firebase connectivity and IAM."); }
  }
  return { projects: [], services: defaultServices, settings: defaultSettings, configured: false };
});

export async function dashboard(expiresAt: number): Promise<DashboardData> {
  const [data, requests, media, logs] = await Promise.all([
    content(true), db().collection("contactRequests").orderBy("createdAt", "desc").get(),
    db().collection("media").orderBy("createdAt", "desc").get(),
    db().collection("auditLogs").orderBy("createdAt", "desc").limit(100).get(),
  ]);
  return {
    ...data, expiresAt, storage: Boolean(process.env.FIREBASE_STORAGE_BUCKET),
    screenshots: Boolean(process.env.SCREENSHOT_WORKER_URL && process.env.SCREENSHOT_WORKER_TOKEN && process.env.SCREENSHOT_PUBLIC_URLS),
    requests: requests.docs.map(d => ({ ...d.data(), id: d.id }) as ContactRequest),
    media: media.docs.map(d => {
      const { url, type, alt, createdAt } = d.data();
      return { id: d.id, url, type, alt, createdAt } as Media;
    }),
    logs: logs.docs.map(d => ({ ...d.data(), id: d.id }) as AuditLog),
  };
}
