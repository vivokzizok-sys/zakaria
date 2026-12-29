import type { NextRequest } from "next/server";
import { z } from "zod";
import { cookieName, cookieOptions, duration, exchange, getOwner } from "@/lib/server/auth";
import { auth, db } from "@/lib/server/firebase";
import { assertOrigin, handle, json, reply, requireConfig, throttle, ApiError } from "@/lib/server/http";

export const POST = (req: NextRequest) => handle(async () => {
  assertOrigin(req);
  requireConfig();
  const { idToken } = z.strictObject({ idToken: z.string().min(1).max(8192) }).parse(await json(req));
  await throttle(req, "login", 10, 300_000);
  const value = await exchange(idToken);
  await db().collection("auditLogs").add({ action: "login", target: "session", createdAt: Date.now() });
  const res = reply({ ok: true });
  res.cookies.set(cookieName, value, { ...cookieOptions, maxAge: duration });
  return res;
});

export const DELETE = (req: NextRequest) => handle(async () => {
  assertOrigin(req);
  const { revoke } = z.strictObject({ revoke: z.boolean() }).parse(await json(req));
  const owner = await getOwner(req);
  if (revoke && !owner) throw new ApiError(401, "سجّل الدخول مجدداً لإبطال الجلسات.");
  if (owner) {
    if (revoke) await auth().revokeRefreshTokens(owner.uid);
    await db().collection("auditLogs").add({
      action: revoke ? "revoke" : "logout", target: "session", createdAt: Date.now(),
    }).catch(() => undefined);
  }
  const res = reply({ ok: true });
  res.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  return res;
});
