import {cookies} from 'next/headers'
export function origin(){
 const url=process.env.SITE_URL||'https://'+(process.env.VERCEL_ENV==='preview'?process.env.VERCEL_URL:process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL||'localhost:3000')
 return new URL(url).origin
}
export type Lang='ar'|'en'|'fr'
export async function language():Promise<Lang>{
 const v=(await cookies()).get('lang')?.value
 return v==='en'||v==='fr'?v:'ar'
}
