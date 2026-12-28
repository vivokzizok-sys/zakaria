export function orbit(services,motion){
 const $=s=>document.querySelector(s)
 const dialog=$('#film'),frame=$('.frame'),buttons=dialog.querySelectorAll('.player button')
 let index=0,playing=false,timer
 function show(i){
   clearTimeout(timer)
   index=(i+services.length)%services.length
   const [,title,desc]=services[index]
   frame.innerHTML='<small dir="ltr">ZAKARIA &nbsp; / &nbsp; 0'+(index+1)+' — 05</small><h2>'+title+'</h2><p>'+desc+'</p>'
   dialog.dataset.step=index
   $('.meter').style.width=(index+1)*20+'%'
   buttons[1].textContent=playing?'إيقاف مؤقت':'تشغيل'
   if(playing)timer=setTimeout(()=>{if(index===services.length-1)dialog.close();else show(index+1)},4900)
 }
 $('.reel').onclick=()=>{dialog.showModal();playing=motion;show(0)}
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>clearTimeout(timer)
 buttons[0].onclick=()=>show(index-1)
 buttons[1].onclick=()=>{playing=!playing;show(index)}
 buttons[2].onclick=()=>show(index+1)
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft')show(index+1);if(e.key==='ArrowRight')show(index-1)}
 let ctx
 const sound=$('#sound')
 sound.onclick=async()=>{
   if(!ctx){
    ctx=new AudioContext()
    const buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain()
    source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=155;volume.gain.value=.28
    source.connect(filter).connect(volume).connect(ctx.destination);source.start()
   }
   const on=sound.getAttribute('aria-pressed')!=='true'
   if(on)await ctx.resume();else await ctx.suspend()
   sound.setAttribute('aria-pressed',on);sound.querySelector('b').textContent=on?'كتم الصوت':'تشغيل الصوت'
 }
 if(!motion)return
 const canvas=$('#dust'),c=canvas.getContext('2d')
 if(!c)return
 let tint='153,219,255'
 window.addEventListener('palette',e=>{tint=e.detail})
 const stars=Array.from({length:265},()=>[Math.random(),Math.random(),Math.random()])
 let x=0,y=0,dx=0,dy=0,id=0,last=0
 function size(){
  const pixel=Math.min(devicePixelRatio,2)
  canvas.width=canvas.offsetWidth*pixel;canvas.height=canvas.offsetHeight*pixel;c.scale(pixel,pixel)
 }
 size();addEventListener('resize',size)
 addEventListener('pointermove',e=>{dx=e.clientX/innerWidth-.5;dy=e.clientY/innerHeight-.5})
 function draw(t){
   id=requestAnimationFrame(draw)
   if(t-last<32)return
   last=t;x+=(dx-x)*.08;y+=(dy-y)*.08
   const w=canvas.offsetWidth,h=canvas.offsetHeight
   c.clearRect(0,0,w,h)
   for(const [a,b,z] of stars){
    const depth=z*z
    const left=a*w+x*depth*63+Math.sin(t*.00018+a*40)*depth*12
    const top=((b+2-t*.000009*depth)%1+1)%1*h+y*depth*50+scrollY*depth*.68
    c.fillStyle='rgba('+tint+','+(.32+.27*Math.cos(a*200+t*.0014))+')'
    c.beginPath();c.arc(left,top,.38+depth*1.16,0,Math.PI*2);c.fill()
   }
 }
 new IntersectionObserver(([e])=>{cancelAnimationFrame(id);if(e.isIntersecting)id=requestAnimationFrame(draw)}).observe(canvas)
}
