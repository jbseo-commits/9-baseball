const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.MELEE_PLAYWRIGHT ?? 'playwright-core');
const out = process.argv[2];
const origin = process.argv[3] ?? 'http://127.0.0.1:4176';
const base = new URL('/docs/melee/enemy-roster/review.html?capture=1&id=SCRIPT-N02', origin).href;
if (!out) throw new Error('Pass a capture output directory');

async function main() {
  fs.mkdirSync(out, {recursive:true});
  const browser=await chromium.launch({executablePath:process.env.MELEE_CHROMIUM ?? '/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const proof={viewport:[844,390],before:{},pilot:{}};
  try {
    for (const [variant,url] of [['before',base],['pilot',base+'&style=seal']]) {
      const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});
      const errors=[];
      page.on('pageerror', error=>errors.push(error.message));
      page.on('response', r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
      await page.goto(url);
      await page.waitForFunction(()=>Boolean(window.enemyReview));
      async function frame(name, time, delta) {
        const code=await page.evaluate(([ms,dt])=>({state:window.enemyReview.render(ms,dt), data:window.enemyReview.frame()}), [time,delta]);
        const bytes=Buffer.from(code.data.split(',')[1],'base64');
        if(bytes.readUInt32BE(16)!==844||bytes.readUInt32BE(20)!==390||bytes.length<15000)throw new Error('Invalid cap');
        fs.writeFileSync(path.join(out,name+'.png'),bytes);
        return code.state;
      }
      const clips=await page.evaluate(()=>window.enemyReview.clips());
      const [idle,tell,release,recover,hurt,defeat]=clips;
      const {launch,contact,shots}=release.pattern;
      for(const [name,t] of [['idle',idle.start],['tell',tell.end-10],['launch',launch],['flight',(launch+contact)/2],['parry',contact],['recover',recover.end-20],['hurt',hurt.start+150],['defeat',defeat.end-10]]) {
        proof[variant][name]=await frame(`${variant}-${name}`, t, 30);
      }
      proof[variant].shot=shots[0];
      if(variant==='pilot') {
        const end=defeat.end;
        const steps=[...new Set([...Array.from({length:Math.ceil(end/65)},(_,i)=>i*65),...clips.map(c=>c.start),launch,contact])].sort((a,b)=>a-b);
        proof.timeline=[];
        for(let i=0;i<steps.length;i++) {
          const t=steps[i],name=`frame-${String(i).padStart(3,'0')}`;
          const state=await frame(name,t,t-(steps[i-1]??0));
          proof.timeline.push({file:name+'.png',duration:Math.max(20,(steps[i+1]??end+240)-t),state:state.state});
        }
        for(const distance of ['close','mid','far']) {
          for(const response of ['guard','parry','hit']) {
            await page.evaluate(([distance,response])=>window.enemyReview.select('SCRIPT-N02',distance,response),[distance,response]);
            const state=await frame(`pilot-${distance}-${response}`,contact,30);
            if(state.outcome!==response)throw new Error('Missing response '+response);
            proof.pilot[`${distance}-${response}`]=state;
          }
        }
      }
      if(errors.length)throw new Error(errors.join('\n'));
      await page.close();
    }
    if(proof.before.shot.launch!==proof.pilot.shot.launch || proof.before.shot.contact!==proof.pilot.shot.contact)throw new Error('Timing changed');
    fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(proof,null,2)+'\n');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
