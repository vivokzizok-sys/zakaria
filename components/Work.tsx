'use client'

import { useRef, useState } from 'react'
import { ArrowUpRight, ChevronsLeftRight } from 'lucide-react'
import type { Category, Project } from '@/lib/schema'
import { type Lang, number, words } from './work/copy'
import Gallery from './work/Gallery'
import Wave from './Wave'
import s from './Work.module.css'

function StudioLab({lang}: {lang: Lang}) {
  const t = words[lang]
  const [inspect, setInspect] = useState(false)
  return <>
    <div className={s.labHead}>
      <strong lang="en">Studio Lab</strong>
      <span>{t.lab}</span>
    </div>
    <div className={s.feature}>
      {inspect ? <Product lang={lang}/> :
        <div className={s.grade} dir="ltr">
          <img src="/speed.webp" alt={t.car} loading="lazy"/>
          <img src="/speed.webp" alt="" loading="lazy"/>
          <span aria-hidden="true"><ChevronsLeftRight size={22}/></span>
          <input aria-label={t.grade} type="range" min={0} max={100} defaultValue={42}
            onInput={e => e.currentTarget.parentElement?.style.setProperty('--split', e.currentTarget.value + '%')}/>
        </div>}
      <div className={s.labMenu}>
        {[t.grade, t.inspect].map((label,i) => {
          const active = Number(inspect) === i
          return <div key={label}>
            <button aria-pressed={active} onClick={() => setInspect(i === 1)}>
              <bdi className={s.meta}>{number(i+1)}</bdi>{label}
            </button>
            {active && <p>{inspect ? t.inspectInfo : t.gradeInfo}</p>}
          </div>
        })}
      </div>
    </div>
  </>
}

function Product({lang}: {lang: Lang}) {
  const t = words[lang]
  const product = useRef<HTMLDivElement>(null)
  const controls = [[t.zoom,'--zoom',1,3,0.05,1.45],[t.horizontal,'--x',0,100,1,78],[t.vertical,'--y',0,100,1,62]] as const
  return <div ref={product}>
    <div className={s.product}><img alt={t.headset} src="/sound.webp" loading="lazy"/></div>
    <div className={s.sliders}>{controls.map(([label,css,min,max,step,initial]) =>
      <label key={css}>{label}
        <input type="range" dir="ltr" min={min} max={max} step={step} defaultValue={initial} onInput={e => {
          product.current?.style.setProperty(css, e.currentTarget.value + (css === '--zoom' ? '' : '%'))
        }}/>
      </label>)}
    </div>
  </div>
}

function Published({projects,lang}: {projects: Project[]; lang: Lang}) {
  const t = words[lang]
  const [category, filter] = useState<Category | 'all'>('all')
  const categories = Array.from(new Set(projects.map(p => p.category)))
  const list = category === 'all' ? projects : projects.filter(p => p.category === category)
  const lead = list.find(p => p.featured) || list[0]
  const path = (p: Project) => '/work/' + encodeURIComponent(p.slug)
  return <>
    <div className={s.filter} role="group" aria-label={t.category}>
      {(['all',...categories] as const).map(key => <button key={key} aria-pressed={category === key} onClick={() => filter(key)}>
        {t[key]} <sup>{key === 'all' ? projects.length : projects.filter(p => p.category === key).length}</sup>
      </button>)}
    </div>
    {lead && <article key={lead.id} className={s.feature}>
      {lead.image || lead.gallery.length
        ? <Gallery lang={lang} title={lead.title} alt={lead.alt} cover={lead.image} gallery={lead.gallery} compact/>
        : <a href={path(lead)} className={s.noImage}><span dir="auto">{lead.title}</span></a>}
      <div className={s.intro} aria-live="polite">
        <div>{lead.featured && <strong>{t.featured}</strong>}<span>{t[lead.category]}</span>
          {lead.date && <bdi className={s.meta}>{lead.date}</bdi>}</div>
        <h3><bdi>{lead.title}</bdi></h3>
        {lead.description && <p dir="auto">{lead.description}</p>}
        <a href={path(lead)}>{t.view}<ArrowUpRight size={22}/></a>
      </div>
    </article>}
    {list.length > 1 && <div className={s.index}>
      <h3>{t.index}</h3>
      {list.map((project,i) => <a key={project.id} href={path(project)}>
        <bdi className={s.meta}>{number(i+1)}</bdi><bdi>{project.title}</bdi>
        <span>{t[project.category]}</span><ArrowUpRight/>
      </a>)}
    </div>}
  </>
}

export default function Work({lang,projects}: {lang: Lang; projects: Project[]}) {
  const visible = projects.filter(p => p.published)
  return <section className={s.work} id="work" aria-labelledby="work-heading">
    <div className="work-title"><h2 id="work-heading">{words[lang].title}</h2><Wave id="reel"/></div>
    {visible.length ? <Published lang={lang} projects={visible}/> : <StudioLab lang={lang}/>}
  </section>
}

