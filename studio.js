import {createIcons,Menu,ArrowUpLeft,ArrowDown,ArrowRight,ArrowLeft,ChevronsDown,BrainCircuit,MessagesSquare,PackageCheck,Globe,ShoppingBag,Workflow,Clapperboard} from 'lucide'
import {configured,safe,projectCard} from './shared.js'
const $=s=>document.querySelector(s)
const icons={Menu,ArrowUpLeft,ArrowDown,ArrowRight,ArrowLeft,ChevronsDown,BrainCircuit,MessagesSquare,PackageCheck,Globe,ShoppingBag,Workflow,Clapperboard}
if(location.pathname.replace(/\/$/,'')==='/admin'){
 document.title='إدارة الأعمال | ZAKARIA'
 document.body.innerHTML='<main id="admin"></main>'
 import('./admin.js')
}else studio()
function studio(){
 const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches
 const services=[
 ['globe','تصميم وتطوير المواقع','أبدأ بخريطة الصفحات وتجربة المستخدم، ثم أصمّم الواجهات وأبرمج موقعًا سريعًا يتكيّف مع الهاتف والحاسوب.','أحتاج موقعًا لشركتي يتيح حجز موعد'],
 ['shopping-bag','المتاجر الإلكترونية','أبني رحلة الشراء من صفحة المنتج واختيار المواصفات إلى الدفع ومتابعة الطلب.','أريد متجر ملابس مع تأكيد الطلب عبر واتساب'],
 ['clapperboard','مونتاج الفيديو','أرتّب اللقطات وأضبط الإيقاع والألوان والصوت لتقديم إعلان أو فيديو قصير يناسب منصتك.','لديّ لقطات لمنتج وأحتاج إعلانًا مدته 30 ثانية'],
 ['brain-circuit','أنظمة الذكاء الاصطناعي','أبني مساعدًا يستند إلى بيانات عملك للإجابة عن الأسئلة والبحث في مستنداتك وتلخيصها.','أحتاج مساعدًا يجيب عن الأسئلة من كتالوج المتجر'],
 ['workflow','أتمتة الرسائل والأعمال','أربط المتجر بالمحادثات وأدوات فريقك لتأكيد الطلبات وإرسال التحديثات وإعداد التقارير تلقائيًا.','أريد إرسال رسالة لكل عميل بعد شحن الطلب']
 ]
 const form=$('#brief')
 const select=i=>{form.service.selectedIndex=i;form.details.placeholder='مثلاً، '+services[i][3]+'…'}
 let active=0,draw
 function turn(){
 if(!draw)return
 const r=$('#visual').getBoundingClientRect()
 if(r.bottom>0&&r.top<innerHeight)draw(active,motion?(r.top+r.height/2-innerHeight/2)/innerHeight*1.85:0)
 }
 services.forEach(([icon,title,copy],i)=>{
 const details=document.createElement('details')
 details.name='service'
 details.innerHTML='<summary><i data-lucide="'+icon+'"></i>'+title+'</summary><p>'+copy+'</p><a href="#contact">اطلب الخدمة <i data-lucide="arrow-up-left"></i></a>'
 $('#choices').append(details)
 form.service.add(new Option(title,title))
 const slot=document.createElement('div')
 slot.className='object';slot.hidden=!!i;slot.innerHTML='<i data-lucide="'+icon+'"></i>'
 $('#visual').append(slot)
 details.ontoggle=()=>{if(details.open){active=i;document.querySelectorAll('.object').forEach((el,j)=>el.hidden=i!==j);turn()}}
 details.querySelector('a').onclick=()=>select(i)
 details.open=!i
 })
 createIcons({icons})
 select(0);form.service.onchange=()=>select(form.service.selectedIndex)
 const watch=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)return
 watch.disconnect()
 import('./models.js').then(m=>{draw=m.models([...document.querySelectorAll('.object')]);turn()}).catch(()=>{})
 },{rootMargin:'480px'})
 watch.observe($('#visual'))
 function menu(state){$('#links').classList.toggle('open',state);$('#menu').setAttribute('aria-expanded',state)}
 $('#menu').onclick=()=>menu(!$('#links').classList.contains('open'))
 document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
 const links=[...document.querySelectorAll('nav a')]
 let frame
 function navigate(){
 document.body.classList.toggle('moved',scrollY>55)
 const current=links.findLast(link=>$(link.hash).getBoundingClientRect().top<innerHeight*.5)
 links.forEach(link=>{if(link===current&&$('#contact').getBoundingClientRect().top>=innerHeight*.5)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})
 if(motion)turn()
 }
 addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(navigate)},{passive:true});navigate()
 const worlds=[...document.querySelectorAll('.worlds button')],scenes=[...document.querySelectorAll('.landscape img')]
 let wanted=0
 async function world(i){
 if(!scenes[i])i=0
 wanted=i
 const img=scenes[i]
 if(img.dataset.src&&!img.src)img.src=img.dataset.src
 try{await img.decode()}catch{return}
 if(wanted!==i)return
 document.documentElement.dataset.world=i
 localStorage.zenith=i
 $('.worlds span').textContent=worlds[i].ariaLabel
 scenes.forEach((el,k)=>{el.dataset.loaded='';el.classList.toggle('active',k===i);worlds[k].setAttribute('aria-pressed',k===i)})
 }
 worlds.forEach((b,i)=>b.onclick=()=>world(i));world(Number(localStorage.zenith))
 let audio
 const toggle=$('#audio')
 toggle.ariaLabel='تشغيل الصوت'
 toggle.onclick=async()=>{
 if(!audio){
 audio=new AudioContext()
 const buffer=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const wind=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 filter.type='lowpass';filter.frequency.value=185;gain.gain.value=.23
 wind.buffer=buffer;wind.loop=true;wind.connect(filter).connect(gain).connect(audio.destination);wind.start()
 }
 const on=toggle.getAttribute('aria-pressed')!=='true'
 if(on)await audio.resume();else await audio.suspend()
 toggle.setAttribute('aria-pressed',on);toggle.ariaLabel=toggle.firstChild.textContent=on?'كتم الصوت':'تشغيل الصوت'
 }
 const rail=$('#showcase'),[prev,next]=document.querySelectorAll('.arrows button')
 if(motion){
 const watchBeam=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return
 watchBeam.disconnect()
 const outline=document.createElement('div')
 outline.className='beam';$('.flow').append(outline)
 import('./beam.js').then(m=>m.beam(outline)).catch(()=>outline.remove())
 },{rootMargin:'200px'})
 watchBeam.observe($('.flow'))
 rail.addEventListener('pointermove',e=>{
 const target=e.target.closest('.sample,.card')?.querySelector('.poster,img')
 if(!target||e.pointerType!=='mouse')return
 const r=target.parentElement.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 target.style.transform='perspective(950px) rotateX('+(-10*y)+'deg) rotateY('+12*x+'deg)'
 target.parentElement.onpointerleave=()=>target.style.transform=''
 })
 }
 function indicator(){
 const width=rail.clientWidth/rail.scrollWidth
 const bar=$('.track span')
 bar.style.width=width*100+'%';bar.style.transform='translateX('+rail.scrollLeft*width+'px)'
 prev.disabled=Math.abs(rail.scrollLeft)<2
 next.disabled=rail.clientWidth+Math.abs(rail.scrollLeft)>rail.scrollWidth-3
 }
 rail.onscroll=indicator
 new ResizeObserver(indicator).observe(rail)
 function move(d){const first=rail.querySelector('.card,.sample');rail.scrollBy({left:d*(first.offsetWidth+parseFloat(getComputedStyle(rail).gap)),behavior:motion?'smooth':'instant'})}
 prev.onclick=()=>move(1);next.onclick=()=>move(-1)
 rail.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}}
 const modal=$('#preview'),trial=$('#trial')
 $('.close').onclick=()=>modal.close()
 modal.onclick=e=>{if(e.target===modal&&e.target.getBoundingClientRect().top>e.clientY)modal.close()}
 document.querySelectorAll('[data-demo]').forEach(button=>button.onclick=()=>{
 const type=button.dataset.demo
 let service=1
 if(type==='audio'){
 trial.innerHTML='<img src="/sound.webp" alt="سماعات AURA"><div class="trial-body"><h3>سماعات AURA</h3><p>تجربة سلّة متجر · السعر التجريبي 12,500 دج للوحدة</p><div class="buttons"><button>أضف للسلّة</button><button>إزالة وحدة</button></div><output></output></div>'
 const [add,remove]=trial.querySelectorAll('button')
 let count=0
 function update(n){count=n;remove.disabled=!count;trial.querySelector('output').textContent=count?'الكمية '+count+' · المجموع '+(count*12500).toLocaleString('en-US')+' دج':'السلّة فارغة'}
 add.onclick=()=>update(count+1);remove.onclick=()=>update(count-1);update(0)
 }else if(type==='color'){
 service=2
 trial.innerHTML='<div class="compare"></div><div class="trial-body"><h3>تجربة تلوين سينمائي</h3><label>حرّك المؤشر لمقارنة الألوان<input type="range" value="50" min="0" max="100"></label><div class="sectionhead"><span>بعد التلوين</span><span>قبل التلوين</span></div></div>'
 trial.querySelector('input').oninput=e=>$('.compare').style.setProperty('--cut',e.target.value+'%')
 }else{
 service=4
 trial.innerHTML='<div class="trial-body"><h3>محاكاة مساعد الطلبات</h3><p>اختر رسالة عميل لترى الردّ التلقائي المبرمج لها في هذا النموذج.</p><div class="buttons"><button>أين طلبي؟</button><button>تغيير العنوان</button><button>أحتاج المساعدة</button></div><output>مرحبًا، كيف أساعدك اليوم؟</output></div>'
 trial.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>trial.querySelector('output').textContent=['طلبك التجريبي رقم 104 خرج للتوصيل، والموعد المتوقع اليوم بين 14 و16.','غادر الطلب المستودع. يمكن لفريق التوصيل تحديث العنوان عند الاتصال بك.','يحوّل النظام هذه الرسالة ورقم الطلب إلى فريق الدعم للمتابعة.'][i])
 }
 const request=document.createElement('a')
 request.href='#contact';request.className='cta primary';request.textContent='أريد مشروعًا مشابهًا ↖'
 request.onclick=()=>{select(service);modal.close()}
 $('.trial-body').append(request);modal.showModal()
 })
 let contact=safe(import.meta.env.VITE_CONTACT_URL)
 const status=form.querySelector('output')
 function setup(){
 form.querySelector('button span').textContent=contact?(new URL(contact).hostname==='wa.me'?'متابعة على واتساب':'نسخ الطلب وفتح المحادثة'):'نسخ طلب المشروع'
 status.textContent=contact?'':'انسخ الطلب وأرسله في المحادثة التي وصلك فيها الموقع.'
 }
 setup()
 form.onsubmit=async e=>{
 e.preventDefault()
 if(!form.details.value.trim()){status.textContent='اكتب وصفًا لفكرتك.';form.details.focus();return}
 const text='مرحباً زكريا، أحتاج خدمة '+form.service.value+'\n'+form.details.value.trim()
 const target=contact?new URL(contact):null
 if(target?.hostname==='wa.me'){target.searchParams.set('text',text);location.assign(target.href);return}
 try{await navigator.clipboard.writeText(text);status.textContent='تم نسخ طلبك. يمكنك لصقه في المحادثة.';if(contact)location.assign(contact)}
 catch{status.textContent=text;if(contact){const a=document.createElement('a');a.href=contact;a.textContent=' افتح المحادثة ↖';status.append(a)}}
 }
 if(configured)import('./db.js').then(async db=>{
 const data=await db.read()
 contact=safe(data.contact)||contact;setup()
 $('#published').replaceChildren(...data.projects.map(p=>projectCard(p)))
 indicator()
 }).catch(()=>$('#published').textContent='تعذّر تحميل المشاريع المنشورة.')
 if(motion)import('./flight.js').then(m=>m.flight()).catch(console.warn)
}
