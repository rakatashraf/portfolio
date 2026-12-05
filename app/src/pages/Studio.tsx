import { useState, type FormEvent } from 'react'
import { api, backendConfigured } from '../backend'
import { keysFor, templateFor, validateEntry, type Entry, type Kind } from '../editorial'
import './Studio.css'
const kinds:Kind[]=['profile','project','experience','pillar','goal','article','credential']
type Message={id:string;name:string;email:string;message:string;created_at:string}
export default function Studio() {
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [token,setToken]=useState('')
  const [kind,setKind]=useState<Kind>('profile')
  const [key,setKey]=useState('main')
  const [json,setJson]=useState(()=>JSON.stringify(templateFor('profile','main'),null,2))
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const [drafts,setDrafts]=useState<Entry[]>([])
  const [published,setPublished]=useState<Entry[]>([])
  const [messages,setMessages]=useState<Message[]>([])
  const select=(next:Kind,id:string)=>{setKind(next);setKey(id);const existing=drafts.find(e=>e.kind===next&&e.key===id)??published.find(e=>e.kind===next&&e.key===id);setJson(JSON.stringify(existing?.data??templateFor(next,id),null,2))}
  const refresh=async(t:string)=>{
    const [d,p]=await Promise.all([api<Entry[]>('/rest/v1/portfolio_drafts?select=kind,key,data',{},t),api<Entry[]>('/rest/v1/portfolio_entries?select=kind,key,data',{},t)])
    setDrafts(d);setPublished(p)
  }
  const signIn=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setStatus('');try {
    const session=await api<{access_token:string}>('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})})
    const allowed=await api<boolean>('/rest/v1/rpc/is_portfolio_editor',{method:'POST',body:'{}'},session.access_token)
    if(!allowed)throw Error('This account is not an authorized portfolio editor.')
    await refresh(session.access_token);setToken(session.access_token);setPassword('');setStatus('Signed in.')
  }catch(e){setPassword('');setStatus(e instanceof Error?e.message:'Sign-in failed.')}finally{setBusy(false)}}
  const save=async(publish:boolean)=>{setBusy(true);setStatus('');try {
    const entry=validateEntry(kind,key,JSON.parse(json))
    const table=publish?'portfolio_entries':'portfolio_drafts'
    await api('/rest/v1/'+table+'?on_conflict=kind,key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(entry)},token)
    if(publish) await api('/rest/v1/portfolio_drafts?kind=eq.'+encodeURIComponent(kind)+'&key=eq.'+encodeURIComponent(key),{method:'DELETE'},token)
    await refresh(token);setStatus(publish?'Published. Public visitors will see the changes on reload.':'Private draft saved.')
  }catch(e){setStatus(e instanceof Error?e.message:'Could not save.')}finally{setBusy(false)}}
  const unpublish=async()=>{if(!window.confirm('Remove this override from the public portfolio?'))return;setBusy(true);try{await api('/rest/v1/portfolio_entries?kind=eq.'+encodeURIComponent(kind)+'&key=eq.'+encodeURIComponent(key),{method:'DELETE'},token);await refresh(token);setStatus('Public override removed. Static default content may remain.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
  const inbox=async()=>{setBusy(true);try{setMessages(await api<Message[]>('/rest/v1/contact_messages?select=id,name,email,message,created_at&order=created_at.desc&limit=50',{},token));setStatus('Inbox loaded.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
  const signOut=async()=>{try{await api('/auth/v1/logout',{method:'POST'},token)}catch{/* local sign-out still works */}setToken('');setDrafts([]);setPublished([]);setMessages([]);setEmail('');setPassword('');setStatus('Signed out.')}
  return <section className="section page-head studio"><div className="wrap">
    <p className="eyebrow">Administration</p><h1>Portfolio Studio</h1>
    {!backendConfigured?<><p className="lede">The secure content backend has not been connected. The public portfolio continues to use its verified static content.</p><a className="btn" href="https://github.com/rakatashraf/portfolio/blob/main/docs/CONTENT-OPERATIONS.md" target="_blank" rel="noreferrer">Configuration guide ↗</a></>:!token?<form onSubmit={signIn} className="studio-form"><label>Editor email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn" disabled={busy} type="submit">Sign in</button></form>:<>
      <div className="studio-actions"><button className="btn btn-ghost" onClick={signOut}>Sign out</button><button className="btn btn-ghost" disabled={busy} onClick={inbox}>Load contact inbox</button></div>
      <h2>Edit public portfolio content</h2><p>Save private drafts separately. Publishing replaces the corresponding public content. Review all facts and permissions before publishing.</p>
      <div className="studio-form"><label>Section<select value={kind} onChange={e=>{const next=e.target.value as Kind;select(next,keysFor(next)[0]??'')}}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
      {kind==='article'?<label>Article slug<input value={key} onChange={e=>setKey(e.target.value)}/></label>:<label>Content item<select value={key} onChange={e=>select(kind,e.target.value)}>{keysFor(kind).map(id=><option key={id}>{id}</option>)}</select></label>}
      <label>Content (JSON)<textarea rows={15} spellCheck={false} value={json} onChange={e=>setJson(e.target.value)}/></label>
      <div className="studio-actions"><button className="btn btn-ghost" disabled={busy} onClick={()=>save(false)}>Save private draft</button><button className="btn" disabled={busy} onClick={()=>save(true)}>Publish</button><button className="btn btn-ghost" disabled={busy} onClick={unpublish}>Remove public override</button></div></div>
      <h2>Saved drafts &amp; published records</h2><ul className="case-list">{[...drafts.map(e=>({e,label:'Draft'})),...published.map(e=>({e,label:'Published'}))].map(({e,label})=><li key={label+e.kind+e.key}><button className="btn btn-ghost btn-small" onClick={()=>{setKind(e.kind);setKey(e.key);setJson(JSON.stringify(e.data,null,2))}}>{label} · {e.kind} · {e.key}</button></li>)}</ul>
      {messages.length>0&&<section><h2>Contact inbox</h2>{messages.map(m=><article className="studio-message" key={m.id}><h3>{m.name}</h3><p>{m.email} · {new Date(m.created_at).toLocaleString()}</p><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.message}</p></article>)}</section>}
    </>}
    {status&&<p role="status" className="studio-status">{status}</p>}
  </div></section>
}
