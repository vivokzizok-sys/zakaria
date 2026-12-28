const $=s=>document.querySelector(s)
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
export function experience(services,motion){
 const root=document.documentElement,theme=$('#theme'),menu=$('#worlds')
 const palettes={orbit:'102,206,255',nova:'213,151,255',aurora:'80,255,204',day:'180,226,255'}
 function setMode(mode){
 if(!Object.hasOwn(palettes,mode))mode='orbit'
 root.dataset.world=mode
 root.classList.toggle('night',mode!=='day')
 localStorage.world=mode
 root.style.setProperty('--rgb',palettes[mode])
 window.dispatchEvent(new CustomEvent('palette',{detail:palettes[mode]}))
 for(const b of menu.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.mode===mode)
 }
 function open(state){menu.hidden=!state;theme.setAttribute('aria-expanded',state)}
 theme.onclick=()=>open(menu.hidden)
 menu.onclick=e=>{
 const mode=e.target.dataset.mode
 if(!mode)return
 open(false);theme.focus()
 if(document.startViewTransition&&motion)document.startViewTransition(()=>setMode(mode))
 else setMode(mode)
 }
 document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!theme.contains(e.target))open(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);theme.focus()}})
 setMode(localStorage.world)
 const section=$('#services'),deck=$('#deck'),steps=$('#steps'),nav=document.querySelectorAll('.deckbar>button')
 let current=-1,renderModel,frame,previous=0
 const last=services.length-1
 function go(i){
 i=clamp(i,0,last)
 if(!motion){paint(i);section.scrollIntoView();return}
 window.scrollTo({top:section.offsetTop+(section.offsetHeight-$('.journey').offsetHeight)*i/last,behavior:'smooth'})
 }
 const cards=services.map(([,title,description],i)=>{
 const card=document.createElement('article')
 card.className='service'
 card.innerHTML='<div class="panel"><div class="counter">0'+(i+1)+' / 05</div><div class="model"><img alt="" src="/mark.svg"></div><h3>'+title+'</h3><p>'+description+'</p><a href="#contact">اطلب الخدمة ↖</a></div>'
 card.onclick=e=>{if(i!==current){e.preventDefault();go(i)}else if(e.target.closest('a'))$('select').selectedIndex=i}
 deck.append(card)
 const dot=document.createElement('button')
 dot.setAttribute('aria-label',title);dot.onclick=()=>go(i);steps.append(dot)
 $('#strip').querySelectorAll('a')[i].onclick=e=>{e.preventDefault();go(i)}
 return card
 })
 function paint(p){
 const active=Math.round(p)
 deck.style.setProperty('--shine',Math.max(0,1-6*Math.abs(active-p)))
 if(active!==current){
 current=active;nav[0].disabled=!current;nav[1].disabled=current===last
 cards.forEach((card,i)=>{
 card.classList.toggle('selected',i===active)
 card.querySelector('a').tabIndex=i===active?0:-1
 steps.children[i].setAttribute('aria-current',i===active)
 })
 }
 cards.forEach((card,i)=>{
 const d=i-p>2.5?i-p-5:i-p< -2.5?i-p+5:i-p,q=Math.abs(d)
 card.style.visibility=q>2?'hidden':'visible'
 card.style.opacity=motion?clamp(1-q*.51,0,1):Number(!d)
 card.style.zIndex=String(100-Math.round(q*45))
 card.style.transform='translate3d('+(-d*92)+'%,0,'+(-q*240)+'px) rotateY('+(d*36)+'deg)'
 })
 if(renderModel&&motion&&Math.abs(previous-p)>.004){
 if(Math.round(previous)!==active)renderModel(Math.round(previous))
 renderModel(active,(p-active)*2.1)
 previous=p
 }
 }
 function scroll(){
 const pageH=root.scrollHeight-innerHeight
 $('#progress').style.transform='scaleX('+(scrollY/Math.max(1,pageH))+')'
 if(!motion)return
 const pos=clamp(scrollY/$('#home').offsetHeight,0,1)
 $('.intro').style.transform='perspective(900px) translateZ('+(-pos*660)+'px) rotateX('+(pos*36)+'deg)'
 $('.intro').style.opacity=clamp(1-pos*1.8,0,1)
 const p=clamp((scrollY-section.offsetTop)/(section.offsetHeight-$('.journey').offsetHeight),0,1)*last
 paint(p)
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(scroll)}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule)
 paint(0);scroll()
 nav[0].onclick=()=>go(current-1);nav[1].onclick=()=>go(current+1)
 deck.parentElement.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(current+(e.key==='ArrowLeft'?1:-1))}}
 let touch
 deck.ontouchstart=e=>touch=e.touches[0]
 deck.ontouchend=e=>{if(!touch)return;const f=e.changedTouches[0],dx=f.clientX-touch.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(f.clientY-touch.clientY)*1.5)go(current+Math.sign(dx))}
 if(motion){
 const outline=document.createElement('div')
 outline.className='beam';deck.append(outline)
 const load=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)return
 load.disconnect()
 import('./beam.js').then(m=>m.beam(outline)).catch(()=>outline.remove())
 },{rootMargin:'500px'})
 load.observe(deck)
 let tiltFrame=0
 document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 const panel=e.target.closest('.selected .panel,#projects .card')
 if(!panel)return
 const rect=panel.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
 panel.style.setProperty('--x',100*x+'%');panel.style.setProperty('--y',100*y+'%')
 panel.style.transform='perspective(1000px) rotateX('+((.5-y)*12)+'deg) rotateY('+((x-.5)*15)+'deg)'
 if(panel.closest('.service')&&renderModel){cancelAnimationFrame(tiltFrame);tiltFrame=requestAnimationFrame(()=>renderModel(current,x-.5,(y-.5)*.6))}
 panel.onpointerleave=()=>{panel.style.transform='';panel.style.removeProperty('--x');panel.style.removeProperty('--y')}
 })
 }
 const observer=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)return
 observer.disconnect()
 import('./models.js').then(m=>{renderModel=m.models(cards.map(card=>card.querySelector('.model')));deck.classList.add('ready')}).catch(()=>{})
 },{rootMargin:'650px'})
 observer.observe(deck)
}
