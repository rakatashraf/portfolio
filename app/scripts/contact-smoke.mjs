import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const base='http://127.0.0.1:8905/portfolio/'
const manifest=JSON.parse(await readFile('../portfolio-data.json','utf8'))
const cfg=manifest.find(x=>x.section==='contact').items[0]
Object.assign(cfg,{endpoint:'https://script.google.com/macros/s/QA_CONTACT_TEST/exec',captchaSiteKey:'qa-test-sitekey',googleClientId:'qa-test.apps.googleusercontent.com'})
const ownerEmail=manifest.find(x=>x.section==='profile').items[0].email
// Verify server logic with isolated service doubles; no real messages or external calls.
const props=new Map([['OWNER_EMAIL',ownerEmail],['TURNSTILE_SECRET','test-secret']])
let sent=[],captchaOk=true
const context=vm.createContext({ContentService:{MimeType:{JSON:'json'},createTextOutput(text){return{setMimeType(){return text}}}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperties:obj=>Object.entries(obj).forEach(([k,v])=>props.set(k,v))})},UrlFetchApp:{fetch:()=>({getContentText:()=>JSON.stringify({success:captchaOk,hostname:'rakatashraf.github.io',action:'portfolio-contact'})})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},Utilities:{formatDate:()=> '2026-12-09'},MailApp:{getRemainingDailyQuota:()=>99,sendEmail:m=>sent.push(m)}})
vm.runInContext(await readFile('../integrations/contact-mail/Code.gs','utf8'),context)
const invoke=(p)=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(p)}}))
const inquiry={name:'QA Visitor',email:'qa@example.invalid',organization:'QA',inquiryType:'Research',message:'Simulated private message',captcha:'test'}
assert.equal(invoke({...inquiry,email:'invalid'}).ok,false)
captchaOk=false;assert.equal(invoke(inquiry).ok,false)
captchaOk=true;assert.equal(invoke(inquiry).ok,true)
assert.equal(sent.length,1);assert.equal(sent[0].to,ownerEmail);assert.equal(sent[0].replyTo,inquiry.email)
props.set('daily-count','30');assert.equal(invoke(inquiry).ok,false);assert.equal(sent.length,1)
const browser=await chromium.launch({args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'})
 await page.route(base+'portfolio-data.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(manifest)}))
 await page.route('https://challenges.cloudflare.com/turnstile/**',r=>r.fulfill({contentType:'application/javascript',body:"window.turnstile={render(el,o){el.textContent='QA verification';queueMicrotask(()=>o.callback('test-captcha'));return 'qa-widget'},remove(){}}"}))
 let delivered=false,attempts=0
 await page.route(cfg.endpoint,async r=>{attempts++;const p=r.request().postDataJSON();assert.equal(p.captcha,'test-captcha');assert.equal(p.email,'qa@example.invalid');assert.equal(p.message,'Test message from browser');return r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(delivered?{ok:true}:{ok:false,message:'Simulated delivery error.'})})})
 await page.goto(base+'contact/')
 await page.getByText('QA verification').waitFor()
 await page.getByLabel('Your name').fill('QA Visitor');await page.getByLabel('Your email').fill('qa@example.invalid');await page.getByLabel('Message *').fill('Test message from browser')
 await page.getByRole('button',{name:'Send message'}).click();await page.getByText('Simulated delivery error.',{exact:false}).waitFor()
 assert.equal(await page.getByLabel('Message *').inputValue(),'Test message from browser')
 delivered=true;await page.getByRole('button',{name:'Send message'}).click();await page.getByText('Your message was accepted for email delivery.',{exact:false}).waitFor()
 assert.equal(attempts,2);assert.equal(await page.getByLabel('Message *').inputValue(),'')
 // Mock owner session and separate Gmail OAuth; only owner messages may be rendered.
 const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type,x-github-api-version,accept','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}
 await page.route('https://api.github.com/**',r=>{const path=new URL(r.request().url()).pathname;const body=path==='/user'?{login:'rakatashraf'}:path==='/repos/rakatashraf/portfolio'?{permissions:{push:true}}:{sha:'qa',content:Buffer.from(JSON.stringify(manifest)).toString('base64')};return r.fulfill(r.request().method()==='OPTIONS'?{status:204,headers:cors}:{status:200,headers:cors,contentType:'application/json',body:JSON.stringify(body)})})
 await page.route('https://accounts.google.com/gsi/client',r=>r.fulfill({contentType:'application/javascript',body:"window.google={accounts:{oauth2:{initTokenClient(o){return{requestAccessToken(){o.callback({access_token:'qa-google-token',expires_in:3600})}}},revoke(t,cb){cb()}}}}"}))
 let correct=false,readCalls=0
 await page.route('https://gmail.googleapis.com/**',r=>{const u=new URL(r.request().url());if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});let body;if(u.pathname.endsWith('/profile'))body={emailAddress:correct?ownerEmail:'another@example.invalid'};else if(u.pathname.endsWith('/messages')){readCalls++;body={messages:[{id:'qa-message'}]}}else{body={id:'qa-message',payload:{mimeType:'text/plain',headers:[{name:'Subject',value:'[Portfolio inquiry] QA'},{name:'From',value:ownerEmail},{name:'Date',value:'2026-12-09'}],body:{data:Buffer.from('Private simulated contact text').toString('base64url')}}}}return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(body)})})
 await page.goto(base+'studio/')
 assert.equal(await page.getByRole('button',{name:'Messages',exact:true}).count(),0)
 await page.getByLabel('GitHub fine-grained access token').fill('qa-github-token');await page.getByRole('button',{name:'Sign in with GitHub token'}).click()
 await page.getByRole('button',{name:'Messages',exact:true}).click()
 await page.getByRole('button',{name:'Connect owner Gmail'}).click()
 await page.getByText('Choose the portfolio owner’s email account.',{exact:false}).waitFor()
 assert.equal(readCalls,0)
 correct=true;await page.getByRole('button',{name:'Connect owner Gmail'}).click();await page.getByText('[Portfolio inquiry] QA',{exact:true}).waitFor()
 await page.getByRole('button',{name:'Read',exact:true}).click();await page.getByText('Private simulated contact text').waitFor()
 await page.getByRole('button',{name:'Disconnect Gmail'}).click();assert.equal(await page.getByText('Private simulated contact text').count(),0)
 await page.getByRole('button',{name:'Sign out'}).click();assert.equal(await page.getByRole('button',{name:'Messages',exact:true}).count(),0)
 // Reduced-motion path for the optional cinematic tour and integrated Sylva.
 await page.goto(base);await page.getByRole('button',{name:'Explore cinematic tour'}).click();await page.getByRole('group',{name:'Portfolio chapters'}).getByRole('button').nth(3).click()
 assert.equal(await page.getByRole('group',{name:'Portfolio chapters'}).getByRole('button').nth(3).getAttribute('aria-pressed'),'true')
 assert.equal(await page.locator('.journey-world canvas').count(),0)
 await page.getByRole('heading',{name:'Technology for a living world.'}).waitFor()
 assert.equal(await page.getByRole('button',{name:/^(Explore|Close) living world$/i}).count(),0)
 assert.equal(await page.locator('.living-fallback').count(),1,'Living World is present without activation in reduced-motion mode')
 assert.equal(await page.locator('iframe[title="Living woodland 3D scene"]').count(),0)
 await writeFile('../qa-evidence/contact-transport.json',JSON.stringify({serverValidation:true,spamChallenge:true,dailyQuota:true,mockBrowserDeliverySuccess:true,mockBrowserDeliveryFailure:true,mockOwnerInbox:true,mockWrongGoogleAccountRejected:true,reducedMotionOptionalScenes:true},null,2))
 console.log('Contact transport and private inbox simulation passed')
}finally{await browser.close()}
