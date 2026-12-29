import "server-only";
import { type NextRequest } from "next/server";
import { auth, emulated, isConfigured } from "./firebase";
import { ApiError } from "./http";

export { isConfigured };
export const secureCookie = process.env.NODE_ENV === "production" && !emulated || Boolean(process.env.VERCEL);
export const cookieName = secureCookie ? "__Host-studio" : "studio-local";
export const duration = 8 * 60 * 60;
export const cookieOptions = { httpOnly: true, secure: secureCookie, sameSite: "strict" as const, path: "/" };

export async function getOwner(req?: NextRequest) {
  const jar = req?.cookies ?? await (await import("next/headers")).cookies();
  const value = jar.get(cookieName)?.value;
  if (!value || !isConfigured()) return null;
  try {
    const token = await auth().verifySessionCookie(value, true);
    if (token.uid === process.env.FIREBASE_OWNER_UID && token.firebase.sign_in_provider === "password") {
      return { uid: token.uid, expiresAt: token.exp * 1000 };
    }
  } catch { /* Missing, expired, disabled and revoked sessions all fail closed. */ }
  return null;
}

export async function requireOwner(req: NextRequest) {
  const owner = await getOwner(req);
  if (!owner) throw new ApiError(401, "انتهت الجلسة أو لا تملك صلاحية الدخول.");
  return owner;
}

export async function exchange(idToken: string) {
  const invalid = new ApiError(403, "تعذّر التحقق من الحساب. سجّل الدخول مجدداً.");
  const token = await auth().verifyIdToken(idToken, true).catch(() => null);
  const age = Date.now() / 1000 - (token?.auth_time ?? 0);
  if (!token || token.uid !== process.env.FIREBASE_OWNER_UID || token.firebase.sign_in_provider !== "password"
    || !Number.isFinite(age) || age > 300 || age < -30) throw invalid;
  return auth().createSessionCookie(idToken, { expiresIn: duration * 1000 });
}
