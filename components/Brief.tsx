'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowLeft, Check, Copy, ArrowUpRight } from 'lucide-react'
import Wave from './Wave'
import type { Settings } from '@/lib/schema'
import { type Lang, number } from './work/copy'
import { type Choice, brief, choices } from './work/brief-copy'
import s from './Brief.module.css'

const empty = {budget:'',name:'',contact:'',details:'',website:''}

export default function Brief({lang,settings,configured}: {lang:Lang; settings:Settings; configured:boolean}) {
  const t = brief[lang]
  const section = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [step,setStep] = useState(0)
  const [type,selectType] = useState<Choice>()
  const [features,selectFeatures] = useState<number[]>([])
  const [time,setTime] = useState<number>()
  const [form,change] = useState(empty)
  const [status,setStatus] = useState<'sending' | 'saved' | 'wait' | 'invalid' | 'error' | 'offline' | ''>('')
  const [feedback,setFeedback] = useState<'manual' | 'copied' | ''>('')
  const sending = status === 'sending'
  const review = step === 5
  const saved = status === 'saved'
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft
  const Forward = lang === 'ar' ? ArrowLeft : ArrowRight
  const service = type ? t.choices[choices.indexOf(type)] : ''
  const items = type ? features.map(i => t.features[type][i]) : []
  const timeline = time !== undefined ? t.times[time] : ''
  const values = [service,items.join(lang === 'ar' ? '، ' : ', '),form.budget,timeline,form.details,form.name,form.contact]
  const summary = [t.summary,...values.map((value,i) => value.trim() && (t.labels[i] + ' · ' + value.trim()))].filter(Boolean).join('\n')
  const body = review ? encodeURIComponent(summary.replace(/[\uD800-\uDFFF]/gu, '\uFFFD')) : ''
  const canContinue = !(step === 0 && !type || step === 3 && time === undefined)
  const whatsapp = settings.whatsapp.replace(/^\+/,'')
  const waLabel = whatsapp
    ? {ar:'راسلني على واتساب',en:'Chat on WhatsApp',fr:'Écrire sur WhatsApp'}[lang]
    : {ar:'مشاركة عبر واتساب',en:'Share via WhatsApp',fr:'Partager sur WhatsApp'}[lang]
  const waIcon = <img src="/assets/whatsapp.svg" width="26" height="26" alt=""/>
  const updating = useRef(false)
  function jump(page:number) {
    updating.current = true
    setStep(page)
    setFeedback('')
    setStatus('')
  }
  useEffect(() => {
    if (!updating.current) return
    updating.current = false
    heading.current?.focus({preventScroll:true})
    const top = heading.current?.getBoundingClientRect().top
    if (top !== undefined && (top < 100 || top > innerHeight * .42))
      heading.current?.scrollIntoView({block:'start'})
  },[step])
  useEffect(() => {
    function open(category:string | null) {
      const key = category === '3d' ? 'custom' : choices.find(c => c === category)
      if (!key) return
      selectType(key)
      selectFeatures(category === '3d' ? [3] : [])
      setStep(0)
      setStatus('')
      setFeedback('')
      section.current?.scrollIntoView({block:'start'})
    }
    open(new URLSearchParams(location.search).get('brief'))
    function choose(event:Event) { open((event as CustomEvent<string>).detail) }
    window.addEventListener('brief',choose)
    return () => window.removeEventListener('brief',choose)
  },[])
  function advance(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!canContinue || review) return
    if (step === 4 && (form.name.trim().length < 2 || form.contact.trim().length < 3 || form.details.trim().length < 5))
      return setStatus('invalid')
    jump(step+1)
  }
  async function submit() {
    if (!configured || !review || sending || saved) return
    setStatus('sending')
    try {
      const res = await fetch('/api/contact',{
        method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},
        body:JSON.stringify({...form,type:service,features:items,timeline}),
        signal:AbortSignal.timeout(20000),
      })
      const response = await res.json()
      setStatus(res.ok && response.ok === true ? 'saved' :
        res.status === 429 ? 'wait' : res.status === 400 ? 'invalid' : res.status === 503 ? 'offline' : 'error')
    } catch { setStatus('error') }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(summary); setFeedback('copied') }
    catch { setFeedback('manual') }
  }
  function reset() {
    change(empty)
    setTime(undefined)
    selectType(undefined)
    selectFeatures([])
    jump(0)
  }
  function option(key:string,label:string,selected:boolean,onChange:()=>void,check=false) {
    return <label key={label} className={s.option}>
      <input type={check ? 'checkbox' : 'radio'} name={key} value={label} checked={selected} onChange={onChange}/>
      <span>{label}</span>{selected && <Check size={17}/>}
    </label>
  }
  function field(key:'budget'|'name'|'contact'|'details',label:string,min:number,max:number,placeholder='') {
    const props = {name:key, value:form[key], minLength:min, maxLength:max, required:min>0, placeholder,
      onChange:(e:FormEvent<HTMLInputElement | HTMLTextAreaElement>) => change({...form,[key]:e.currentTarget.value})}
    return <label className={s.field}>{label}
      {key === 'details' ? <textarea dir="auto" rows={4} {...props}/> :
        <input dir="auto" autoComplete={key === 'name' ? 'name' : 'off'} {...props}/>}
    </label>
  }
  return <section className={s.brief} id="contact" aria-labelledby="brief-title" ref={section}>
    <Wave id="signal"/>
    <div className={s.lead}>
      <h2 id="brief-title">{t.title}</h2>
      <a className={s.whatsapp} href={whatsapp ? 'https://wa.me/'+whatsapp : 'https://wa.me/?text='+encodeURIComponent(settings.name)}
        onClick={e=>{if(!whatsapp)e.currentTarget.href='https://wa.me/?text='+encodeURIComponent(settings.name+' '+location.origin+'/#contact')}}
        target="_blank" rel="noopener noreferrer">{waIcon}{waLabel}<ArrowUpRight size={18}/></a>
      <div className={s.track} aria-hidden>
        <span dir="ltr">{number(Math.min(step+1,5))} / 05</span>
        {t.steps.map((label,i) => <i key={label} data-active={i<=step}/>)}
      </div>
    </div>
    <form onSubmit={advance} aria-labelledby="brief-step">
      <h3 tabIndex={-1} ref={heading} id="brief-step">{review ? t.summary : t.steps[step]}</h3>
      <input type="text" name="website" className={s.trap} tabIndex={-1} autoComplete="off" aria-hidden
        value={form.website} onChange={e => change({...form,website:e.currentTarget.value})}/>
      <div key={step} className={s.body}>
        {step === 0 && <div className={s.options}>
          {choices.map((c,i) => option('type',t.choices[i],c === type,() => {selectType(c); selectFeatures([])}))}
        </div>}
        {step === 1 && type && <>
          <p>{service} · {t.multiple}</p>
          <div className={s.options}>
            {t.features[type].map((label,i) => option('features',label,features.includes(i),() =>
              selectFeatures(prev => prev.includes(i) ? prev.filter(n => n !== i) : [...prev,i]),true))}
          </div>
        </>}
        {step === 2 && field('budget',t.amount,0,100,t.example)}
        {step === 3 && <div className={s.options}>
          {t.times.map((label,i) => option('timeline',label,time === i,() => setTime(i)))}
        </div>}
        {step === 4 && <>
          {field('details',t.details,5,4000,t.hint)}
          {field('name',t.name,2,100)}
          {field('contact',t.contact,3,200)}
        </>}
        {review && <>
          <dl>{values.map((value,i) => value.trim() && <div key={i}><dt>{t.labels[i]}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
          {!configured && <p>{t.offline}</p>}
          <div className={s.share}>
            <a href={'https://wa.me/' + whatsapp + '?text=' + body} target="_blank" rel="noopener noreferrer">{waIcon}{whatsapp?t.wa:waLabel}</a>
            {settings.email && <a href={'mailto:' + settings.email + '?subject=' + encodeURIComponent(t.summary) + '&body=' + body}>{t.mail}</a>}
            <button type="button" onClick={copy}><Copy size={16}/>{t.copy}</button>
          </div>
        </>}
      </div>
      <div role="status" className={s.message}>
        {feedback && <p>{t[feedback]}</p>}
        {status && !sending && <p>{t[status]}</p>}
      </div>
      <div className={s.actions}>
        {step > 0 && !saved && <button type="button" disabled={sending} onClick={() => jump(step-1)}>
          <Back size={18}/>{review ? t.edit : t.prev}
        </button>}
        {review ? <>
          {configured && !saved && <button className={s.primary} type="button" disabled={sending} onClick={submit}>{sending ? t.sending : t.send}<Forward size={18}/></button>}
          {saved && <button className={s.primary} type="button" onClick={reset}>{t.reset}</button>}
        </> : <button className={s.primary} type="submit" disabled={!canContinue}>{step === 4 ? t.review : t.next}<Forward size={18}/></button>}
      </div>
    </form>
  </section>
}

