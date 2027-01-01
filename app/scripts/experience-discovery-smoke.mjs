import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const base='http://127.0.0.1:8905/portfolio/'
const manifest=JSON.parse(await readFile('../portfolio-data.json','utf8'))
const browser=await chromium.launch({args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'})
 const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type,x-github-api-version,accept','Access-Control-Allow-Methods':'GET,PUT,OPTIONS'}
 let published=null,wikiCalls=0
 await page.route('https://api.github.com/**',async r=>{
  const path=new URL(r.request().url()).pathname,method=r.request().method()
  if(method==='OPTIONS')return r.fulfill({status:204,headers:cors})
  let body=path==='/user'?{login:'rakatashraf'}:path==='/repos/rakatashraf/portfolio'?{permissions:{push:true}}:{sha:'qa',content:Buffer.from(JSON.stringify(manifest)).toString('base64')}
  if(method==='PUT'){const p=r.request().postDataJSON();published=JSON.parse(Buffer.from(p.content,'base64').toString());body={content:{sha:'qa-next'}}}
  return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(body)})
 })
 await page.route('https://www.wikidata.org/w/api.php?**',r=>{assert.equal(r.request().headers().authorization,undefined);wikiCalls++;const action=new URL(r.request().url()).searchParams.get('action');const claim=value=>({mainsnak:{datavalue:{value}}});return r.fulfill({status:200,contentType:'application/json',headers:cors,body:JSON.stringify(action==='wbsearchentities'?{search:[{id:'Q123'}]}:{entities:{Q123:{id:'Q123',labels:{en:{value:'QA Organization'}},descriptions:{en:{value:'Mock employer'}},claims:{P856:[claim('https://example.org/')],P154:[claim('QA logo.svg')]}}}})})})
 await page.route('https://commons.wikimedia.org/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="green"/></svg>'}))
 await page.route('https://example.org/**',r=>r.fulfill({status:404,body:'not found'}))
 await page.goto(base+'studio/')
 await page.getByLabel('GitHub fine-grained access token').fill('qa-only');await page.getByRole('button',{name:'Sign in with GitHub token'}).click()
 await page.getByRole('button',{name:/^Experience & leadership/}).click()
 await page.getByRole('button',{name:'+ Add record',exact:true}).click()
 await page.getByLabel('Record ID *').fill('exp-qa-test');await page.getByLabel('Organization *',{exact:true}).fill('QA Organization');await page.getByRole('button',{name:'Use QA Organization'}).click()
 assert(wikiCalls>=2)
 assert.equal(await page.getByLabel('Official organization website').inputValue(),'https://example.org/')
 assert.match(await page.getByLabel('Organization logo URL').inputValue(),/QA_logo.svg/)
 await page.getByLabel('Role *').fill('QA Marketing Manager')
 await page.getByLabel('Experience category').fill('Employment')
 const skill=page.getByRole('combobox',{name:'Skills',exact:true});await skill.fill('marketing strategy');await page.getByRole('option',{name:/^Marketing Strategy(?:\s|$)/}).first().click()
 await skill.fill('Specialist QA Skill');await page.getByRole('button',{name:'Add custom skill: Specialist QA Skill'}).click()
 await skill.fill('MARKETING STRATEGY');assert.equal(await page.getByRole('button',{name:'Add Marketing Strategy',exact:true}).count(),0)
 await page.getByRole('button',{name:'Remove Specialist QA Skill'}).click();assert.equal(await page.getByRole('button',{name:'Remove Specialist QA Skill'}).count(),0)
 page.on('dialog',d=>d.accept());await page.getByRole('button',{name:'Publish changes'}).click();await page.getByText('Committed to GitHub.',{exact:false}).waitFor()
 const added=published.find(c=>c.section==='experiences').items.find(r=>r.id==='exp-qa-test');assert.equal(added.organizationWebsite,'https://example.org/');assert.deepEqual(added.skills,['Marketing Strategy']);assert.match(added.organizationLogoUrl,/QA_logo.svg/)
 // Public pages use only saved organization fields, never a search or login.
 let publicDirectoryCalls=wikiCalls
 await page.route(base+'portfolio-data.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(published)}))
 await page.goto(base+'about/');const role=page.locator('.timeline-full>li').filter({hasText:'QA Marketing Manager'});await role.getByRole('link',{name:'Visit QA Organization website (opens in a new tab)'}).waitFor();const logo=role.locator('.organization-mark img');await logo.scrollIntoViewIfNeeded();await logo.evaluate(img=>img.decode());assert.equal(await logo.evaluate(img=>img.naturalWidth),100)
 await page.goto(base);await page.locator('.editorial-timeline>li').filter({hasText:'QA Marketing Manager'}).getByRole('link',{name:'Visit QA Organization website (opens in a new tab)'}).waitFor();assert.equal(wikiCalls,publicDirectoryCalls)
 await page.setViewportSize({width:390,height:844});await page.goto(base+'studio/');await page.getByLabel('GitHub fine-grained access token').fill('qa-only');await page.getByRole('button',{name:'Sign in with GitHub token'}).click();await page.getByRole('button',{name:/^Experience & leadership/}).click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))
 console.log('Experience editor and public card browser test passed')
}finally{await browser.close()}
