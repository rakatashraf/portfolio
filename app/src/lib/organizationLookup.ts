export type OrganizationMatch={id:string;name:string;description:string;website:string;logo:string;source:string;aliases?:string[];logoSource?:string}
// Verified public sources, especially local organizations that may not be in Wikidata.
// These are suggestions, not claims of employment or endorsement.
export const knownOrganizations:OrganizationMatch[]=[
 {id:'biai',name:'BIAI',aliases:['Bangladesh Institute of Artificial Intelligence'],description:'Applied AI institute in Bangladesh',website:'https://biai.com.bd/',logo:'https://biai.com.bd/rak-legacy/logos/biai.png',source:'https://biai.com.bd/about',logoSource:'https://biai.com.bd/about'},
 {id:'manydial',name:'ManyDial',aliases:['ManyDial Technologies Ltd','ManyDial Technologies Ltd.'],description:'Voice automation and call center technology',website:'https://www.manydial.com/',logo:'https://www.manydial.com/_next/static/media/full-logo.1fc05b83.svg',source:'https://www.manydial.com/company/contact',logoSource:'https://www.manydial.com/'},
 {id:'brainbee',name:'Bangladesh Brain Bee',aliases:['Brain Bee Bangladesh'],description:'National neuroscience competition',website:'https://brainbeebd.site/',logo:'https://brainbeebd.site/images/brain-bee.png',source:'https://brainbeebd.site/',logoSource:'https://brainbeebd.site/'},
 {id:'hult',name:'Hult Prize at BAUET',aliases:['Hult Prize','EF Hult Prize'],description:'BAUET campus program · parent organization website and logo',website:'https://www.hultprize.org/',logo:'https://static.helpjuice.com/helpjuice_production/uploads/upload/image/25641/direct/1789389123613/Hult%20Prize%20logo%20dark.png',source:'https://www.hultprize.org/',logoSource:'https://ask.hultprize.org/en_US/our-brand-and-guidelines/logos'},
 {id:'inception',name:'Inception Games Ltd.',aliases:['Inception Games'],description:'Bangladesh esports platform',website:'https://inception.games/',logo:'https://assets.inception.games/Inception-Games/logo_lh4bu1.png',source:'https://inception.games/',logoSource:'https://inception.games/'},
 {id:'dhulikona',name:'Dhulikona Bangladesh',aliases:['Dhulikona'],description:'Main organizer of Bangladesh Brain Bee · independent website not verified',website:'',logo:'https://brainbeebd.site/_next/image?url=%2Fimages%2Fprtners-logo%2FDhulikona.jpg%20(Organizer).jpg&w=256&q=75',source:'https://brainbeebd.site/#partners',logoSource:'https://brainbeebd.site/#partners'},
 {id:'nuralis',name:'Nuralis AI',description:'AI automation company · confirm this is your employer',website:'https://thenuralis.com/',logo:'',source:'https://www.linkedin.com/company/the-nuralis-ai'},
]
export const normalizedOrg=(s:string)=>s.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export function localOrganizationMatches(query:string,extra:OrganizationMatch[]=[]){
 const q=normalizedOrg(query);if(q.length<2)return []
 const matches=[...extra,...knownOrganizations].filter(o=>[o.name,...o.aliases||[]].some(n=>normalizedOrg(n).includes(q)))
 const seen=new Set<string>()
 return matches.filter(m=>{const k=normalizedOrg(m.name);if(seen.has(k))return false;seen.add(k);return true}).slice(0,8)
}
export function httpsUrl(value:unknown):string {if(typeof value!=='string')return '';try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export function websiteIcon(website:string){const safe=httpsUrl(website);return safe?new URL('/favicon.ico',safe).href:''}
export function safeImageUrl(value:unknown):string {return typeof value==='string'&&/^\/portfolio\/assets\/[a-zA-Z0-9/_\-.%]+$/.test(value)&&!value.includes('..')?value:httpsUrl(value)}
const publicWebsite=httpsUrl
type WikiClaim={rank?:string;qualifiers?:Record<string,unknown>;mainsnak?:{datavalue?:{value?:unknown}}}
type WikiEntity={id?:string;labels?:{en?:{value?:string}};descriptions?:{en?:{value?:string}};claims?:Record<string,WikiClaim[]>}
const currentValues=(claims:WikiClaim[]|undefined)=>{const current=(claims||[]).filter(c=>c.rank!=='deprecated'&&!c.qualifiers?.P582);const preferred=current.filter(c=>c.rank==='preferred');return (preferred.length?preferred:current).map(c=>c.mainsnak?.datavalue?.value)}
export function wikiOrganization(entity:WikiEntity):OrganizationMatch|null{
 if(!entity.id||!/^Q\d+$/.test(entity.id)||!entity.labels?.en?.value)return null
 const website=currentValues(entity.claims?.P856).map(publicWebsite).find(Boolean)||''
 if(!website)return null // A match must have an official website statement.
 const file=currentValues(entity.claims?.P154).find(v=>typeof v==='string'&&/\.(svg|png|jpe?g|webp)$/i.test(v))
 const logo=typeof file==='string'?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file.replaceAll(' ','_'))+'?width=240':''
 return {id:entity.id,name:entity.labels.en.value,description:entity.descriptions?.en?.value||'Public Wikidata entity',website,logo,source:'https://www.wikidata.org/wiki/'+entity.id,logoSource:typeof file==='string'?'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file.replaceAll(' ','_')):undefined}
}
async function wiki(params:Record<string,string>,signal:AbortSignal){
 const url='https://www.wikidata.org/w/api.php?'+new URLSearchParams({...params,format:'json',origin:'*'})
 const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'application/json'}})
 if(!r.ok)throw Error('Public directory unavailable')
 const data=await r.json();if(data.error)throw Error('Public directory unavailable');return data
}
export async function searchPublicOrganizations(query:string,signal:AbortSignal):Promise<OrganizationMatch[]>{
 const timeout=AbortSignal.any([signal,AbortSignal.timeout(10000)])
 const result=await wiki({action:'wbsearchentities',search:query.trim().slice(0,150),language:'en',type:'item',limit:'8'},timeout)
 const ids=(Array.isArray(result.search)?result.search:[]).map((x:{id?:string})=>x.id).filter((x:unknown)=>typeof x==='string'&&/^Q\d+$/.test(x)).slice(0,8)
 if(!ids.length)return []
 const details=await wiki({action:'wbgetentities',ids:ids.join('|'),props:'labels|descriptions|claims',languages:'en'},timeout)
 return ids.map((id:string)=>wikiOrganization(details.entities?.[id]||{})).filter((v:OrganizationMatch|null):v is OrganizationMatch=>v!==null)
}
// Optional direct publisher metadata: only works when the website grants browser CORS.
// Use structured organization logo data, not a random page image.
export async function discoverPublisherLogo(website:string,signal:AbortSignal):Promise<string>{
 const url=httpsUrl(website);if(!url)return ''
 const res=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(6500)]),credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'text/html'}})
 if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return ''
 const reader=res.body?.getReader();if(!reader)return ''
 let html='',size=0;const decoder=new TextDecoder()
 try{while(size<300000){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;html+=decoder.decode(value,{stream:true});if(/<\/head>/i.test(html))break}}finally{await reader.cancel().catch(()=>{})}
 // Read only script bodies; never insert untrusted HTML into the document.
 for(const match of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const data=JSON.parse(match[1]);const nodes=(Array.isArray(data)?data:[data]).flatMap(n=>[n,...(Array.isArray(n?.['@graph'])?n['@graph']:[])])
   for(const node of nodes){const types=[node?.['@type']].flat();if(!types.some(t=>typeof t==='string'&&/^(Organization|Corporation|LocalBusiness|EducationalOrganization|NGO|CollegeOrUniversity|GovernmentOrganization)$/.test(t)))continue
    const raw=typeof node.logo==='string'?node.logo:node.logo?.url||node.logo?.contentUrl
    if(typeof raw==='string'){const logo=httpsUrl(new URL(raw,res.url||url).href);if(logo)return logo}
   }
  }catch{/* malformed publisher metadata */}
 }
 return ''
}
