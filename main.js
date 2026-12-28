import {createIcons,ArrowUpLeft,Menu,Moon,Sun,MessageCircle,ChevronDown,Mouse,Clapperboard,PanelsTopLeft,ShoppingBag,BrainCircuit,Workflow} from 'lucide'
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
 $('#list').insertAdjacentHTML('beforeend','<details name="service" '+(!i?'open':'')+'><summary>'+head+'</summary><p>'+desc+'</p></details>')
 $('select').add(new Option(title,title))
 $('#strip').lastElementChild.onclick=()=>{$('#list').children[i].open=true}
})
function theme(dark){
 document.documentElement.classList.toggle('night',dark)
 $('#theme').innerHTML=dark?'<i data-lucide="sun"></i>':'<i data-lucide="moon"></i>'
 createIcons({icons:{ArrowUpLeft,Menu,Moon,Sun,MessageCircle,ChevronDown,Mouse,Clapperboard,PanelsTopLeft,ShoppingBag,BrainCircuit,Workflow}})
}
theme(localStorage.theme==='night')
$('#theme').onclick=()=>{const night=!document.documentElement.classList.contains('night');localStorage.theme=night?'night':'day';if(document.startViewTransition && motion)document.startViewTransition(()=>theme(night));else theme(night)}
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
 if(motion && scrollY<innerHeight*1.2) $('.art img').style.transform='translateY('+scrollY*.12+'px) rotate('+scrollY*.024+'deg)'
}
addEventListener('scroll',scrollPage,{passive:true});scrollPage()
if(motion && (navigator.deviceMemory||8)>=4){
 const lazy=new IntersectionObserver(([e])=>{if(e.isIntersecting){lazy.disconnect();import('./scene.js').then(m=>m.start($('#stage'))).catch(()=>{})}},{rootMargin:'300px'})
 lazy.observe($('#stage'))
}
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
function fallback(){box.replaceChildren(projectCard({title:'ZAKARIA Studio',description:'الموقع الذي تتصفّحه الآن · تصميم وتطوير وتجربة ثلاثية الأبعاد',url:location.origin+'/#home',image:'/share.jpg'},true))}
fallback()
if(configured)import('./db.js').then(async db=>{
 const data=await db.read()
 contact=safe(data.contact)||contact;setup()
 if(data.projects.length)box.replaceChildren(...data.projects.map(p=>projectCard(p)))
}).catch(()=>box.insertAdjacentHTML('beforeend','<p>تعذّر تحميل بقية الأعمال. حاول تحديث الصفحة.</p>'))
}


