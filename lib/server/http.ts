import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, emulated, isConfigured } from "./firebase";

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function handle(run: () => Promise<Response>) {
  try { return await run(); }
  catch (error) {
    if (error instanceof ApiError) return reply({ error: error.message }, error.status);
    if (error instanceof z.ZodError) return reply({ error: "تحقق من الحقول والروابط المطلوبة." }, 400);
    // Keep SDK errors, request payloads and tokens out of logs and responses.
    return reply({ error: "تعذّر إتمام العملية حالياً. حاول مجدداً." }, 503);
  }
}

export function assertOrigin(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allowed = [process.env.SITE_URL, process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL && "https://" + process.env.VERCEL_BRANCH_URL];
  const dev = !process.env.VERCEL && (process.env.NODE_ENV !== "production" || emulated);
  const matches = allowed.some(x => x && x.startsWith("https://") && new URL(x).origin === origin)
    || dev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin);
  if (!matches || req.headers.get("x-studio") !== "1"
    || req.headers.has("sec-fetch-site") && req.headers.get("sec-fetch-site") !== "same-origin") {
    throw new ApiError(403, "الطلب غير مسموح.");
  }
}

export function requireConfig() {
  if (!isConfigured()) throw new ApiError(503, "الخدمة غير متاحة قبل إكمال إعداد Firebase.");
}

export async function bytes(req: Request, limit: number) {
  const tooLarge = new ApiError(413, "حجم الطلب أكبر من المسموح.");
  if (Number(req.headers.get("content-length")) > limit) throw tooLarge;
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "الطلب غير مكتمل.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { await reader.cancel(); throw tooLarge; }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function json(req: Request, limit = 16_384): Promise<unknown> {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "صيغة الطلب غير مدعومة.");
  }
  const body = await bytes(req, limit);
  try { return JSON.parse(body.toString("utf8")); }
  catch { throw new ApiError(400, "بيانات غير صالحة."); }
}

// Vercel overwrites its client IP header. Other hosts share a conservative
// quota until a trusted proxy is explicitly configured by the operator.
export async function throttle(req: Request, action: string, limit: number, interval = 60_000) {
  const candidate = process.env.VERCEL ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "";
  const peer = candidate && isIP(candidate) ? candidate : "shared";
  const id = createHash("sha256").update(action + ":" + peer).digest("hex");
  const ref = db().collection("rateLimits").doc(id);
  await db().runTransaction(async tx => {
    const last = (await tx.get(ref)).data();
    const now = Date.now();
    const reset = !last || last.until <= now;
    if (!reset && last.count >= limit) throw new ApiError(429, "طلبات كثيرة. انتظر قليلاً وحاول مجدداً.");
    const until = reset ? now + interval : last.until;
    tx.set(ref, { until, count: reset ? 1 : last.count + 1, expiresAt: new Date(until) });
  });
}
