'use client'
import {useEffect,useRef,useState} from 'react'
import type {Project,Theme} from '@/lib/schema'
import type {Lang} from '@/lib/site'

export type Frame={theme:Theme;reduce:boolean;intro:boolean;run:number;rotate:number;project?:Project;lang:Lang}
export default function Stage(props:Frame & {ids:string[];onChapter:(i:number)=>void}){
 const {ids,onChapter,intro}=props
 const host=useRef<HTMLDivElement>(null),current=useRef<Frame>(props)
 const [chapter,setChapter]=useState('home')
 const key=ids.join('/')
 useEffect(()=>{current.current=props;window.dispatchEvent(new Event('studio-update'))})
 useEffect(()=>{
   const el=host.current!
   const sections=key.split('/').map(id=>document.getElementById(id)!)
   let last=-1,active=true,frame=0,position=0
   const resize=()=>{
     const center=innerHeight*.5
     let next=0
     const midpoints=sections.map(node=>{const r=node.getBoundingClientRect();return r.top+Math.min(r.height,innerHeight)/2})
     for(let i=1;i<midpoints.length;i++){
       const s=(center-midpoints[i-1])/(midpoints[i]-midpoints[i-1])
       next+=Math.min(1,Math.max(0,s))
     }
     position=next
     const index=Math.round(next)
     if(last!==index){last=index;onChapter(index);setChapter(sections[index].id)}
   }
   const move=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(resize)}
   resize()
   window.addEventListener('scroll',move,{passive:true});window.addEventListener('resize',move)
   let dispose:(()=>void)|undefined
   const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection
   if(!connection?.saveData){
     import('./world/engine').then(async({start})=>{
       if(!active)return
       dispose=await start(el,key.split('/'),()=>current.current,()=>position,()=>active)
       if(!active)dispose?.()
     }).catch(()=>el.classList.remove('ready'))
   }
   return ()=>{active=false;dispose?.();cancelAnimationFrame(frame);removeEventListener('scroll',move);removeEventListener('resize',move)}
 },[key,onChapter])
 const fallback=['web','shop','video','ai','automation','business','breakdown'].includes(chapter)?'/assets/'+chapter+'.webp':'/core.webp'
 return <div className="stage" aria-hidden="true"><div ref={host} className="art">
   <div className="reflection"/>
   <img className="fallback" src={fallback} onError={e=>{e.currentTarget.src='/core.webp'}} fetchPriority="high" alt="" width="1280" height="1080"/>
   {intro&&<svg viewBox="0 0 50 44" className="outline-z" fill="none" stroke="#78eaff" strokeWidth=".2"><path pathLength={1} strokeDasharray={1} d="M11 2h38l-2 8-30 23h25l-4 9H0l2-8L32 11H7z M6 16h15L2 30zm38 12H29l19-14z"/></svg>}
 </div></div>
}
