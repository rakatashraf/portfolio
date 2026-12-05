// Public configuration only. Never use service_role keys here.
export const backendConfig = { url: 'https://tqmgaiuivkqxifgduibp.supabase.co', anonKey: 'sb_publishable_xbmjDOSvJ85JJHEqp9z5Rw_Q3dvV_es', contactEnabled: false }
export const backendConfigured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(backendConfig.url) && Boolean(backendConfig.anonKey) && !backendConfig.anonKey.startsWith('sb_secret_')
export async function api<T>(path:string, options:RequestInit={}, token?:string):Promise<T> {
  if(!backendConfigured)throw Error('Supabase is not configured.')
  const headers=new Headers(options.headers)
  headers.set('apikey',backendConfig.anonKey)
  if(token)headers.set('Authorization','Bearer '+token)
  if(options.body && !headers.has('Content-Type'))headers.set('Content-Type',options.body instanceof Blob ? options.body.type || 'application/octet-stream' : 'application/json')
  const response=await fetch(backendConfig.url.replace(/\/$/,'')+path,{...options,headers,signal:options.signal??AbortSignal.timeout(options.body instanceof Blob?60000:6000)})
  if(!response.ok)throw Error('Request failed ('+response.status+').')
  const text=await response.text()
  return (text?JSON.parse(text):null) as T
}
