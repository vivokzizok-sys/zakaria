import { useState } from "react";
import { ArrowLeft, ArrowUpLeft, Copy, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { settingsSchema, type ContactRequest, type RequestStatus, type Service } from "@/lib/schema";
import { Check, Empty, Field, IconButton, Panel, Select, Sortable, linkProps, timestamp, useStudio } from "./ui";
import { message } from "./api";
import { AssetField } from "./media";

export const labels: Record<RequestStatus, string> = {
  new: "جديد", review: "قيد المراجعة", contacted: "تم التواصل", completed: "مكتمل", archived: "مؤرشف",
};

function RequestSheet({ request, close }: { request: ContactRequest; close: () => void }) {
  const { save, busy } = useStudio();
  const [status, update] = useState(request.status);
  const [error, report] = useState("");
  const [copied, notify] = useState(false);
  const rows = [
    ["الخدمة", request.type], ["الخصائص", request.features.join("، ")], ["الميزانية", request.budget],
    ["المدة", request.timeline], ["التفاصيل", request.details],
  ];
  return <Panel title={request.name} close={close} busy={busy}>
    <div className="za-stack">
      <p className="za-note">{timestamp(request.createdAt)}</p>
      <div className="za-between">
        <span dir="auto">{request.contact}</span>
        <button onClick={async () => {
          try { await navigator.clipboard.writeText(request.contact); notify(true); }
          catch { report("تعذّر النسخ. حدّد وسيلة التواصل وانسخها يدويًا."); }
        }}><Copy/>{copied ? "تم النسخ" : "نسخ"}</button>
      </div>
      <dl>{rows.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd dir="auto">{value}</dd></div>)}</dl>
      <Select label="حالة الطلب" value={status} change={update} options={labels}/>
      {error && <p role="alert" className="za-error">{error}</p>}
      <button className="za-primary" disabled={busy || status === request.status} onClick={async () => {
        try { await save("request", { id: request.id, status }); close(); }
        catch (e) { report(message(e)); }
      }}>حفظ الحالة</button>
    </div>
  </Panel>;
}

export function Requests({ compact = false }: { compact?: boolean }) {
  const { data } = useStudio();
  const [filter, change] = useState<"all" | RequestStatus>("all");
  const [selected, open] = useState<ContactRequest>();
  const rows = compact ? data.requests.slice(0, 5) : data.requests.filter(r => filter === "all" || r.status === filter);
  return <>
    {!compact && <Select label="عرض الطلبات" value={filter} change={change} options={{ all: "الكل", ...labels }}/>}
    {!rows.length && <Empty>{data.requests.length ? "لا توجد طلبات بهذه الحالة." : "ستظهر هنا طلبات العملاء عند وصولها."}</Empty>}
    {rows.map(r => <button key={r.id} className="za-request" onClick={() => open(r)}>
      <span className="za-name"><strong dir="auto">{r.name}</strong><span className="za-note">{r.type}</span></span>
      {!compact && <span className="za-note">{timestamp(r.createdAt)}</span>}
      <span className={r.status === "new" ? "za-on" : "za-note"}>{labels[r.status]}</span>
      <ArrowLeft/>
    </button>)}
    {selected && <RequestSheet request={selected} close={() => open(undefined)}/>}
  </>;
}

export function Services() {
  const { data, save, busy } = useStudio();
  const [edit, set] = useState<Service>();
  const [error, report] = useState("");
  const services = data.services;
  async function persist(service: Service) {
    report("");
    try { await save("service", service); set(undefined); }
    catch (e) { report(message(e)); }
  }
  return <>
    <div className="za-between">
      <button className="za-primary" onClick={() => {
        report("");
        set({ id: "", title: "", description: "", hidden: false, order: Math.max(-1, ...services.map(s => s.order)) + 1 });
      }}><Plus/>إضافة خدمة</button>
      <p className="za-note">رتّب الخدمات بالسحب أو الأسهم.</p>
    </div>
    {!edit && error && <p role="alert" className="za-error">{error}</p>}
    <Sortable rows={services} action="sortServices" render={s => <>
      <div className="za-name">
        <strong dir="auto">{s.title}</strong>
        <p className={s.hidden ? "za-note" : "za-note za-on"}>{s.hidden ? "مخفية" : "ظاهرة"}</p>
      </div>
      <div className="za-actions">
        <button disabled={busy} onClick={() => persist({ ...s, hidden: !s.hidden })}>
          {s.hidden ? <><Eye/>إظهار</> : <><EyeOff/>إخفاء</>}
        </button>
        <IconButton label="تعديل الخدمة" onClick={() => { report(""); set(s); }}><Pencil/></IconButton>
      </div>
    </>}/>
    {edit && <Panel title={edit.id ? "تعديل الخدمة" : "إضافة خدمة"} busy={busy} close={() => { set(undefined); report(""); }}>
      <form className="za-stack" onSubmit={e => { e.preventDefault(); void persist(edit); }}>
        <Field label="اسم الخدمة" required maxLength={120} value={edit.title} change={title => set({ ...edit, title })}/>
        <Field label="وصف الخدمة" rows={5} maxLength={600} value={edit.description} change={description => set({ ...edit, description })}/>
        <Check label="إخفاء الخدمة" value={edit.hidden} change={hidden => set({ ...edit, hidden })}/>
        {error && <p role="alert" className="za-error">{error}</p>}
        <button className="za-primary" disabled={busy}>حفظ الخدمة</button>
      </form>
    </Panel>}
  </>;
}

const social = {
  contact: "رابط التواصل", instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", github: "GitHub",
} as const;

export function Settings() {
  const { data, busy, save } = useStudio();
  const [s, change] = useState(data.settings);
  const [error, report] = useState("");
  return <form className="za-stack za-settings" onSubmit={async e => {
    e.preventDefault();
    const checked = settingsSchema.safeParse(s);
    if (!checked.success) {
      report("تأكّد من اسم الموقع والبريد وروابط HTTPS العامة ورقم واتساب الدولي.");
      return;
    }
    try { report(""); await save("settings", checked.data); change(checked.data); }
    catch (e) { report(message(e)); }
  }}>
    <h2>هوية الموقع</h2>
    <div className="za-pair">
      <Field label="اسم الموقع" required maxLength={120} value={s.name} change={name => change({ ...s, name })}/>
      <Select label="المظهر الافتراضي" value={s.theme} change={theme => change({ ...s, theme })}
        options={{ midnight: "Midnight", arctic: "Arctic", aurora: "Aurora" }}/>
    </div>
    <Field label="العنوان الرئيسي" maxLength={200} value={s.headline} change={headline => change({ ...s, headline })}/>
    <Field label="الوصف" maxLength={3000} rows={4} value={s.description} change={description => change({ ...s, description })}/>
    <Check label="متاح لاستقبال مشاريع جديدة" value={s.available} change={available => change({ ...s, available })}/>
    <h2>التواصل</h2>
    <div className="za-pair">
      <Field label="واتساب مع رمز البلد" value={s.whatsapp} dir="ltr" type="tel" pattern="[+]?[1-9][0-9]{6,14}"
        title="رقم دولي من ٧ إلى ١٥ رقمًا دون فراغات" change={whatsapp => change({ ...s, whatsapp })}/>
      <Field label="البريد الإلكتروني" dir="ltr" type="email" maxLength={254} value={s.email} change={email => change({ ...s, email })}/>
      {Object.entries(social).map(([key, label]) => <Field key={key} label={label} value={s[key as keyof typeof social]}
        {...linkProps} placeholder="https://" change={value => change({ ...s, [key]: value })}/>)}
    </div>
    <h2>محركات البحث والمشاركة</h2>
    <Field label="عنوان البحث" maxLength={180} value={s.seoTitle} change={seoTitle => change({ ...s, seoTitle })}/>
    <Field label="وصف البحث" maxLength={500} rows={3} value={s.seoDescription} change={seoDescription => change({ ...s, seoDescription })}/>
    <AssetField label="صورة المشاركة" value={s.socialImage} pick={socialImage => change({ ...s, socialImage })}/>
    {error && <p role="alert" className="za-error">{error}</p>}
    <button className="za-primary" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ الإعدادات"}</button>
  </form>;
}

const actions: Record<string, string> = {
  login: "تسجيل الدخول", logout: "تسجيل الخروج", revoke: "إبطال الجلسات", project: "حفظ مشروع", service: "حفظ خدمة",
  settings: "تحديث الإعدادات", request: "تحديث طلب", media: "حفظ وسيط", deleteProject: "حذف مشروع", deleteMedia: "حذف وسيط",
  sortProjects: "ترتيب المشاريع", sortServices: "ترتيب الخدمات", upload: "رفع صورة", preview: "جلب معاينة",
};

export function Security({ revoke, logout }: { revoke: () => void; logout: () => void }) {
  const { data } = useStudio();
  return <>
    <div className="za-session">
      <h2>جلسة المالك</h2>
      <p>تنتهي الجلسة الحالية في {timestamp(data.expiresAt)} حسب توقيت جهازك.</p>
      <div className="za-actions">
        <button onClick={logout}>الخروج من هذا الجهاز</button>
        <button className="za-danger" onClick={revoke}>إبطال جميع الجلسات</button>
      </div>
    </div>
    <h2>سجل العمليات الأخيرة</h2>
    {!data.logs.length && <Empty>لا توجد عمليات مسجّلة بعد.</Empty>}
    {data.logs.map(log => <div className="za-log" key={log.id}>
      <strong>{actions[log.action] || log.action}</strong>
      <span dir="auto">{log.target}</span>
      <time dateTime={new Date(log.createdAt).toISOString()}>{timestamp(log.createdAt)}</time>
    </div>)}
  </>;
}

export function Overview({ create }: { create: () => void }) {
  const { data } = useStudio();
  const published = data.projects.filter(p => p.published).length;
  const stats = [
    ["المشاريع", data.projects.length], ["المنشورة", published],
    ["المسودات", data.projects.length - published], ["طلبات العملاء", data.requests.length],
  ] as const;
  return <>
    <div className="za-stats">
      {stats.map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}
    </div>
    <div className="za-overview">
      <section>
        <div className="za-between"><h2>أحدث الطلبات</h2><a href="#requests" className="za-text">عرض الكل <ArrowUpLeft/></a></div>
        <Requests compact/>
      </section>
      <section>
        <h2>حالة الطلبات</h2>
        {Object.entries(labels).map(([key, label]) => {
          const count = data.requests.filter(r => r.status === key).length;
          return <div key={key} className="za-bar">
            <div className="za-between"><span>{label}</span><b>{count}</b></div>
            <progress aria-hidden="true" value={count} max={data.requests.length || 1}/>
          </div>;
        })}
      </section>
    </div>
    <div className="za-between">
      <h2>معرض الأعمال</h2>
      <button className="za-primary" onClick={create}><Plus/>إضافة مشروع</button>
    </div>
    {data.projects.length ? <a href="#projects" className="za-text">إدارة المشاريع وترتيبها <ArrowUpLeft/></a>
      : <p className="za-note">أنشئ مشروعك الأول وأضف الغلاف والتفاصيل قبل النشر.</p>}
  </>;
}
