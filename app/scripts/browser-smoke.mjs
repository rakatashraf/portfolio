import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:8905/portfolio/'
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const report=[]
await mkdir('../qa-evidence',{recursive:true})
const routes=['','about/','work/','work/lupus-cortex/','work/agrifusion-bd/','work/hallmate/','work/luxeparlour/','services/','insights/','contact/']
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

   if(route===''){
    const frame=page.locator('.editorial-portrait')
    await frame.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
    const hero=await frame.evaluate(el=>{
     const style=getComputedStyle(el),rect=el.getBoundingClientRect()
     const title=document.querySelector('#hero-title').getBoundingClientRect()
     const photo=el.querySelector('.portrait-photo')
     const extension=el.querySelector('.portrait-extension')
     const face=photo.getBoundingClientRect()
     const topOfFace=face.top+.17*face.height,bottomOfFace=face.top+.91*face.height
     const clear=[...document.querySelectorAll('.portrait-summary,.portrait-contact')].every(side=>{
      const r=side.getBoundingClientRect()
      return r.bottom<=topOfFace || r.top>=bottomOfFace || r.right<=face.left || r.left>=face.right
     })
     return {
      unframed:style.backgroundColor==='rgba(0, 0, 0, 0)' && style.borderWidth==='0px' &&
       style.padding==='0px' && style.boxShadow==='none' && !el.querySelector('figcaption'),
      masked:style.maskImage!=='none' && getComputedStyle(photo).maskImage!=='none',
      aligned:!extension || (extension.naturalWidth===1122 && extension.alt==='' &&
       face.width>rect.width*.53 && face.width<rect.width*.56 && bottomOfFace<rect.top+rect.height*.42),
      inView:rect.width>0 && rect.top>=document.querySelector('.site-nav').getBoundingClientRect().bottom &&
       topOfFace>=title.bottom && Math.abs(rect.left+rect.width/2-innerWidth/2)<2 &&
       rect.left>=0 && rect.right<=innerWidth && clear,
      alt:photo.alt
     }
    })
    assert.ok(hero.unframed && hero.masked && hero.aligned && hero.inView && hero.alt,'Home portrait at '+width+'px '+JSON.stringify(hero))
    await page.locator('.cinematic-hero').screenshot({path:'../qa-evidence/hero-'+width+'.png'})
   }
  if(width===1366){
   const colorAudit=await page.evaluate(()=>{
    const rgb=(hex)=>'rgb('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')+')';
    const palette=new Set(['#FAF9F6','#FFFFFF','#F0F1ED','#182722','#14241F','#236458','#B9E6D6','#53635D','#D7DCD6'].map(rgb));
    const dark=new Set(['#182722','#14241F','#236458','#53635D'].map(rgb));
    const light=new Set(['#FFFFFF','#FAF9F6','#F0F1ED','#B9E6D6','#D7DCD6'].map(rgb));
    const selected=[...document.querySelectorAll('main h1,main h2,main h3,main p,main label,main dt,main dd,main figcaption,.site-footer a,.site-footer p')].filter(el=>el.getClientRects().length&&el.textContent.trim());
    const fails=[];
    for(const el of selected){
     const color=getComputedStyle(el).color;
     if(!palette.has(color)){fails.push({text:el.textContent.trim().slice(0,70),color,reason:'unapproved foreground'});continue}
     let bg;for(let node=el;node;node=node.parentElement){const st=getComputedStyle(node);if(st.backgroundImage!=='none')break;if(palette.has(st.backgroundColor)){bg=st.backgroundColor;break}}
     if(bg&&((light.has(bg)&&!dark.has(color))||(dark.has(bg)&&!light.has(color))))fails.push({text:el.textContent.trim().slice(0,70),color,bg,reason:'wrong foreground tone'})
    }
    return fails;
   });assert.deepEqual(colorAudit,[],'Sitewide surface contrast '+route+' '+JSON.stringify(colorAudit));
  }
   if(route.startsWith('work/')&&route!=='work/'){assert.equal(await page.getByRole('heading',{name:'Optional 3D illustration',exact:true}).count(),0);assert.equal(await page.locator('.technical-demo,.project-scene').count(),0)}
   if(['work/agrifusion-bd/','work/hallmate/','work/luxeparlour/'].includes(route)){
    const expected={'work/agrifusion-bd/':'agrifusion-fields.webp','work/hallmate/':'hallmate-cover.webp','work/luxeparlour/':'luxe-cover.webp'}[route]
    const cover=page.locator('.project-evidence-cover').first()
    await cover.waitFor()
    assert.ok((await cover.getAttribute('src')).endsWith(expected),'Correct original project cover '+route)
    await cover.evaluate(img=>img.decode())
    assert.ok(await cover.evaluate(img=>img.naturalWidth>300),'Cover decoded '+route)
    const images=page.locator('[aria-labelledby="project-gallery"] img')
    assert.ok(await images.count()>=2,'Original project gallery '+route)
    if(width===1366)for(const img of await images.all()){await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());assert.ok(await img.evaluate(el=>el.naturalWidth>300))}
    await page.evaluate(()=>window.scrollTo(0,0))
   }
   if((width===375||width===1366)&&['','work/lupus-cortex/','work/agrifusion-bd/','work/hallmate/','work/luxeparlour/','work/','about/'].includes(route))await page.screenshot({path:'../qa-evidence/'+(route.replaceAll('/','-')||'home')+'-'+width+'.png'})
   report.push({route,width,passed:true})
  }
  await page.goto(base)
  await page.locator('#featured-title').waitFor()
  assert.equal(await page.locator('.site-nav .brand, .site-nav .brand-name, .site-nav .brand-mark').count(),0,'Navigation contains no personal brand link')
  const paletteCheck=await page.evaluate(()=>{const approved=new Set(['rgb(250, 249, 246)','rgb(255, 255, 255)','rgb(240, 241, 237)','rgb(24, 39, 34)','rgb(20, 36, 31)','rgb(35, 100, 88)','rgb(185, 230, 214)','rgb(83, 99, 93)','rgb(215, 220, 214)']);return [...document.querySelectorAll('[data-home-tone]')].every(el=>approved.has(getComputedStyle(el).backgroundColor))&&[...document.querySelectorAll('[data-home-tone=white] h2,[data-home-tone=white] h3,[data-home-tone=white] p')].every(el=>['rgb(24, 39, 34)','rgb(35, 100, 88)','rgb(83, 99, 93)'].includes(getComputedStyle(el).color))});assert.ok(paletteCheck,'Approved section colors and dark text on white')
  if(width<=980){const menu=page.getByRole('button',{name:'Open menu'});await menu.click();assert.ok(await page.locator('#primary-menu').isVisible());await page.getByRole('button',{name:'Close menu'}).click()}
  assert.ok(await page.evaluate(()=>Boolean(document.getElementById('featured-projects').compareDocumentPosition(document.getElementById('snapshot-title')) & Node.DOCUMENT_POSITION_FOLLOWING)),'Work precedes overview in DOM')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()),'#faf9f6','Editorial palette applied')
  await page.getByRole('button',{name:'Explore with me',exact:false}).click()
  assert.ok(await page.locator('#guide-links').isVisible())
  assert.equal(await page.locator('.immersive-controls,.reference-journey').count(),0,'No cinematic tour')
  await page.locator('#living-title').waitFor()
  assert.equal(await page.locator('.living-projects .living-project').count(),2,'Existing project links integrated into Sylva composition')
  assert.equal(await page.locator('#home-research .immersive-controls,.living-motion').count(),0)
  assert.equal(await page.getByText('Applied intelligence / 03',{exact:true}).count(),0)
  assert.equal(await page.locator('.living-visual iframe').count(),0,'Reduced motion uses static fallback')
  assert.equal(await page.locator('.editorial-hero canvas.constellation-field').count(),1)
  assert.equal(await page.locator('[data-home-tone]:not([data-home-tone=white]) > canvas[data-ambient]').count(),9)
  assert.equal(await page.locator('[data-home-tone=white] > canvas[data-ambient]').count(),0)
  assert.equal(await page.locator('[data-home-tone] .eyebrow').filter({hasText:/^0[1-9] \/|^10 \//}).count(),0)
  const navGeometry=await page.evaluate(()=>{const el=document.querySelector('.site-nav'),r=el.getBoundingClientRect(),s=getComputedStyle(el);return {delta:Math.abs((r.left+r.right)/2-innerWidth/2),left:r.left,right:r.right,width:r.width,viewport:innerWidth,position:s.position,transform:s.transform,margin:s.marginInlineStart,cssLeft:s.left,cssRight:s.right}});assert.ok(navGeometry.delta<2,'Centered glass navigation '+JSON.stringify(navGeometry));assert.ok(navGeometry.left>=8&&navGeometry.right<=width-8,'Floating nav has side margins')
  await page.goto(base+'work/')
  await page.getByRole('searchbox',{name:'Search projects'}).fill('Hallmate')
  assert.equal(await page.locator('.project-card').count(),1)
  await page.goto(base+'services/')
  const capabilitySources=[]
  for(const [index,key] of ['product','business','data','technology'].entries()){
   await page.getByRole('tab').nth(index).click()
   const img=page.locator('.capability-image');await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());assert.ok(await img.evaluate(el=>el.naturalWidth>=600));const src=await img.getAttribute('src');assert.ok(src.endsWith('/capabilities/'+key+'.webp'));assert.ok(await img.getAttribute('alt'));capabilitySources.push(src);assert.equal(await page.locator('.services-panel .project-visual').count(),0)
   if(width===1366)await page.locator('.vanta-feature').screenshot({path:'../qa-evidence/capability-'+key+'.png'})
  }
  assert.equal(new Set(capabilitySources).size,4)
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
 const motionPage=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'})
 const motionErrors=[];motionPage.on('pageerror',e=>motionErrors.push(e.message))
 await motionPage.goto(base)
 await motionPage.locator('#featured-title').waitFor()
 await motionPage.waitForFunction(()=>document.querySelectorAll('canvas[data-ambient]').length===9&&document.querySelector('.featured-copy[data-scroll-layer]'))
 await motionPage.evaluate(()=>{const el=document.querySelector('.featured-copy');window.scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*.82,behavior:'instant'})})
 await motionPage.waitForFunction(()=>{const n=Number(document.querySelector('.featured-copy').style.getPropertyValue('--scene-alpha'));return n>.28&&n<.98})
 await motionPage.evaluate(()=>{const el=document.querySelector('.featured-copy');window.scrollTo({top:scrollY+el.getBoundingClientRect().top-200,behavior:'instant'})})
 await motionPage.waitForFunction(()=>Number(document.querySelector('.featured-copy').style.getPropertyValue('--scene-alpha'))>.95)
 await motionPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 assert.equal(await motionPage.locator('[data-motion-toggle],.constellation-toggle').count(),0,'No manual motion toggle')
 assert.equal(await motionPage.getByRole('button',{name:/^(Pause|Resume)( ambient)? motion$/i}).count(),0,'No manual pause or resume control')
 await motionPage.locator('#living-title').waitFor()
 await motionPage.locator('.living-world').scrollIntoViewIfNeeded()
 const sceneFrame=motionPage.locator('.living-visual iframe')
 await sceneFrame.waitFor()
 const iframeLayout=await sceneFrame.evaluate(el=>({pointer:getComputedStyle(el).pointerEvents,scroll:getComputedStyle(el).overflow,rect:el.getBoundingClientRect().width}))
 assert.equal(iframeLayout.pointer,'none','Page owns wheel and touch scrolling')
 assert.ok(iframeLayout.rect>0)
 const innerScene=motionPage.frameLocator('.living-visual iframe')
 await innerScene.locator('#scene').waitFor({state:'attached'})
 const frameFit=await innerScene.locator('body').evaluate(el=>({overflow:getComputedStyle(el).overflow,scrollWidth:document.documentElement.scrollWidth,width:innerWidth,scrollHeight:document.documentElement.scrollHeight,height:innerHeight}))
 assert.equal(frameFit.overflow,'hidden')
 assert.ok(frameFit.scrollWidth<=frameFit.width+1&&frameFit.scrollHeight<=frameFit.height+1,'Embedded scene has no scrollbar '+JSON.stringify(frameFit))
 assert.equal(await motionPage.locator('#home-research .immersive-controls,.living-motion').count(),0)
 const orb=await motionPage.locator('.editorial-hero .glass-ai').evaluate(el=>getComputedStyle(el,'::before').content)
 assert.equal(orb,'none','No decorative sphere on buttons')
 await motionPage.screenshot({path:'../qa-evidence/living-world-auto.png'})
 await motionPage.emulateMedia({reducedMotion:'reduce'})
 await motionPage.waitForFunction(()=>Number(document.querySelector('.featured-copy').style.getPropertyValue('--scene-alpha'))===1)
 assert.equal(await motionPage.locator('[data-motion-toggle],.constellation-toggle').count(),0,'No control in reduced-motion mode')
 assert.deepEqual(motionErrors,[])
 await motionPage.close()
 // Check database-free CMS write/read contract using a simulated GitHub API.
 const data=JSON.parse(await readFile('../portfolio-data.json','utf8'))
 assert.ok(data.length>=14,'Complete authoritative data seed')
 let published=structuredClone(data),sha='initial-sha',owner=false,uploads=[]
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',acceptDownloads:true})
 const page=await context.newPage()
 await page.route('https://api.github.com/**',async route=>{
  const req=route.request(),u=new URL(req.url()),method=req.method()
  const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type,x-github-api-version,accept','Access-Control-Allow-Methods':'GET,PUT,DELETE,OPTIONS'}
  if(method==='OPTIONS')return route.fulfill({status:204,headers:cors})
  const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',headers:cors,body:JSON.stringify(body)})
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
 assert.equal(await page.getByRole('button',{name:'Publish changes'}).isDisabled(),true)
 assert.equal(await page.locator('.studio-draft-state').getAttribute('data-dirty'),'false')
 await page.getByLabel('Headline',{exact:false}).fill('QA static publishing verification')
 assert.equal(await page.locator('.studio-draft-state').getAttribute('data-dirty'),'true')
 assert.equal(await page.getByRole('button',{name:'Publish changes'}).isEnabled(),true)
 await page.getByRole('button',{name:'Preview selected record'}).click()
 await page.locator('.studio-preview').getByText('QA static publishing verification',{exact:true}).waitFor()
 await page.getByRole('button',{name:'Publish changes'}).click()
 await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 assert.equal(published.find(c=>c.section==='profile').items[0].headline,'QA static publishing verification')
 await page.getByRole('button',{name:'Projects & case studies',exact:true}).click()
 await page.getByRole('button',{name:'+ Add record',exact:true}).click()
 await page.getByLabel('Page URL / slug',{exact:false}).fill('qa-project')
 await page.getByLabel('Project name',{exact:false}).fill('QA test project')
 await page.getByLabel('Short description',{exact:false}).fill('Simulated project test only')
 await page.getByRole('button',{name:'Publish changes'}).click()
 await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 assert.ok(published.find(c=>c.section==='projects').items.some(x=>x.slug==='qa-project'))
 await page.getByRole('button',{name:'Move up',exact:true}).click()
 await page.getByRole('button',{name:'Publish changes'}).click()
 await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 assert.equal(published.find(c=>c.section==='projects').items.at(-2).slug,'qa-project')
 await page.getByRole('button',{name:'Delete record',exact:true}).click()
 await page.getByRole('button',{name:'Publish changes'}).click()
 await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 assert.ok(!published.find(c=>c.section==='projects').items.some(x=>x.slug==='qa-project'))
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
 report.push({mockGithubOwnerAuth:true,mockNonOwnerRejected:true,mockPublishReload:true,mockMediaUpload:true,mockCreateReorderDelete:true})
 await context.close()
 report.push({optionalProjectIllustrationsRemoved:true,distinctCapabilityImages:true})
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
 assert.ok(!a11y.some(x=>x.violations.some(v=>v.impact==='critical'||v.impact==='serious')),'Serious or critical accessibility violation')
 await ax.close()
 report.push({accessibilityScan:true})
}finally{await writeFile('../qa-evidence/report.json',JSON.stringify(report,null,2));await browser.close()}
console.log('Browser regression checks passed',report.length)
