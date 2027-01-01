import {useState} from 'react'
import {httpsUrl,safeImageUrl,websiteIcon} from '../lib/organizationLookup'
import './OrganizationIdentity.css'
export function OrganizationMark({name,logo,website}:{name:string;logo?:string;website?:string}){
 const candidates=[...new Set([safeImageUrl(logo),websiteIcon(website||'')].filter(Boolean))]
 return <Mark key={JSON.stringify(candidates)} name={name} candidates={candidates}/>
}
function Mark({name,candidates}:{name:string;candidates:string[]}){
 const [failed,setFailed]=useState(0),src=candidates[failed]
 const initials=name.trim().split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]||'').join('').toUpperCase()||'—'
 return <span className="organization-mark" aria-hidden="true">{src?<img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(v=>v+1)} onLoad={e=>{if(e.currentTarget.naturalWidth<12||e.currentTarget.naturalHeight<12)setFailed(v=>v+1)}}/>:<span>{initials}</span>}</span>
}
export default function OrganizationIdentity({name,website,logo}:{name:string;website?:string;logo?:string}){
 const url=httpsUrl(website)
 return <div className="organization-identity"><OrganizationMark name={name} website={url} logo={logo}/><div className="organization-text"><strong>{name}</strong>{url&&<a href={url} target="_blank" rel="noopener noreferrer" aria-label={'Visit '+name+' website (opens in a new tab)'}>{new URL(url).hostname.replace(/^www\./,'')} <span aria-hidden="true">↗</span></a>}</div></div>
}
