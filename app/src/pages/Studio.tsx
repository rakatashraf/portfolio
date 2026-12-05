import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, backendConfigured } from '../backend'
import { blankRow, currentRows, mediaUrl, rowTitle, schema, sections, validateCollection, type Collection, type Section, type Row, type Value, type Field } from '../cms'
import './Studio.css'
type Message={id:string;name:string;email:string;message:string;created_at:string}
type Media={name:string;metadata?:{size?:number;mimetype?:string}}
const fileTypes=['image/png','image/jpeg','image/webp','application/pdf']
export default function Studio(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[token,setToken]=useState('')
 const [section,setSection]=useState<Section>('profile'),[index,setIndex]=useState(0),[rows,setRows]=useState<Row[]>(()=>currentRows('profile'))
 const [drafts,setDrafts]=useState<Collection[]>([]),[published,setPublished]=useState<Collection[]>([])
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[tab,setTab]=useState<'content'|'media'|'inbox'>('content')
 const [messages,setMessages]=useState<Message[]>([]),[media,setMedia]=useState<Media[]>([])
 const [file,setFile]=useState<File|null>(null),[mediaTarget,setMediaTarget]=useState<string>(''),[uploaded,setUploaded]=useState('')
 const fileRef=useRef<HTMLInputElement>(null)
 const spec=schema(section),row=rows[index]
 useEffect(()=>{const onLeave=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',onLeave);return()=>window.removeEventListener('beforeunload',onLeave)},[dirty])
 const refresh=async(t:string)=>{
  const [d,p]=await Promise.all([api<Collection[]>('/rest/v1/portfolio_collection_drafts?select=section,items',{},t),api<Collection[]>('/rest/v1/portfolio_collections?select=section,items',{},t)])
  setDrafts(d);setPublished(p);return{d,p}
 }
 const changeSection=(next:Section,mode:'draft'|'public'='draft')=>{
  if(dirty&&!window.confirm('Discard unsaved changes to this section?'))return
  const collection=(mode==='draft'?drafts.find(d=>d.section===next):undefined)??published.find(p=>p.section===next)
  setSection(next);setRows(structuredClone(collection?.items??currentRows(next)));setIndex(0);setDirty(false);setStatus('');setTab('content')
 }
 const signIn=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setStatus('');try{
  const session=await api<{access_token:string}>('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})})
  const allowed=await api<boolean>('/rest/v1/rpc/is_portfolio_editor',{method:'POST',body:'{}'},session.access_token)
  if(!allowed){try{await api('/auth/v1/logout',{method:'POST'},session.access_token)}catch{}throw Error('This account is not authorized.')}
  const {d,p}=await refresh(session.access_token);setToken(session.access_token);setPassword('')
  setRows(structuredClone(d.find(x=>x.section==='profile')?.items??p.find(x=>x.section==='profile')?.items??currentRows('profile')));setStatus('Signed in securely.')
 }catch(e){setPassword('');setStatus(e instanceof Error?e.message:'Sign-in failed.')}finally{setBusy(false)}}
 const save=async(publish:boolean)=>{setBusy(true);setStatus('');try{
  const c=validateCollection(section,rows)
  if(publish&&!window.confirm('Publish this entire section? It replaces current public records, including deletions.'))return
  await api('/rest/v1/'+(publish?'portfolio_collections':'portfolio_collection_drafts')+'?on_conflict=section',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(c)},token)
  if(publish)await api('/rest/v1/portfolio_collection_drafts?section=eq.'+section,{method:'DELETE'},token)
  await refresh(token);setRows(c.items);setDirty(false);setStatus(publish?'Published. Visitors see the updated section on reload.':'Private draft saved.')
 }catch(e){setStatus(e instanceof Error?e.message:'Save failed.')}finally{setBusy(false)}}
 const removeDraft=async()=>{if(!window.confirm('Delete the saved private draft? Published content is unchanged.'))return;setBusy(true);try{await api('/rest/v1/portfolio_collection_drafts?section=eq.'+section,{method:'DELETE'},token);const {p}=await refresh(token);setRows(structuredClone(p.find(x=>x.section===section)?.items??currentRows(section)));setIndex(0);setDirty(false);setStatus('Private draft deleted.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const update=(key:string,value:Value)=>{setRows(old=>old.map((r,i)=>i===index?{...r,[key]:value}:r));setDirty(true)}
 const add=()=>{setRows([...rows,blankRow(section)]);setIndex(rows.length);setDirty(true)}
 const remove=()=>{if(!window.confirm('Remove this record? Save a draft or publish to apply the change.'))return;setRows(rows.filter((_,i)=>i!==index));setIndex(Math.max(0,index-1));setDirty(true)}
 const move=(direction:number)=>{const next=index+direction;if(next<0||next>=rows.length)return;const copy=[...rows];[copy[index],copy[next]]=[copy[next],copy[index]];setRows(copy);setIndex(next);setDirty(true)}
 const refreshMedia=async()=>{setBusy(true);try{setMedia(await api<Media[]>('/storage/v1/object/list/portfolio-media',{method:'POST',body:JSON.stringify({prefix:'',limit:100,offset:0,sortBy:{column:'created_at',order:'desc'}})},token));setStatus('Media library loaded.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const upload=async()=>{if(!file||!fileTypes.includes(file.type)||file.size>15*1024*1024){setStatus('Choose a PNG, JPEG, WebP or PDF smaller than 15 MB.');return}if(!window.confirm('This file will be publicly readable once uploaded. Only upload material approved for your public portfolio.'))return
 setBusy(true);try{const ext=file.type==='application/pdf'?'pdf':file.type==='image/jpeg'?'jpg':file.type==='image/webp'?'webp':'png';const name=crypto.randomUUID()+'-'+file.name.replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/gi,'-').slice(0,45)+'.'+ext
 await api('/storage/v1/object/portfolio-media/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':file.type,'x-upsert':'false'},body:file},token)
 const url=mediaUrl(name);setUploaded(url)
 const target=spec.fields.find(f=>f.key===mediaTarget&&f.media)
 if(target&&row){if(target.type==='urls')update(target.key,[...(Array.isArray(row[target.key])?row[target.key] as string[]:[]),url]);else update(target.key,url);setTab('content')}
 setStatus('Public media uploaded. Publish the content section to display it.');setFile(null);if(fileRef.current)fileRef.current.value=''
 }catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const deleteMedia=async(name:string)=>{const url=mediaUrl(name);const refs=JSON.stringify([...published,...drafts,{section,items:rows},...sections.map(s=>currentRows(s))]);if(refs.includes(url)){setStatus('Remove this file from all public content and saved drafts, then reload Studio before deleting it.');return}if(!window.confirm('Permanently delete this publicly hosted file?'))return;setBusy(true);try{await api('/storage/v1/object/portfolio-media',{method:'DELETE',body:JSON.stringify({prefixes:[name]})},token);setMedia(m=>m.filter(x=>x.name!==name));setStatus('File deleted.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const inbox=async()=>{setTab('inbox');setBusy(true);try{setMessages(await api<Message[]>('/rest/v1/contact_messages?select=id,name,email,message,created_at&order=created_at.desc&limit=50',{},token));setStatus('Inbox loaded.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const deleteMessage=async(id:string)=>{if(!window.confirm('Permanently delete this inquiry?'))return;setBusy(true);try{await api('/rest/v1/contact_messages?id=eq.'+encodeURIComponent(id),{method:'DELETE'},token);setMessages(m=>m.filter(x=>x.id!==id));setStatus('Inquiry deleted.')}catch(e){setStatus(String(e))}finally{setBusy(false)}}
 const signOut=async()=>{if(dirty&&!window.confirm('Sign out and discard unsaved changes?'))return;try{await api('/auth/v1/logout',{method:'POST'},token)}catch{}setToken('');setDrafts([]);setPublished([]);setMedia([]);setMessages([]);setEmail('');setPassword('');setRows(currentRows('profile'));setSection('profile');setIndex(0);setDirty(false);setTab('content');setStatus('Signed out.')}
 const control=(f:Field)=>{const value=row?.[f.key]??'';return <div className="studio-field" key={f.key}><label><span>{f.label}{f.required?' *':''}</span>{f.type==='bool'?<input type="checkbox" checked={Boolean(value)} onChange={e=>update(f.key,e.target.checked)}/>:f.type==='list'||f.type==='urls'?<textarea rows={4} value={Array.isArray(value)?value.join('\n'):''} onChange={e=>update(f.key,e.target.value.split('\n'))}/>:f.type==='long'?<textarea rows={4} value={String(value??'')} onChange={e=>update(f.key,e.target.value)}/>:<input type={f.type==='email'?'email':f.type==='date'?'date':'text'} readOnly={f.type==='fixed'} value={String(value??'')} onChange={e=>update(f.key,e.target.value)}/>}</label>
 {f.media&&<button type="button" className="btn btn-ghost btn-small" onClick={()=>{setMediaTarget(f.key);setTab('media');setStatus('Choose a public file for '+f.label+'.')}}>Upload / replace file</button>}</div>}
 if(!token)return <section className="section page-head studio"><div className="wrap studio-login"><p className="eyebrow">Restricted area</p><h1>Portfolio Studio</h1>{!backendConfigured?<p className="lede">The secure content backend has not been connected. The public portfolio continues to use its verified static content.</p>:<form className="studio-form" onSubmit={signIn}><label>Owner email<input autoComplete="username" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn" disabled={busy} type="submit">Sign in</button></form>}{status&&<p role="status">{status}</p>}</div></section>
 return <section className="section studio"><div className="wrap-wide studio-shell"><header className="studio-head"><div><p className="eyebrow">Owner workspace</p><h1>Portfolio Studio</h1><p>Manage your professional website.</p></div><button className="btn btn-ghost" disabled={busy} onClick={signOut}>Sign out</button></header>
 <nav className="studio-toolbar" aria-label="Studio sections"><button className="btn btn-ghost" aria-pressed={tab==='content'} onClick={()=>setTab('content')}>Content</button><button className="btn btn-ghost" aria-pressed={tab==='media'} onClick={()=>{setMediaTarget('');setTab('media');void refreshMedia()}}>Media library</button><button className="btn btn-ghost" aria-pressed={tab==='inbox'} onClick={inbox}>Contact inbox</button></nav>
 {status&&<p role="status" className="studio-status">{status}</p>}
 {tab==='content'&&<div className="studio-layout"><aside className="studio-sidebar" aria-label="Content categories">{sections.map(s=><button key={s} type="button" disabled={busy} aria-current={s===section?'page':undefined} onClick={()=>changeSection(s)}>{schema(s).label}<span>{drafts.some(d=>d.section===s)?'Draft':published.some(p=>p.section===s)?'Live':''}</span></button>)}</aside>
 <div className="studio-editor"><div className="studio-section-heading"><div><p className="eyebrow">{dirty?'Unsaved changes':drafts.some(d=>d.section===section)?'Private draft':'Content'}</p><h2>{spec.label}</h2></div>{!spec.single&&!spec.fixed&&<button disabled={busy} className="btn" onClick={add}>+ Add record</button>}</div>
 {!spec.single&&<div className="studio-record-list">{rows.map((r,i)=><button type="button" key={i} aria-pressed={index===i} onClick={()=>setIndex(i)}>{rowTitle(r,i)}</button>)}</div>}
 {row?<div className="studio-form studio-fields">{spec.fields.map(control)}</div>:<p>No records. Add a record or publish the empty section to remove all records.</p>}
 {!spec.single&&!spec.fixed&&row&&<div className="studio-actions"><button className="btn btn-ghost btn-small" disabled={index===0||busy} onClick={()=>move(-1)}>Move up</button><button className="btn btn-ghost btn-small" disabled={index===rows.length-1||busy} onClick={()=>move(1)}>Move down</button><button className="btn btn-ghost studio-danger" disabled={busy} onClick={remove}>Delete selected record</button></div>}
 <div className="studio-actions studio-save"><button className="btn btn-ghost" disabled={busy} onClick={()=>save(false)}>Save private draft</button><button className="btn" disabled={busy} onClick={()=>save(true)}>Publish changes</button><button className="btn btn-ghost" disabled={busy} onClick={()=>changeSection(section,'public')}>Load published version</button>{drafts.some(d=>d.section===section)&&<button className="btn btn-ghost studio-danger" disabled={busy} onClick={removeDraft}>Delete private draft</button>}</div>
 <p className="studio-note">Publishing replaces this section, including removed records. Private drafts are stored separately.</p></div></div>}
 {tab==='media'&&<div className="studio-editor"><h2>Media library</h2><p>Upload approved public photos, screenshots, résumé PDFs and certificate documents. Do not upload private or sensitive files.</p>
 <div className="studio-form"><label>File (PNG, JPEG, WebP, PDF; max 15 MB)<input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>{mediaTarget&&<p>Attach to: {spec.fields.find(f=>f.key===mediaTarget)?.label}</p>}<button className="btn" disabled={busy||!file} onClick={upload}>Upload public file</button>{uploaded&&<label>Uploaded file URL<input readOnly value={uploaded} onFocus={e=>e.target.select()}/></label>}</div>
 <button className="btn btn-ghost" disabled={busy} onClick={refreshMedia}>Refresh files</button><ul className="studio-media-grid">{media.map(m=><li key={m.name}>{m.metadata?.mimetype?.startsWith('image/')&&<img loading="lazy" src={mediaUrl(m.name)} alt="Uploaded media preview"/>}<p>{m.name}</p><a href={mediaUrl(m.name)} target="_blank" rel="noreferrer">Open file ↗</a><button className="btn btn-ghost btn-small" onClick={()=>{setUploaded(mediaUrl(m.name));void navigator.clipboard?.writeText(mediaUrl(m.name)).catch(()=>{});setStatus('File URL available above.')}}>Copy URL</button><button className="btn btn-ghost btn-small studio-danger" disabled={busy} onClick={()=>deleteMedia(m.name)}>Delete file</button></li>)}</ul></div>}
 {tab==='inbox'&&<div className="studio-editor"><h2>Contact inbox</h2>{messages.length===0&&<p>No messages.</p>}{messages.map(m=><article className="studio-message" key={m.id}><h3>{m.name}</h3><p>{m.email} · {new Date(m.created_at).toLocaleString()}</p><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.message}</p><button className="btn btn-ghost studio-danger" onClick={()=>deleteMessage(m.id)}>Delete inquiry</button></article>)}</div>}
 </div></section>
}
