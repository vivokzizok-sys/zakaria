export const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID}
export const uid=import.meta.env.VITE_ADMIN_UID
export const configured=Boolean(uid&&Object.values(config).every(Boolean))
export function safe(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:''}catch{return ''}
}
export function projectCard(p,local=false){
 const card=document.createElement('a'),img=new Image(),title=document.createElement('h3'),desc=document.createElement('p')
 card.className='card'
 if(local)card.href=p.url
 else if(safe(p.url)){card.href=safe(p.url);card.target='_blank';card.rel='noopener noreferrer'}
 img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer'
 img.onerror=()=>{img.onerror=null;img.src='/hero.webp'}
 img.src=safe(p.image)||(local?p.image:'/hero.webp')
 title.textContent=p.title+' ↖';desc.textContent=p.description
 card.append(img,title,desc)
 return card
}
