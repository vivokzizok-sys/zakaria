import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',timeout:120000})
try {
 const p=await browser.newPage({viewport:{width:1200,height:630}})
 const url=file=>pathToFileURL(resolve('public',file)).href
 await p.goto(url('z.svg'))
 const inline=async(path,type)=>'data:'+type+';base64,'+(await readFile('public/'+path)).toString('base64')
 await p.goto('about:blank')
 await p.setContent(`<meta charset="utf-8"><style>
 @font-face{font-family:man;src:url(${await inline('assets/latin.woff2','font/woff2')})}
 @font-face{font-family:ar;src:url(${await inline('assets/ar.woff2','font/woff2')})}
 body{margin:0;background:radial-gradient(ellipse 580px 490px at 27% 53%,#0049ad,#031535 59%,#030712);font-family:man,ar;color:white}
 img{position:absolute;width:680px;left:-20px;top:25px;filter:drop-shadow(0 8px 22px #006fff60)}
 .pool{position:absolute;left:100px;top:530px;background:radial-gradient(ellipse closest-side,#0082ff,#0045cc40,transparent);width:470px;height:41px}
 div.copy{position:absolute;top:128px;left:681px}
 h1{font-size:96px;margin:26px 0 6px;line-height:.98;font-weight:800;letter-spacing:-.065em}
 b{color:#1cbfff;font-size:73px;letter-spacing:.155em}p{font-size:24px;color:#bed0ec}
 small{font-size:15px;letter-spacing:.22em;color:#80dcff}
 </style><div class="pool"></div><img src="${await inline('core.webp','image/webp')}"><div class="copy"><small>ENGINEERING DIGITAL EXPERIENCES</small><h1>ZAKARIA</h1><b>STUDIO</b><p dir="rtl">تطوير المواقع · المونتاج · الأتمتة</p></div>`)
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:'public/social.jpg',quality:95})
}finally{await browser.close()}
