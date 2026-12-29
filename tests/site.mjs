// Run against a local production build, without production data.
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const base=process.env.TEST_URL||'http://127.0.0.1:3000'
const out='qa/cinematic/site'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',timeout:120000,args:['--enable-unsafe-swiftshader']})
const results=[],errors=[]
fs.mkdirSync(out,{recursive:true})
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const p=await ctx.newPage()
p.setDefaultTimeout(25000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
p.on('response',r=>{if(r.status()>=400) errors.push(r.url().split('?')[0]+' '+r.status())})
const snap=async(key,page=p)=>{
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(450)
  const path=out+'/'+key+'.jpg'
  await page.screenshot({path,quality:91,timeout:45000})
  return path
}
const check=(success,note)=>{results.push({pass:!!success,note});console.log(success?'PASS':'FAIL',note)}
const go=async(id)=>{await p.evaluate(k=>document.getElementById(k).scrollIntoView({behavior:'instant'}),id);await p.waitForTimeout(230)}
try{
 const resp=await p.goto(base,{waitUntil:'load',timeout:105000})
 const body=await resp.text()
 check(resp.status()===200&&body.includes('property="og:image"')&&body.includes('twitter:card')&&body.includes('application/ld+json')&&body.includes('width" content="1200"'),'initial HTML metadata')
 check(resp.headers()['content-security-policy']?.includes('nonce-')&&resp.headers()['x-frame-options']==='DENY','CSP nonce and frame policy')
 await p.locator('.art.ready canvas').waitFor({timeout:65000})
 check(true,'WebGL2 model ready')
 const widths=[[320,640],[360,780],[390,844],[412,915],[430,932],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[2560,1440]]
 for(const [width,height] of widths){
   await p.setViewportSize({width,height})
   await go('home')
   await snap('width-'+width)
   const metrics=await p.evaluate(()=>[document.documentElement.scrollWidth,Math.ceil(document.querySelector('.hero .actions').getBoundingClientRect().bottom)])
   check(metrics[0]<=width,'width '+width+' actual '+metrics+' (page width, CTA bottom)')
 }
 await p.setViewportSize({width:1440,height:900})
 for(const theme of ['arctic','aurora','midnight']){
   await p.locator('.select-box .icon').click()
   await p.getByRole('button',{name:new RegExp(theme,'i')}).click()
   await p.waitForTimeout(350)
   check(await p.locator('html').getAttribute('data-theme')===theme,theme)
   await snap(theme)
   await p.setViewportSize({width:390,height:844})
   await snap(theme+'-mobile')
   await p.setViewportSize({width:1440,height:900})
 }
 await p.locator('.hero a[href="#work"]').click()
 await p.waitForTimeout(500)
 check(await p.evaluate(()=>location.hash==='#work'),'Explore CTA')
 for(const id of ['home','breakdown','web','shop','video','ai','automation','business','assembly','work','about','contact']){
   await go(id)
   await snap('section-'+id)
   if(id==='automation'){
    await p.locator('.workflow button').click()
    await p.waitForTimeout(4700)
    check(await p.locator('.workflow .done').count()===6,'Six automation stages')
    await snap('completed-flow')
   }
   if(id==='shop'){
    await p.locator('.rotate input').press('End')
    check(await p.locator('.rotate input').inputValue()==='165','Product rotation control')
   }
 }
 for(const pc of [100,90,75,50,25,10,0]){
   await p.evaluate(a=>window.scrollTo({top:a*(document.body.scrollHeight-innerHeight)/100,behavior:'instant'}),pc)
   await snap('scroll-'+pc)
 }
 const ext=await p.evaluate(()=>{
  const gl=document.querySelector('.art canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_lose_context')
  if(!ext)return false
  ext.loseContext();setTimeout(()=>ext.restoreContext(),1600);return true
 })
 if(ext){
   await p.locator('.art:not(.ready)').waitFor({timeout:4500})
   await snap('context-loss')
   await p.locator('.art.ready').waitFor()
   check(true,'WebGL loss fallback and restoration')
 }
 const anchors=await p.evaluate(()=>Array.from(document.links).filter(a=>a.getAttribute('href')?.startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.href))
 check(anchors.length===0,'No broken section links '+anchors.join(','))
 for(const [l,name] of [['en','English'],['fr','Français'],['ar','العربية']]){
   await p.locator('.language').click()
   await p.getByRole('button',{name,exact:true}).click()
   await p.waitForSelector('html[lang="'+l+'"]',{timeout:45000})
   await p.locator('.art.ready').waitFor()
   check(await p.locator('html').getAttribute('dir')===(l==='ar'?'rtl':'ltr'),l+' language and direction')
   await snap('lang-'+l)
 }
 await p.setViewportSize({width:390,height:844})
 await p.locator('.burger').click()
 await p.locator('nav a[href="#about"]').click()
 check(await p.locator('nav').isHidden(),'Mobile menu opens and closes')
 await p.locator('.top .wordmark').click()
 await p.locator('.select-box .icon').click()
 await p.locator('.popover button').last().click()
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.reload()
 await p.locator('.art.ready').waitFor()
 check(await p.locator('html').getAttribute('data-motion')==='reduce','Motion preference persists')
 await ctx.close()
 const noGL=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 await noGL.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...rest){return k.includes('webgl')?null:f.call(this,k,...rest)}})
 await noGL.goto(base);await noGL.waitForTimeout(1400)
 await snap('no-webgl',noGL)
 check(await noGL.evaluate(()=>document.querySelector('.fallback').naturalWidth>0&&!document.querySelector('.art.ready')),'No WebGL')
 await noGL.close()
 const live=await browser.newPage({viewport:{width:1100,height:720}})
 await live.goto(base)
 await live.locator('.art.ready').waitFor()
 await live.waitForTimeout(1800)
 await live.mouse.move(240,220)
 const a=await live.screenshot()
 await live.mouse.move(1020,500,{steps:10})
 await live.waitForTimeout(1000)
 const b=await live.screenshot()
 check(!a.equals(b),'Live animation and pointer frames differ')
 await sharp(b).resize(850).jpeg().toFile(out+'/motion.jpg')
 for(const s of ['web','shop','ai','business','web','home']){
   await live.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),s)
   await live.waitForTimeout(1600)
   await snap('live-'+s,live)
 }
 await live.close()
 const api=await browser.newContext()
 for(const [path,status] of [['/admin',307],['/work/no-such-studio-demo',404],['/admin/login',200],['/robots.txt',200],['/sitemap.xml',200],['/social.jpg',200],['/manifest.webmanifest',200]]){
   const r=await api.request.get(base+path,{maxRedirects:0})
   check(r.status()===status,path+' '+r.status())
 }
 const unexpected=errors.filter(s=>!s.includes('context lost'))
 check(!unexpected.length,'No console errors')
 assert(results.every(x=>x.pass))
}finally{
 fs.writeFileSync(out+'/checks.json',JSON.stringify({results,errors},null,2))
 await browser.close()
}
