import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:8905/portfolio/'
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const report=[]
await mkdir('../qa-evidence',{recursive:true})
const routes=['','about/','work/','work/lupus-cortex/','work/agrifusion-bd/','work/hallmate/','services/','insights/','contact/']
try{
 for(const width of [320,375,430,768,1024,1366,1920]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[],db=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/supabase\.co/.test(r.url()))db.push(r.url())})
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())})
  for(const route of routes){
   assert.equal((await page.goto(base+route,{waitUntil:'domcontentloaded'})).status(),200,route)
   await page.locator('main h1').waitFor()
   const overflow=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,offenders:[...document.querySelectorAll('main *,header *,footer *')].map(el=>({el,rect:el.getBoundingClientRect()})).filter(x=>x.rect.width>0&&x.rect.right>innerWidth+2).slice(0,8).map(x=>({tag:x.el.tagName,className:typeof x.el.className==='string'?x.el.className:'svg',right:Math.round(x.rect.right)}))}));assert.ok(overflow.width<=width+1,'Overflow '+route+' '+width+' '+JSON.stringify(overflow))
   assert.equal(await page.locator('main h1').count(),1)
   if((width===375||width===1366)&&['','work/lupus-cortex/','about/'].includes(route))await page.screenshot({path:'../qa-evidence/'+(route.replaceAll('/','-')||'home')+'-'+width+'.png'})
   report.push({route,width,passed:true})
  }
  await page.goto(base)
  await page.getByRole('button',{name:'Explore with me',exact:false}).click()
  assert.ok(await page.locator('#guide-links').isVisible())
  assert.equal(await page.locator('.editorial-hero canvas').count(),0)
  await page.goto(base+'work/')
  await page.getByRole('searchbox',{name:'Search projects'}).fill('Hallmate')
  assert.equal(await page.locator('.project-card').count(),1)
  await page.goto(base+'services/')
  await page.getByRole('tab',{name:/Data Analytics & AI/}).click()
  assert.equal(await page.getByRole('tab',{name:/Data Analytics & AI/}).getAttribute('aria-selected'),'true')
  await page.getByRole('tab',{name:/Data Analytics & AI/}).press('ArrowRight')
  assert.equal(await page.getByRole('tab',{name:/Technology & Innovation/}).getAttribute('aria-selected'),'true')
  await page.goto(base+'contact/')
  await page.getByRole('button',{name:'Open email draft',exact:false}).click()
  assert.ok(await page.getByText('Please enter your name.').isVisible())
  await page.goto(base+'studio/')
  await page.getByRole('heading',{name:'Portfolio Studio'}).waitFor()
  assert.equal(await page.getByRole('button',{name:'Publish changes'}).count(),0)
  assert.equal(await page.locator('meta[name="robots"][content="noindex,nofollow"]').count(),1)
  assert.ok(await page.getByRole('button',{name:'Sign in with GitHub token'}).isVisible())
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Studio overflow '+width)
  assert.deepEqual(db,[])
  assert.deepEqual(errors,[])
  await page.close()
 }
 // Check database-free CMS write/read contract using a simulated GitHub API.
 const data=JSON.parse(await readFile('../portfolio-data.json','utf8'))
 assert.ok(data.length>=14,'Complete authoritative data seed')
 let published=structuredClone(data),sha='initial-sha',owner=false,uploads=[]
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',acceptDownloads:true})
 const page=await context.newPage()
 await page.route('https://api.github.com/**',async route=>{
  const req=route.request(),u=new URL(req.url()),method=req.method()
  const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)})
  if(u.pathname==='/user')return json({login:owner?'rakatashraf':'another-user'})
  if(u.pathname==='/repos/rakatashraf/portfolio')return json({permissions:{push:true}})
  if(u.pathname.endsWith('/contents/portfolio-data.json')){
   if(method==='GET')return json({sha,content:Buffer.from(JSON.stringify(published)).toString('base64')})
   const p=req.postDataJSON();assert.equal(p.sha,sha);assert.equal(p.branch,'main')
   published=JSON.parse(Buffer.from(p.content,'base64').toString());sha='updated-sha';return json({content:{sha}})
  }
  if(u.pathname.endsWith('/contents/assets/uploads')&&method==='GET')return json(uploads)
  if(u.pathname.includes('/contents/assets/uploads/')&&method==='PUT'){const p=req.postDataJSON();assert.equal(Buffer.from(p.content,'base64').subarray(0,4).toString('hex'),'89504e47');uploads.push({name:u.pathname.split('/').pop(),path:u.pathname.split('/contents/')[1],sha:'media-sha'});return json({content:{sha:'media-sha'}})}
  return json({error:'unexpected mock request'},404)
 })
 await page.route(base+'portfolio-data.json',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(published)}))
 page.on('dialog',d=>d.accept())
 await page.goto(base+'studio/')
 await page.getByLabel('GitHub fine-grained access token').fill('mock-non-owner')
 await page.getByRole('button',{name:'Sign in with GitHub token'}).click()
 await page.getByText('Only the repository owner can enter Studio.',{exact:false}).waitFor()
 owner=true
 await page.getByLabel('GitHub fine-grained access token').fill('mock-owner-not-a-real-token')
 await page.getByRole('button',{name:'Sign in with GitHub token'}).click()
 await page.getByRole('heading',{name:'Workspace overview'}).waitFor()
 await page.getByRole('button',{name:/Profile & personal brand/}).click()
 await page.getByLabel('Headline',{exact:false}).fill('QA static publishing verification')
 await page.getByRole('button',{name:'Preview selected record'}).click()
 await page.getByText('QA static publishing verification',{exact:true}).waitFor()
 await page.getByRole('button',{name:'Publish changes'}).click()
 await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 assert.equal(published.find(c=>c.section==='profile').items[0].headline,'QA static publishing verification')
 await page.getByRole('button',{name:'Media library',exact:true}).click()
 await page.locator('input[type=file]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jcZkAAAAASUVORK5CYII=','base64')})
 await page.getByRole('button',{name:'Upload file',exact:true}).click()
 await page.getByText('Uploaded to GitHub.',{exact:false}).waitFor()
 assert.equal(uploads.length,1)
 await page.getByRole('button',{name:'Sign out'}).click()
 assert.equal(await page.getByRole('button',{name:'Publish changes'}).count(),0)
 await page.goto(base)
 await page.getByRole('heading',{name:'QA static publishing verification'}).waitFor()
 assert.equal(await page.evaluate(()=>localStorage.length),0)
 report.push({mockGithubOwnerAuth:true,mockNonOwnerRejected:true,mockPublishReload:true,mockMediaUpload:true})
 await context.close()
 // Optional real sourced model and forced fallback.
 const p=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'})
 await p.goto(base+'work/lupus-cortex/')
 await p.getByRole('button',{name:'Load 3D illustration'}).click()
 await p.locator('.project-scene canvas').waitFor({timeout:30000})
 await p.getByRole('button',{name:'Rotate model right'}).click()
 await p.getByRole('group',{name:'Illustration layers'}).getByRole('button').nth(1).click()
 await p.screenshot({path:'../qa-evidence/optional-3d.png',timeout:60000})
 await p.close()
 const fallback=await browser.newPage({reducedMotion:'reduce'})
 await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2')return null;return original.call(this,type,...args)}})
 await fallback.goto(base+'work/lupus-cortex/')
 await fallback.getByRole('button',{name:'Load 3D illustration'}).click()
 await fallback.locator('.project-scene-fallback').waitFor()
 await fallback.close()
 report.push({optional3d:true,webglFallback:true})
 // Record axe results; no unsupported certification or performance claim.
 const ax=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'})
 const axePath=new URL('../node_modules/axe-core/axe.min.js',import.meta.url).pathname
 const a11y=[]
 for(const route of [...routes,'studio/']){
  await ax.goto(base+route);await ax.locator('main h1').waitFor()
  await ax.addScriptTag({path:axePath})
  const result=await ax.evaluate(async()=>await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}))
  a11y.push({route,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))})
 }
 await writeFile('../qa-evidence/accessibility.json',JSON.stringify(a11y,null,2))
 console.log('Accessibility findings',JSON.stringify(a11y.map(x=>({route:x.route,violations:x.violations.map(v=>[v.id,v.impact,v.nodes.length])}))))
 assert.ok(!a11y.some(x=>x.violations.some(v=>v.impact==='critical')),'Critical accessibility violation')
 await ax.close()
 report.push({accessibilityScan:true})
}finally{await writeFile('../qa-evidence/report.json',JSON.stringify(report,null,2));await browser.close()}
console.log('Browser regression checks passed',report.length)
