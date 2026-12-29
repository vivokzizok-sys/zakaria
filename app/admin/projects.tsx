import { useId, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Eye, Globe, Monitor, Pencil, Plus, RefreshCw, Smartphone, Star, Trash2 } from "lucide-react";
import { isPublicLink, projectSchema, type Category, type Preview, type Project } from "@/lib/schema";
import { api, message } from "./api";
import { AssetField } from "./media";
import {
  Check, Confirm, Empty, Field, IconButton, Panel, Picture, Select, Sortable, useStudio, linkProps,
} from "./ui";

type Change = Dispatch<SetStateAction<Project>>;
type Capture = "desktop" | "mobile" | "image" | "metadata";

export const categoryNames: Record<Category, string> = {
  web: "مواقع إلكترونية", shop: "متاجر إلكترونية", video: "مونتاج فيديو", ai: "أنظمة ذكاء اصطناعي",
  automation: "أتمتة", business: "برامج إدارة", "3d": "تجارب ثلاثية الأبعاد",
};

const narrative = {
  fullDescription: "الوصف الكامل", challenge: "التحدي", solution: "الحل", implementation: "طريقة التنفيذ", result: "النتيجة",
} as const;

function slugify(input: string) {
  return input.trim().toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\p{Script=Arabic}]+/gu, "-").slice(0, 128).replace(/^-|-$/g, "");
}

function fresh(projects: Project[]): Project {
  return {
    id: "", title: "", slug: "", description: "", fullDescription: "", category: "web",
    image: "", alt: "", gallery: [], url: "", github: "", video: "", technologies: [], date: "",
    featured: false, order: Math.max(-1, ...projects.map(p => p.order)) + 1, published: false,
    seoTitle: "", seoDescription: "", socialImage: "", challenge: "", solution: "", implementation: "", result: "",
  };
}

function LinkPreview({ project, change }: { project: Project; change: Change }) {
  const { data, refresh } = useStudio();
  const [preview, display] = useState<Preview>();
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const seq = useRef(0);
  const checked = useRef(project.url);
  const { url, image } = project;

  async function read(mode: Capture) {
    if (busy) return;
    const target = mode === "image" ? image : url;
    if (!isPublicLink(target)) {
      report("استخدم رابط HTTPS عامًا وصحيحًا.");
      return;
    }
    checked.current = url;
    const id = ++seq.current;
    report("");
    wait(true);
    try {
      const info = await api<Preview>("preview", { url: target, mode });
      if (info.media) await refresh();
      if (id !== seq.current) return;
      if (mode === "metadata") {
        display(info);
        change(p => ({
          ...p, title: p.title || info.title.slice(0, 120),
          slug: p.slug || slugify(p.title || info.title.slice(0, 120)),
          description: p.description || info.description.slice(0, 600),
          image: p.image || info.image || info.twitterImage || "",
        }));
      } else {
        const src = info.media?.url || info.image;
        if (!src) throw new Error("تعذّر حفظ الصورة. يمكنك رفعها يدويًا.");
        change(p => ({ ...p, image: src }));
      }
    } catch (e) {
      if (seq.current === id) report(message(e) + " يمكنك إدخال البيانات يدويًا.");
    } finally {
      if (seq.current === id) wait(false);
    }
  }

  return <div className="za-stack">
    <Field {...linkProps} label="رابط المشروع العام" value={url} placeholder="https://"
      onBlur={() => { if (url && url !== checked.current) void read("metadata"); }}
      change={next => {
        seq.current++;
        wait(false);
        report("");
        display(undefined);
        change(p => ({ ...p, url: next.trim() }));
      }}/>
    <p className="za-note">عند مغادرة الحقل تُجلب بيانات الصفحة العامة. تجنّب الروابط الخاصة أو الموقّعة.</p>
    <div className="za-actions">
      <button type="button" disabled={!url || busy} onClick={() => read("metadata")}><RefreshCw/>تحديث المعاينة</button>
      {data.screenshots && <>
        <button type="button" disabled={!url || busy} onClick={() => read("desktop")}><Monitor/>لقطة حاسوب</button>
        <button type="button" disabled={!url || busy} onClick={() => read("mobile")}><Smartphone/>لقطة هاتف</button>
      </>}
    </div>
    {busy && <p role="status" className="za-note">جارٍ جلب المعاينة…</p>}
    {error && <p role="alert" className="za-error">{error}</p>}
    {preview && <section className="za-preview">
      <div className="za-actions" dir="ltr">
        {preview.favicon && <Picture url={preview.favicon}/>}
        {preview.domain}
      </div>
      <strong dir="auto">{preview.title}</strong>
      <p dir="auto">{preview.description}</p>
      {preview.canonical && <div dir="ltr" className="za-note">{preview.canonical}</div>}
      <div className="za-actions">
        {Array.from(new Set([preview.image, preview.twitterImage])).filter(Boolean).map((src, i) =>
          <button key={src} type="button" onClick={() => change(p => ({ ...p, image: src }))}>
            <Picture url={src}/> {i ? "استخدام صورة X" : "استخدام الغلاف"}
          </button>)}
        {!preview.image && !preview.twitterImage && <p>لا توجد صورة مناسبة. ارفع غلافًا في قسم الوسائط.</p>}
      </div>
    </section>}
    {isPublicLink(image) && <button type="button" disabled={busy} onClick={() => read("image")}>حفظ نسخة من الغلاف في المكتبة</button>}
  </div>;
}

function ProjectPreview({ project: p, close }: { project: Project; close: () => void }) {
  return <Panel title="معاينة المشروع" close={close}>
    <article className="za-stack za-proof">
      <p className="za-tag">{categoryNames[p.category]} {p.date}</p>
      <h2 dir="auto">{p.title || "مشروع بلا عنوان"}</h2>
      <p dir="auto">{p.description}</p>
      {p.image && <Picture url={p.image} alt={p.alt}/>}
      {isPublicLink(p.video) && <video controls preload="metadata" src={p.video} aria-label={p.title}/>}
      {Object.entries(narrative).map(([key, text]) => {
        const value = p[key as keyof typeof narrative];
        return value && <div key={key}><h3>{text}</h3><p dir="auto">{value}</p></div>;
      })}
      <p dir="auto">{p.technologies.join(" / ")}</p>
      {p.gallery.filter(Boolean).map((url, i) => <Picture key={i} url={url} alt={p.title}/>)}
      {[p.url, p.github].filter(isPublicLink).map((url, i) =>
        <a key={i} className="za-text" dir="ltr" href={url} target="_blank" rel="noopener noreferrer">{url}</a>)}
    </article>
  </Panel>;
}

function Editor({ initial, close }: { initial: Project; close: () => void }) {
  const { busy, save } = useStudio();
  const [p, change] = useState(initial);
  const [tech, setTech] = useState(p.technologies.join(", "));
  const [preview, show] = useState(false);
  const [error, report] = useState("");
  const [discard, ask] = useState(false);
  const form = useId();
  const [manual, override] = useState(!!initial.slug);
  const dirty = JSON.stringify(initial) !== JSON.stringify(p) || tech !== initial.technologies.join(", ");
  function dismiss() { if (dirty) ask(true); else close(); }
  function update(patch: Partial<Project>) { change(prev => ({ ...prev, ...patch })); }
  function asset(key: "image" | "socialImage" | "video", label: string) {
    return <AssetField label={label} value={p[key]} type={key === "video" ? "video" : "image"}
      pick={(url, alt) => update({ [key]: url, ...(key === "image" && alt !== undefined ? { alt } : {}) })}/>;
  }
  const draft = {
    ...p,
    technologies: tech.split(/[,،\n]/).map(s => s.trim()).filter(Boolean),
    gallery: p.gallery.filter(Boolean),
  };
  async function submit(published: boolean) {
    if (busy) return;
    const checked = projectSchema.safeParse({ ...draft, published });
    if (!checked.success) {
      const field = checked.error.issues[0].path[0];
      if (field === "slug") report("استخدم حروفًا عربية أو إنجليزية صغيرة وأرقامًا وشرطة بين الكلمات في مسار المشروع.");
      else if (field === "technologies") report("أدخل حتى ٢٠ تقنية، بحدّ ٦٤ حرفًا لكل منها.");
      else if (field === "title") report("اسم المشروع مطلوب.");
      else report("تحقّق من الروابط. استخدم رابط HTTPS عامًا أو اختر ملفًا من المكتبة.");
      return;
    }
    try { await save("project", checked.data, published ? "نُشر المشروع." : "حُفظ المشروع كمسودة."); close(); }
    catch (e) { report(message(e)); }
  }

  return <Panel title={initial.id ? "تعديل المشروع" : "إضافة مشروع"} close={dismiss} busy={busy}
    footer={<>
      {error && <p role="alert" className="za-error">{error}</p>}
      <div className="za-actions">
        <button type="button" onClick={() => show(true)}><Eye/>معاينة</button>
        {!initial.published && <button type="submit" disabled={busy} form={form}>حفظ كمسودة</button>}
        <button className="za-primary" type="submit" disabled={busy} form={form} value="publish">
          {busy ? "جارٍ الحفظ…" : initial.published ? "حفظ التعديلات" : "نشر المشروع"}
        </button>
      </div>
    </>}>
    <form id={form} className="za-stack" onSubmit={e => {
      e.preventDefault();
      const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      void submit(initial.published || button?.value === "publish");
    }}>
      <LinkPreview project={p} change={change}/>
      <Field label="اسم المشروع" value={p.title} maxLength={120} required
        change={title => update({ title, ...(!manual && { slug: slugify(title) }) })}/>
      <Field label="مسار المشروع" value={p.slug} dir="ltr" required maxLength={128}
        change={slug => { override(Boolean(slug)); update({ slug }); }}/>
      <Field label="الوصف المختصر" value={p.description} maxLength={600} rows={3} change={description => update({ description })}/>
      <div className="za-pair">
        <Select label="التصنيف" value={p.category} change={category => update({ category })} options={categoryNames}/>
        <Field label="تاريخ المشروع" value={p.date} maxLength={32} placeholder="2026-12" change={date => update({ date })}/>
      </div>
      <Check label="مشروع مميّز" value={p.featured} change={featured => update({ featured })}/>
      <h3>الوسائط</h3>
      {asset("image", "صورة الغلاف")}
      <Field label="النص البديل للغلاف" value={p.alt} maxLength={200} change={alt => update({ alt })}/>
      {asset("video", "رابط ملف الفيديو")}
      {p.gallery.map((url, i) => <div key={i}>
        <AssetField label={"صورة المعرض " + (i + 1)} value={url}
          pick={value => update({ gallery: p.gallery.map((src, j) => i === j ? value : src) })}/>
        <button className="za-text" type="button" onClick={() => update({ gallery: p.gallery.filter((_, j) => i !== j) })}>حذف الحقل</button>
      </div>)}
      {p.gallery.length < 20 && <button type="button" onClick={() => update({ gallery: [...p.gallery, ""] })}><Plus/>إضافة صورة للمعرض</button>}
      <details><summary>تفاصيل المشروع والتقنيات</summary>
        <div className="za-stack">
          {Object.entries(narrative).map(([key, label]) =>
            <Field key={key} label={label} value={p[key as keyof typeof narrative]} rows={4}
              maxLength={key === "fullDescription" ? 6000 : 3000} change={value => update({ [key]: value })}/>)}
          <Field label="التقنيات، مفصولة بفواصل" value={tech} change={setTech}/>
          <Field label="رابط GitHub العام" value={p.github} {...linkProps} change={github => update({ github })}/>
        </div>
      </details>
      <details><summary>محركات البحث والمشاركة</summary>
        <div className="za-stack">
          <Field label="عنوان البحث" value={p.seoTitle} maxLength={180} change={seoTitle => update({ seoTitle })}/>
          <Field label="وصف البحث" value={p.seoDescription} maxLength={500} rows={3} change={seoDescription => update({ seoDescription })}/>
          {asset("socialImage", "صورة المشاركة")}
        </div>
      </details>
    </form>
    {preview && <ProjectPreview project={draft} close={() => show(false)}/>}
    {discard && <Confirm title="تجاهل التعديلات" close={() => ask(false)} submit={async () => close()}>
      ستفقد التعديلات غير المحفوظة عند الإغلاق.
    </Confirm>}
  </Panel>;
}

export function Projects({ create, onClose }: { create: boolean; onClose: () => void }) {
  const { data, save, busy } = useStudio();
  const [edit, start] = useState<Project>();
  const [preview, show] = useState<Project>();
  const [confirm, ask] = useState<{ p: Project; remove: boolean }>();
  const [error, report] = useState("");
  const { projects } = data;

  return <>
    <div className="za-between">
      <button className="za-primary" onClick={() => start(fresh(projects))}><Plus/>إضافة مشروع</button>
      {projects.length > 1 && <p className="za-note">اسحب المقبض أو استخدم الأسهم لتغيير الترتيب.</p>}
    </div>
    {error && <p role="alert" className="za-error">{error}</p>}
    {!projects.length && <Empty>لا توجد مشاريع بعد. يمكنك حفظ مشروعك الأول كمسودة.</Empty>}
    <Sortable rows={projects} action="sortProjects" render={p => <>
      <div className="za-thumb"><Picture url={p.image} alt={p.alt}/></div>
      <div className="za-name">
        <strong dir="auto">{p.title}</strong>
        <p className="za-note">{categoryNames[p.category]} · <span className={p.published ? "za-on" : ""}>{p.published ? "منشور" : "مسودة"}</span></p>
      </div>
      <div className="za-actions">
        <IconButton label="تمييز المشروع" aria-pressed={p.featured} disabled={busy} onClick={async () => {
          report("");
          try { await save("project", { ...p, featured: !p.featured }); } catch (e) { report(message(e)); }
        }}><Star fill={p.featured ? "currentColor" : "none"}/></IconButton>
        <IconButton label="معاينة المشروع" onClick={() => show(p)}><Eye/></IconButton>
        <IconButton label="تعديل المشروع" onClick={() => start(p)}><Pencil/></IconButton>
        <button disabled={busy} onClick={() => ask({ p, remove: false })}><Globe/>{p.published ? "إلغاء النشر" : "نشر"}</button>
        <IconButton label="حذف المشروع" onClick={() => ask({ p, remove: true })}><Trash2/></IconButton>
      </div>
    </>}/>
    {(edit || create) && <Editor initial={edit || fresh(projects)} close={() => { start(undefined); onClose(); }}/>}
    {preview && <ProjectPreview project={preview} close={() => show(undefined)}/>}
    {confirm && <Confirm close={() => ask(undefined)}
      title={confirm.remove ? "حذف المشروع" : confirm.p.published ? "إلغاء النشر" : "نشر المشروع"}
      submit={() => confirm.remove
        ? save("deleteProject", { id: confirm.p.id }, "تم حذف المشروع.")
        : save("project", { ...confirm.p, published: !confirm.p.published }, confirm.p.published ? "تم إلغاء النشر." : "نُشر المشروع.")}>
      «{confirm.p.title}» — {confirm.remove ? "سيُحذف نهائيًا. تبقى الملفات في المكتبة." :
        confirm.p.published ? "سيعود إلى المسودات ولن يظهر للزوار." : "سيصبح متاحًا للزوار."}
    </Confirm>}
  </>;
}
