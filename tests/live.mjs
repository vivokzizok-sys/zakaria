// Against a local preview with default contact settings.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const base=process.env.TEST_URL||'http://127.0.0.1:3000'
const dir=process.env.TEST_DIR||'qa/live'
await fs.mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',timeout:120000,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:820}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url().split('?')[0])})
 const go=async(id,offset=0)=>{
   await page.evaluate(([id,offset])=>{
     const top=document.getElementById(id).getBoundingClientRect().top+scrollY+offset
     window.scrollTo({top,behavior:'instant'})
   },[id,offset])
   await page.waitForTimeout(350)
 }
 const shot=async name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:88,timeout:45000})
 const travel=id=>page.locator('#'+id).evaluate(el=>getComputedStyle(el).getPropertyValue('--travel'))
 const url=new URL(base)
 url.hash='work'
 await page.goto(url.href,{timeout:120000,waitUntil:'domcontentloaded'})
 await page.locator('#work.in-view').waitFor({timeout:120000})
 await page.evaluate(()=>document.fonts.ready)
 for(const id of ['work','about','contact','breakdown']){
   await go(id)
   if(id==='about'){
     await page.waitForFunction(()=>document.querySelector('.atlas canvas').width!==600)
   }
   await shot(id)
   const start=await travel(id)
   await go(id, -270)
   assert.ok(+await travel(id)<+start,id+' tracks reverse scroll')
   await go(id)
   assert.equal(await travel(id),start)
   console.log('PASS',id,'scroll',start)
 }
 await go('about')
 const frame=()=>page.locator('.atlas canvas').evaluate(el=>el.toDataURL().length)
 const initial=await frame()
 await go('about',230)
 assert.notEqual(await frame(),initial)
 await page.locator('#about summary').nth(2).click()
 assert.ok(await page.locator('#about details').nth(2).evaluate(el=>el.open))
 await go('contact')
 const wa=page.locator('#contact a[href^="https://wa.me/"]').first()
 assert.ok(await wa.isVisible())
 assert.ok(await wa.locator('img').evaluate(el=>el.naturalWidth>0))
 assert.equal(new URL(await wa.getAttribute('href')).hostname,'wa.me')
 assert.equal(await page.locator('.top nav a[aria-current]').getAttribute('href'),'#contact')
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900]]){
   await page.setViewportSize({width,height})
   for(const id of ['breakdown','work','about','contact']){
      await go(id)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      if(width===390)await shot(id+'-phone')
   }
   console.log('PASS',width,'px')
 }
 for(const theme of ['arctic','aurora']){
   await page.locator('.select-box .icon').click()
   await page.getByRole('button',{name:new RegExp(theme,'i')}).click()
   await page.waitForTimeout(700)
   await go('about')
   await shot('about-'+theme)
   await go('contact')
   await shot('contact-'+theme)
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await go('about')
 const still=await frame()
 await go('about',240)
 assert.equal(await frame(),still)
 assert.equal(+await travel('about'),.5)
 assert.deepEqual(errors,[])
 console.log('PASS globe, accordion, WhatsApp, navigation, themes, reduced motion, no page errors')
}finally{await browser.close()}
