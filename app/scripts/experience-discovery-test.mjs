import assert from 'node:assert/strict'
import {buildSkillOptions,searchSkills,uniqueSkills} from '../src/lib/experienceSkills.ts'
import {wikiOrganization,localOrganizationMatches,websiteIcon,searchPublicOrganizations,discoverPublisherLogo,safeImageUrl} from '../src/lib/organizationLookup.ts'
const options=buildSkillOptions([{category:'Custom',items:['Python','My Skill']}],['Custom skill'])
assert.equal(searchSkills(options,'marketing strategy',[],'')[0].name,'Marketing Strategy')
assert.deepEqual(uniqueSkills([' Sales ','sales','Marketing']),['Sales','Marketing'])
assert.equal(searchSkills(options,'python',['PYTHON'],'').length,0)
assert.equal(searchSkills(options,'my skill',[],'')[0].name,'My Skill')
assert.equal(localOrganizationMatches('biai')[0].website,'https://biai.com.bd/')
assert.equal(websiteIcon('javascript:alert(1)'),'')
assert.equal(safeImageUrl('https://user:pass@example.org/logo.png'),'')
const claim=value=>({mainsnak:{datavalue:{value}}})
const entity={id:'Q10',labels:{en:{value:'QA Organization'}},claims:{P856:[claim('https://example.org')],P154:[{...claim('Old.svg'),rank:'deprecated'},claim('New logo.svg')]}}
const result=wikiOrganization(entity)
assert.equal(result.website,'https://example.org/');assert.match(result.logo,/New_logo.svg/)
assert.equal(wikiOrganization({...entity,claims:{P856:[claim('javascript:alert(1)')]}}),null)
const realFetch=globalThis.fetch;let calls=[]
try{
 globalThis.fetch=async(url,opts)=>{calls.push([url,opts]);return new Response(JSON.stringify(url.includes('wbsearchentities')?{search:[{id:'Q10'}]}:{entities:{Q10:entity}}),{headers:{'content-type':'application/json'}})}
 assert.equal((await searchPublicOrganizations('QA',new AbortController().signal))[0].name,'QA Organization')
 assert(calls.every(c=>c[1].credentials==='omit'&&!c[1].headers.Authorization))
 globalThis.fetch=async()=>new Response('<head><script type="application/ld+json">{"@type":"Organization","logo":"/brand/logo.svg"}</script></head>',{headers:{'content-type':'text/html'}})
 assert.equal(await discoverPublisherLogo('https://example.org/',new AbortController().signal),'https://example.org/brand/logo.svg')
 globalThis.fetch=async()=>new Response('<head><script type="application/ld+json">{"@type":"Article","image":"/image.png"}</script></head>',{headers:{'content-type':'text/html'}})
 assert.equal(await discoverPublisherLogo('https://example.org/',new AbortController().signal),'')
}finally{globalThis.fetch=realFetch}
console.log('Experience discovery unit tests passed')
