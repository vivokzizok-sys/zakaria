import { useState, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload, Video, X } from "lucide-react";
import type { Media } from "@/lib/schema";
import { api, message } from "./api";
import { Confirm, Empty, Field, IconButton, Panel, Picture, Select, linkProps, mediaURL, useStudio } from "./ui";

type Kind = Media["type"];
type Pick = (url: string, alt?: string) => void;

async function upload(file: File, alt: string) {
  if (!["image/jpeg", "image/webp", "image/png"].includes(file.type)) {
    throw new Error("اختر صورة بصيغة JPEG أو PNG أو WebP.");
  }
  if (file.size > 4_000_000) throw new Error("حجم الصورة يتجاوز ٤ ميغابايت.");
  const body = new FormData();
  body.set("file", file);
  body.set("alt", alt);
  return api<Media>("upload", body);
}

function UploadPanel({ close, pick }: { close: () => void; pick?: Pick }) {
  const { refresh, data } = useStudio();
  const [alt, describe] = useState("");
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = new FormData(e.currentTarget).get("file");
    if (!(file instanceof File) || busy) return;
    wait(true);
    report("");
    try {
      const saved = await upload(file, alt);
      await refresh();
      pick?.(saved.url, saved.alt);
      close();
    } catch (e) { report(message(e)); wait(false); }
  }

  return <Panel small title="رفع صورة" close={close} busy={busy}>
    <form onSubmit={submit} className="za-stack">
      <label>ملف الصورة
        <input type="file" accept="image/png,image/jpeg,image/webp" name="file" required/>
      </label>
      <p className="za-note">JPEG أو PNG أو WebP حتى ٤ ميغابايت. تُضغط الصورة تلقائيًا عند الرفع.
        {!data.storage && " التخزين في Firestore محدود بحجم ٥١٢ كيلوبايت بعد الضغط."}</p>
      <Field label="النص البديل" value={alt} maxLength={200} change={describe}/>
      {error && <p role="alert" className="za-error">{error}</p>}
      <button disabled={busy} className="za-primary"><Upload/>{busy ? "جارٍ الرفع…" : "رفع وحفظ"}</button>
    </form>
  </Panel>;
}

function MediaEdit({ item, close }: { item: Media | null; close: () => void }) {
  const { save, busy } = useStudio();
  const [type, kind] = useState<Kind>(item?.type ?? "image");
  const [url, replace] = useState(item?.url || "");
  const [alt, describe] = useState(item?.alt || "");
  const [error, report] = useState("");
  const uploaded = item?.url.startsWith("/api/media/");
  return <Panel small title={item ? "تعديل الوسيط" : "إضافة رابط"} close={close} busy={busy}>
    <form className="za-stack" onSubmit={async e => {
      e.preventDefault();
      try { await save("media", { id: item?.id || "", type, url, alt }); close(); }
      catch (e) { report(message(e)); }
    }}>
      {!uploaded && <>
        <Select label="نوع الوسيط" value={type} change={kind} options={{ image: "صورة", video: "فيديو" }}/>
        <Field {...linkProps} required label="رابط الملف المباشر" value={url} change={replace} placeholder="https://"/>
        <p className="za-note">استخدم رابط HTTPS عامًا ومستقرًا تملك حقوق نشره.</p>
      </>}
      <Field label="النص البديل" value={alt} maxLength={200} change={describe}/>
      {error && <p role="alert" className="za-error">{error}</p>}
      <button className="za-primary" disabled={busy}>حفظ الوسيط</button>
    </form>
  </Panel>;
}

function Thumb({ item }: { item: Media }) {
  return item.type === "image" ? <Picture url={item.url} alt={item.alt}/> : <span className="za-empty-image"><Video/></span>;
}

export function AssetField({ label, value, pick, type = "image" }: {
  label: string; value: string; pick: Pick; type?: Kind;
}) {
  const { data } = useStudio();
  const [open, show] = useState<"pick" | "upload" | null>(null);
  const library = data.media.filter(m => m.type === type);
  const image = type === "image";
  return <div className="za-asset">
    <Field label={label} value={value} change={pick} dir="ltr" maxLength={2048} placeholder="https://"/>
    <div className="za-actions">
      {image && value && <div className="za-thumb"><Picture url={value}/></div>}
      {image && <button type="button" onClick={() => show("upload")}><Upload/>رفع</button>}
      <button type="button" onClick={() => show("pick")}><ImagePlus/>المكتبة</button>
      {value && <IconButton label={"إزالة " + label} onClick={() => pick("")}><X/></IconButton>}
    </div>
    {open === "upload" && <UploadPanel close={() => show(null)} pick={pick}/>}
    {open === "pick" && <Panel title={label} close={() => show(null)}>
      {!library.length && <Empty>{image ? "لا توجد صور بعد. يمكنك رفع صورة جديدة." : "أضف رابط فيديو مباشرًا في مكتبة الوسائط أو في الحقل."}</Empty>}
      <div className="za-grid">
        {library.map(m => <button type="button" className="za-pick" key={m.id} onClick={() => { pick(m.url, m.alt); show(null); }}>
          <Thumb item={m}/><span dir="auto">{m.alt || m.url}</span>
        </button>)}
      </div>
    </Panel>}
  </div>;
}

export function MediaLibrary() {
  const { data, save } = useStudio();
  const [edit, setEdit] = useState<Media | null>();
  const [add, show] = useState(false);
  const [remove, ask] = useState<Media>();
  const inUse = (url: string) => url === data.settings.socialImage ||
    data.projects.some(p => [p.image, p.socialImage, p.video, ...p.gallery].includes(url));

  return <>
    <div className="za-actions">
      <button className="za-primary" onClick={() => show(true)}><Upload/>رفع صورة</button>
      <button onClick={() => setEdit(null)}><Plus/>إضافة رابط</button>
    </div>
    <p className="za-note">تُضغط الصور عند الرفع. للفيديو أضف رابط ملف مباشر بصيغة يدعمها المتصفح.</p>
    {!data.media.length && <Empty>المكتبة فارغة. ارفع صورة أو أضف رابطًا.</Empty>}
    <div className="za-grid">
      {data.media.map(item => <article key={item.id} className="za-medium">
        {item.type === "image" ? <Thumb item={item}/> :
          <video src={mediaURL(item.url)} controls preload="none" aria-label={item.alt || "فيديو"}/>}
        <div dir="auto">{item.alt || item.url}</div>
        <div className="za-between">
          <span className="za-note">{inUse(item.url) ? "قيد الاستخدام" : "غير مستخدم"}</span>
          <div className="za-actions">
            <IconButton label="تعديل الوسيط" onClick={() => setEdit(item)}><Pencil/></IconButton>
            <IconButton label="حذف الوسيط" disabled={inUse(item.url)} onClick={() => ask(item)}><Trash2/></IconButton>
          </div>
        </div>
      </article>)}
    </div>
    {add && <UploadPanel close={() => show(false)}/>}
    {edit !== undefined && <MediaEdit item={edit} close={() => setEdit(undefined)}/>}
    {remove && <Confirm title="حذف الوسيط" close={() => ask(undefined)} submit={() => save("deleteMedia", { id: remove.id }, "تم حذف الوسيط.")}>
      هل تريد حذف «{remove.alt || remove.url}» من المكتبة؟ لا يمكن التراجع عن الحذف.
    </Confirm>}
  </>;
}
