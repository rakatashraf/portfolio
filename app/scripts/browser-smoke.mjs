import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:8905/portfolio/'
const browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] })
const report = []
await mkdir('../qa-evidence',{recursive:true})
try {
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    const page = await browser.newPage({viewport,reducedMotion:'reduce'})
    const errors = []
    page.on('pageerror', error=>errors.push(error.message))
    page.on('response', response=>{if(response.url().startsWith(base)&&response.status()>=400) errors.push(response.status()+' '+response.url())})
    for (const route of ['', 'about/', 'work/', 'work/lupus-cortex/', 'work/agrifusion-bd/', 'work/hallmate/', 'services/', 'insights/', 'contact/']) {
      const response = await page.goto(base+route, {waitUntil:'domcontentloaded'})
      assert.equal(response.status(),200,route)
      await page.locator('main h1').waitFor()
      const title = await page.title()
      assert.ok(title.includes('Rakat Bin Ashraf'),title)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow: '+route+' '+viewport.width)
      if(route.startsWith('work/')&&route!=='work/') {
        await page.getByRole('button',{name:'Rotate model right'}).click()
        await page.getByRole('button',{name:'Reset view'}).click()
        const layer = page.getByRole('group',{name:'Illustration layers'}).getByRole('button').nth(1)
        await layer.click()
        assert.equal(await layer.getAttribute('aria-pressed'),'true')
      }
      if(!route || route==='work/lupus-cortex/' || route==='services/') await page.screenshot({path:'../qa-evidence/'+(route.replaceAll('/','-')||'home')+'-'+viewport.width+'.png'})
      report.push({route,viewport,title,passed:true})
    }
    await page.goto(base+'studio/')
    await page.getByRole('heading',{name:'Portfolio Studio'}).waitFor()
    assert.equal(await page.getByRole('navigation',{name:'Primary'}).count(),0)
    assert.equal(await page.getByRole('button',{name:'Publish changes'}).count(),0)
    assert.ok(await page.getByText('The secure content backend has not been connected.',{exact:false}).isVisible())
    for(const file of ['lupus-urban-model.png','agrifusion-coverage.png']) assert.equal((await page.request.get(base+'assets/projects/'+file)).status(),200)
    await page.goto(base+'services/')
    await page.getByRole('tab',{name:/Data & AI/}).click()
    await page.getByRole('link',{name:/Discuss Data & AI/}).click()
    assert.equal(await page.locator('#contact-type').inputValue(),'Data & AI')
    await page.getByRole('button',{name:'Open email draft',exact:false}).click()
    assert.ok(await page.getByText('Please enter your name.').isVisible())
    const cv=await page.request.get(base+'assets/Rakat_Bin_Ashraf.pdf'); assert.equal(cv.status(),200)
    const photo=await page.request.get(base+'assets/rakat-photo.png'); assert.equal(photo.status(),200)
    await page.goto(base)
    await page.locator('.nexus-pillars button').nth(2).click()
    assert.equal(await page.locator('.nexus-pillars button').nth(2).getAttribute('aria-pressed'),'true')
    assert.equal(await page.getByRole('tab',{name:/Data & AI/}).getAttribute('aria-selected'),'true')
    await page.getByRole('button',{name:'Next recognition'}).click()
    assert.ok(await page.getByRole('combobox',{name:'Select recognition'}).inputValue() !== '0')
    await page.goto(base+'services/')
    await page.getByRole('tab',{name:/Data & AI/}).click()
    assert.ok(await page.locator('.vanta-feature').isVisible())
    assert.equal((await page.request.get(base+'threeui/sylva-scene.html')).status(),200)
    assert.deepEqual(errors,[])
    await page.close()
  }
  const fallback = await browser.newPage({reducedMotion:'reduce'})
  await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2')return null;return original.call(this,type,...args)}})
  await fallback.goto(base)
  await fallback.locator('.nexus-fallback').waitFor()
  await fallback.goto(base+'work/lupus-cortex/')
  await fallback.locator('.project-scene-fallback').waitFor()
  await fallback.getByRole('button',{name:'Rotate model right'}).click()
  await fallback.close()
  report.push({webglFallback:true})
} finally {
  await writeFile('../qa-evidence/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
console.log('Browser smoke checks passed',report.length)
