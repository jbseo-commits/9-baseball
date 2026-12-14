const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const base=path.resolve(process.env.OUT||'artifacts/kinetic'),index=JSON.parse(fs.readFileSync(path.join(base,'index.json')))
;(async()=>{const b=await chromium.launch();try{
const page=await b.newPage()
await page.goto(pathToFileURL(path.join(base,'index.json')).href)
const rows=[]
for(const row of index.rows){
 const k=row.key,dir=path.join(base,k)
 const result=await page.evaluate(async path=>{
   const v=document.createElement('video')
   v.muted=true;v.src=path
   await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error(v.error.message))})
   const data={width:v.videoWidth,height:v.videoHeight,duration:v.duration}
   await new Promise((resolve,reject)=>{v.onseeked=resolve;v.onerror=()=>reject(Error(v.error.message));v.currentTime=v.duration-.3})
   data.end=v.currentTime
   v.removeAttribute('src');v.load();return data
 },pathToFileURL(path.join(dir,'play.webm')).href)
 if(result.width!==864||result.height!==486||!Number.isFinite(result.duration)||result.end<row.observed.artifacts.live.endVideoMs/1000-.8)throw Error(k+JSON.stringify(result))
 rows.push({key:k,...result})
}
fs.writeFileSync(path.join(base,'media-checks.json'),JSON.stringify(rows,null,2));console.log(rows.length,Math.min(...rows.map(r=>r.duration)),Math.max(...rows.map(r=>r.duration)))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
