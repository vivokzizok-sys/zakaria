'use client'

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Expand, X } from 'lucide-react'
import { type Lang, number, words } from './copy'
import s from './media.module.css'

type Props = {
  lang: Lang
  title: string
  alt: string
  cover: string
  gallery: string[]
  compact?: boolean
  thumbnails?: boolean
}

function Picture({src, alt, error, eager}: {src:string; alt:string; error:string; eager:boolean}) {
  const [failed,setFailed] = useState(false)
  if (failed) return <span>{error}</span>
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'}
    referrerPolicy="no-referrer" onError={() => setFailed(true)}/>
}

export default function Gallery({lang,title,alt,cover,gallery,compact,thumbnails}: Props) {
  const t = words[lang]
  const modal = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState<number | null>(null)
  const images = Array.from(new Set([cover,...gallery].filter(Boolean)))
  if (!images.length) return null
  const label = (i: number) => i === 0 && alt ? alt : [title,t.image,i+1].join(' / ')
  function move(by: number) {
    setActive(i => i === null ? i : (i + by + images.length) % images.length)
  }
  const rtl = lang === 'ar'
  const Next = rtl ? ArrowLeft : ArrowRight
  const Previous = rtl ? ArrowRight : ArrowLeft
  return <>
    <div className={thumbnails ? s.thumbnails : compact ? s.compact : s.cover}>
      {(thumbnails ? images : images.slice(0,1)).map((src,i) =>
        <button key={src} aria-label={t.expand + ' / ' + label(i)}
          onClick={() => { setActive(i); modal.current?.showModal() }}>
          <Picture src={src} alt={label(i)} error={t.missing} eager={!thumbnails && !compact}/>
          <Expand size={18} aria-hidden/>
        </button>)}
    </div>
    <dialog ref={modal} className={s.dialog} aria-label={title}
      onClose={() => setActive(null)}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') move(rtl ? 1 : -1)
        if (e.key === 'ArrowRight') move(rtl ? -1 : 1)
      }}>
      <div className={s.top}>
        <bdi>{title}</bdi>
        <button aria-label={t.close} onClick={() => modal.current?.close()}><X/></button>
      </div>
      {active !== null && <>
        <Picture key={active} src={images[active]} alt={label(active)} error={t.missing} eager/>
        <div className={s.pager}>
          {images.length > 1 && <button aria-label={t.previous} onClick={() => move(-1)}><Previous/></button>}
          <span aria-live="polite" dir="ltr">{number(active+1)} / {number(images.length)}</span>
          {images.length > 1 && <button aria-label={t.next} onClick={() => move(1)}><Next/></button>}
        </div>
      </>}
    </dialog>
  </>
}

