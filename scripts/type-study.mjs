import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const names=['ibm-plex-sans-arabic','alexandria','readex-pro','noto-sans-arabic','cairo','tajawal','space-grotesk','manrope','sora','geist','plus-jakarta-sans','ibm-plex-mono','jetbrains-mono']
fs.mkdirSync('qa/cinematic',{recursive:true})
const styles=names.map((name,i)=>{
 const dir=resolve('node_modules/@fontsource'+([0,5,11].includes(i)?'':'-variable')+'/'+name+'/files')
 const file=fs.readdirSync(dir).find(f=>f.includes('-'+(i<6?'arabic':'latin')+'-'+([0,5,11].includes(i)?i===11?'400':'700':'wght')+'-normal.woff2'))
 if(!file)throw Error(name)
 return '@font-face{font-family:test'+i+';src:url("'+pathToFileURL(resolve(dir,file))+'");font-weight:100 900}'
}).join('')
const html='<meta charset="utf-8"><style>'+styles+'body{background:#030712;color:#f4f8ff;font:15px sans-serif;margin:30px}div{height:69px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #1d314e}b{font-size:35px}</style>'+names.map((name,i)=>'<div>'+name+'<b style="font-family:test'+i+'">'+(i<6?'أبني المواقع. أصنع المشاهد. وأؤتمت الأعمال.':'ZAKARIA STUDIO  /  01:29  —  09')+'</b></div>').join('')
fs.writeFileSync('qa/cinematic/type.html',html)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:980,height:985}})
 await p.goto(pathToFileURL(resolve('qa/cinematic/type.html')).href)
 await p.evaluate(()=>document.fonts.ready)
 console.log(await p.evaluate(()=>Array.from(document.fonts).map(f=>f.status)))
 await p.screenshot({path:'qa/cinematic/typography.png'})
}finally{await browser.close()}
