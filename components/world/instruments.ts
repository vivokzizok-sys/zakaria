import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {Frame} from '../Stage'

type Surface=(name:string)=>T.ShaderMaterial
export function instruments(metal:Surface,small:boolean){
 const monitor=new T.Group(),lens=new T.Group(),network=new T.Group()
 const canvas=document.createElement('canvas')
 canvas.width=small?640:1024;canvas.height=canvas.width*.5625
 const c=canvas.getContext('2d')!
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(5.36,3.015),new T.MeshBasicMaterial({map}))
 const stand=new T.Mesh(new RoundedBoxGeometry(.56,.96,.19,2,.065),metal('Titanium'))
 const base=new T.Mesh(new RoundedBoxGeometry(2.45,.085,1.2,2,.055),metal('Palladium'))
 const body=new T.Mesh(new RoundedBoxGeometry(5.64,3.32,.21,3,.095),metal('Titanium'))
 const inset=new T.Mesh(new RoundedBoxGeometry(5.51,3.18,.05,2,.06),metal('Carbon'))
 const led=new T.Mesh(new T.BoxGeometry(.57,.018,.022),metal('Plasma'))
 led.position.set(0,-1.58,.134);stand.position.set(0,-1.88,-.17);base.position.set(0,-2.35,0)
 panel.position.z=.145;inset.position.z=.11;monitor.add(stand,base,body,inset,panel,led)
 let key='',preview:HTMLImageElement|undefined,disposed=false
 const draw=(frame:Frame,report:boolean)=>{
   const next=(report?'report':frame.project?.image||'demo')+frame.theme+frame.lang
   if(next===key)return
   key=next
   const bright=frame.theme==='arctic',accent=frame.theme==='aurora'?'#48edcd':'#00baff'
   c.setTransform(canvas.width/1024,0,0,canvas.width/1024,0,0)
   const clear=()=>{c.fillStyle=bright?'#eff6ff':'#030b1c';c.fillRect(0,0,1024,576)}
   function type(s:string,x:number,y:number,h:number,color=bright?'#0e2445':'white'){
     c.font='bold '+h+'px Manrope, sans-serif';c.fillStyle=color;c.fillText(s,x,y)
   }
   clear()
   type(report?'Z    /    SALES & INVENTORY':'Z    /    STUDIO',46,66,25)
   type('DEMO      •      01',810,65,18,bright?'#0055ef':accent)
   if(!report){
     if(frame.project?.image){
     const img=preview=new Image();img.crossOrigin='anonymous'
     img.onload=()=>{
       if(disposed||key!==next)return
         const scale=Math.max(1024/img.width,576/img.height)
         c.drawImage(img,0,0,img.width*scale,img.height*scale)
       map.needsUpdate=true
     }
     img.src=frame.project.image
     }
     const ar=frame.lang==='ar',fr=frame.lang==='fr'
     c.textAlign=ar?'right':'left'
     const label=(s:string,x:number,y:number,size:number,color=bright?'#081a34':'#f2f8ff')=>{
       c.fillStyle=color;c.font='550 '+size+'px Readex,Manrope,Arial';c.fillText(s,ar?1024-x:x,y)
     }
     label(ar?'احجز استشارة':fr?'Réserver un appel':'Book a consultation',50,186,53)
     label(ar?'اختر موعدًا مناسبًا لك':fr?'Choisissez une heure':'Choose your time',52,256,31,bright?'#0055ef':accent)
     for(let i=0;i<4;i++){
       const x=53+i*228
       c.fillStyle=i===1?'#0055ef':'#738cbe33'
       c.beginPath();c.roundRect(ar?1024-x-205:x,302,205,83,16);c.fill()
       label(['09:30','11:00','14:30','16:00'][i],x+54,356,30,i===1?'#fff':undefined)
     }
     c.fillStyle='#0055ef';c.beginPath();c.roundRect(ar?650:53,438,320,80,40);c.fill()
     label(ar?'تأكيد الحجز':fr?'Confirmer':'Confirm booking',ar?130:100,490,28,'#fff')
     c.textAlign='start'
   }else{
     type('Monthly sales',48,150,30);type('Stock',715,150,30)
     for(let i=0;i<4;i++){c.fillStyle='#5e81a338';c.fillRect(48,220+i*94,595,2)}
     const data=[19,30,23,40,32,52,44,71,55,73,66,90]
     data.forEach((h,i)=>{
       c.fillStyle=i===11?accent:'#155bea';c.fillRect(51+i*50,502-h*3.2,31,h*3.2)
       type(String(i+1),56+i*50,534,16)
     })
     ;['Optics','Displays','Cameras','Audio'].forEach((s,i)=>{
      type(s,715,235+i*76,23);type(String(data[i]),920,235+i*76,23)
      c.fillStyle=accent;c.fillRect(715,254+i*76,4.75*data[i],4)
     })
   }
   map.needsUpdate=true
 }
 const ring=(r:number,z:number,depth:number,name:string)=>{
   const item=new T.Mesh(new T.CylinderGeometry(r,r,depth,small?48:96),metal(name))
   item.rotation.x=Math.PI/2;item.position.z=z;lens.add(item)
 }
 ring(1.22,-1.12,.38,'Titanium');ring(1.28,-1.25,.17,'Palladium')
 ring(1.48,0,2.03,'Carbon')
 for(let j=0;j<3;j++){
   const center=j*.76-.76
   ring(1.55,center,.36,'Titanium')
   ring(1.54,center+.22,.041,j===1?'Plasma':'Palladium')
   const ribs=new T.InstancedMesh(new T.BoxGeometry(.046,.085,.32),metal('Carbon'),96)
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48
     ribs.setMatrixAt(i,new T.Matrix4().makeRotationZ(a).setPosition(1.552*Math.cos(a),1.552*Math.sin(a),center))
   }
   lens.add(ribs)
 }
 ;[1.52,1.43,1.34,1.27,1.17,1.12,1.06].forEach((r,i)=>ring(r,1.04+i*.03,.06,['Palladium','Carbon','Titanium','Carbon','Sapphire','Plasma','Carbon'][i]))
 const optic=new T.Mesh(new T.SphereGeometry(1.01,48,28),metal('Lens'))
 optic.position.z=1.24;optic.scale.z=.25;lens.add(optic)
 const timeline=new T.Group();lens.add(timeline)
 const clips=document.createElement('canvas')
 clips.width=768;clips.height=102
 const cs=clips.getContext('2d')!
 const timelineMap=new T.CanvasTexture(clips)
 timelineMap.colorSpace=T.SRGBColorSpace
 const track=new T.Mesh(new T.PlaneGeometry(5.1,.68),new T.MeshBasicMaterial({map:timelineMap}))
 track.position.set(0,-1.91,.55);timeline.add(track)
 function strips(image?:HTMLImageElement){
   cs.fillStyle='#020a21';cs.fillRect(0,0,768,102)
   for(let i=0;i<8;i++){
     cs.fillStyle=['#135dd7','#18a5eb','#97d9ff'][i%3];cs.fillRect(96*i,0,92,61)
     if(image){
       cs.filter='saturate('+(i*.35)+')'
       cs.drawImage(image,i*26,0,image.width-200,image.height,96*i,3,92,58)
     }
   }
   cs.filter='none';cs.fillStyle='#09bcfa'
   for(let i=0;i<256;i++){
      const h=2+Math.abs(Math.sin(i*1.43)*Math.cos(i*.055))*15
      cs.fillRect(i*3,82-h,2,h*2)
   }
   timelineMap.needsUpdate=true
 }
 strips()
 let film:HTMLImageElement|undefined
 function loadFilm(){
    if(film)return
    const img=film=new Image()
    img.onload=()=>{if(!disposed){strips(img);window.dispatchEvent(new Event('studio-update'))}}
    img.src='/speed.webp'
 }
 const head=new T.Mesh(new T.BoxGeometry(.02,.88,.03),metal('Plasma'))
 timeline.add(head);head.position.set(0,-1.91,.61)
 const n=small?30:60
 const geo=new T.IcosahedronGeometry(1,1)
 const points=new T.InstancedMesh(geo,metal('Plasma'),n)
 const orbit=new T.InstancedMesh(new T.TorusGeometry(.275,.016,6,36),metal('Sapphire'),6)
 const coords=new Float32Array(n*3*6)
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.BufferAttribute(coords,3))
 const wires=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x178fff,transparent:true,opacity:.62}))
 const pulse=new T.Mesh(new T.IcosahedronGeometry(.16,1),metal('Palladium'))
 network.add(points,orbit,wires,pulse);points.frustumCulled=wires.frustumCulled=orbit.frustumCulled=false
 const path=[[-2.12,1.2],[-.18,1.2],[1.9,.6],[1.9,-1.15],[0,-1.15],[-2.12,-.64]].map(([x,y])=>new T.Vector3(x,y,0))
 const labels=path.map((pos,i)=>{
   const tex=document.createElement('canvas');tex.width=tex.height=96
   const ctx=tex.getContext('2d')!
   ctx.fillStyle='#03172b';ctx.beginPath();ctx.arc(48,48,42,0,Math.PI*2);ctx.fill()
   ctx.font='bold 42px monospace';ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText('0'+(i+1),48,62)
   const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tex)}))
   sprite.position.copy(pos);sprite.position.z=.21;sprite.scale.setScalar(.48)
   network.add(sprite);return sprite
 })
 const nodes=Array.from({length:n},(_,i)=>{
    const y=1-(2*i+1)/n,theta=i*2.39996
    const r=Math.sqrt(1-y*y)
    return new T.Vector3(r*Math.cos(theta),y,r*Math.sin(theta)).multiplyScalar(1.42+.92*Math.abs(Math.sin(4.13*i)))
 })
 const mat=new T.Matrix4()
 function animateNetwork(progress:number,time:number,run:number){
    const amount=progress>.99?6:n
    points.count=amount;orbit.visible=progress>.55
    labels.forEach((sprite,i)=>{
      sprite.visible=amount===6
      sprite.material.color.set(i===run?0x1affff:0xffffff)
      sprite.scale.setScalar(i===run?.68:.49)
    })
    let offset=0
    const to=(i:number)=>nodes[i].clone().lerp(path[i%6],progress)
    for(let i=0;i<amount;i++){
      const p=to(i),scale=.049+.036*Math.sin(i*3.2+time*2)+progress*(i<=run?.13:.034)
      points.setMatrixAt(i,mat.makeScale(scale,scale,scale).setPosition(p))
      if(i<6)orbit.setMatrixAt(i,mat.makeTranslation(p.x,p.y,p.z))
      for(const gap of (amount===6?[1]:[3,5,8])){
        if(i+gap>=amount)continue
        p.toArray(coords,offset);to(i+gap).toArray(coords,offset+3);offset+=6
      }
    }
    const part=amount===6?Math.max(run,0):Math.floor(time*1.4)%(n-3)
    pulse.visible=amount!==6||run>=0
    pulse.position.copy(to(part)).lerp(to(Math.min(part+(amount===6?1:3),amount-1)),amount===6?0:(time*1.4)%1)
    lines.setDrawRange(0,offset/3);lines.attributes.position.needsUpdate=true;points.instanceMatrix.needsUpdate=orbit.instanceMatrix.needsUpdate=true
 }
 return {monitor,lens,network,draw,animateNetwork,timeline,head,loadFilm,dispose(){
   labels.forEach(s=>{s.material.map?.dispose();s.material.dispose()})
   timelineMap.dispose()
   disposed=true;if(preview)preview.onload=null;map.dispose()
 }}
}
