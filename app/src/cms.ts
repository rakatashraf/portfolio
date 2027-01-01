import { profile, projects, experiences, pillars, skillGroups, researchInterests, researchItems, coursework, achievements, certifications, education, professionalGoals, seo, contactSettings } from './content'
import { publishedInsights, credentialDocuments } from './editorial'
export type Value=string|string[]|boolean|null
export type Row=Record<string,Value>
export type Field={key:string; label:string; type:'text'|'long'|'list'|'url'|'urls'|'email'|'slug'|'bool'|'date'|'fixed'; required?:boolean; media?:boolean}
const F=(key:string,label:string,type:Field['type']='text',required=false,media=false):Field=>({key,label,type,required,media})
export const schemas={
 profile:{label:'Profile & personal brand',single:true,fields:[F('name','Full name','text',true),F('role','Professional role','text',true),F('location','Location'),F('availability','Availability'),F('email','Public email','email',true),F('linkedin','LinkedIn','url'),F('github','GitHub','url'),F('facebook','Facebook','url'),F('photoUrl','Profile photo','url',false,true),F('cvUrl','Résumé PDF','url',false,true),F('headline','Headline','long',true),F('intro','Introduction','long',true),F('bio','Biography','long'),F('philosophy','Working philosophy','long'),F('vision','Vision','long'),F('mission','Mission','long')]},
 projects:{label:'Projects & case studies',fields:[F('slug','Page URL / slug','slug',true),F('name','Project name','text',true),F('tagline','Short description','long',true),F('overview','Overview','long'),F('problem','Problem','long'),F('audience','Audience'),F('role','Your contribution'),F('methodology','Methodology','long'),F('objectives','Objectives','long'),F('discovery','Research and discovery','long'),F('architecture','Architecture','long'),F('process','Development process','long'),F('limitations','Challenges and limitations','long'),F('features','Features','list'),F('technologies','Technologies','list'),F('results','Results','long'),F('liveUrl','Live demo','url'),F('repoUrl','Repository','url'),F('status','Project status'),F('coverUrl','Cover photo','url',false,true),F('coverAlt','Cover image alt text'),F('coverCaption','Cover image caption'),F('galleryUrls','Gallery image URLs','urls',false,true),F('galleryCaptions','Gallery image captions (same order)','list')]},
 experiences:{label:'Experience & leadership',fields:[F('id','Record ID','slug',true),F('organization','Organization','text',true),F('organizationWebsite','Official organization website','url'),F('organizationLogoUrl','Organization logo URL','url',false,true),F('organizationSourceUrl','Organization source','url'),F('organizationLogoSourceUrl','Logo source','url'),F('title','Role','text',true),F('dates','Dates'),F('category','Experience category'),F('current','Current role','bool'),F('summary','Summary','long'),F('responsibilities','Responsibilities','list'),F('achievements','Achievements','list'),F('skills','Skills','list'),F('photoUrl','Experience photo','url',false,true)]},
 pillars:{label:'Professional capabilities',fixed:true,fields:[F('id','Pillar ID','fixed',true),F('index','Display index','fixed',true),F('title','Title','text',true),F('short','Short description','long',true),F('description','Approach','long'),F('capabilities','Capabilities','list'),F('evidence','Supporting experience','long'),F('imageUrl','Capability image','url',false,true),F('imageAlt','Capability image description')]},
 skills:{label:'Skills & tools',fields:[F('category','Skill group','text',true),F('items','Skills (one per line)','list')]},
 research:{label:'Research records',fields:[F('kind','Status / type'),F('title','Research title','text',true),F('detail','Description','long')]},
 interests:{label:'Research interests',fields:[F('text','Interest','text',true)]},
 coursework:{label:'Coursework',fields:[F('text','Course','text',true)]},
 education:{label:'Education',single:true,fields:[F('degree','Degree'),F('institution','Institution'),F('dates','Dates'),F('note','Description','long')]},
 achievements:{label:'Achievements & awards',fields:[F('date','Date'),F('org','Organization','text',true),F('title','Award / recognition','text',true),F('detail','Description','long'),F('documentUrl','Evidence photo or PDF','url',false,true)]},
 certificates:{label:'Certifications',fields:[F('title','Certificate title','text',true),F('issuer','Issuer','text',true),F('platform','Platform'),F('date','Date'),F('verifyUrl','Verification URL','url'),F('documentUrl','Certificate photo or PDF','url',false,true)]},
 goals:{label:'Professional goals',fields:[F('title','Goal','text',true),F('detail','Description','long')]},
 contact:{label:'Contact delivery & inbox',single:true,fields:[F('endpoint','Google Apps Script web app URL','url'),F('captchaSiteKey','Turnstile public site key'),F('googleClientId','Google OAuth web client ID')]},
 seo:{label:'SEO Settings',single:true,fields:[F('title','Homepage SEO title'),F('description','Homepage meta description','long'),F('imageUrl','Social preview image','url',false,true)]},
 articles:{label:'Articles & insights',fields:[F('slug','Article slug','slug',true),F('title','Title','text',true),F('summary','Summary','long',true),F('date','Publication date','date',true),F('paragraphs','Article body (one paragraph per line)','list',true),F('source','Original source URL','url'),F('coverUrl','Article image','url',false,true)]}
} satisfies Record<string,{label:string;single?:boolean;fixed?:boolean;fields:Field[]}>
export type Section=keyof typeof schemas
export const sections=Object.keys(schemas) as Section[]
export const schema=(section:Section)=>schemas[section] as {label:string;single?:boolean;fixed?:boolean;fields:Field[]}
export const articleCovers:Record<string,string>={}
const raw=(section:Section):unknown[]=>{
 switch(section){
  case 'contact':return [contactSettings]
  case 'seo':return [seo]
  case 'profile':return [profile]
  case 'projects':return projects
  case 'experiences':return experiences
  case 'pillars':return pillars
  case 'skills':return skillGroups
  case 'research':return researchItems
  case 'interests':return researchInterests.map(text=>({text}))
  case 'coursework':return coursework.map(text=>({text}))
  case 'education':return [education]
  case 'achievements':return achievements
  case 'certificates':return certifications.map(c=>({...c,documentUrl:c.documentUrl||credentialDocuments[c.title]||''}))
  case 'goals':return professionalGoals
  case 'articles':return publishedInsights.map(a=>({...a,coverUrl:articleCovers[a.slug]||''}))
 }
}
const empty=(f:Field):Value=>f.type==='bool'?false:f.type==='list'||f.type==='urls'?[]:''
export function blankRow(section:Section):Row{return Object.fromEntries(schema(section).fields.map(f=>[f.key,empty(f)]))}
export function currentRows(section:Section):Row[]{return raw(section).map(v=>{const r=v as Row;return Object.fromEntries(schema(section).fields.map(f=>[f.key,structuredClone(r[f.key]??empty(f))]))})}
export type Collection={section:Section;items:Row[]}
function validUrl(s:string){if(!s)return true;if(/^\/portfolio\/assets\/[a-zA-Z0-9/_\-.%]+$/.test(s)&&!s.includes('..'))return true;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
export function validateCollection(section:Section,input:unknown):Collection {
 if(!sections.includes(section)||!Array.isArray(input)||input.length>100)throw Error('Invalid collection (maximum 100 records).')
 const spec=schema(section)
 if(spec.single&&input.length!==1)throw Error('This section requires exactly one record.')
 const items=input.map((value,i)=>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid record '+(i+1))
  const r=value as Record<string,unknown>,out:Row={}
  for(const f of spec.fields){
   const v=r[f.key]??empty(f)
   const err=()=>{throw Error('Record '+(i+1)+': check '+f.label+'.')}
   if(f.type==='bool'){if(typeof v!=='boolean')err();out[f.key]=v as boolean;continue}
   if(f.type==='list'||f.type==='urls'){
    if(!Array.isArray(v)||v.length>80||v.some(x=>typeof x!=='string'||x.length>15000||(f.type==='urls'&&!validUrl(x))))err()
    const list=(v as string[]).map(x=>x.trim()).filter(Boolean);if(f.required&&!list.length)err();out[f.key]=list;continue
   }
   if(typeof v!=='string'||v.length>20000)err()
   const s=(v as string).trim()
   if(f.required&&!s)err()
   if(f.type==='url'&&!validUrl(s))err()
   if(section==='experiences'&&['organizationWebsite','organizationSourceUrl','organizationLogoSourceUrl'].includes(f.key)&&s&&!s.startsWith('https://'))err()
   if(f.type==='email'&&s&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))err()
   if(f.type==='slug'&&s&&(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)||s.length>100))err()
   if(f.type==='date'&&s&&!/^\d{4}-\d{2}-\d{2}$/.test(s))err()
   out[f.key]=s
  }
  return out
 })
 for(const key of ['slug','id']){const values=items.map(r=>r[key]).filter(Boolean);if(new Set(values).size!==values.length)throw Error('Duplicate '+key+' is not allowed.')}
 if(section==='pillars'&&(items.length!==4||items.map(x=>x.id).join(',')!=='product,business,data,technology'||items.map(x=>x.index).join(',')!=='01,02,03,04'))throw Error('Keep the original four pillar IDs and indexes in order.')
 if(JSON.stringify(items).length>180000)throw Error('Collection is too large. Shorten the content.')
 return {section,items}
}
export function apply(c:Collection){
 const items=c.items
 switch(c.section){
  case 'contact':Object.assign(contactSettings,items[0]);break
  case 'seo':Object.assign(seo,items[0]);break
  case 'profile':Object.assign(profile,items[0]);break
  case 'education':Object.assign(education,items[0]);break
  case 'projects':projects.splice(0,projects.length,...items.map(x=>({...x,id:x.slug,liveUrl:x.liveUrl||null,repoUrl:x.repoUrl||null})) as unknown as typeof projects);break
  case 'experiences':experiences.splice(0,experiences.length,...items as unknown as typeof experiences);break
  case 'pillars':pillars.splice(0,pillars.length,...items as unknown as typeof pillars);break
  case 'skills':skillGroups.splice(0,skillGroups.length,...items as unknown as typeof skillGroups);break
  case 'research':researchItems.splice(0,researchItems.length,...items as unknown as typeof researchItems);break
  case 'interests':researchInterests.splice(0,researchInterests.length,...items.map(r=>String(r.text)));break
  case 'coursework':coursework.splice(0,coursework.length,...items.map(r=>String(r.text)));break
  case 'achievements':achievements.splice(0,achievements.length,...items as unknown as typeof achievements);break
  case 'certificates':certifications.splice(0,certifications.length,...items.map(x=>({...x,verifyUrl:x.verifyUrl||null})) as unknown as typeof certifications);for(const key of Object.keys(credentialDocuments))delete credentialDocuments[key];for(const x of items)if(x.documentUrl)credentialDocuments[String(x.title)]=String(x.documentUrl);break
  case 'goals':professionalGoals.splice(0,professionalGoals.length,...items as unknown as typeof professionalGoals);break
  case 'articles':publishedInsights.splice(0,publishedInsights.length,...items.map(r=>({slug:String(r.slug),title:String(r.title),summary:String(r.summary),date:String(r.date),paragraphs:r.paragraphs as string[],source:String(r.source||'')})).sort((a,b)=>b.date.localeCompare(a.date)));for(const key of Object.keys(articleCovers))delete articleCovers[key];for(const x of items)if(x.coverUrl)articleCovers[String(x.slug)]=String(x.coverUrl);break
 }
}
export async function loadCollections(){try{const response=await fetch('/portfolio/portfolio-data.json',{cache:'no-cache',signal:AbortSignal.timeout(3000)});if(!response.ok)return;const rows=await response.json();if(!Array.isArray(rows))return;for(const row of rows)try{apply(validateCollection(row.section,row.items))}catch{/* invalid section cannot break public site */}}catch{/* bundled fallback */}}
export function rowTitle(row:Row,i:number){return String(row.name||row.title||row.category||row.text||row.degree||'Record '+(i+1))}

export function snapshot():Collection[]{return sections.map(section=>validateCollection(section,currentRows(section)))}

