import {chromium,firefox,webkit} from 'playwright'
import {mkdir} from 'node:fs/promises'
const engine=process.env.BROWSER_CHANNEL||'chrome'
const base=process.env.TOUR_URL||'http://127.0.0.1:3000/'
const output='qa/cinematic/'+engine
await mkdir(output,{recursive:true})
const browser=await (engine==='firefox'?firefox:engine==='webkit'?webkit:chromium).launch({...(engine==='firefox'||engine==='webkit'?{}:{channel:engine,args:['--enable-unsafe-swiftshader']}),timeout:120000})
const record=process.env.RECORD==='1'
const ctx=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:record?'no-preference':'reduce'})
const p=await ctx.newPage()
const failures=[]
p.on('pageerror',()=>failures.push('page error'))
p.on('response',r=>{if(r.status()>=400)failures.push([new URL(r.url()).pathname,r.status()])})
p.setDefaultTimeout(60000)
try{
 const r=await p.goto(base,{waitUntil:'domcontentloaded',timeout:100000}).catch(()=>null)
 console.log('status',r?.status(),engine)
 await p.locator('h1').first().waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('.art.ready').waitFor({timeout:120000}).catch(()=>{})
 console.log('WebGL2',await p.locator('.art.ready').count())
 if(!await p.locator('#home').count())throw Error('missing page')
 await p.waitForTimeout(1200)
 if(record)await p.screencast.start({path:'qa/cinematic/tour.webm',size:{width:1000,height:625},fps:24})
 await p.screenshot({path:output+'/opening.jpg',quality:90})
 await p.waitForTimeout(1400)
 for(const id of ['breakdown','web','shop','video','ai','automation','business','assembly','work','about','contact']){
   await p.evaluate(k=>document.getElementById(k).scrollIntoView({block:'start',behavior:'smooth'}),id)
   await p.waitForTimeout(record?1880:850)
   if(id==='automation'){await p.locator('.workflow button').click();await p.waitForTimeout(record?4600:500)}
   if(id==='shop'){await p.locator('.rotate input').press('ArrowRight')}
   if(['contact','automation','work'].includes(id))await p.screenshot({path:output+'/'+id+'.jpg',quality:86})
 }
 await p.locator('.wordmark').first().click()
 await p.waitForTimeout(1600)
 console.log('Console/network failures',JSON.stringify(failures))
 if(failures.length)process.exitCode=1
}finally{
 if(record)await p.screencast.stop().catch(()=>{})
 await ctx.close();await browser.close()
}
