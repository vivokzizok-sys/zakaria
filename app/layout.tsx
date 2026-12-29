import type { Metadata } from "next"
import { cookies,headers } from "next/headers"
import {language,origin} from "@/lib/site"
import {getPublicData} from "@/lib/server/data"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(origin()), title: "ZAKARIA STUDIO",
  icons:{icon:"/z.svg",apple:"/apple-touch-icon.png"},
  manifest:'/manifest.webmanifest',
}
export default async function RootLayout({children}:{children:React.ReactNode}){
 const [lang,cookie,{settings},h]=await Promise.all([language(),cookies(),getPublicData(),headers()])
 const theme=cookie.get('theme')?.value
 return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'} data-theme={['midnight','arctic','aurora'].includes(theme||'')?theme:settings.theme} data-motion={cookie.get('motion')?.value==='reduce'?'reduce':'full'}>
 <head>
   <link rel="preload" as="font" href="/assets/ar.woff2" type="font/woff2" crossOrigin="anonymous"/>
   <link rel="preload" as="font" href="/assets/latin.woff2" type="font/woff2" crossOrigin="anonymous"/>
   <meta name="theme-color" content="#030712"/>
   <meta name="csp-nonce" content={h.get('x-nonce')||''}/>
 </head>
 <body>{children}</body></html>
}
