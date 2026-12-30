'use client'
import {useEffect,useRef} from 'react'
import type {Theme} from '@/lib/schema'

// Orthographic projection. Only repaint on scroll, resize or palette change.
export default function Globe({theme, reduce}:{theme:Theme; reduce:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const el=canvas.current!
    const ctx=el.getContext('2d')
    if(!ctx)return
    const rad=Math.PI/180, tilt=14*rad
    const data:number[]=[]
    const abort=new AbortController()
    let frame=0, visible=false, loading=false
    const draw=()=>{
      frame=0
      if(!visible || !data.length)return
      const rect=el.getBoundingClientRect()
      const size=Math.round(rect.width*Math.min(devicePixelRatio,1.8))
      if(!size)return
      if(el.width!==size)el.width=el.height=size
      ctx.setTransform(size/600,0,0,size/600,size/2,size/2)
      ctx.clearRect(-300,-300,600,600)
      const travel=reduce?0:Math.max(-1,Math.min(1,(rect.top+rect.height/2-innerHeight/2)/innerHeight))
      const angle=(travel*66-9)*rad, ca=Math.cos(angle),sa=Math.sin(angle)
      const ct=Math.cos(tilt),st=Math.sin(tilt), r=234
      const css=getComputedStyle(el)
      const tint=css.getPropertyValue('--cyan'), blue=css.getPropertyValue('--cyber')
      ctx.globalAlpha=.21
      ctx.strokeStyle=blue
      ctx.lineWidth=1
      ctx.beginPath()
      for(let i=-75;i<=75;i+=15){
        const a=i*rad
        for(let j=-90;j<=90;j+=3){
          const b=j*rad
          const x=r*Math.sin(a)*Math.cos(b),y=r*Math.sin(b)
          if(j===-90)ctx.moveTo(x,y);else ctx.lineTo(x,y)
        }
        const y=r*Math.sin(a),w=r*Math.cos(a)
        ctx.moveTo(-w,y);ctx.lineTo(w,y)
      }
      ctx.stroke()
      ctx.globalAlpha=1
      const ink=ctx.createLinearGradient(-180,-200,145,210)
      ink.addColorStop(0,tint);ink.addColorStop(.6,blue);ink.addColorStop(1,css.getPropertyValue('--blue'))
      ctx.fillStyle=ink
      ctx.beginPath()
      for(let i=0;i<data.length;i+=3){
        const z=data[i+2]*ca-data[i]*sa
        const depth=z*ct+data[i+1]*st
        if(depth<=0)continue
        const x=r*(data[i]*ca+data[i+2]*sa),y=r*(z*st-data[i+1]*ct)
        ctx.moveTo(x+2,y);ctx.arc(x,y,1+depth*.9,0,2*Math.PI)
      }
      ctx.fill()
      // Anchor the beacon inside Algeria, independently of the display language.
      const lat=28*rad,lon=angle+2*rad
      const x=r*Math.sin(lon)*Math.cos(lat)
      const y=r*(Math.cos(lon)*Math.cos(lat)*st-Math.sin(lat)*ct)
      ctx.fillStyle=theme==='arctic'?'#003889':'#ffffff'
      ctx.shadowColor=tint;ctx.shadowBlur=12
      ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill()
      ctx.shadowBlur=0
      ctx.strokeStyle=ctx.fillStyle
      for(const radius of [11,19]){
        ctx.globalAlpha=11/radius
        ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.stroke()
      }
      ctx.globalAlpha=1
    }
    const update=()=>{if(visible&&!frame)frame=requestAnimationFrame(draw)}
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(!visible)return
      if(!loading){
        loading=true
        fetch('/assets/land.bin',{signal:abort.signal}).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(buf=>{
          const bytes=new Uint8Array(buf)
          for(let i=0;i<bytes.length;i+=2){
            const lon=(bytes[i]*1.5-180)*rad,lat=(bytes[i+1]*1.5-90)*rad
            data.push(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat))
          }
          update()
        }).catch(()=>{loading=false})
      }
      update()
    },{rootMargin:'200px'})
    observer.observe(el)
    if(!reduce)window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    return ()=>{visible=false;observer.disconnect();abort.abort();cancelAnimationFrame(frame)
      window.removeEventListener('resize',update);window.removeEventListener('scroll',update)}
  },[theme,reduce])
  return <div className="atlas" aria-hidden="true">
    <div className="planet"/><canvas ref={canvas} width="600" height="600"/>
    <i/><i/><i/>
  </div>
}
