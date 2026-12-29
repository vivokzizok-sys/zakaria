import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {gsap} from 'gsap'
import type {Frame} from '../Stage'
import {optics} from './light'
import {instruments} from './instruments'

const clamp=T.MathUtils.clamp
const ease=(v:number)=>v*v*(3-2*v)
const mix=T.MathUtils.lerp
const damp=T.MathUtils.damp
const none=()=>{}
export async function start(el:HTMLDivElement,ids:string[],read:()=>Frame,cursor:()=>number,alive:()=>boolean){
 const canvas=document.createElement('canvas')
 const small=el.clientWidth<580||navigator.hardwareConcurrency<=4
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!context)return none
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setClearColor(0,0)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,95)
 const {u,sky,metal,dispose}=optics()
 scene.add(sky)
 const asset=await new GLTFLoader().loadAsync('/assets/z-core.glb').catch(()=>null)
 if(!alive()||!asset){renderer.dispose();return none}
 const core=asset.scene
 const parts:{mesh:T.Mesh;origin:T.Vector3;island:number;shard:boolean}[]=[]
 core.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return
   const shard=obj.name.startsWith('Fragment')
   const island=shard?0:Number(obj.name.match(/_([12])$/)?.[1]||0)
   const original=obj.material
   obj.material=metal(original.name)
   original.dispose()
   parts.push({mesh:obj,origin:obj.position.clone(),island,shard})
 })
 const kit=instruments(metal,small)
 const {monitor,lens,network}=kit
 scene.add(core,monitor,lens,network)
 const grains=new T.BufferGeometry()
 const dust=new Float32Array((small?110:290)*3)
 for(let i=0;i<dust.length;i+=3){
   const a=i*987.123
   const r=2.55+4.4*(.5+.5*Math.sin(i*.793))
   dust.set([r*Math.cos(a),r*Math.sin(a),Math.sin(i*.144)*3.2],i)
 }
 grains.setAttribute('position',new T.BufferAttribute(dust,3))
 const particles=new T.Points(grains,new T.PointsMaterial({color:0x66ccff,size:.017,opacity:.6,transparent:true}))
 scene.add(particles)
 const groupFor=(id:string)=>id==='web'||id==='business'?monitor:id==='shop'||id==='video'?lens:id==='ai'||id==='automation'?network:core
 const max=ids.length-1
 const path={fov:34,x:0,y:0,power:1,target:0,roll:0}
 const timeline=gsap.timeline({paused:true})
 for(let i=1;i<=max;i++){
   const id=ids[i]
   timeline.to(path,{duration:1,ease:'sine.inOut',
     fov:id==='breakdown'?49:id==='video'?29:id==='ai'?42:34,
     x:id==='breakdown'?2.1:id==='web'?-1.15:id==='shop'?1.1:0,
     y:id==='breakdown'?1.3:id==='business'?.9:0,
     power:id==='breakdown'?1.75:id==='ai'?1.6:1,
     target:id==='breakdown'?.28:id==='video'?-.18:0,
     roll:id==='breakdown'?-.095:0},i-1)
 }
 const target=new T.Vector2()
 const move=(e:PointerEvent)=>{
   if(e.pointerType==='touch')return
   target.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 }
 const leave=()=>target.set(0,0)
 let dpr=1,dirty=true,visible=true,lost=false,loop=0,shown=false,stopped=false
 let prev=0,elapsed=0,pos=cursor(),lastState='',slow=0
 function resize(){
   const w=el.clientWidth,h=el.clientHeight
   if(!w||!h)return
   dpr=Math.min(small?1.25:1.75,window.devicePixelRatio,Math.sqrt((small?760000:1800000)/(w*h)))
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
   camera.aspect=u.ratio.value=w/h;dirty=true;play()
 }
 const ro=new ResizeObserver(resize)
 const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;play()})
 const system=matchMedia('(prefers-reduced-motion: reduce)')
 const render=(now:number)=>{
   loop=0
   if(!alive()||lost||!visible||document.hidden||stopped)return
   const frame=read()
   const reduce=frame.reduce||system.matches
   const goal=reduce?Math.round(cursor()):cursor()
   const state=[frame.theme,frame.rotate,frame.run,frame.project?.id,reduce,frame.intro].join('-')
   if(reduce&&pos===goal&&state===lastState&&!dirty){return}
   const delta=(now-prev)/1000
   if(!reduce&&delta<(small?1/35:1/65)){play();return}
   if(shown&&!reduce&&delta>.075&&delta<1&&++slow>=10&&dpr>.76){
     dpr=Math.max(.75,dpr*.8);renderer.setPixelRatio(dpr);slow=0
   }
   prev=now;lastState=state;dirty=false
   const dt=clamp(delta,.001,.085)
   if(!reduce)elapsed+=dt
   pos=reduce?goal:damp(pos,goal,10,dt)
   if(Math.abs(pos-goal)<.0004)pos=goal
   const time=reduce?0:elapsed
   const i=Math.min(max,Math.floor(pos)),j=Math.min(max,i+1)
   const progress=ease(pos-i),nearest=Math.round(pos),id=ids[nearest]
   const from=groupFor(ids[i]),to=groupFor(ids[j]),object=groupFor(id)
   const travel=from===to?0:Math.sin(progress*Math.PI)
   const explore=frame.intro&&!reduce?1-ease(Math.min(1,time/1.3)):0
   timeline.time(pos)
   u.time.value=time;u.phase.value=pos;u.energy.value=path.power+.45*travel
   u.theme.value=frame.theme==='midnight'?0:frame.theme==='arctic'?1:2
   const pointer=u.mouse.value
   if(reduce)pointer.set(0,0)
   else pointer.lerp(target,1-Math.exp(-4*dt))
   const px=pointer.x,py=pointer.y
   const phone=el.clientWidth>innerWidth*.9
   const span=Math.max(phone?5.36:7.4,(phone?7:7.05)/camera.aspect)
   const size=u.size.value=5.2/span
   u.floorY.value=.5-size*(phone?.434:.44)
   camera.fov=path.fov
   const distance=span/(2*Math.tan(camera.fov*Math.PI/360))
   camera.position.set(path.x+.29*px,path.y+.26*py,distance*(1-.14*explore-(ids[i]==='video'?.49:.14)*travel))
   camera.lookAt(0,path.target,0)
   camera.rotateZ(path.roll)
   camera.updateProjectionMatrix()
   for(const group of [core,lens,network,monitor])group.visible=object===group
   const squash=1-travel*.87
   const spin=from===to?0:(pos-nearest)*Math.PI
   const float=Math.sin(time*.83)*.058
   const change=(name:string)=>Math.max(0,1-Math.abs(pos-ids.indexOf(name)))
   if(core.visible){
     const separate=ease(change('breakdown'))
     core.rotation.set(.17+py*.11+.04*Math.sin(time*.52),.39+px*.19+.053*Math.sin(time*.55)+separate*.53+spin+explore*.46,.12+Math.sin(time*.49)*.024-.17*separate,'YXZ')
     core.position.y=float+.18
     core.scale.setScalar((phone?.83:.94)*squash*(1-.22*separate))
     for(const {mesh,origin,island,shard} of parts){
       mesh.position.copy(origin)
       if(shard){
         const v=origin.x+origin.y
         mesh.position.multiplyScalar(1+separate*.32)
         mesh.position.y+=Math.sin(time*.72+v)*.16
         mesh.rotation.y=v+time*.27
         mesh.rotation.x=v*.38+time*.2
       }else{
         mesh.position.z+=origin.z*separate*6.4
         if(island){
           mesh.position.x+=separate*(island===1?-1.4:1.4)
           mesh.position.y+=separate*(island===1?.25:-.25)
           mesh.rotation.y=separate*(island===1?-1.16:.94)
         }
       }
     }
   }
   if(monitor.visible){
     monitor.scale.setScalar(squash*(phone?.8:.96))
     monitor.position.y=.34+float
     monitor.rotation.set(-.06+py*.09,-.18+px*.14+spin,.035)
     kit.draw(frame,id==='business')
   }
   if(lens.visible){
     const video=ease(change('video'))
     lens.scale.setScalar(squash*(phone?.91:1.05))
     lens.position.y=.12+float
     lens.rotation.set(.27*(1-video)+py*.16,-.82*(1-video)+.19*video+px*.2+frame.rotate*Math.PI/180*(1-video)+spin,-.1)
     kit.timeline.visible=video>.5;kit.head.position.x=reduce?0:(time*1.1)%4.8-2.4
     if(kit.timeline.visible)kit.loadFilm()
   }
   if(network.visible){
     const auto=ease(change('automation'))
     network.rotation.set(.18*py,(1-auto)*time*.12+.21*px+spin,.03)
     network.scale.setScalar(squash*(phone?.84:1))
     kit.animateNetwork(auto,time,frame.run)
   }
   particles.rotation.set(py*.085,time*.012+px*.08,pos*.16)
   particles.material.color.set(frame.theme==='arctic'?0x0055ef:frame.theme==='aurora'?0x00ffdc:0x77ccff)
   renderer.render(scene,camera)
   if(!shown){el.classList.add('ready');shown=true}
   if(!reduce)play()
 }
 function play(){if(!loop&&!stopped&&!lost&&visible&&!document.hidden)loop=requestAnimationFrame(render)}
 function loss(e:Event){e.preventDefault();lost=true;shown=false;el.classList.remove('ready')}
 function restore(){lost=false;dirty=true;play()}
 const wake=()=>{dirty=true;play()}
 const change=new MutationObserver(wake)
 change.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-theme']})
 el.appendChild(canvas)
 resize();ro.observe(el);io.observe(el)
 canvas.addEventListener('webglcontextlost',loss)
 canvas.addEventListener('webglcontextrestored',restore)
 window.addEventListener('pointermove',move,{passive:true})
 window.addEventListener('pointerout',leave)
 window.addEventListener('scroll',play,{passive:true})
 window.addEventListener('studio-update',wake)
 document.addEventListener('visibilitychange',play)
 play()
 return ()=>{
    stopped=true;cancelAnimationFrame(loop)
    el.classList.remove('ready')
    ro.disconnect();io.disconnect();change.disconnect()
    window.removeEventListener('pointermove',move)
    window.removeEventListener('pointerout',leave)
    window.removeEventListener('scroll',play)
    window.removeEventListener('studio-update',wake)
    document.removeEventListener('visibilitychange',play)
    canvas.removeEventListener('webglcontextlost',loss)
    canvas.removeEventListener('webglcontextrestored',restore)
    scene.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.Points||obj instanceof T.Line){
       obj.geometry.dispose()
       if(obj instanceof T.InstancedMesh)obj.dispose()
       if(obj.material instanceof T.Material)obj.material.dispose()
      }
    })
    kit.dispose();dispose();timeline.kill();renderer.dispose();canvas.remove()
 }
}
