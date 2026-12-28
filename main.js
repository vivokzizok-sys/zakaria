import {createIcons,ArrowUpLeft,Menu,Moon,Sun,MessageCircle,ChevronDown,Mouse,Clapperboard,PanelsTopLeft,ShoppingBag,BrainCircuit,Workflow} from 'lucide'
import {experience} from './experience.js'
import {orbit} from './orbit.js'
import {configured,projectCard,safe} from './shared.js'
const $=s=>document.querySelector(s)
if(location.pathname.replace(/\/$/,'')==='/admin'){
 document.title='إدارة الأعمال | ZAKARIA'
 document.body.innerHTML='<main class="wrap section" id="admin"></main>'
 import('./admin.js')
}else home()
function home(){
const services=[
 ['panels-top-left','تطوير المواقع','أصمّم وأبرمج مواقع سريعة تناسب الهاتف والحاسوب، من صفحات إطلاق المنتجات إلى منصات الحجز وإدارة المحتوى.'],
 ['shopping-bag','المتاجر الإلكترونية','أبني رحلة الشراء من تصفح المنتجات واختيار المواصفات إلى الدفع وتتبع الطلبات.'],
 ['clapperboard','مونتاج الفيديو','أحوّل لقطاتك إلى فيديو إعلاني أو مقطع قصير بإيقاع يلفت الانتباه، مع تصحيح الألوان وتصميم الصوت والعناوين.'],
 ['brain-circuit','الذكاء الاصطناعي','أطوّر مساعدين يفهمون محتوى عملك، يجيبون عن أسئلة العملاء ويساعدون فريقك في البحث وتلخيص المستندات.'],
 ['workflow','أتمتة الأعمال','أربط رسائل العملاء بنظام الطلبات، وأؤتمت الإشعارات والمتابعات والتقارير اليومية.']
]
services.forEach(([icon,title,desc],i)=>{
 const head='<i data-lucide="'+icon+'"></i>'+title
 $('#strip').insertAdjacentHTML('beforeend',(i?'<i>✦</i>':'')+'<a href="#services">'+head+'</a>')

 $('select').add(new Option(title,title))

})
createIcons({icons:{ArrowUpLeft,Menu,Moon,Sun,MessageCircle,ChevronDown,Mouse,Clapperboard,PanelsTopLeft,ShoppingBag,BrainCircuit,Workflow}})
function menu(open){$('nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'))
$('nav').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}}))
document.querySelectorAll('.reveal').forEach(s=>observer.observe(s))
const links=[...document.querySelectorAll('nav a')]
const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
function scrollPage(){
 const current=links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.4).at(-1)
 links.forEach(a=>a.classList.toggle('active',a===current))
 document.body.classList.toggle('scrolled',scrollY>45)
}
addEventListener('scroll',scrollPage,{passive:true});scrollPage()
orbit(services,motion)
experience(services,motion)
if(motion)import('./voyage.js').then(({launch})=>launch()).catch(console.warn)
let contact=safe(import.meta.env.VITE_CONTACT_URL)
const form=$('#brief')
function setup(){form.querySelector('button').textContent=contact?'تابع إلى وسيلة التواصل ↖':'نسخ طلب المشروع';$('output').textContent=contact?'':'يمكنك نسخ الطلب ومشاركته مع زكريا في المحادثة التي وصلك فيها الموقع.'}
setup()
form.onsubmit=async e=>{
 e.preventDefault()
 const text='مرحباً زكريا، أحتاج خدمة '+form.service.value+'\n'+form.details.value
 if(contact){
 const target=new URL(contact)
 if(target.hostname==='wa.me')target.searchParams.set('text',text)
 else navigator.clipboard.writeText(text).catch(()=>{})
 location.href=target.href
 }else{try{await navigator.clipboard.writeText(text);$('output').textContent='نُسخ الطلب. أرسله إلى زكريا في محادثتكما.'}catch{$('output').textContent=text}}
}
const box=$('#projects')
function fallback(){
 const demo=document.createElement('button')
 demo.className='card demo'
 demo.innerHTML='<div class="diagram" dir="ltr"><div class="gauge">75%</div><div><b>45 h</b><br>وقت موفّر شهريًا</div></div><h3>حاسبة الأتمتة ↖</h3><p>نموذج تفاعلي · غيّر القيم لتقدير الوقت الذي يمكنك توفيره</p>'
 const modal=document.createElement('dialog')
 modal.id='estimate'
 modal.innerHTML='<button aria-label="إغلاق">×</button><h2>كم ساعة توفّر؟</h2><label>عدد المهام يوميًا <b></b><input type="range" min="1" max="120" value="30"></label><label>الدقائق لكل مهمة <b></b><input type="range" min="1" max="30" value="5"></label><label>نسبة الوقت الذي تختصره الأتمتة <b></b><input type="range" min="0" max="100" step="5" value="75"></label><div class="diagram"><div class="gauge"></div><output aria-live="polite"></output></div><small>تقدير مبني على 24 يوم عمل شهريًا وفق القيم التي أدخلتها.</small><a href="#contact" class="btn blue">ناقش الأتمتة معي ↖</a>'
 document.body.append(modal)
 const update=()=>{
 const [count,minutes,percent]=Array.from(modal.querySelectorAll('input'),(input,i)=>{
 input.previousElementSibling.textContent=input.value+(i===2?'%':'')
 return Number(input.value)
 })
 const dial=modal.querySelector('.gauge')
 dial.style.setProperty('--amount',percent+'%');dial.textContent=percent+'%'
 modal.querySelector('output').textContent=+(count*minutes*24*percent/6000).toFixed(1)+' ساعة شهريًا'
 }
 modal.oninput=update;update()
 demo.onclick=()=>modal.showModal()
 modal.querySelector('button').onclick=()=>modal.close()
 modal.querySelector('a').onclick=()=>{modal.close();$('select').selectedIndex=4}
 box.replaceChildren(projectCard({title:'ZAKARIA Studio',description:'الموقع الذي تتصفّحه الآن · تصميم وتطوير وتجربة ثلاثية الأبعاد',url:location.origin+'/#home',image:'/share.jpg'},true),demo)
}
fallback()
if(configured)import('./db.js').then(async db=>{
 const data=await db.read()
 contact=safe(data.contact)||contact;setup()
 if(data.projects.length)box.replaceChildren(...data.projects.map(p=>projectCard(p)))
}).catch(()=>box.insertAdjacentHTML('beforeend','<p>تعذّر تحميل بقية الأعمال. حاول تحديث الصفحة.</p>'))
}


