'use strict';
const { fork } = require('node:child_process');
const path = require('node:path');
const all=(process.env.FIGHTERS?.split(',')??['hero','liv','karna','sera','ines']).flatMap(h=>[0,1,2,3].map(i=>h+'-'+i));
const routes = path.resolve(process.env.ROUTE_DIR || path.join(__dirname,'routes'));
async function parallel(script,tasks,run,defaultWorkers=5){
  if(process.argv[2]==='--worker'){
    const engine = await require('./runner.cjs')();
    try {
      for (;;) {
        const m = new Promise(ok=>process.once('message',ok));
        process.send({ready:true});
        const task = await m;
        if(!task)break;
        process.send({task, result:await run(engine,task)});
      }
    } finally { await engine.close(); process.disconnect() }
    return null;
  }
  if(!tasks.length) throw Error('provide all or one or more route keys');
  let next=0;
  const count=Math.min(tasks.length,Number(process.env.WORKERS||defaultWorkers));
  if(!(count>=1))throw Error('invalid WORKERS');
  const results = new Map();
  await Promise.all(Array.from({length:count},()=>new Promise((resolve,reject)=>{
    const child=fork(script,['--worker'],{windowsHide:true});
    child.on('error',reject);
    child.on('exit',code=>code===0 ? resolve() : reject(Error('worker '+child.pid+' exited '+code)));
    child.on('message',m=>{
      if(m.ready)child.send(tasks[next++]??null);
      else results.set(m.task,m.result);
    });
  })));
  if(results.size!==tasks.length)throw Error('missing or duplicate task');
  return tasks.map(t=>results.get(t));
}
module.exports={all,parallel,routes};
