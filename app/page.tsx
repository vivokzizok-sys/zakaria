import { headers } from 'next/headers'
import type {Metadata} from 'next'
import {language,origin} from '@/lib/site'
import {getPublicData} from '@/lib/server/data'
import Studio from '@/components/Studio'
import Work from '@/components/Work'
import Brief from '@/components/Brief'

export async function generateMetadata():Promise<Metadata>{
 const [{settings},lang]=await Promise.all([getPublicData(),language()])
 const title=settings.seoTitle||settings.name+' — '+{ar:'هندسة التجارب الرقمية',en:'Engineering Digital Experiences',fr:'Ingénierie des expériences numériques'}[lang]
 const description=settings.seoDescription||{ar:'زكرياء، مطوّر من الجزائر. أصمّم مواقع ومتاجر وتطبيقات ويب، وأنتج فيديوهات وأربط أعمالك بأنظمة الذكاء الاصطناعي والأتمتة.',en:'Websites, online shops, video production, AI and business automation by Zakaria in Algeria.',fr:'Sites, boutiques, vidéo, IA et automatisation par Zakaria en Algérie.'}[lang]
 const images=[{url:new URL(settings.socialImage||'/social.jpg',origin()).href,alt:title,...(!settings.socialImage?{width:1200,height:630}:{})}]
 return { title,description,alternates:{canonical:origin()},openGraph:{title,description,images,type:'website',url:origin(),siteName:settings.name,locale:{ar:'ar_DZ',en:'en_US',fr:'fr_FR'}[lang]},twitter:{card:'summary_large_image',title,description,images} }
}

export default async function Page(){
 const [{settings,services,projects,configured},lang,h]=await Promise.all([getPublicData(),language(),headers()])
 const ld={'@context':'https://schema.org','@graph':[
  {'@type':'Person','@id':origin()+'/#zakaria',name:'Zakaria',alternateName:'زكرياء',jobTitle:'Creative Developer',url:origin(),homeLocation:{'@type':'Country',name:'Algeria'}},
  {'@type':'ProfessionalService',name:settings.name,url:origin(),image:origin()+'/social.jpg',founder:{'@id':origin()+'/#zakaria'},address:{'@type':'PostalAddress',addressCountry:'DZ'},sameAs:[settings.instagram,settings.facebook,settings.github,settings.linkedin].filter(Boolean)}
 ]}
 return <>
 <script type="application/ld+json" nonce={h.get('x-nonce')||''} dangerouslySetInnerHTML={{__html:JSON.stringify(ld).replaceAll('<','\\u003c')}}/>
 <Studio {...{settings,services,projects,lang}} work={<Work {...{projects,lang}}/>} brief={<Brief {...{settings,configured,lang}}/>}/>
 </>
}
