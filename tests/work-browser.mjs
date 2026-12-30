// Run with node tests/work-browser.mjs. All writes, media and contact endpoints
// are intercepted in a fresh browser context. No Firebase credentials needed.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const { build } = createRequire(require.resolve('tsx'))('esbuild')
const url = new URL(process.env.TEST_URL || 'http://127.0.0.1:3000')
const here = url.origin
const evidence = 'qa/cinematic'
await mkdir(evidence,{recursive:true})

// Mount the actual site components with isolated data, including an unpublished
// project. The project module uses stubbed server-only imports in this test.
const fixture = `
import {createRoot} from 'react-dom/client'
import Work from './components/Work'
import Brief from './components/Brief'
import './components/live.css'
import Page, {generateMetadata} from './app/work/[slug]/page'
import {getPublicData} from '@/lib/server/data'
const {projects,settings} = getPublicData()
const lang = document.documentElement.lang
const root = createRoot(document.querySelector('main'))
async function show(slug) {
  const props = {params:Promise.resolve({slug})}
  window.meta = await generateMetadata(props)
  root.render(await Page(props))
}
window.show = show
root.render(<><Work lang={lang} projects={location.search.includes('lab') ? [] : projects}/>
  <Brief lang={lang} settings={settings} configured={!location.search.includes('lab')}/></>)
`
const data = `
  const base = {id:'p1',slug:'first',title:'Motion test',description:'Studio test',category:'video',alt:'Car',
    gallery:['/sound.webp'],published:true,featured:true,image:'/speed.webp',technologies:['React'],date:'2026',
    challenge:'Challenge test',solution:'Solution test',implementation:'Implementation test',result:'Result test'}
  export function getPublicData() {
    const settings={name:'Test',whatsapp:'+15550100000',email:'example@example.invalid'}
    return {projects:[{...base,video:window.source},{...base,id:'p2',slug:'second',category:'web',title:'Website test'},
    {...base,id:'p3',slug:'private',published:false,title:'Hidden draft'}],settings}
  }
`
const {outputFiles} = await build({
  stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},
  alias:{'@':process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'memory',minify:true,
  define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'fixture',setup(builder) {
    const mocks = {
      '@/lib/server/data':data,
      '@/lib/site':'export const origin = () => "https://example.invalid";export const language=()=>document.documentElement.lang',
      'next/navigation':'export function notFound(){throw new Error("404")}',
    }
    builder.onResolve({filter:/.*/}, args => Object.hasOwn(mocks,args.path) ? {path:args.path,namespace:'mock'} : undefined)
    builder.onLoad({filter:/.*/,namespace:'mock'}, args => ({contents:mocks[args.path]}))
  }}],
})
const css = outputFiles.find(f=>f.path.endsWith('.css')).text
const js = outputFiles.find(f=>f.path.endsWith('.js')).text
const globals = await readFile('app/globals.css','utf8').catch(()=>`
  * {box-sizing:border-box;margin:0;padding:0}
  :root{--ink:white;--muted:#b9cbe3;--line:#354767;--bg:#030712;--panel:#081426;--cyan:#00d4ff;--gutter:6vw;--mono:monospace}
  body{background:var(--bg);color:var(--ink);font-family:Arial,sans-serif}
  button,input,textarea{font:inherit;background:none;border:none;color:inherit}
  a{color:inherit;text-decoration:none}`)
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'})
try {
  const context = await browser.newContext({viewport:{width:1366,height:850}})
  await context.addInitScript(() => {
    let clipboard = ''
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async value => {clipboard=value},readText:async () => clipboard,
    }})
  })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  const errors = []
  const sent = []
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{
    const request = route.request()
    const req = new URL(request.url())
    if (req.origin !== here) return route.abort()
    if (req.pathname === '/api/contact') {
      assert.equal(request.headers()['x-studio'],'1')
      sent.push(request.postDataJSON())
      return route.fulfill(sent.length === 1 ? {status:429,json:{error:'busy'}} : {json:{ok:true}})
    }
    if (req.pathname === '/') {
      const lang = req.searchParams.get('lang') || 'ar'
      return route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}" data-theme="midnight" data-motion="reduce"><meta charset="utf-8"/><style>${globals}\n${css}</style><main id="main"></main><script src="/test.js"></script></html>`})
    }
    if (req.pathname === '/test.js') return route.fulfill({contentType:'application/javascript',body:js})
    if (/^\/(?:assets\/)?[\w.-]+\.(webp|svg|woff2)$/.test(req.pathname))
      return route.fulfill({path:resolve('public',req.pathname.slice(1))}).catch(()=>route.abort())
    return route.abort()
  })
  const work = page.locator('#work')
  const brief = page.locator('#contact')
  const next = brief.locator('button[type="submit"]')
  const button = name => page.getByRole('button',{name,exact:true})
  const shot = (locator,slug) => locator.screenshot({path:evidence+'/work-'+slug+'.png',animations:'disabled'})
  await page.goto(here+'/?lab')
  const direct = brief.getByRole('link',{name:'راسلني على واتساب'})
  assert.equal(await direct.getAttribute('href'),'https://wa.me/15550100000')
  await direct.locator('img').evaluate(img=>img.decode())
  await work.getByRole('slider').focus()
  await page.keyboard.press('End')
  assert.equal(await work.getByRole('slider').inputValue(),'100')
  await page.keyboard.press('Home')
  await work.getByRole('slider').fill('42')
  await shot(work,'studio-lab')
  await work.locator('button').last().click()
  assert.equal(await work.getByRole('slider').count(),3)
  await work.getByRole('slider').first().fill('2')
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('brief',{detail:'ai'})))
  assert.ok(await brief.getByRole('radio',{name:'نظام ذكاء اصطناعي'}).isChecked())
  await shot(brief,'contact-ar')
  for (const width of [320,360,390,412,430,768,1024,1366,1440,1920,2560]) {
    await page.setViewportSize({width,height:860})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'overflow at '+width)
    if(width === 360) {
      await shot(work,'product-360')
      await shot(brief,'contact-360')
    }
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto(here+'/?lang=fr&brief=shop&lab#contact')
  await brief.getByRole('radio',{name:'Boutique en ligne',checked:true}).waitFor()
  await next.click()
  await next.click()
  await next.click()
  await brief.getByRole('radio').first().check()
  await next.click()
  async function fillDetails() {
    await brief.locator('[name=details]').fill('Test only / Test uniquement')
    await brief.locator('[name=name]').fill('Test')
    await brief.locator('[name=contact]').fill('example@example.invalid')
    await next.click()
  }
  await fillDetails()
  assert.equal(await brief.getByText(/indisponible/).count(),1)
  await shot(brief,'review-fr')
  await page.setViewportSize({width:1366,height:850})
  await page.goto(here+'/?lang=en')
  await work.locator('h3').first().waitFor()
  await page.evaluate(()=>document.documentElement.dataset.theme='arctic')
  await shot(work,'index-arctic')
  assert.doesNotMatch(await work.textContent(),/Hidden draft/)
  await work.getByRole('button',{name:/Websites/}).click()
  assert.equal(await work.locator('h3').first().textContent(),'Website test')
  await work.getByRole('button',{name:/All/}).click()
  await work.getByRole('button',{name:/Open full screen/}).click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getByRole('dialog').locator('img').getAttribute('src'),'/sound.webp')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({state:'hidden'})
  await brief.getByRole('radio').first().check()
  await next.click()
  await brief.getByRole('checkbox').first().check()
  await next.click()
  await brief.locator('[name=budget]').fill('100 DZD')
  await next.click()
  await button('Back').click()
  assert.equal(await brief.locator('[name=budget]').inputValue(),'100 DZD')
  await next.click()
  await brief.getByRole('radio').last().check()
  await next.click()
  await fillDetails()
  const wa = new URL(await brief.getByText('Open WhatsApp').getAttribute('href'))
  assert.equal(wa.pathname,'/15550100000')
  assert.match(wa.searchParams.get('text'),/100 DZD/)
  assert.match(await brief.getByText('Open email').getAttribute('href'),/^mailto:/)
  await button('Copy details').click()
  await brief.getByText('Details copied.').waitFor()
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),wa.searchParams.get('text'))
  await button('Send brief').click()
  await brief.getByText(/Too many/).waitFor()
  await button('Send brief').click()
  await brief.getByText(/received/).waitFor()
  assert.equal(sent.length,2)
  assert.deepEqual(sent[1].features,['Landing page'])
  await button('Start another brief').click()
  assert.equal(await brief.getByRole('radio',{checked:true}).count(),0)
  await page.evaluate(async()=>{
    const canvas = document.createElement('canvas')
    const stream = canvas.captureStream(20)
    const recorder = new MediaRecorder(stream,{mimeType:'video/webm'})
    const chunks = []
    recorder.ondataavailable = e=>chunks.push(e.data)
    recorder.start()
    const ctx = canvas.getContext('2d')
    for(let i=0;i<30;i++) { ctx.fillRect(i*8,0,6,20); await new Promise(r=>setTimeout(r,50)) }
    const done = new Promise(r=>recorder.onstop=r)
    recorder.stop()
    await done
    stream.getTracks().forEach(track=>track.stop())
    window.source = URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
    await window.show('first')
  })
  assert.equal(await page.evaluate(()=>window.meta.openGraph.url),'https://example.invalid/work/first')
  assert.equal(await page.evaluate(()=>window.meta.twitter.card),'summary_large_image')
  await button('Play').first().click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime > .05)
  await button('Pause').click()
  await button('Mute').click()
  assert.ok(await page.locator('video').evaluate(video => video.paused && video.muted))
  assert.equal(await page.getByText('Next project').locator('..').getAttribute('href'),'/work/second')
  assert.equal(await page.getByText('Start a similar project').getAttribute('href'),'/?brief=video#contact')
  await shot(page.locator('article'),'details')
  assert.equal(await page.evaluate(()=>window.show('private').catch(e=>e.message)),'404')
  assert.deepEqual(errors,[])
  console.log('PASS | 11 widths, AR/FR/EN, Lab, filters, gallery, project metadata, draft denial, video, contact flow, clipboard, draft links, mocked HTTP 429 + success')
} finally { await browser.close() }

