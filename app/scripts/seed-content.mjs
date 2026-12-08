import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import ts from 'typescript'
const file='../portfolio-data.json'
const saved=JSON.parse(await readFile(file,'utf8'))
if(!Array.isArray(saved))throw Error('Invalid portfolio-data.json')
if(saved.length===0){
 const temp='.content-seed'
 await mkdir(temp,{recursive:true})
 try{
  for(const name of ['content','editorial','cms']){
   const src=await readFile('src/'+name+'.ts','utf8')
   const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/from ['"]\.\/(content|editorial|cms)['"]/g,(_,m)=>"from './"+m+".mjs'")
   await writeFile(temp+'/'+name+'.mjs',js)
  }
  const {snapshot}=await import('../'+temp+'/cms.mjs')
  await writeFile(file,JSON.stringify(snapshot(),null,2)+'\n')
 }finally{await rm(temp,{recursive:true,force:true})}
}
