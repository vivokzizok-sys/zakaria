import { cache } from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react'
import { getPublicData } from '@/lib/server/data'
import { language, origin } from '@/lib/site'
import Gallery from '@/components/work/Gallery'
import Player from '@/components/work/Player'
import { words } from '@/components/work/copy'
import s from './project.module.css'

type Props = {params: Promise<{slug:string}>}
const path = (slug:string) => '/work/' + encodeURIComponent(slug)

const load = cache(async (slug:string) => {
  const [{projects,settings},lang] = await Promise.all([getPublicData(),language()])
  const published = projects.filter(p => p.published)
  const index = published.findIndex(p => p.slug === slug)
  if (index < 0) notFound()
  return {project:published[index],next:published.length > 1 ? published[(index+1)%published.length] : null, settings,lang}
})

export async function generateMetadata({params}:Props): Promise<Metadata> {
  const {project:p,settings,lang} = await load((await params).slug)
  const url = origin() + path(p.slug)
  const title = p.seoTitle || p.title + ' | ' + settings.name
  const description = p.seoDescription || p.description || p.fullDescription.slice(0,200) || [p.title, words[lang][p.category]].join(' · ')
  const image = p.socialImage || p.image || p.gallery[0] || settings.socialImage
  const images = [{
    url: new URL(image || '/social.jpg', origin()).href,
    alt: image ? p.alt || p.title : settings.name,
    ...(!image ? {width:1200,height:630} : {}),
  }]
  return {
    title:{absolute:title}, description, alternates:{canonical:url},
    openGraph:{title,description,type:'article',url,siteName:settings.name,images},
    twitter:{card:'summary_large_image',title,description,images},
  }
}

export default async function ProjectPage({params}:Props) {
  const {project:p,settings,next,lang} = await load((await params).slug)
  const t = words[lang]
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft
  const gallery = {lang, title:p.title, alt:p.alt, cover:p.image, gallery:p.gallery}
  const sections = ['challenge','solution','implementation','result'] as const
  return <main id="main" className={s.project}>
    <nav className={s.nav} aria-label={settings.name}>
      <a href="/"><img width={32} height={29} src="/z.svg" alt=""/><bdi>{settings.name}</bdi></a>
      <a href="/#work"><Back size={18}/>{t.back}</a>
    </nav>
    <article>
      <div className={s.head}>
        <div>
          <div className={s.info}>{t[p.category]} <bdi>{p.date}</bdi></div>
          <h1><bdi>{p.title}</bdi></h1>
        </div>
        {p.description && <p><bdi>{p.description}</bdi></p>}
      </div>
      {p.video ? <Player lang={lang} title={p.title} poster={p.image} src={p.video}/> : <Gallery {...gallery}/>}
      <div className={s.details}>
        <aside>
          {p.technologies.length > 0 && <><h2>{t.stack}</h2><p>{p.technologies.join(' / ')}</p></>}
          {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer">{t.visit}<ArrowUpRight size={19}/></a>}
          {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={19}/></a>}
        </aside>
        <div>
          {p.fullDescription && <p><bdi>{p.fullDescription}</bdi></p>}
          {sections.map(key => p[key] && <section key={key}><h2>{t[key]}</h2><p><bdi>{p[key]}</bdi></p></section>)}
        </div>
      </div>
      {p.gallery.length > (p.video || p.image ? 0 : 1) && <section>
        <h2>{t.gallery}</h2>
        <Gallery {...gallery} cover={p.video ? p.image : ''} alt={p.video ? p.alt : ''} thumbnails/>
      </section>}
    </article>
    <div className={s.end}>
      <a href={'/?brief=' + p.category + '#contact'}>{t.build}<ArrowUpRight/></a>
      {next && <a href={path(next.slug)}><span>{t.nextProject}</span><bdi>{next.title}</bdi><ArrowUpRight/></a>}
    </div>
  </main>
}

