import "server-only";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const env = process.env;
const projectId = env.FIREBASE_PROJECT_ID;
const hosts = [env.FIRESTORE_EMULATOR_HOST, env.FIREBASE_AUTH_EMULATOR_HOST, env.FIREBASE_STORAGE_EMULATOR_HOST];
const local = /^127\.0\.0\.1:\d{1,5}$/;
export const emulated = Boolean(projectId?.startsWith("demo-") && !env.VERCEL
  && local.test(hosts[0] || "") && local.test(hosts[1] || "")
  && (!env.FIREBASE_STORAGE_BUCKET || local.test(hosts[2] || "")));

export function isConfigured() {
  if (!projectId || !env.FIREBASE_OWNER_UID || projectId !== env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    || !env.NEXT_PUBLIC_FIREBASE_APP_ID || !env.NEXT_PUBLIC_FIREBASE_API_KEY) return false;
  if (hosts.some(Boolean) || projectId.startsWith("demo-") || env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST) {
    return emulated && env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST === env.FIREBASE_AUTH_EMULATOR_HOST;
  }
  return Boolean(env.FIREBASE_USE_ADC === "1" || env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY);
}

function app() {
  if (!isConfigured()) throw new Error("Firebase configuration missing");
  const name = "studio-server";
  const existing = getApps().find(a => a.name === name);
  if (existing) return existing;
  const credential = emulated ? undefined : env.FIREBASE_USE_ADC === "1" ? applicationDefault() : cert({
    projectId, clientEmail: env.FIREBASE_CLIENT_EMAIL,
    privateKey: env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
  });
  return initializeApp({ projectId, ...(credential && { credential }), storageBucket: env.FIREBASE_STORAGE_BUCKET }, name);
}

export const db = () => getFirestore(app());
export const auth = () => getAuth(app());
export const bucket = () => getStorage(app()).bucket();
