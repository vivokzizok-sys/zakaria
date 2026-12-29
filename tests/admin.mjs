// Run inside an empty Auth + Firestore (+ optional Storage) emulator suite.
// The test owns the local Next server and never accepts an external target.
import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";

const projectId = "demo-studio";
assert(!process.env.VERCEL);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
const storage = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
if (storage) assert.equal(storage, "127.0.0.1:9199");
const id = randomUUID();
const uid = "owner-" + id;
const port = 3207;
const base = "http://127.0.0.1:" + port;
Object.assign(process.env, {
  NEXT_DIST_DIR: ".next-admin",
  FIREBASE_OWNER_UID: uid,
  FIREBASE_PROJECT_ID: projectId,
  FIREBASE_STORAGE_BUCKET: storage ? projectId + ".appspot.com" : "",
  NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: process.env.FIREBASE_AUTH_EMULATOR_HOST,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId,
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo",
  NEXT_PUBLIC_FIREBASE_APP_ID: "demo",
  SCREENSHOT_WORKER_URL: "", SCREENSHOT_WORKER_TOKEN: "", SCREENSHOT_PUBLIC_URLS: "",
  NODE_ENV: "development", NEXT_TELEMETRY_DISABLED: "1",
});

const [{ initializeApp }, { getAuth }, { getFirestore }, { default: next }] = await Promise.all([
  import("firebase-admin/app"), import("firebase-admin/auth"), import("firebase-admin/firestore"), import("next"),
]);
const app = initializeApp({ projectId }, "admin-test");
const secret = randomUUID();
const owner = id + "@example.test";
const other = "other-" + id + "@example.test";
const auth = getAuth(app);
const db = getFirestore(app);
console.log("Preparing isolated demo accounts");
try {
  await auth.createUser({ uid, email: owner, password: secret });
  await auth.createUser({ email: other, password: secret });
} catch {
  throw Error("Cannot prepare demo accounts. Check the local Auth emulator.");
}
await db.collection("contactRequests").add({
  name: "طلب اختبار " + id.slice(0, 5), contact: "example@example.test", type: "موقع إلكتروني",
  details: "بيانات اختبار معزولة", status: "new", features: ["نموذج تواصل"], createdAt: Date.now(),
  budget: "", timeline: "",
});

const qa = "qa/cinematic/admin";
await mkdir(qa, { recursive: true });
const serverApp = next({ dev: true, webpack: true, hostname: "127.0.0.1", port });
await serverApp.prepare();
const server = createServer(serverApp.getRequestHandler());
await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
let browser;
let page;
const errors = [];
const button = (name, root = page) => root.getByRole("button", { name, exact: true });
// Textarea values and option text share their wrapping label in the DOM.
// Use the accessible name so the locator remains stable after preview autofill.
const field = (name, root = page) => name === "كلمة المرور"
  ? root.getByLabel(name, { exact: true })
  : root.getByRole(name === "مشروع مميّز" ? "checkbox"
    : ["حالة الطلب", "المظهر الافتراضي"].includes(name) ? "combobox" : "textbox", { name, exact: true });
const dialog = (name) => page.getByRole("dialog", { name, exact: true });
const go = (name) => page.getByRole("link", { name, exact: true }).click();
const capture = (name) => page.screenshot({ path: qa + "/" + name + ".png", animations: "disabled" });
async function width(size) {
  await page.setViewportSize({ width: size, height: size > 680 ? 920 : 810 });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll("dialog[open], dialog[open] .za-scroll")]
      .some(el => el.scrollWidth > el.clientWidth + 2));
  assert.equal(overflow, false, "horizontal overflow at " + size);
}

async function login(email) {
  await field("البريد الإلكتروني").fill(email);
  await field("كلمة المرور").fill(secret);
  await button("دخول إلى اللوحة").click();
}

async function exercise() {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || "chrome", headless: true });
  page = await browser.newPage({ baseURL: base, reducedMotion: "reduce" });
  page.setDefaultTimeout(90000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", event => {
    if (event.type() === "error" && !event.text().includes("Failed to load resource")) errors.push(event.text().slice(0, 220));
  });
  const guest = await browser.newContext({ baseURL: base });
  await page.goto("/admin", { timeout: 300000 });
  await page.waitForURL("**/admin/login");
  const denied = await guest.request.get("/api/admin", { timeout: 120000 });
  assert.equal(denied.status(), 401);
  assert.match(denied.headers()["cache-control"] || "", /no-store/);
  assert.equal(await page.locator("input").count(), 2);
  const offline = await browser.newPage({ baseURL: base, javaScriptEnabled: false });
  const loginDocument = await offline.goto("/admin/login");
  assert.match(loginDocument.headers()["content-security-policy"] || "", /script-src 'self' 'nonce-/);
  assert.equal(loginDocument.headers()["x-frame-options"], "DENY");
  assert.equal((await offline.locator("form").getAttribute("method"))?.toLowerCase(), "post");
  assert(await offline.locator("input[type=password]").isDisabled());
  await offline.close();
  await button("إظهار كلمة المرور").click();
  assert.equal(await field("كلمة المرور").getAttribute("type"), "text");
  await button("إخفاء كلمة المرور").click();
  for (const w of [320, 360, 375, 390, 412, 430, 768, 1024, 1366, 1440, 1920, 2560]) {
    await width(w);
    if ([390, 1440].includes(w)) await capture("login-" + w);
  }
  await width(1366);
  await login(other);
  await page.getByRole("alert").filter({ hasText: "الحساب" }).waitFor();
  assert.equal((await page.request.get("/api/admin")).status(), 401);
  console.log("PASS route guards and non-owner denial");
  await login(owner);
  await page.getByRole("heading", { name: "نظرة عامة" }).waitFor();
  const cookie = (await page.context().cookies()).find(c => c.name === "studio-local");
  assert(cookie?.httpOnly && cookie.sameSite === "Strict");
  for (const w of [320, 360, 375, 390, 412, 430, 768, 1024, 1366, 1440, 1920, 2560]) {
    await width(w);
    if ([390, 768, 1440].includes(w)) await capture("overview-" + w);
  }
  await width(1366);
  console.log("PASS owner login and responsive overview");
  page.setDefaultTimeout(45000);
  await button("إضافة مشروع").click();
  const editor = dialog("إضافة مشروع");
  await editor.waitFor();
  await width(320);
  await capture("editor-phone");
  await width(1366);
  // UI contract fixture only. Live metadata extraction is checked separately.
  await page.route("**/api/preview", async route => {
    if (route.request().postDataJSON().url !== "https://example.com/") return route.continue();
    await route.fulfill({ json: {
      title: "Studio QA", description: "Preview fixture", image: "", favicon: "", twitterImage: "",
      canonical: "https://example.com/", domain: "example.com",
    } });
  });
  await field("رابط المشروع العام").fill("https://example.com/");
  await field("اسم المشروع").focus();
  await page.getByText("Preview fixture", { exact: true }).first().waitFor();
  assert.equal(await field("اسم المشروع").inputValue(), "Studio QA");
  assert.equal(await field("مسار المشروع").inputValue(), "studio-qa");
  console.log("PASS deterministic metadata UI fixture");
  await field("رابط المشروع العام").fill("https://example.com/?private=refused");
  await field("اسم المشروع").focus();
  await editor.getByRole("alert").waitFor();
  await field("رابط المشروع العام").fill("");
  console.log("PASS preview rejects query strings and permits manual entry");
  const name = "استوديو تجريبي " + id.slice(0, 5);
  const slug = "studio-" + id;
  await field("اسم المشروع").fill(name);
  await field("مسار المشروع").fill(slug);
  await field("الوصف المختصر").fill("اختبار الحفظ والنشر");
  await button("رفع").first().click();
  await dialog("رفع صورة").waitFor();
  await capture("upload");
  const file = await sharp({ create: { width: 480, height: 300, channels: 3, background: "#0055ef" } }).png().toBuffer();
  await page.locator("input[type=file]").setInputFiles({ name: "admin.png", mimeType: "image/png", buffer: file });
  await field("النص البديل").fill("صورة اختبار");
  console.log("Uploading local PNG via admin");
  await button("رفع وحفظ").click();
  await dialog("رفع صورة").waitFor({ state: "hidden" });
  const photo = await field("صورة الغلاف").inputValue();
  assert.match(photo, /^\/api\/media\//);
  assert.equal((await page.request.get(photo)).headers()["content-type"], "image/webp");
  await button("معاينة").click();
  await button("إغلاق", dialog("معاينة المشروع")).click();
  await capture("editor-desktop");
  await button("حفظ كمسودة").click();
  await editor.waitFor({ state: "hidden" });
  assert.equal((await guest.request.get(photo)).status(), 404);
  const row = page.getByRole("listitem").filter({ hasText: name });
  await button("تعديل المشروع", row).click();
  await field("الوصف المختصر").fill("نسخة منقّحة");
  await field("مشروع مميّز").check();
  await button("حفظ كمسودة").click();
  await dialog("تعديل المشروع").waitFor({ state: "hidden" });
  assert.equal(await button("تمييز المشروع", row).getAttribute("aria-pressed"), "true");
  console.log("PASS private compressed media, project preview, draft, edit and feature");
  await button("إضافة مشروع").click();
  const second = "عمل آخر " + id.slice(0, 5);
  await field("اسم المشروع").fill(second);
  await button("حفظ كمسودة").click();
  await editor.waitFor({ state: "hidden" });
  const otherRow = page.getByRole("listitem").filter({ hasText: second });
  await otherRow.locator("[draggable]").dragTo(row);
  const items = page.getByRole("listitem");
  await items.nth((await items.count()) - 2).filter({ hasText: second }).waitFor();
  await button("حذف المشروع", otherRow).click();
  await button("حذف المشروع", dialog("حذف المشروع")).click();
  await otherRow.waitFor({ state: "hidden" });
  console.log("PASS drag-and-drop project ordering");
  await button("نشر", row).click();
  await button("نشر المشروع", dialog("نشر المشروع")).click();
  await button("إلغاء النشر", row).waitFor();
  assert.equal((await guest.request.get(photo)).status(), 200);
  const record = async () => (await db.collection("projects").where("slug", "==", slug).get()).docs[0]?.data();
  assert.equal((await record()).published, true);
  assert.equal((await record()).description, "نسخة منقّحة");
  await go("مكتبة الوسائط");
  assert(await button("حذف الوسيط", page.getByRole("article").filter({ hasText: "صورة اختبار" }).first()).isDisabled());
  await go("المشاريع");
  await button("إلغاء النشر", row).click();
  await button("إلغاء النشر", dialog("إلغاء النشر")).click();
  await button("نشر", row).waitFor();
  assert.equal((await guest.request.get(photo)).status(), 404);
  assert.equal((await record()).published, false);
  await button("حذف المشروع", row).click();
  await button("حذف المشروع", dialog("حذف المشروع")).click();
  await row.waitFor({ state: "hidden" });
  assert.equal(await record(), undefined);
  await go("مكتبة الوسائط");
  const media = page.getByRole("article").filter({ has: page.locator('img[src="' + photo + '"]') });
  await button("حذف الوسيط", media).click();
  await button("حذف الوسيط", dialog("حذف الوسيط")).click();
  await media.waitFor({ state: "hidden" });
  assert.equal((await page.request.get(photo)).status(), 404);
  console.log("PASS publish, protected media, unpublish and delete");
  await go("الخدمات");
  const service = "خدمة محلية " + id.slice(0, 5);
  await button("إضافة خدمة").click();
  await field("اسم الخدمة").fill(service);
  await button("حفظ الخدمة").click();
  await button("رفع " + service).click();
  await page.getByRole("listitem").nth((await page.getByRole("listitem").count()) - 2).filter({ hasText: service }).waitFor();
  const serviceRow = page.getByRole("listitem").filter({ hasText: service });
  await button("إخفاء", serviceRow).click();
  await button("إظهار", serviceRow).waitFor();
  await width(390);
  await capture("services-phone");
  await button("فتح القائمة").click();
  await page.getByRole("link", { name: /طلبات العملاء/ }).click();
  await page.getByRole("button", { name: new RegExp("طلب اختبار " + id.slice(0, 5)) }).click();
  await field("حالة الطلب").selectOption("review");
  await button("حفظ الحالة").click();
  await page.getByRole("button", { name: new RegExp("طلب اختبار " + id.slice(0, 5) + ".*قيد المراجعة") }).waitFor();
  await width(1440);
  await go("إعدادات الموقع");
  await field("المظهر الافتراضي").selectOption("arctic");
  await field("العنوان الرئيسي").fill("اختبار " + id.slice(0, 5));
  await button("حفظ الإعدادات").click();
  await page.getByRole("status").filter({ hasText: "حُفظت" }).waitFor();
  assert.equal((await db.doc("siteSettings/public").get()).get("theme"), "arctic");
  await go("الأمان");
  await capture("security");
  await button("الخروج من هذا الجهاز").click();
  await button("تسجيل الخروج", dialog("تسجيل الخروج")).click();
  await page.waitForURL("**/admin/login");
  assert.equal((await page.request.get("/api/admin")).status(), 401);
  console.log("PASS services, reorder, request status, settings, audit and logout");
  await login(owner);
  await go("الأمان");
  await button("إبطال جميع الجلسات").click();
  await button("إبطال جميع الجلسات", dialog("إبطال جميع الجلسات")).click();
  await page.waitForURL("**/admin/login");
  assert.equal((await page.request.get("/api/admin")).status(), 401);
  console.log("PASS revoke-all flow");
  assert.deepEqual(errors, []);
}

try {
  await exercise();
} catch (error) {
  if (page) {
    // Avoid writing credentials to screenshots if login failed.
    if (!page.url().includes("login")) await capture("failure").catch(() => {});
    console.error(await page.getByRole("alert").allTextContents().catch(() => []), errors);
  }
  process.exitCode = 1;
  console.error(error);
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  await Promise.race([serverApp.close(), new Promise(resolve => setTimeout(resolve, 6000))]);
  await db.terminate();
  process.exit(process.exitCode || 0);
}
