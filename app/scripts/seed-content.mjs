import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
const file='../portfolio-data.json'
const saved=JSON.parse(await readFile(file,'utf8'))
if(!Array.isArray(saved))throw Error('Invalid portfolio-data.json')
if(saved.length===0){
 const temp='.content-seed'
 await mkdir(temp,{recursive:true})
 try{
  for(const name of ['content','editorial','cms']){
   const src=await readFile('src/'+name+'.ts','utf8')
   await writeFile(temp+'/'+name+'.ts',src.replace(/from ['"]\.\/(content|editorial|cms)['"]/g,(_,m)=>"from './"+m+".ts'"))
  }
  const {snapshot}=await import('../'+temp+'/cms.ts')
  await writeFile(file,JSON.stringify(snapshot(),null,2)+'\n')
 }finally{await rm(temp,{recursive:true,force:true})}
}
