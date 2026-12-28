import {configured,safe,uid,projectCard} from './shared.js'
const root=document.querySelector('#admin')
root.innerHTML='<a href="/">← ZAKARIA Studio</a><h2>إدارة الأعمال</h2><form id="login"><label>البريد الإلكتروني<input required type="email" autocomplete="username" dir="ltr"></label><label>كلمة المرور<input required type="password" autocomplete="current-password" dir="ltr"></label><button class="btn blue">تسجيل الدخول</button><output></output></form>'
const login=root.querySelector('form')
if(!configured){
 login.querySelector('output').textContent='تسجيل الدخول غير متاح قبل ربط Firebase بحساب المالك.'
 for(const field of login.elements)field.disabled=true
}else init().catch(()=>login.querySelector('output').textContent='تعذّر الاتصال بالخدمة. أعد تحميل الصفحة.')
async function init(){
 const [db,authLib]=await Promise.all([import('./db.js'),import('firebase/auth')])
 const auth=authLib.initializeAuth(db.app,{persistence:authLib.browserSessionPersistence})
 await auth.authStateReady()
 async function check(){
 if(auth.currentUser?.uid!==uid){await authLib.signOut(auth);throw Error()}
 manage(db,async()=>{await authLib.signOut(auth);location.reload()})
 }
 login.onsubmit=async e=>{
 e.preventDefault()
 const [email,pw,submit]=login.elements
 submit.disabled=true
 try{await authLib.signInWithEmailAndPassword(auth,email.value.trim(),pw.value);await check()}
 catch{pw.value='';login.querySelector('output').textContent='تعذّر الدخول. تحقق من الحساب والاتصال.'}
 finally{submit.disabled=false}
 }
 if(auth.currentUser)await check()
}
function manage(db,logout){
 root.innerHTML=`<div class="buttons"><a href="/">عرض الموقع</a><button class="btn dark">تسجيل الخروج</button></div>
 <h2>إدارة المشاريع</h2>
 <form id="profile"><label>رابط التواصل (واتساب أو حسابك العام)<input dir="ltr" name="contact" type="url" required pattern="https://.+" placeholder="https://wa.me/…"></label><button class="btn outline">تحديث رابط التواصل</button><output></output></form>
 <h3>بيانات المشروع</h3>
 <form id="edit"><label>رابط مشروع عام<input dir="ltr" name="url" type="url" required maxlength="2000" pattern="https://.+"></label>
 <small>عند مغادرة الحقل يُرسل الرابط العام إلى Microlink لجلب معاينته. لا تضع روابط خاصة.</small>
 <label>الاسم<input required name="titleText" maxlength="110"></label><label>وصف المشروع<textarea name="description" maxlength="400"></textarea></label>
 <label>رابط صورة الغلاف<input name="image" dir="ltr" type="url" maxlength="2000" pattern="https://.+"></label>
 <img hidden width="230" alt="معاينة الغلاف">
 <button class="btn blue">حفظ ونشر</button><button type="reset">إلغاء التعديل</button><output></output></form><h3>الأعمال المنشورة</h3><div id="projects"></div>`
 root.querySelector('button').onclick=logout
 const form=root.querySelector('#edit'),profile=root.querySelector('#profile'),box=root.querySelector('#projects'),msg=form.querySelector('output'),img=form.querySelector('img')
 let id,request
 function preview(){img.hidden=!safe(form.image.value);if(!img.hidden)img.src=form.image.value}
 form.image.oninput=preview
 img.onerror=()=>{img.hidden=true;msg.textContent='تعذّر عرض الصورة. اختر رابطًا مباشرًا آخر.'}
 form.onreset=()=>{id=null;request?.abort();img.hidden=true;msg.textContent=''}
 form.url.oninput=()=>request?.abort()
 form.url.onchange=async()=>{
 const url=safe(form.url.value)
 if(!url)return
 request=new AbortController()
 const signal=request.signal
 msg.textContent='جارٍ جلب المعاينة…'
 try{
 const res=await fetch('https://api.microlink.io/?screenshot=true&url='+encodeURIComponent(url),{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])})
 const {data}=await res.json()
 if(signal.aborted)return
 if(!form.titleText.value)form.titleText.value=(data.title||'').slice(0,110)
 if(!form.description.value)form.description.value=(data.description||'').slice(0,400)
 const cover=safe(data.image?.url)||safe(data.screenshot?.url)
 if(!cover||cover.length>2000)throw Error()
 if(!form.image.value||id)form.image.value=cover
 preview();msg.textContent='راجع البيانات قبل النشر.'
 }catch{if(!signal.aborted)msg.textContent='تعذّر جلب المعاينة. يمكنك إدخال البيانات يدويًا.'}
 }
 profile.onsubmit=async e=>{
 e.preventDefault();const out=profile.querySelector('output')
 try{const url=safe(profile.contact.value);if(!url)throw Error();await db.setContact(url);out.textContent='تم الحفظ.'}catch{out.textContent='تعذّر الحفظ. تحقق من الرابط والصلاحيات.'}
 }
 form.onsubmit=async e=>{
 e.preventDefault();request?.abort()
 const url=safe(form.url.value),image=safe(form.image.value),title=form.titleText.value.trim()
 if(!url||!title||(form.image.value&&!image)){msg.textContent='تحقق من الاسم والروابط.';return}
 const button=form.querySelector('button')
 button.disabled=true
 try{await db.save(id,{url,image,title,description:form.description.value.trim()});form.reset();msg.textContent='تم النشر.';await refresh()}
 catch{msg.textContent='فشل الحفظ. تحقق من الصلاحيات والاتصال.'}
 finally{button.disabled=false}
 }
 async function refresh(){
 try{
 const data=await db.read()
 profile.contact.value=data.contact||''
 box.replaceChildren()
 for(const item of data.projects){
 const wrapper=document.createElement('div')
 wrapper.innerHTML='<div class="buttons"><button class="btn outline">تعديل</button><button class="btn dark">حذف</button></div>'
 wrapper.prepend(projectCard(item))
 const [edit,del]=wrapper.querySelectorAll('button')
 edit.onclick=()=>{form.reset();id=item.id;form.titleText.value=item.title;for(const k of ['url','image','description'])form[k].value=item[k];preview();form.url.focus()}
 del.onclick=async()=>{if(confirm('حذف المشروع من الموقع؟')){try{await db.remove(item.id);if(id===item.id)form.reset();await refresh()}catch{alert('فشل الحذف.')}}}
 box.append(wrapper)
 }
 }catch{box.textContent='تعذّر تحميل البيانات. تحقق من قواعد Firestore.'}
 }
 refresh()
}
