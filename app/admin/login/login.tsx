"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpLeft, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { api, message } from "../api";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST;

async function token(email: string, password: string) {
  const [app, auth] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  const name = "studio-owner";
  const current = app.getApps().find(entry => entry.name === name);
  const client = auth.initializeAuth(current || app.initializeApp({ apiKey, appId, projectId }, name), {
    persistence: auth.inMemoryPersistence,
  });
  if (emulator) {
    if (!projectId?.startsWith("demo-") || !/^(localhost|127\.0\.0\.1):\d+$/.test(emulator)
      || !["localhost", "127.0.0.1"].includes(location.hostname)) throw Error();
    if (!client.emulatorConfig) auth.connectAuthEmulator(client, "http://" + emulator, { disableWarnings: true });
  }
  try {
    const account = await auth.signInWithEmailAndPassword(client, email, password);
    return await account.user.getIdToken();
  } finally {
    await auth.signOut(client);
  }
}

export default function Login({ enabled }: { enabled: boolean }) {
  const [shown, show] = useState(false);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const configured = Boolean(enabled && projectId && appId && apiKey);
  const ready = configured && hydrated;

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    wait(true);
    report("");
    const fields = event.currentTarget.elements;
    const email = fields.namedItem("email") as HTMLInputElement;
    const pw = fields.namedItem("password") as HTMLInputElement;
    const idToken = await token(email.value.trim(), pw.value).catch((e) => {
      if (e?.code === "auth/network-request-failed") report("تعذّر الاتصال. تحقق من الشبكة.");
      else if (e?.code === "auth/too-many-requests") report("محاولات كثيرة. جرّب لاحقًا.");
      else report("تعذّر الدخول. تحقق من البريد الإلكتروني وكلمة المرور.");
    });
    pw.value = "";
    show(false);
    if (idToken) {
      try {
        await api("session", { idToken });
        location.replace("/admin");
        return;
      } catch (e) { report(message(e)); }
    }
    wait(false);
    requestAnimationFrame(() => pw.focus());
  }

  return <main className="za-login">
    <div className="za-gate">
      <a className="za-logo" href="/" dir="ltr"><img src="/z.svg" width="35" height="31" alt=""/>ZAKARIA STUDIO</a>
      <form method="post" onSubmit={login}>
        <p className="za-tag"><LockKeyhole/> مساحة المالك</p>
        <h1>تسجيل الدخول</h1>
        <fieldset disabled={!ready || busy}>
          <label>البريد الإلكتروني
            <input name="email" type="email" autoComplete="username" dir="ltr" required />
          </label>
          <div className="za-pass">
            <label>كلمة المرور
              <input name="password" type={shown ? "text" : "password"} autoComplete="current-password" dir="ltr" required />
            </label>
            <button type="button" className="za-icon" aria-label={shown ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              onClick={() => show(!shown)}>{shown ? <EyeOff/> : <Eye/>}</button>
          </div>
          <button className="za-primary">{busy ? "جارٍ التحقق…" : "دخول إلى اللوحة"}<ArrowLeft/></button>
        </fieldset>
        {!configured && <p className="za-note" role="status">الدخول متوقف حتى يكتمل ربط حساب المالك بخدمة Firebase.</p>}
        <noscript>يتطلب تسجيل الدخول تفعيل JavaScript في المتصفح.</noscript>
        {error && <p className="za-error" role="alert">{error}</p>}
      </form>
      <a href="/" className="za-text">العودة إلى الموقع <ArrowUpLeft/></a>
    </div>
    <div className="za-core" aria-hidden="true" dir="ltr">
      <img src="/core.webp" alt="" onError={e => { e.currentTarget.src = "/z.svg"; }} />
      <span>Z CORE</span><span>01 / STUDIO</span>
    </div>
  </main>;
}
