import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
export function flight(){
 document.body.classList.add('voyaging')
 const $=s=>document.querySelector(s)
 const craft=$('#explorer'),hero=$('#home'),stars=$('#space canvas'),sky=$('.landscape')
 const pen=stars.getContext('2d')
 let rocks
 if((navigator.deviceMemory||8)>=4)import('./debris.js').then(m=>{
 rocks=m.debris($('#space'));animate()
 }).catch(()=>{})
 const dust=Array.from({length:720},()=>[Math.random()-.5,Math.random()-.5,Math.random()])
 const state={}
 let timeline,w,h,old=0,velocity=0,frame,pointerX=0,pointerY=0
 const clamp=gsap.utils.clamp(0,1)
 function plan(){
 w=innerWidth;h=innerHeight
 stars.width=w;stars.height=h
 const phone=w<851,base=hero.offsetHeight,work=$('#work').offsetTop,services=$('#services').offsetTop,about=$('#about').offsetTop,contact=$('#contact').offsetTop,end=document.documentElement.scrollHeight-h
 const step=(at,x,y,size,angle)=>{
 timeline.to(state,{x,y,size,angle,duration:Math.max(1,at-timeline.duration()),ease:'sine.inOut'})
 }
 timeline?.kill()
 Object.assign(state,{x:50,y:base*(w<731?.42:.39),size:1,angle:0})
 timeline=gsap.timeline({paused:true})
 step(base*.26,phone?46:40,h*.42,1.32,-12)
 step(base*.56,phone?22:17,h*.3,.69,-32)
 step(work-70,16,h*.19,phone?.48:.39,-47)
 step(services-h*.5,phone?82:91,h*.42,phone?.6:.47,17)
 step(services-55,phone?23:13,h*.24,phone?.53:.56,-7)
 step(about-h*.55,phone?35:25,h*.22,.72,12)
 step(about-70,phone?26:24,h*(phone?.18:.52),phone?.82:1.48,-25)
 step(contact-h*.49,phone?65:52,h*.22,.54,24)
 step(end,phone?71:75,h*(phone?.21:.53),phone?.8:1.29,14)
 animate()
 }
 function animate(){
 const y=Math.max(scrollY,0),p=clamp(y/hero.offsetHeight),far=clamp(y/Math.max(document.documentElement.scrollHeight-h,1))
 timeline.time(y)
 rocks?.(far,pointerX,pointerY)
 craft.style.transform='translate3d('+state.x+'vw,'+state.y+'px,0) translate(-50%,-50%) translate('+pointerX*18+'px,'+pointerY*14+'px) rotate('+state.angle+'deg) scale('+state.size+')'
 sky.style.transform='translateY('+(-p*19)+'%) scale('+(1+p*.64)+')'
 sky.style.opacity=1-clamp((p-.08)*1.5)
 $('.title').style.transform='translateY(-50%) scale('+(1+p*.6)+')'
 $('.title').style.opacity=1-clamp(p*2.6)
 $('.console').style.opacity=1-clamp((p-.14)*4)
 $('.console').style.visibility=p>.42?'hidden':'visible'
 $('.nebula').style.transform='scale(1.45) translate('+(-8+far*16)+'%,'+(-10+far*19)+'%)'
 velocity=Math.max(velocity*.73,Math.abs(old-y));old=y
 pen.clearRect(0,0,w,h)
 pen.strokeStyle='#e6faff'
 for(const [u,v,d] of dust){
 const z=1.02-(d+y/h*.24)%1
 const x=u*w/z+pointerX*14/z,b=v*h/z+pointerY*9/z
 if(Math.abs(x)>w*.51||Math.abs(b)>h*.51)continue
 const speed=Math.min(.12,velocity*.0014)*(1-z)
 pen.globalAlpha=.1+.72*(1-z)
 pen.lineWidth=.45+(1-z)*1.35
 pen.beginPath();pen.moveTo(w*.5+x,h*.5+b);pen.lineTo(w*.5+x*(1+speed)+.75,h*.5+b*(1+speed)+.45);pen.stroke()
 }
 cancelAnimationFrame(frame)
 if(velocity>.6)frame=requestAnimationFrame(animate)
 }
 plan()
 ScrollTrigger.create({start:0,end:'max',onRefresh:plan,onUpdate:animate})
 new ResizeObserver(()=>ScrollTrigger.refresh()).observe($('main'))
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;pointerX=e.clientX/w-.5;pointerY=e.clientY/h-.5;cancelAnimationFrame(frame);frame=requestAnimationFrame(animate)})
 gsap.from('h1',{y:22,opacity:0,duration:1.05,ease:'power3.out',clearProps:'opacity,transform'})
 gsap.from('#headline>*',{opacity:0,y:14,duration:.8,stagger:.12,ease:'power3.out',clearProps:'opacity,transform'})
 document.querySelectorAll('.block').forEach(section=>{
 gsap.from(section.children,{scrollTrigger:{trigger:section,start:'top 87%',once:true},y:42,opacity:0,duration:.85,stagger:.07,ease:'power3.out',clearProps:'transform,opacity'})
 })
}
