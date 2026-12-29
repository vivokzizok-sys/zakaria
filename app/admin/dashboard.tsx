"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpLeft, Check, FolderOpen, Images, Inbox, Layers, LayoutDashboard,
  LogOut, Menu, RefreshCw, Settings2, ShieldCheck,
} from "lucide-react";
import type { DashboardData } from "@/lib/schema";
import { api, message } from "./api";
import { MediaLibrary } from "./media";
import { Projects } from "./projects";
import { Overview, Requests, Security, Services, Settings } from "./sections";
import { Confirm, IconButton, Panel, StudioContext } from "./ui";

const tabs = {
  overview: ["نظرة عامة", LayoutDashboard], projects: ["المشاريع", FolderOpen],
  media: ["مكتبة الوسائط", Images], services: ["الخدمات", Layers],
  requests: ["طلبات العملاء", Inbox], settings: ["إعدادات الموقع", Settings2],
  security: ["الأمان", ShieldCheck],
} as const;
type Tab = keyof typeof tabs;

export default function Dashboard() {
  const [data, receive] = useState<DashboardData>();
  const [error, report] = useState("");
  const [success, notify] = useState("");
  const [tab, select] = useState<Tab>("overview");
  const [drawer, open] = useState(false);
  const [create, add] = useState(false);
  const [revoke, ask] = useState<boolean>();
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const generation = useRef(0);
  const main = useRef<HTMLElement>(null);
  const sessionChannel = useRef<BroadcastChannel | null>(null);

  async function endSession(revoke: boolean) {
    await api("session", { revoke }, "DELETE");
    // Reuse the listener's channel so only other tabs receive the message.
    sessionChannel.current?.postMessage("ended");
    location.replace("/admin/login");
  }

  const refresh = useCallback(async () => {
    const id = ++generation.current;
    report("");
    try {
      const result = await api<DashboardData>("admin");
      if (generation.current === id) receive(result);
    } catch (e) {
      if (generation.current === id) report(message(e) + " تعذّر تحديث العرض.");
    }
  }, []);

  async function save(action: string, payload: object, text = "حُفظت التغييرات.") {
    if (lock.current) throw new Error("انتظر انتهاء الحفظ الحالي.");
    lock.current = true;
    wait(true);
    notify("");
    try {
      await api("admin", { action, data: payload });
      await refresh();
      notify(text);
    } finally {
      lock.current = false;
      wait(false);
    }
  }

  useEffect(() => {
    void refresh();
    function navigate() {
      const key = location.hash.slice(1) as Tab;
      select(Object.hasOwn(tabs, key) ? key : "overview");
      if (key !== "projects") add(false);
      open(false);
      main.current?.focus();
      window.scrollTo(0, 0);
    }
    function restore(event: PageTransitionEvent) { if (event.persisted) location.reload(); }
    const channel = "BroadcastChannel" in window ? new BroadcastChannel("studio-session") : null;
    sessionChannel.current = channel;
    if (channel) channel.onmessage = () => location.replace("/admin/login");
    navigate();
    window.addEventListener("hashchange", navigate);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("pageshow", restore);
      sessionChannel.current = null;
      channel?.close();
    };
  }, [refresh]);

  useEffect(() => {
    if (!success) return;
    const timeout = window.setTimeout(() => notify(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [success]);

  useEffect(() => {
    if (!data) return;
    const timeout = window.setTimeout(() => location.replace("/admin/login"), data.expiresAt - Date.now());
    return () => window.clearTimeout(timeout);
  }, [data]);

  if (!data) return <main className="za-loading">
    <img src="/z.svg" alt="" width="54" height="48"/>
    {error ? <><p role="alert">{error}</p><button onClick={refresh}>إعادة المحاولة</button></>
      : <p role="status">جارٍ تحميل بيانات الاستوديو…</p>}
    <button className="za-text" onClick={() => ask(false)}>تسجيل الخروج</button>
    {revoke !== undefined && <Confirm title="تسجيل الخروج" close={() => ask(undefined)} submit={() => endSession(false)}>
      إنهاء الجلسة الحالية؟
    </Confirm>}
  </main>;

  const unread = data.requests.filter(r => r.status === "new").length;
  const nav = <nav aria-label="لوحة الإدارة">
    {(Object.keys(tabs) as Tab[]).map(key => {
      const [label, Icon] = tabs[key];
      return <a key={key} href={"#" + key} aria-current={key === tab ? "page" : undefined}
        onClick={() => open(false)}><Icon/>{label}
        {key === "requests" && unread > 0 && <span>{unread}</span>}
      </a>;
    })}
    <button className="za-text" onClick={() => { open(false); ask(false); }}><LogOut/>تسجيل الخروج</button>
  </nav>;
  const logo = <a className="za-logo" href="#overview" dir="ltr"><img alt="" src="/z.svg" width="32" height="28"/>ZAKARIA STUDIO</a>;

  return <StudioContext.Provider value={{ data, busy, save, refresh }}>
    <a className="za-skip" href="#workspace" onClick={e => { e.preventDefault(); main.current?.focus(); }}>انتقل إلى المحتوى</a>
    <div className="za-dashboard">
      <aside>{logo}{nav}</aside>
      <div className="za-phone">
        <IconButton label="فتح القائمة" onClick={() => open(true)}><Menu/></IconButton>
        {logo}
      </div>
      {drawer && <Panel title="لوحة الإدارة" close={() => open(false)} small>{nav}</Panel>}
      <main ref={main} id="workspace" tabIndex={-1}>
        <header className="za-between">
          <div>
            <span className="za-tag" dir="ltr">{String(Object.keys(tabs).indexOf(tab) + 1).padStart(2, "0")} / STUDIO</span>
            <h1>{tabs[tab][0]}</h1>
          </div>
          <div className="za-actions">
            <IconButton label="تحديث البيانات" disabled={busy} onClick={refresh}><RefreshCw/></IconButton>
            <a href="/" className="za-text" target="_blank" rel="noopener noreferrer">عرض الموقع <ArrowUpLeft/></a>
          </div>
        </header>
        {error && <p className="za-error" role="alert">{error}</p>}
        <div key={tab} className="za-content">
          {tab === "overview" && <Overview create={() => { add(true); location.hash = "projects"; }}/>}
          {tab === "projects" && <Projects create={create} onClose={() => add(false)}/>}
          {tab === "media" && <MediaLibrary/>}
          {tab === "services" && <Services/>}
          {tab === "requests" && <Requests/>}
          {tab === "settings" && <Settings key={JSON.stringify(data.settings)}/>}
          {tab === "security" && <Security revoke={() => ask(true)} logout={() => ask(false)}/>}
        </div>
      </main>
      {success && <p className="za-toast" role="status"><Check/>{success}</p>}
      {revoke !== undefined && <Confirm title={revoke ? "إبطال جميع الجلسات" : "تسجيل الخروج"}
        close={() => ask(undefined)} submit={() => endSession(revoke)}>
        {revoke ? "ستنتهي جلسات حساب المالك على كل الأجهزة، بما فيها هذه الجلسة." : "هل تريد إنهاء الجلسة على هذا الجهاز؟"}
      </Confirm>}
    </div>
  </StudioContext.Provider>;
}
