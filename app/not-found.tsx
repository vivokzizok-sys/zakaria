import {language} from '@/lib/site'
export default async function Missing(){
 const lang=await language()
 return <main className="lost"><img width="70" src="/z.svg" alt="Z"/><span>404</span><h1>{{ar:'الصفحة غير موجودة',en:'Page not found',fr:'Page introuvable'}[lang]}</h1><a className="action" href="/">{{ar:'العودة إلى الرئيسية',en:'Back home',fr:'Accueil'}[lang]}</a></main>
}
