'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowUpLeft,ArrowUpRight,ArrowLeft,ArrowRight,ArrowUp,ChevronDown,Globe,Menu,X,Sun,Moon,Orbit,RotateCcw,Play,Pause,ChevronsDown,Box,Check,MoveHorizontal} from 'lucide-react'
import {motion,MotionConfig} from 'motion/react'
import type {Settings,Project,Service,Theme} from '@/lib/schema'
import type {Lang} from '@/lib/site'
import {say,chapters,processCopy} from './copy'
import Stage from './Stage'
import Atlas from './Globe'
import './studio.css'
import './live.css'

interface Props{lang:Lang;settings:Settings;services:Service[];projects:Project[];work:ReactNode;brief:ReactNode}
const pad=(i:number)=>String(i).padStart(2,'0')
const themes=['midnight','arctic','aurora'] as const
function save(key:string,value:string){document.cookie=key+'='+value+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}
export default function Studio({lang,settings,services,projects,work,brief}:Props){
 const t=(...v:[string,string,string])=>say(lang,...v)
 const rtl=lang==='ar'
 const Arrow=rtl?ArrowUpLeft:ArrowUpRight
 const [panel,setPanel]=useState(''),[active,setActive]=useState('home'),[step,setStep]=useState(0)
 const [theme,setTheme]=useState<Theme>(settings.theme),[reduce,setReduce]=useState(false),[intro,setIntro]=useState(false)
 const [manualReduction,setManualReduction]=useState(false)
 const [project,setProject]=useState(0),[rotate,setRotate]=useState(0),[run,setRun]=useState(-1)
 const head=useRef<HTMLElement>(null)
 const ids=['home','breakdown',...services.map(i=>i.id),'assembly']
 const labels=[t('الرئيسية','Home','Accueil'),t('الخدمات','Services','Services'),t('الأعمال','Work','Projets'),t('عنّي','About','À propos'),t('تواصل معي','Contact','Contact')]
 const menu=['home','breakdown','work','about','contact']
 const names=[t('رسالة العميل','Client message','Message client'),t('فهم الطلب','Understand request','Lire la demande'),t('معالجة البيانات','Process data','Traiter les données'),t('تسجيل الطلب','Save order','Enregistrer'),t('إشعار المالك','Notify owner','Notifier'),t('إرسال الرد','Send reply','Répondre')]
 const show=projects.filter(p=>p.category==='web'||p.category==='3d')
 useEffect(()=>{
   const html=document.documentElement
   const mq=matchMedia('(prefers-reduced-motion: reduce)')
   const sync=()=>setReduce(mq.matches||html.dataset.motion==='reduce')
   sync();setManualReduction(html.dataset.motion==='reduce');setTheme(html.dataset.theme as Theme)
   let handle=0
   try{
     if(!sessionStorage.zIntro&&!mq.matches&&html.dataset.motion!=='reduce'&&!location.hash){
       sessionStorage.zIntro='1';setIntro(true);handle=window.setTimeout(()=>setIntro(false),1700)
     }
   }catch{}
   mq.addEventListener('change',sync)
   const chapters=Array.from(document.querySelectorAll<HTMLElement>('#main section:not(.hero)'))
   let raf=0
   const update=()=>{
     const height=innerHeight, end=Math.max(1,html.scrollHeight-height)
     const bounds=chapters.map(node=>node.getBoundingClientRect())
     let mark='home'
     bounds.forEach(({top,bottom,height:h},i)=>{
       const node=chapters[i]
       if(top<=height*.45&&menu.includes(node.id))mark=node.id
       const visible=bottom>0&&top<height
       node.classList.toggle('in-view',visible)
       if(!visible)return
       const progress=(height-top)/(height+h)
       node.style.setProperty('--travel',progress.toFixed(4))
       const read=(height*.52-top)/h
       node.style.setProperty('--cursor',String(Math.max(.04,Math.min(.96,read))))
     })
     setActive(scrollY>=end-2?'contact':mark)
     head.current?.classList.toggle('moved',scrollY>24)
     html.style.setProperty('--read',String(scrollY/end))
   }
   const move=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update)}
   const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){setPanel('');setIntro(false)}}
   const close=(e:PointerEvent)=>{if(!head.current?.contains(e.target as Node))setPanel('')}
   const observer=new ResizeObserver(move)
   observer.observe(document.body)
   update();window.addEventListener('scroll',move,{passive:true});window.addEventListener('resize',move)
   document.addEventListener('keydown',esc);document.addEventListener('pointerdown',close)
   return ()=>{observer.disconnect();window.removeEventListener('resize',move);window.clearTimeout(handle);cancelAnimationFrame(raf);mq.removeEventListener('change',sync);window.removeEventListener('scroll',move);document.removeEventListener('keydown',esc);document.removeEventListener('pointerdown',close)}
 },[])
 useEffect(()=>{
   if(run<0||run>=5)return
   const timer=setTimeout(()=>setRun(run+1),850);return()=>clearTimeout(timer)
 },[run])
 const switchTheme=(value:Theme)=>{
   const flip=()=>{document.documentElement.dataset.theme=value;setTheme(value);save('theme',value);setPanel('')}
   if(!reduce&&document.startViewTransition)document.startViewTransition(flip)
   else flip()
 }
 const toggle=(key:string)=>setPanel(panel===key?'':key)
 const actions={work:t('استكشف أعمالي','Explore work','Mes projets'),start:t('ابدأ مشروعك','Start a project','Votre projet')}
 const title=rtl&&settings.headline?settings.headline.split('\n'):rtl?['أبني المواقع','أصنع المشاهد','وأؤتمت الأعمال']:lang==='fr'?['Je crée des sites','Je monte vos films','J’automatise']:['I build websites','I cut films','I automate work']
 function serviceTitle(s:Service){
   return (lang!=='ar'&&chapters[s.id]?t(...chapters[s.id].title):s.title)
 }
 const logo=settings.name==='ZAKARIA STUDIO'?<>ZAKARIA<small>STUDIO</small></>:settings.name
 const motionLabel=manualReduction?t('حسب إعداد الجهاز','Use device setting','Selon l’appareil'):t('تخفيف الحركة','Reduce motion','Réduire les animations')
 function toggleMotion(){
   const value=manualReduction?'full':'reduce'
   document.documentElement.dataset.motion=value
   save('motion',value)
   setManualReduction(value==='reduce')
   setReduce(value==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches)
   setPanel('')
 }
 return <MotionConfig reducedMotion={reduce?'always':'user'}>
  <a className="skip" href="#main">{t('تخطّ إلى المحتوى','Skip to content','Aller au contenu')}</a>
  <header ref={head} className="top">
   <div className="top-in">
    <a className="wordmark" href="#home" onClick={()=>setPanel('')}><img src="/z.svg" alt="" width="45" height="40"/><span dir="ltr">{logo}</span></a>
    <nav className={panel==='nav'?'visible':''} aria-label={labels[0]}>
      {menu.map((id,i)=><a key={id} href={'#'+id} onClick={()=>setPanel('')} aria-current={active===id?'location':undefined}>{labels[i]}{active===id&&<motion.i layoutId="location" transition={{duration:.23}}/>}</a>)}
    </nav>
    <div className="tools">
     <div className="select-box">
      <button className="icon" aria-label={t('المظهر','Appearance','Apparence')} aria-expanded={panel==='theme'} onClick={()=>toggle('theme')}>{theme==='arctic'?<Sun/>:theme==='midnight'?<Moon/>:<Orbit/>}</button>
      {panel==='theme'&&<div className="popover">{themes.map((v,i)=><button key={v} dir="ltr" aria-pressed={theme===v} onClick={()=>switchTheme(v)}>{[<Moon key="m"/>,<Sun key="a"/>,<Orbit key="u"/>][i]}{v[0].toUpperCase()+v.slice(1)}{theme===v&&<Check/>}</button>)}<button aria-pressed={manualReduction} onClick={toggleMotion}>{manualReduction?<Play/>:<Pause/>}{motionLabel}</button></div>}
     </div>
     <div className="select-box">
      <button className="language" dir="ltr" aria-label={t('اللغة','Language','Langue')+' '+lang.toUpperCase()} aria-expanded={panel==='lang'} onClick={()=>toggle('lang')}><Globe/>{lang.toUpperCase()}<ChevronDown/></button>
      {panel==='lang'&&<div className="popover">{['ar','en','fr'].map((l,i)=><button key={l} lang={l} onClick={()=>{if(lang!==l){save('lang',l);location.reload()}else setPanel('')}}>{['العربية','English','Français'][i]}{lang===l&&<Check/>}</button>)}</div>}
     </div>
     <a className="reach" href="#contact">{t('لنتحدث','Let’s talk','Discutons')} <Arrow/></a>
     <button className="icon burger" aria-expanded={panel==='nav'} aria-label={t('القائمة','Menu','Menu')} onClick={()=>toggle('nav')}>{panel==='nav'?<X/>:<Menu/>}</button>
    </div>
   </div>
   <span className="read"/>
  </header>
  <main id="main">
   <div className="journey">
    <Stage {...{theme,reduce,ids,intro,rotate,run,lang}} onChapter={setStep} project={show[project]}/>
    <section id="home" className="chapter hero">
     <div className="copy">
      <div className="byline"><i/>{t('زكرياء','Zakaria','Zakaria')}<span>/</span><b dir="ltr">ZAKARIA STUDIO</b></div>
      <h1>{title.map((line,i)=><span key={i}>{line}{!settings.headline||!rtl?<em>.</em>:null}</span>)}</h1>
      <p>{(rtl&&settings.description)||t('أحوّل فكرتك إلى موقع أو متجر أو نظام ذكي، وأقدّم محتواك بمونتاج يلفت الانتباه.','From websites and online shops to AI systems and video editing, I turn your idea into something people can use and see.','Sites, boutiques, systèmes intelligents et montage vidéo. Je donne forme à votre idée, de l’interface au dernier plan.')}</p>
      <div className="actions"><motion.a whileTap={{scale:.97}} className="action" href="#work">{actions.work}<Arrow/></motion.a><a className="action outline" href="#contact">{actions.start}</a></div>
     </div>
     {intro&&<button className="skip-intro" onClick={()=>setIntro(false)}>{t('تخطي','Skip','Passer')}</button>}
    </section>
    <section id="breakdown" className="chapter">
     <div className="copy chapter-copy">
      <div className="eyebrow" dir="ltr">02 / {labels[1]}</div>
      <h2>{t('ما الذي نبنيه معًا؟','What can we build?','Que créer ensemble ?')}</h2>
      <div className="index">{services.map((s,i)=><a key={s.id} href={'#'+s.id}><small>{pad(i+1)}</small>{serviceTitle(s)}<Arrow/></a>)}</div>
     </div>
    </section>
    {services.map((s,i)=><section key={s.id} id={s.id} className="chapter">
     <div className="copy chapter-copy">
      <div className="eyebrow" dir="ltr">{pad(i+3)} / {chapters[s.id]?.name||'Studio'}</div>
      <h2>{serviceTitle(s)}</h2>
      <p>{s.description||(chapters[s.id]?t(...chapters[s.id].body):'')}</p>
      {s.id==='automation'&&<div className="workflow">
        <div aria-live="polite">{names.map((n,i)=><span aria-current={run===i?'step':undefined} className={i<=run?'done':''} key={n}>{pad(i+1)} {n}</span>)}</div>
        <button onClick={()=>setRun(0)}>{run<0?<Play/>:<RotateCcw/>}{run<0?t('تشغيل المحاكاة','Run simulation','Simuler'):t('إعادة المحاكاة','Restart simulation','Rejouer')}</button>
      </div>}
      {s.id==='shop'&&<label className="rotate"><MoveHorizontal/>{t('تدوير المنتج','Rotate','Tourner')}<input dir="ltr" value={rotate} min="-165" max="165" type="range" onChange={e=>setRotate(+e.target.value)}/></label>}
      {s.id==='web'&&show.length>0&&<div className="switcher">{show.length>1&&<button aria-label={t('التالي','Next','Suivant')} onClick={()=>setProject((project+1)%show.length)}><ArrowLeft/></button>}<a href={'/work/'+show[project].slug}>{show[project].title} <Arrow/></a></div>}
      {(['shop','business','video'].includes(s.id)||s.id==='web'&&!show.length)&&<small className="demo">{t('عرض توضيحي','Studio demo','Démonstration')}</small>}
      <a className="text-action" href="#contact" onClick={()=>window.dispatchEvent(new CustomEvent('brief',{detail:s.id}))}>{actions.start}<Arrow/></a>
     </div>
    </section>)}
    <section id="assembly" className="chapter">
     <div className="copy chapter-copy">
      <div className="eyebrow" dir="ltr">ZAKARIA / STUDIO</div>
      <h2>{t(...chapters.assembly.title)}</h2><p>{t(...chapters.assembly.body)}</p>
      <div className="actions"><a className="action" href="#contact">{actions.start}<Arrow/></a><a className="text-action" href="#work">{actions.work}</a></div>
     </div>
    </section>
    <div className="transport" dir="ltr">
     <div className="sequence"><a href={'#'+ids[step===0?ids.length-1:step-1]} aria-label={t('المشهد السابق','Previous scene','Scène précédente')}><ArrowLeft/></a><a href={step===ids.length-1?'#work':'#'+ids[step+1]} aria-label={t('المشهد التالي','Next scene','Scène suivante')}><ArrowRight/></a>
      <strong>{pad(step+1)}</strong><span className="meter"><i style={{width:(step+1)*100/ids.length+'%'}}/></span><span>{pad(ids.length)}</span></div>
     <a className="scroll" href={step===ids.length-1?'#work':'#'+ids[step+1]}><ChevronsDown/>{t('مرّر للاستكشاف','Scroll to explore','Défiler')}</a>
     <span className="scene-name"><Box/>{chapters[ids[step]]?.name||'Studio'}</span>
    </div>
   </div>
   {work}
   <section id="about" className="about-section">
    <div className="bio"><span className="eyebrow" dir="ltr">ZAKARIA / ALGERIA</span>
     <h2>{t('من يقف خلف التجربة؟','Who’s behind the work?','Qui signe ces projets ?')}</h2>
     <p>{t('أنا زكرياء، مطوّر ومصمّم تجارب رقمية من الجزائر. أعمل معك من رسم أول شاشة إلى نشر الموقع، وأجمع بين البرمجة والمونتاج والأتمتة حسب ما يحتاجه مشروعك.','I’m Zakaria, a developer and digital designer in Algeria. I work with you from the first sketch to launch, bringing code, film and automation together where they help.','Je suis Zakaria, développeur et designer en Algérie. Du premier croquis à la mise en ligne, je réunis développement, montage et automatisation selon vos besoins.')}</p></div>
    <Atlas {...{theme,reduce}}/>
    <div className="process">{processCopy.map(([a,b],i)=><details key={i} name="process" open={i===0}><summary><small>{pad(i+1)}</small>{t(...a)}<ChevronDown/></summary><p>{t(...b)}</p></details>)}</div>
   </section>
   {brief}
  </main>
  <footer className="bottom"><a className="wordmark" href="#home"><img width="42" height="38" src="/z.svg" alt=""/><span dir="ltr">{logo}</span></a>
  <div>{!settings.available&&<span>{t('الحجوزات مغلقة مؤقتًا','Bookings temporarily closed','Réservations suspendues')}</span>}{settings.contact&&<a href={settings.contact} rel="noopener noreferrer">{labels[4]}</a>}{(['instagram','facebook','github','linkedin'] as const).map(k=>settings[k]&&<a href={settings[k]} key={k} rel="noopener noreferrer">{k}</a>)}</div>
  <a href="#home" className="back">{t('إلى الأعلى','Back to top','Retour en haut')}<ArrowUp/></a></footer>
 </MotionConfig>
}
