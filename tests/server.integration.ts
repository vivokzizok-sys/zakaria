import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { defaultSettings, defaultServices, type Project, type DashboardData } from "../lib/schema";

const projectId = "demo-studio";
const env = process.env;
for (const key of ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) {
  assert.match(env[key] || "", /^127\.0\.0\.1:\d+$/, "Use the loopback Firebase Emulator Suite only");
}
assert(!env.VERCEL && env.GCLOUD_PROJECT === projectId, "Refusing to use a non-test project");
Object.assign(env, {
  FIREBASE_PROJECT_ID: projectId, FIREBASE_STORAGE_BUCKET: projectId + ".appspot.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId, NEXT_PUBLIC_FIREBASE_APP_ID: "test", NEXT_PUBLIC_FIREBASE_API_KEY: "test",
  NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: env.FIREBASE_AUTH_EMULATOR_HOST,
  SCREENSHOT_WORKER_URL: "", SCREENSHOT_WORKER_TOKEN: "", SCREENSHOT_PUBLIC_URLS: "",
});

const origin = "http://127.0.0.1:3100";
function request(body?: object, cookie = "", method = body ? "POST" : "GET") {
  const upload = body instanceof FormData;
  return new NextRequest(origin + "/api", {
    method, headers: { origin, cookie, "x-studio": "1", ...(!upload && { "content-type": "application/json" }) },
    body: upload ? body : JSON.stringify(body),
  });
}
async function testAccount() {
  const res = await fetch("http://" + env.FIREBASE_AUTH_EMULATOR_HOST + "/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: randomUUID() + "@example.test", password: randomUUID(), returnSecureToken: true }),
  });
  assert.equal(res.status, 200);
  return await res.json() as { localId: string; idToken: string };
}

test("isolated Firebase integration", { timeout: 300000 }, async t => {
  const owner = await testAccount();
  const stranger = await testAccount();
  env.FIREBASE_OWNER_UID = owner.localId;
  const { auth, db, emulated } = await import("../lib/server/firebase");
  assert(emulated);
  const { getPublicData } = await import("../lib/server/data");
  const session = await import("../app/api/session/route");
  const admin = await import("../app/api/admin/route");
  const contact = await import("../app/api/contact/route");
  const media = await import("../app/api/media/[id]/route");
  const upload = await import("../app/api/upload/route");
  const preview = await import("../app/api/preview/route");

  const rules = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: Number(env.FIRESTORE_EMULATOR_HOST!.split(":")[1]), rules: await readFile("firestore.rules", "utf8") },
    storage: { host: "127.0.0.1", port: Number(env.FIREBASE_STORAGE_EMULATOR_HOST!.split(":")[1]), rules: await readFile("storage.rules", "utf8") },
  });
  t.after(async () => {
    await rules.cleanup();
    await db().terminate();
  });

  await t.test("Firestore and Storage enforce deny-by-default including owner client writes", async () => {
    await db().doc("projects/public").set({ published: true });
    await db().doc("projects/private").set({ published: false });
    await db().doc("services/hidden").set({ hidden: true });
    await db().doc("services/visible").set({ hidden: false });
    for (const user of [rules.unauthenticatedContext(), rules.authenticatedContext(stranger.localId), rules.authenticatedContext(owner.localId)]) {
      const fs = user.firestore();
      await assertSucceeds(fs.doc("projects/public").get());
      await assertSucceeds(fs.doc("services/visible").get());
      await assertSucceeds(fs.doc("siteSettings/public").get());
      await assertFails(fs.doc("siteSettings/public").set({ name: "test" }));
      await assertSucceeds(fs.collection("projects").where("published", "==", true).get());
      await assertFails(fs.collection("projects").get());
      for (const path of ["projects/private", "contactRequests/x", "auditLogs/x", "services/hidden", "mediaBlobs/x", "media/x", "rateLimits/x", "pendingDeletes/x"]) {
        await assertFails(fs.doc(path).get());
        await assertFails(fs.doc(path).set({ spoofed: true }));
      }
      await assertFails(fs.doc("projects/public").delete());
      const object = user.storage().ref("studio/test.webp");
      await assertFails(object.getMetadata());
      await assertFails(object.put(new Uint8Array([1, 2, 3])));
    }
  });

  await t.test("reject non-owner and missing sessions on every protected route", async () => {
    const denied = await session.POST(request({ idToken: stranger.idToken }));
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get("set-cookie"), null);
    for (const route of [admin.GET, admin.POST, upload.POST, preview.POST]) {
      assert.equal((await route(request({}))).status, 401);
    }
    assert.equal((await session.DELETE(request({ revoke: true }, "", "DELETE"))).status, 401);
  });
  const login = await session.POST(request({ idToken: owner.idToken }));
  assert.equal(login.status, 200);
  const set = login.headers.get("set-cookie") || "";
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=strict/i);
  const cookie = set.split(";")[0];
  const change = (action: string, data: object) => admin.POST(request({ action, data }, cookie));
  const read = async (): Promise<DashboardData> => {
    const res = await admin.GET(request(undefined, cookie));
    assert.equal(res.status, 200);
    return res.json();
  };
  await t.test("session, old content compatibility and services", async () => {
    assert((await read()).expiresAt > Date.now());
    await db().doc("projects/old").set({ title: "Old", url: "https://example.com", image: "", description: "", updated: new Date() });
    await db().doc("site/profile").set({ contact: "https://example.com" });
    const data = await getPublicData();
    assert.equal(data.settings.contact, "https://example.com");
    assert(data.projects.some(p => p.slug === "legacy-old"));
    assert.equal((await change("service", { ...defaultServices[0], hidden: true })).status, 200);
    assert(!(await getPublicData()).services.some(s => s.id === defaultServices[0].id));
    assert.equal((await change("sortServices", { ids: defaultServices.map(s => s.id).reverse() })).status, 200);
    assert.equal((await change("settings", { ...defaultSettings, theme: "aurora" })).status, 200);
    assert.equal((await getPublicData()).settings.theme, "aurora");
  });

  await t.test("private image, edit, publish, unpublish, safe deletion, fallback and audit trail", async () => {
    for (const source of ["bucket", "firestore"]) {
      if (source === "firestore") delete env.FIREBASE_STORAGE_BUCKET;
      const file = await sharp({ create: { width: 64, height: 64, channels: 3, background: "red" } }).png().toBuffer();
      const form = new FormData();
      form.set("file", new File([new Uint8Array(file)], "demo.png", { type: "image/png" }));
      const result = await upload.POST(request(form, cookie));
      assert.equal(result.status, 201);
      const image = await result.json();
      const view = (auth = "") => media.GET(request(undefined, auth), { params: Promise.resolve({ id: image.id }) });
      assert.equal((await view()).status, 404);
      assert.equal((await view(cookie)).headers.get("content-type"), "image/webp");
      const p: Project = {
        id: "", title: "Draft", slug: "fixture-" + source, description: "", fullDescription: "", category: "web",
        image: image.url, alt: "Demo", gallery: [], url: "", github: "", video: "", technologies: [], date: "",
        featured: false, order: 0, published: false, seoTitle: "", seoDescription: "", socialImage: "",
        challenge: "", solution: "", implementation: "", result: "",
      };
      const save = await change("project", p);
      assert.equal(save.status, 200);
      assert.equal((await change("project", p)).status, 409);
      p.id = (await save.json()).id;
      assert(!(await getPublicData()).projects.some(d => d.id === p.id));
      assert.equal((await change("deleteMedia", { id: image.id })).status, 409);
      p.title = "Published"; p.published = true;
      assert.equal((await change("project", p)).status, 200);
      assert((await getPublicData()).projects.some(d => d.title === "Published"));
      assert.equal((await view()).status, 200);
      assert.equal((await change("sortProjects", { ids: ["old", p.id] })).status, 200);
      assert.equal((await change("project", { ...p, published: false })).status, 200);
      assert.equal((await view()).status, 404);
      assert.equal((await change("deleteProject", { id: p.id })).status, 200);
      assert.equal((await change("deleteMedia", { id: image.id })).status, 200);
      assert.equal((await view(cookie)).status, 404);
      assert((await read()).logs.some(l => l.action === "deleteMedia"));
    }
  });

  await t.test("reject unsafe preview, screenshot without permit and invalid uploads", async () => {
    assert.equal((await preview.POST(request({ url: "https://localhost" }, cookie))).status, 400);
    assert.equal((await preview.POST(request({ url: "https://example.com/", mode: "mobile" }, cookie))).status, 403);
    const form = new FormData();
    form.set("file", new File(["<svg/>"], "demo.png", { type: "image/png" }));
    assert.equal((await upload.POST(request(form, cookie))).status, 400);
  });

  await t.test("client requests persist, remain private, change status and enforce a quota", async () => {
    const data = { type: "Web", name: "Tester", contact: "test@example.com", features: [], budget: "", timeline: "", details: "Test only", website: "" };
    assert.equal((await contact.POST(request({ ...data, website: "spam" }))).status, 400);
    for (let i = 0; i < 4; i++) {
      const res = await contact.POST(request(data));
      assert.equal(res.status, 201);
      assert.deepEqual(await res.json(), { ok: true, emailed: false });
    }
    assert.equal((await contact.POST(request(data))).status, 429);
    const id = (await read()).requests.find(row => row.contact === data.contact)?.id;
    assert(id);
    assert.equal((await change("request", { id, status: "review" })).status, 200);
    assert((await read()).requests.some(r => r.id === id && r.status === "review"));
    assert(!JSON.stringify(await getPublicData()).includes("test@example.com"));
  });

  await t.test("logout and revoke all sessions", async () => {
    const res = await session.DELETE(request({ revoke: false }, cookie, "DELETE"));
    assert.equal(res.status, 200);
    assert.match(res.headers.get("set-cookie") || "", /Max-Age=0/i);
    await new Promise(resolve => setTimeout(resolve, 1100));
    assert.equal((await session.DELETE(request({ revoke: true }, cookie, "DELETE"))).status, 200);
    assert((await auth().getUser(owner.localId)).tokensValidAfterTime);
    assert.equal((await admin.GET(request(undefined, cookie))).status, 401);
  });
});
