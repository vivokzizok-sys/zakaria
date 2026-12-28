import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {astronaut} from './pilot.js'
import './voyage.css'
gsap.registerPlugin(ScrollTrigger)
export function launch(){
 const $=s=>document.querySelector(s)
 const space=document.createElement('div')
 space.className='universe'
 space.setAttribute('aria-hidden','true')
 space.innerHTML='<div class="galaxy"></div><div class="planet"></div><canvas class="trails"></canvas><div class="pilot"><canvas></canvas></div>'
 const pilot=space.querySelector('.pilot'),galaxy=space.querySelector('.galaxy'),planet=space.querySelector('.planet')
 let render
 try{render=astronaut(pilot.firstChild)}catch{return}
 document.body.prepend(space)
 document.body.classList.add('flying')
 const stars=$('.trails'),ctx=stars.getContext('2d')
 const points=Array.from({length:660},()=>[Math.random()-.5,Math.random()-.5,Math.random()])
 const home=$('#home'),services=$('#services'),work=$('#work'),about=$('#about'),contact=$('#contact')
 const state={},clamp=gsap.utils.clamp(0,1)
 let route,mobile,max,last=0,speed=0,raf,previous=-1
 function layout(){
 mobile=innerWidth<850
 const w=innerWidth,h=innerHeight
 stars.width=w;stars.height=h
 max=document.documentElement.scrollHeight-h
 const start=services.offsetTop,end=start+services.offsetHeight-h*.85
 const a=about.offsetTop,b=contact.offsetTop
 route?.kill()
 route=gsap.timeline({paused:true,defaults:{ease:'sine.inOut'}})
 let cursor=0
 function stop(y,x,top,size,yaw,roll,pitch,phase,opacity=1){
 const values={x,top,size,yaw,roll,pitch,phase,opacity}
 if(!y)Object.assign(state,values)
 else route.to(state,{...values,duration:Math.max(.1,y-cursor)},cursor)
 cursor=y
 }
 const corner=mobile?19:16
 stop(0,27,83,1.9,.72,-.28,-.1,0,0)
 stop(h*.18,mobile?43:26,mobile?65:76,1.73,.72,-.27,-.05,.35,0)
 stop(h*.26,mobile?48:30,65,1.32,.64,-.39,.04,.78)
 stop(h*.41,mobile?49:34,48,.87,.46,-.53,.13,1.45)
 stop(h*.74,mobile?54:26,36,.5,-.5,.48,.26,2.7)
 for(let i=0;i<5;i++){
 stop(start+(end-start)*i/4,mobile?corner:corner+Math.sin(i*2)*2,mobile?17:51+6*Math.sin(i*1.7),mobile?.23:.49+.06*Math.cos(i*2),[.73,1.44,3.2,5.44,6.96][i],[-.38,-.93,-.24,.54,-.25][i],.13*Math.cos(i*2),3.8+i*1.55)
 }
 stop(end+h*.38,mobile?24:15,30,mobile?.25:.32,7.6,-.73,-.08,11.4)
 stop(work.offsetTop-60,mobile?19:16,mobile?18:48,mobile?.24:.48,6.94,-.27,.1,12.5)
 stop(a-h*.44,mobile?16:22,25,mobile?.24:.42,6.2,.56,.24,14)
 stop(a-70,mobile?21:23,mobile?22:53,mobile?.32:.7,6.92,-.32,-.07,15.6)
 stop(b-h*.56,50,37,mobile?.28:.32,8.8,-1.1,.22,17)
 stop(Math.max(b-h*.56+1,max),mobile?20:76,mobile?20:59,mobile?.25:.52,11.84,.3,.04,19)
 previous=-1
 update()
 }
 function streaks(){
 const w=stars.width,h=stars.height
 ctx.clearRect(0,0,w,h);ctx.strokeStyle='#b4deff'
 for(const [u,v,d] of points){
 const z=1.05-((d+scrollY/h*.16)%1),x=u*w/z,y=v*h/z
 if(Math.abs(x)>w*.52||Math.abs(y)>h*.52)continue
 const length=.002+Math.min(.16,speed*.002)*(1.1-z)
 ctx.globalAlpha=.15+.66*(1-z)
 ctx.lineWidth=.5+1.45*(1-z)
 ctx.beginPath();ctx.moveTo(w*.5+x,h*.5+y);ctx.lineTo(w*.5+x*(1+length)+.45,h*.5+y*(1+length));ctx.stroke()
 }
 }
 function update(){
 const y=Math.max(0,scrollY),p=clamp(y/max),h=innerHeight
 route.time(y)
 speed=Math.max(speed*.75,Math.abs(y-last));last=y
 const diameter=Math.min(innerWidth*(mobile?1.6:1.12),h)*state.size
 pilot.style.transform='translate3d('+state.x+'vw,'+state.top+'vh,0) translate(-50%,-50%) scale('+diameter/600+')'
 pilot.style.opacity=state.opacity
 if(state.opacity>0&&Math.abs(previous-state.phase)>.002){render(state);previous=state.phase}
 galaxy.style.transform='translate3d('+(-11*p)+'%,'+(-15*p)+'%,0) rotate('+(p*14)+'deg) scale('+(1+p*.44)+')'
 planet.style.transform='translate3d('+(108-145*p)+'vw,'+(80-118*p)+'vh,0) scale('+(.4+p*1.55)+')'
 const t=clamp(y/(h*.235))
 home.style.setProperty('--departure',1-t**5)
 home.style.setProperty('--flash',Math.max(0,1-Math.abs(y/h-.222)*15)**2)
 $('.cosmos').style.transform='translateY('+(y*.8)+'px) scale('+(1+t*.19)+')'
 streaks()
 cancelAnimationFrame(raf)
 if(speed>.45)raf=requestAnimationFrame(update)
 }
 layout()
 ScrollTrigger.create({start:0,end:'max',onUpdate:update,onRefresh:layout})
 const resize=new ResizeObserver(()=>ScrollTrigger.refresh())
 resize.observe(document.querySelector('main'))
 window.addEventListener('load',()=>ScrollTrigger.refresh())
}
