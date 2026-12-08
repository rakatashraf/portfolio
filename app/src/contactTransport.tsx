import {useEffect,useRef,useState} from 'react'
import {contactSettings} from './content'
const endpointPattern=/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/
export const contactReady=()=>endpointPattern.test(contactSettings.endpoint)&&/^[a-zA-Z0-9_-]{5,120}$/.test(contactSettings.captchaSiteKey)
export type Inquiry={name:string;email:string;organization:string;inquiryType:string;message:string;captcha:string}
export async function sendInquiry(inquiry:Inquiry){
 if(!contactReady())throw Error('Direct delivery is not configured.')
 const r=await fetch(contactSettings.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(inquiry),redirect:'follow',credentials:'omit',signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('Delivery could not be confirmed.')
 const result=await r.json() as {ok?:boolean;message?:string}
 if(result.ok!==true)throw Error(result.message||'Delivery could not be confirmed.')
}
type Turnstile={render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void}
function turnstile(){return(window as Window&{turnstile?:Turnstile}).turnstile}
export function loadScript(url:string):Promise<void>{
 return new Promise((resolve,reject)=>{const existing=[...document.scripts].find(s=>s.src===url);if(existing?.dataset.ready==='true'){resolve();return}const s=existing||document.createElement('script');const load=()=>{s.dataset.ready='true';resolve()};s.addEventListener('load',load,{once:true});s.addEventListener('error',()=>{s.remove();reject(Error('Verification service could not load.'))},{once:true});if(!existing){s.src=url;s.async=true;document.head.append(s)}})
}
export function TurnstileChallenge({onToken}:{onToken:(v:string)=>void}){
 const ref=useRef<HTMLDivElement>(null),[error,setError]=useState('')
 useEffect(()=>{let cancelled=false,id:string|undefined;const setup=async()=>{try{if(!turnstile())await loadScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');if(cancelled||!ref.current)return;const t=turnstile();if(!t)throw Error('Verification service unavailable.');id=t.render(ref.current,{sitekey:contactSettings.captchaSiteKey,action:'portfolio-contact',theme:'light',size:'flexible',callback:onToken,'expired-callback':()=>onToken(''),'error-callback':()=>{onToken('');setError('Anti-spam verification failed. Please reload or email directly.')}})}catch(e){if(!cancelled)setError(String(e))}};void setup();return()=>{cancelled=true;if(id)turnstile()?.remove(id)}},[onToken])
 return <div><div ref={ref} aria-label="Anti-spam verification"/>{error&&<p role="alert">{error}</p>}</div>
}
