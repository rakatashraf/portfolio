import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({args:['--no-sandbox']})
await mkdir('../project-previews',{recursive:true})
try{const p=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1,reducedMotion:'reduce'})
const base='http://127.0.0.1:8930/AgriFusionBD/'
for(const [route,name] of [['','agrifusion-home'],['professional/research/','agrifusion-research'],['farmer/fields/','agrifusion-fields']]){
 try{await p.goto(base+route,{waitUntil:'networkidle',timeout:45000});await p.locator('h1').first().waitFor({timeout:15000});await p.getByRole('status',{name:'Loading AgriFusion BD'}).waitFor({state:'hidden',timeout:20000});await p.screenshot({path:'../project-previews/'+name+'.png',timeout:30000});console.log(name,await p.title(),await p.locator('h1').first().innerText())}catch(e){console.log(name,String(e))}
}
}finally{await browser.close()}
