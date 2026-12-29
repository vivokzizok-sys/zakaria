import {
  createContext, useContext, useEffect, useId, useRef, useState,
  type ReactNode, type InputHTMLAttributes, type ButtonHTMLAttributes,
} from "react";
import { ArrowDown, ArrowUp, GripVertical, ImageOff, X } from "lucide-react";
import { createPortal } from "react-dom";
import { isPublicLink, mediaPath } from "@/lib/schema";
import type { DashboardData } from "@/lib/schema";
import { message } from "./api";

type Studio = {
  data: DashboardData;
  save: (action: string, data: object, success?: string) => Promise<void>;
  refresh: () => Promise<void>;
  busy: boolean;
};

export const StudioContext = createContext<Studio | null>(null);
export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("Missing dashboard context");
  return studio;
}

export function IconButton({ children, label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className="za-icon" {...props}>{children}</button>;
}

export function Panel({ title, close, children, small = false, footer, busy = false }: {
  title: string; close: () => void; children: ReactNode; small?: boolean; footer?: ReactNode; busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(<dialog ref={dialog} aria-labelledby={id} className={small ? "za-small" : ""}
    onSubmit={e => e.stopPropagation()}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); if (!busy) close(); }}>
    <header className="za-between"><h2 id={id}>{title}</h2>
      <IconButton label="إغلاق" onClick={close} disabled={busy}><X/></IconButton>
    </header>
    <div className="za-scroll">{children}</div>
    {footer && <footer>{footer}</footer>}
  </dialog>, document.querySelector(".zs-admin")!);
}

export function Confirm({ title, children, close, submit }: {
  title: string; children: ReactNode; close: () => void; submit: () => Promise<void>;
}) {
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  return <Panel small title={title} close={close} busy={busy} footer={
    <div className="za-actions">
      <button type="button" disabled={busy} onClick={close}>إلغاء</button>
      <button type="button" className="za-danger" disabled={busy}
        onClick={async () => {
          wait(true);
          try { await submit(); close(); } catch (e) { report(message(e)); wait(false); }
        }}>{busy ? "جارٍ التنفيذ…" : title}</button>
    </div>}>
    <p>{children}</p>
    {error && <p role="alert" className="za-error">{error}</p>}
  </Panel>;
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: string; value: string; change: (value: string) => void; rows?: number;
};

export function Field({ label, value, change, rows, dir = "auto", ...props }: FieldProps) {
  return <label>{label}
    {rows ? <textarea dir={dir} value={value} onChange={e => change(e.target.value)} rows={rows}
      maxLength={props.maxLength} placeholder={props.placeholder} required={props.required}/>
      : <input dir={dir} value={value} onChange={e => change(e.target.value)} {...props} />}
  </label>;
}

export function Check({ label, value, change }: { label: string; value: boolean; change: (state: boolean) => void }) {
  return <label className="za-check">
    <input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/>{label}
  </label>;
}

export function Select<T extends string>({ label, value, change, options }: {
  label: string; value: T; change: (val: T) => void; options: Record<T, string>;
}) {
  return <label>{label}
    <select value={value} onChange={e => change(e.target.value as T)}>
      {(Object.keys(options) as T[]).map(key => <option key={key} value={key}>{options[key]}</option>)}
    </select>
  </label>;
}

export const linkProps = { dir: "ltr", type: "url", maxLength: 2048, pattern: "https://.+" };

export function mediaURL(input: string): string {
  return mediaPath.test(input) || isPublicLink(input) ? input : "";
}

export function Picture({ url, alt = "" }: { url: string; alt?: string }) {
  const [failed, fail] = useState("");
  if (url === failed || !mediaURL(url)) return <span className="za-empty-image"><ImageOff aria-label="الصورة غير متاحة"/></span>;
  return <img src={mediaURL(url)} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => fail(url)}/>;
}

export function Sortable<T extends { id: string; title: string }>({ rows, action, render }: {
  rows: T[]; action: "sortProjects" | "sortServices"; render: (row: T) => ReactNode;
}) {
  const { save, busy } = useStudio();
  const [error, report] = useState("");
  const [over, target] = useState(-1);
  const drag = useRef(-1);

  async function move(index: number, to: number) {
    if (busy || index < 0 || index === to || to < 0 || to >= rows.length) return;
    const ids = rows.map(row => row.id);
    ids.splice(to, 0, ids.splice(index, 1)[0]);
    report("");
    try { await save(action, { ids }, "تم تحديث الترتيب."); }
    catch (e) { report(message(e)); }
  }

  return <>
    {error && <p role="alert" className="za-error">{error}</p>}
    <ol className="za-list">
      {rows.map((row, index) =>
        <li key={row.id} className={over === index ? "za-over" : ""}
          onDragOver={e => { if (drag.current >= 0) { e.preventDefault(); target(index); } }}
          onDrop={e => { e.preventDefault(); target(-1); void move(drag.current, index); }}>
          <div className="za-order">
            <span draggable={!busy} title="اسحب لتغيير الترتيب" aria-hidden="true"
              onDragStart={e => { e.dataTransfer.setData("text/plain", row.id); drag.current = index; }}
              onDragEnd={() => { target(-1); drag.current = -1; }}><GripVertical/></span>
            <IconButton label={"رفع " + row.title} disabled={busy || index === 0}
              onClick={() => move(index, index - 1)}><ArrowUp/></IconButton>
            <IconButton label={"خفض " + row.title} disabled={busy || index === rows.length - 1}
              onClick={() => move(index, index + 1)}><ArrowDown/></IconButton>
          </div>
          {render(row)}
        </li>)}
    </ol>
  </>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="za-empty">{children}</p>;
}

export function timestamp(ms: number) {
  return new Date(ms).toLocaleString("ar-DZ", { dateStyle: "medium", timeStyle: "short" });
}
