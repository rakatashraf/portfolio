import { profile, projects, experiences, pillars, certifications, professionalGoals } from './content'
import { backendConfig, api, backendConfigured } from './backend'

// Only approved public content belongs in this manifest. Never include private drafts.
export type Insight = { slug: string; title: string; summary: string; date: string; paragraphs: string[]; source?: string }
export const publishedInsights: Insight[] = []
export const credentialDocuments: Record<string, string> = {}
export const contactEndpoint = backendConfigured && backendConfig.contactEnabled ? backendConfig.url.replace(/\/$/, '') + '/functions/v1/contact' : ''
export type Kind = 'profile' | 'project' | 'experience' | 'pillar' | 'goal' | 'article' | 'credential'
export type Entry = { kind: Kind; key: string; data: Record<string, unknown> }
const fields: Partial<Record<Kind, string[]>> = {
  profile: ['headline','intro','bio','vision','mission','philosophy','availability','location'],
  project: ['tagline','overview','problem','audience','role','methodology','features','technologies','results','status','liveUrl','repoUrl'],
  experience: ['title','organization','dates','summary','responsibilities','achievements','skills','current'],
  pillar: ['title','short','description','capabilities','evidence'],
  goal: ['title','detail'],
}
const safeURL = (v: unknown): v is string => typeof v === 'string' && (v.startsWith('/portfolio/assets/') || /^https:\/\//i.test(v))
const validText = (v: unknown): v is string => typeof v === 'string' && v.length <= 15000
const textList = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 60 && v.every(validText)
function targetFor(kind: Kind,key: string): Record<string,unknown> | undefined {
  const target = kind==='profile' && key==='main'?profile:kind==='project'?projects.find(p=>p.id===key):kind==='experience'?experiences.find(p=>p.id===key):kind==='pillar'?pillars.find(p=>p.id===key):kind==='goal'&&/^[0-9]+$/.test(key)?professionalGoals[Number(key)]:undefined
  return target as Record<string,unknown> | undefined
}
export function keysFor(kind:Kind): string[] {
  switch(kind) {
    case 'profile': return ['main']
    case 'project': return projects.map(p=>p.id)
    case 'experience': return experiences.map(p=>p.id)
    case 'pillar': return pillars.map(p=>p.id)
    case 'goal': return professionalGoals.map((_,i)=>String(i))
    case 'credential': return certifications.map(c=>c.title)
    default:return []
  }
}
export function templateFor(kind:Kind,key:string): Record<string,unknown> {
  if(kind==='article') return {title:'',summary:'',date:'',paragraphs:[''],source:''}
  if(kind==='credential') return {url:credentialDocuments[key]??''}
  const target=targetFor(kind,key)
  return Object.fromEntries((fields[kind]??[]).filter(k=>target?.[k]!==undefined).map(k=>[k,target?.[k]]))
}
export function validateEntry(kind:Kind,key:string,input:unknown): Entry {
  if(!input || typeof input!=='object' || Array.isArray(input)) throw Error('Content must be a JSON object.')
  const data=input as Record<string,unknown>
  if(kind==='article') {
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)||key.length>100) throw Error('Use a short lowercase article slug.')
    if(!validText(data.title)||!data.title.trim()||!validText(data.summary)||!data.summary.trim()||typeof data.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!textList(data.paragraphs)||!data.paragraphs.some(p=>p.trim())) throw Error('Provide title, summary, ISO date and article paragraphs.')
    if(data.source && !safeURL(data.source)) throw Error('Source must be an HTTPS URL.')
    return {kind,key,data:{title:data.title,summary:data.summary,date:data.date,paragraphs:data.paragraphs,...(data.source?{source:data.source}:{})}}
  }
  if(kind==='credential') {
    if(!keysFor(kind).includes(key)||!safeURL(data.url)) throw Error('Choose a credential and a public HTTPS or portfolio asset URL.')
    return {kind,key,data:{url:data.url}}
  }
  const target=targetFor(kind,key)
  if(!target) throw Error('Unknown content item.')
  const allowed=fields[kind]??[]
  const cleaned: Record<string,unknown>={}
  for(const [k,v] of Object.entries(data)) {
    if(!allowed.includes(k)) throw Error('Unsupported field: '+k)
    const old=target[k]
    if(k==='liveUrl'||k==='repoUrl') {if(v!==null&&!safeURL(v))throw Error(k+' must be an HTTPS URL or null.')}
    else if(k==='current') {if(typeof v!=='boolean')throw Error(k+' must be boolean.')}
    else if(Array.isArray(old)) {if(!textList(v))throw Error(k+' must be a list of text values.')}
    else if(!validText(v))throw Error(k+' must be text.')
    cleaned[k]=v
  }
  if(!Object.keys(cleaned).length)throw Error('Add at least one supported field.')
  return {kind,key,data:cleaned}
}
export async function loadEditorial() {
  if(!backendConfigured)return
  try {
    const rows=await api<Entry[]>('/rest/v1/portfolio_entries?select=kind,key,data&limit=200')
    for(const row of rows) {
      try {
        const e=validateEntry(row.kind,row.key,row.data)
        if(e.kind==='article') {
          const d=e.data
          const article: Insight={slug:e.key,title:d.title as string,summary:d.summary as string,date:d.date as string,paragraphs:d.paragraphs as string[],...(d.source?{source:d.source as string}:{})}
          const index=publishedInsights.findIndex(a=>a.slug===e.key)
          if(index===-1)publishedInsights.push(article);else publishedInsights[index]=article
        } else if(e.kind==='credential') credentialDocuments[e.key]=e.data.url as string
        else Object.assign(targetFor(e.kind,e.key)??{},e.data)
      } catch { /* Invalid remote record cannot break the public site. */ }
    }
    publishedInsights.sort((a,b)=>b.date.localeCompare(a.date))
  } catch { /* Static verified content is always available. */ }
}
