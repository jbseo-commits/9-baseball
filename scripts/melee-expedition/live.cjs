'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const port=process.env.PORT||5449
const out=path.resolve(process.env.OUT||'artifacts/kinetic')
const stageName=process.env.STAGE||'dist'
const routeDir=path.resolve(process.env.ROUTE_DIR||path.join(__dirname,'routes'))
fs.mkdirSync(out,{recursive:true})
const save=(file,s)=>fs.writeFileSync(file,JSON.stringify(s,null,2))
const travel=async route=>{
  const start=performance.now()
  const el=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
  const btn=name=>all('button').find(e=>e.textContent.trim()===name&&!e.disabled)
  const tick=()=>new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();resolve()};c.port2.postMessage(0)})
  const pause=ms=>new Promise(ok=>setTimeout(ok,ms))
  const wait=(read,why,timeout=22000)=>{
    if(read())return Promise.resolve(read())
    return new Promise((ok,fail)=>{
      const watcher=new MutationObserver(()=>{const value=read();if(value){watcher.disconnect();clearTimeout(timer);ok(value)}})
      const timer=setTimeout(()=>{watcher.disconnect();fail(Error('timeout '+why+' '+document.body.innerText.slice(0,245)))},timeout)
      watcher.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true})
    })
  }
  const tap=async(e,why)=>{if(!e?.isConnected||e.disabled)throw Error('disabled '+why+' '+e?.textContent);e.click();await Promise.resolve()}
  const select=async(s,i=0)=>tap(await wait(()=>all(s)[i],s),s)
  const pick=async(name)=>tap(await wait(()=>btn(name),name),name)
  const hp=who=>parseInt(el('.melee-hp.s-'+who+' .melee-hp-bar span').textContent)
  const turn=()=>parseInt(el('.melee-turn')?.textContent)
  const resource=()=>el('.melee-tools .melee-reserve')
  const charge=key=>{
    const button=resource()
    if(!button)return null
    const level=Number(button.textContent.match(/([0-2])\/2\s*$/)?.[1])
    if(!Number.isFinite(level)||button.getAttribute('aria-pressed')!=='false'||button.disabled!==(level<2)){
      throw Error('invalid reserve state at '+key+' '+button.outerHTML)
    }
    return level
  }
  const capture=async name=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));await window.snapShot(name)}
  const journal=window.historyOfRun={seed:route.seed,fighter:route.fighter,doctrine:route.doctrine,lane:route.lane,build:[...document.scripts].map(s=>s.src).filter(Boolean),battles:[],observed:null}
  const arm=async(impactsOnly=false)=>{
    const asset=performance.getEntriesByType('resource').find(r=>/\/stage-[^/]+\.js$/.test(r.name))
    const Stage=Object.values(await import(asset.name)).find(m=>m?.prototype?.updateGhosts)
    const {tick:tickStage,runCue}=Stage.prototype
    const tape=window.measured={labels:[],cues:[],frames:[],hp:[],contacts:[],cells:{},strip:[]}
    let poseIndex=0
    const pixels=document.createElement('canvas')
    const cellTexture=(texture,pose)=>{
      if(!texture||tape.cells[pose])return
      try {
        const {x,y,width,height}=texture.frame
        const source=texture.source.resource
        const row=tape.cells[pose]={x,y,width,height,source:source?.src?.split('/').at(-1)?.slice(-130)}
        pixels.width=width;pixels.height=height
        const g=pixels.getContext('2d',{willReadFrequently:true})
        g.drawImage(source,x,y,width,height,0,0,width,height)
        row.data=pixels.toDataURL('image/png')
      }catch(err){tape.cells[pose]={error:String(err).slice(0,180)}}
    }
    const watcher=new MutationObserver(()=>{
      if(!el('.melee-root'))return
      const bar=[hp('hero'),hp('enemy')]
      if(tape.hp.at(-1)?.bar.join()!==bar.join())tape.hp.push({bar,t:performance.now()-start})
      const strip=el('.volley-strip')
      if(strip){
        const head=strip.querySelector('[aria-current="step"]')?.dataset.order
        const cells=[...strip.querySelectorAll('.volley-cell')].map(s=>s.querySelector('strong')?.textContent)
        const line=strip.getAttribute('aria-label')
        if(tape.strip.at(-1)?.line!==line)tape.strip.push({line,head,cells,t:performance.now()-start})
      }
      const outcome=el('.melee-contact')?.textContent
      if(outcome&&tape.contacts.at(-1)?.outcome!==outcome)tape.contacts.push({outcome,t:performance.now()-start})
    })
    watcher.observe(el('.melee-root'),{subtree:true,childList:true,characterData:true})
    Stage.prototype.runCue=function(c,silent){
      if(!silent)window.__audio275?.note(c)
      const r=runCue.call(this,c,silent)
      if(!silent){
        if(c.type==='label')tape.labels.push(c.text)
        if(c.type==='pose'&&c.actor==='hero')poseIndex++
        if(['pose','hp','cardContact','contact','number','fx','lunge','phase','camera','result','label','bladeTurn','ordnance','arrow','snap','bloom','shake','zoom','whiteout','outline','accent','releaseTell'].includes(c.type)){
          const {visual,...entry}=c
          tape.cues.push({...entry,poseIndex})
        }
      }
      return r
    }
    Stage.prototype.tick=function(dt){
      const r=tickStage.call(this,dt)
      if(this.script){
        const record=()=>{
          if(!this.script)return
          if(!('liveDefense' in tape)){
            tape.liveDefense=this.heroArt.liveDefense??null
            tape.exchanges=this.heroArt.exchangeMoves??{}
          }
          const prev=tape.frames.at(-1),pose=this.hero.pose
          const active=this.hero.plant || /^hero-(turn|plant|mastery)-/.test(pose)
          const accent=this.accent?.kind, ink=this.outline?.find(s=>s.visible)?.tint
          const activeTell=this.fx.items.find(it=>it.fx.options?.span===.17&&'bell' in it.fx.options&&it.age<.17)
          const tell=activeTell&&{...activeTell.fx.options,age:activeTell.age}
          const impact=!!(accent||ink||(impactsOnly&&tell))
          if(impactsOnly&&!impact)return
          if(!impact&&prev&&prev.poseIndex===poseIndex&&prev.pose===pose&&this.sceneT-prev.t<(active ? .032 : .080))return
          this.app.renderer.render(this.app.stage)
          const pic=this.hero.sprite,pt=pic.toGlobal({x:0,y:0})
          if(active||/^hero-(brace|release|ward|exchange|guard|parry|liv|transfer)-/.test(pose))cellTexture(pic.texture,pose)
          const mark=this.heroArt.posesByName?.[pose]
          const local=([x,y])=>{const p=this.world.toLocal({x:x-pic.anchor.x*160,y:y-pic.anchor.y*160},pic);return [p.x,p.y]}
          const audit=mark?.edges&&mark.sole?{tips:mark.edges.map(local),sole:local(mark.sole),sockets:this.heroSockets().map(z=>local([z.x,z.y]))}:null
          tape.frames.push({pose,poseIndex,accent,ink,tell,enemyPose:this.archer.pose,t:this.sceneT,wall:performance.now()-start,audit,
            actorT:this.actorT,camera:[this.world.x,this.world.y,this.world.scale.x],world:[this.hero.x,this.hero.y],sprite:[pic.x,pic.y,pic.rotation,pic.scale.x,pic.scale.y],origin:[pt.x,pt.y],dots:this.heroZones().map(z=>[z.x,z.y]),foot:this.hero.plant&&structuredClone(this.hero.plant),edge:this.hero.bladeTrace&&structuredClone(this.hero.bladeTrace),png:this.app.canvas.toDataURL('image/png')})
        };record()
      }
      return r
    }
    return ()=>{watcher.disconnect();Stage.prototype.tick=tickStage;Stage.prototype.runCue=runCue}
  }
  await select('[data-doctrine="'+route.doctrine+'"]');await pick('이 덱으로 새 원정 시작')
  let first=true
  for(const b of route.battles){
    const n=b.index+1
    const advance = await wait(()=>el('.world-stop-cut .world-cut-next') || btn('싸운다'), 'gate '+n)
    if (advance.matches('.world-cut-next')) {
      if (window.auditPhoneLayout) await window.auditPhoneLayout('intro-'+n)
      await tap(advance, advance.textContent)
      await wait(()=>!el('.world-stop-cut'), 'leave cut '+n)
    }
    const rehearsal = route.opening && n === (route.opening === 'lesson' ? 2 : 4)
    if (rehearsal) {
      const choice = await wait(() => el('.melee-opening'), 'opening choice')
      choice.value = route.opening
      choice.dispatchEvent(new Event('change', {bubbles:true}))
      await tick()
      if (choice.value !== route.opening) throw Error('unavailable opening')
      await capture('approach')
    }
    await pick('싸운다')
    await wait(()=>el('.melee-hand,.melee-recovery'),'fight '+n)
    if(n===route.bestCast?.[0])await window.__audio275?.enable(start)
    const root=el('.melee-root')
    if(!root||root.dataset.fighter!==route.fighter||b.enemy&&root.dataset.enemy!==b.enemy)throw Error('bad actor '+root?.dataset.enemy)
    const row={fight:n,enemy:root.dataset.enemy,hp:hp('hero'),tree:b.tree,turns:[]};journal.battles.push(row)
    if (rehearsal) {
      await capture('draw')
      if (route.opening !== 'lesson') {
        const tell = el('.melee-overhead')?.getAttribute('aria-label')
        if (!tell?.includes('틈새 울림') || !tell.includes('가슴') || !tell.includes('오른 팔')) throw Error('boss tell '+tell)
        return { ...journal, opening: route.opening, tell }
      }
      const apply = () => select('.melee-suggest')
      await apply()
      await wait(() => el('.melee-technique[aria-pressed="true"]'), 'reserved')
      const snapshot = () => all('.melee-marker').map(m => m.getAttribute('aria-label'))
      const inputs = snapshot()
      await pick('되돌리기')
      await wait(() => el('.melee-suggest') && !snapshot().length, 'editable')
      await apply()
      await wait(() => el('.melee-technique[aria-pressed="true"]'), 'reserved again')
      if (JSON.stringify(inputs) !== JSON.stringify(snapshot())) throw Error('different plan after undo')
      const status = el('.melee-followup-state').textContent
      if (!status.includes('발동 가능')) throw Error(status)
      await pause(480)
      await capture('plan')
      const disarm = await arm()
      await pick('결정')
      await wait(() => !!el('.melee-result') || turn() === 2, 'turn end', 45000)
      disarm()
      await capture('after')
      return { ...journal, opening: route.opening, inputs, status, contacts: window.measured.contacts,
        labels: window.measured.labels, before: row.hp, after: hp('hero') }
    }
    if(row.hp!==b.hp)throw Error('initial HP failed '+row.hp+' '+b.hp)
    for(const t of b.turns){
      const key=n+'-'+t.turn
      await wait(()=>turn()===t.turn&&el('.melee-plan .melee-go'),key)
      const before=charge(key)
      if(t.chargeBefore!=null&&before!==t.chargeBefore)throw Error('bad reserve before '+key+' '+JSON.stringify([before,t.chargeBefore]))
      if((t.plan.focus&&before!==2)||(t.turn===1&&before!=null&&before!==2))throw Error('missing initial charge '+key)
      const observe=!!t.mastery&&first&&(!route.bestCast||route.bestCast.join('-')===key)
      const extra=!observe&&route.watch.includes(key)
      if(extra){await window.progress('watch-start',key);await pause(330)}
      let disarm
      const primary=window.measured
      if(extra)disarm=await arm(true)
      if(observe){
        await tick()
        await window.__audio275?.begin(start)
        disarm=await arm()
        await window.progress('draw',key,t.mastery)
        await capture('draw')
        await pause(330)
      }
      const cards=all('.melee-hand .melee-card:not(.is-basic)')
      const hand=cards.map(c=>c.querySelector('strong')?.textContent)
      const card=uid=>{
        const idx=t.hand.findIndex(([s])=>s===uid)
        if(idx<0||!cards[idx]?.classList.contains('k-'+t.hand[idx][1]))throw Error('bad hand '+key+' '+JSON.stringify([t.hand,hand]))
        return cards[idx]
      }
      for(const [uid] of t.hand)card(uid)
      const inputs=[]
      for(const {source,zone} of t.plan.covers){
        const c=card(source);inputs.push([c.querySelector('strong')?.textContent,zone+1])
        await tap(c,source)
        window.dispatchEvent(new KeyboardEvent('keydown',{key:String(zone+1),bubbles:true}))
        await Promise.resolve()
        if(observe||extra)await pause(260)
      }
      for(const uid of t.plan.mods){const c=card(uid);inputs.push([c.querySelector('strong')?.textContent]);await tap(c,uid);if(observe)await pause(260)}
      for(const [name,css] of [['move','advance'],['finisher','finisher'],['evade','evade']])if(t.plan[name]){inputs.push([name]);await tap(el('.melee-hand .k-'+css),name)}
      if(t.plan.mastery)await tap(el('.melee-mastery'),'mastery')
      else if(t.plan.followup)await tap(t.plan.followup===t.tech?el('.melee-technique'):card(t.plan.followup),'tech')
      if(t.plan.focus){
        await tap(resource(),'focus '+key)
        await wait(()=>resource()?.getAttribute('aria-pressed')==='true','reserve focus '+key)
      }
      const rec={turn:t.turn,hp:hp('hero'),enemyHP:hp('enemy'),distance:el('.melee-distance .is-now')?.textContent,hand,inputs,plan:t.plan,connect:el('.melee-connect')?.textContent,note:el('.melee-range-note')?.textContent,mastery:el('.melee-mastery')?.textContent,reserve:el('.melee-mastery')?.getAttribute('aria-pressed'),skip:!observe}
      rec.focus=resource()?.getAttribute('aria-pressed')==='true'
      if(extra){rec.skip=false;await pause(440)}
      rec.chargeBefore=before
      if(rec.focus!==!!t.plan.focus)throw Error('reserve mismatch '+key)
      row.turns.push(rec)
      if(observe){
        if(rec.reserve!=='true'||!rec.mastery.includes(t.mastery))throw Error('mastery not reserved '+JSON.stringify(rec))
        // Wait for the reservation to be readable in the still as well as in the recording.
        await pause(420);await capture('plan');await pause(350);await window.progress('mastery',key,t.mastery)
      }
      await tap(el('.melee-plan .melee-go'),key)
      if(rec.skip){await pick('넘기기')}
      await wait(()=>t.phase==='won'?el('.melee-result.r-won'):turn()===t.turn+1&&el('.melee-hand'),'after '+key,rec.skip?17000:180000)
      if(extra){
        disarm()
        await window.watchImpacts(key,window.measured.frames)
        window.measured=primary
        await pause(250)
        await window.progress('watch-end',key)
      }
      rec.after=hp('hero');rec.afterEnemy=hp('enemy')
      if(t.phase!=='won'){
        rec.chargeAfter=charge('after '+key)
        if((t.charge!=null&&rec.chargeAfter!==t.charge)||(t.charge==null&&rec.focus&&rec.chargeAfter!==0)){
          throw Error('charge mismatch '+key+' '+JSON.stringify([rec.chargeAfter,t.charge]))
        }
      }
      if(rec.after!==t.hp||rec.afterEnemy!==t.enemy)throw Error('HP mismatch at '+key+' '+JSON.stringify([rec.after,t.hp,rec.afterEnemy,t.enemy,rec]))
      if(observe){
        await window.__audio275?.end()
        disarm();first=false
        journal.observed={fight:n,turn:t.turn,name:t.mastery,pose:t.pose}
        await capture('result');await pause(680)
        await window.progress('fired',key,window.measured.frames.length,window.measured.labels)
      }
    }
    await pick('기록 저장')
    await pick('경로 계속')
    await wait(()=>el('main.deck-run'),'map after '+n)
    await window.progress('won',n,row.enemy,row.turns.length,row.turns.at(-1)?.after)
    for(const g of b.growth){await select('.deck-growth-list .deck-choice-card',g.which);await pick('성장 확정')}
    if(b.relic){await select('[aria-label="유물 후보"] .deck-choice-card',b.relic.which);await pick('유물 획득')}
    if(n!==10){
      const next=await wait(()=>el('.route-map.is-choose, .deck-reward-paths, .camp-options'),'road or reward '+n)
      if(next.matches('.route-map.is-choose')){
        row.road=await window.pickRoad(n)
      }
      const options=await wait(()=>el('.deck-reward-paths, .camp-options'),'reward after road '+n)
      const camp=options.matches('.camp-options')
      row.rewardKind=camp?'camp':'card'
      if(b.kind&&row.rewardKind!==b.kind)throw Error('reward mismatch at '+n+' '+row.rewardKind+' '+b.kind)
      if(camp){
        row.camp={boss:el('.camp-scout strong')?.textContent,options:all('.camp-option:not(:disabled)').map(c=>c.querySelector('b').textContent)}
      }
      if(b.reward?.rest){
        await select(camp?'.camp-option.is-rest':'.deck-path.is-rest')
        row.reward={rest:el('.deck-reward-rest strong')?.textContent}
        await pick('회복하기')
      }else if(b.reward?.remove!=null){
        await select(camp?'.camp-option.is-remove':'.deck-path.is-remove')
        const selector='.deck-pick[aria-label="뺄 카드"] button'
        await select(selector,b.reward.remove)
        row.reward={remove:b.reward.remove,card:el(selector+'[aria-pressed="true"] strong')?.textContent}
        await pick('제거 확정')
      }
      else if(b.reward){
        await select('[aria-label="보상 후보"] .deck-choice-card',b.reward.which)
        if(b.reward.replace!=null){
          if(!el('select[aria-label="교체할 카드"]'))await pick('교체하기')
          const s=await wait(()=>el('select[aria-label="교체할 카드"]'),'swap')
          s.value=String(b.reward.replace);s.dispatchEvent(new Event('change',{bubbles:true}));await Promise.resolve()
          await pick('교체 확정')
        }else await pick(b.reward.from?'강화 적용':'덱에 추가')
      }else{await pick('건너뛰기');await pick('보상 없이 진행')}
    }
    if(n===10){await capture('cleared');journal.end=document.body.innerText.slice(0,450);await pause(220)}
  }
  return journal
}
async function runOne(browser,key){
  if(!/^(hero|liv|karna|sera|ines)-[0-3]$/.test(key))throw Error('unknown route')
  const file=path.join(routeDir,'best',key+'.json')
  const route=JSON.parse(fs.readFileSync(file,'utf8'))
  route.opening=process.env.OPENING_CASE
  // Optional fight-turn pairs for growth comparisons. Never alter the route's plans.
  route.watch=JSON.parse(process.env.WATCH_TURNS||'{}')[key]??[]
  const folder=path.join(out,key)
  fs.mkdirSync(folder,{recursive:true})
  const viewport={width:864,height:486}
  const ctx=await browser.newContext({viewport,reducedMotion:'no-preference',recordVideo:{dir:path.join(folder,'recordings'),size:viewport}})
  const page=await ctx.newPage(),start=Date.now()
  const mix=process.env.CAPTURE_MIX==='1'&&!route.opening?require('./audio-hook.cjs'):null
  if(mix)await mix.install(page,require(path.resolve('assets/melee/sfx/combat.json')))
  const errors=[],downloads=[],steps=[]
  const log=(...s)=>{steps.push([Date.now()-start,...s]);console.log(key,((Date.now()-start)/1000).toFixed(1),...s)}
  page.on('console',m=>{if(m.type()==='error')log('console',m.text().slice(0,100))})
  page.on('pageerror',err=>{errors.push(err.message);log('error',err.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  page.on('download',d=>downloads.push(d.saveAs(path.join(folder,'fight-'+(downloads.length+1)+'.json'))))
  const {ROUTE_PATHS}=await import('../../src/melee/campaign/route-lore.js')
  if(process.env.PHONE_CHECK==='1'){
    const audit=require('./phone-layout.cjs')
    await page.exposeFunction('auditPhoneLayout',name=>audit(page,folder,name))
  }
  await page.exposeFunction('pickRoad',async n=>{
    const enemy=route.battles[n].enemy, name=ROUTE_PATHS[enemy]?.path
    assert.ok(name,'Unknown road to '+enemy)
    const map=page.locator('.route-map.is-choose')
    const roads=map.locator('button.route-node.is-open')
    const options=await roads.locator('.route-node-label').allTextContents()
    assert.ok(options.includes(name),'Road to '+enemy+' is not open: '+options.join(', '))
    // Let the camera travel to the new act before clicking a visible node.
    if(await map.locator('.route-map-won').count())await page.waitForTimeout(2000)
    await roads.filter({hasText:name}).click()
    await map.locator('.route-map-sheet .route-map-path').filter({hasText:name}).waitFor()
    const picked=await roads.and(page.locator('[aria-pressed="true"]')).locator('.route-node-label').innerText()
    assert.equal(picked,name)
    if(process.env.PHONE_CHECK==='1')await require('./phone-layout.cjs')(page,folder,'road-'+(n+1))
    await page.screenshot({path:path.join(folder,'road-'+(n+1)+'.png')})
    await map.getByRole('button',{name:'이 길로 간다',exact:true}).click()
    await map.waitFor({state:'detached'})
    return {enemy,name,options}
  })
  await page.exposeFunction('watchImpacts',(turn,frames)=>{
    assert.match(turn,/^\d+-\d+$/)
    const dir=path.join(folder,'watch-'+turn)
    fs.mkdirSync(dir,{recursive:true})
    frames.forEach((f,i)=>{
      fs.writeFileSync(path.join(dir,i+'.png'),Buffer.from(f.png.split(',')[1],'base64'))
      delete f.png
    })
    save(path.join(dir,'frames.json'),frames)
  })
  await page.exposeFunction('progress',log)
  await page.exposeFunction('snapShot',name=>page.screenshot({path:path.join(folder,name+'.png')}).then(()=>null))
  try {
    await page.goto('http://127.0.0.1:'+port+'/melee.html?run=new&fighter='+route.fighter+'&seed='+route.seed)
    const journal=await page.evaluate(travel,route)
    if(mix)await mix.save(page,folder)
    if (route.opening) {
      assert.equal(journal.opening,route.opening)
      assert.deepEqual(errors,[])
      if (route.opening === 'lesson') {
        assert.equal(journal.after,journal.before)
        assert.ok(journal.contacts.length)
      }
      save(path.join(folder,'opening.json'),journal)
      log('observed',journal.status || journal.tell,journal.labels)
      return
    }
    assert.ok(journal.observed,'no observed mastery')
    const picks=journal.battles.filter(row=>row.road)
    assert.equal(picks.length,5,'missing route selections')
    for(const {fight,road} of picks)assert.equal(road.enemy,journal.battles[fight].enemy)
    const data=await page.evaluate(()=>window.measured)
    const framesDir=path.join(folder,'frames');fs.mkdirSync(framesDir,{recursive:true})
    const cellDir=path.join(folder,'cells');fs.mkdirSync(cellDir,{recursive:true})
    for(const [pose,source] of Object.entries(data.cells||{})){
      if(!/^[a-zA-Z0-9-]+$/.test(pose))throw Error('bad pose key')
      if(source.data){
        const bytes=Buffer.from(source.data.split(',')[1],'base64')
        fs.writeFileSync(path.join(cellDir,pose+'.png'),bytes)
        source.sha256=require('node:crypto').createHash('sha256').update(bytes).digest('hex')
        delete source.data
      }
    }
    data.frames.forEach((f,i)=>{fs.writeFileSync(path.join(framesDir,i+'.png'),Buffer.from(f.png.split(',')[1],'base64'));delete f.png})
    save(path.join(folder,'capture.json'),data)
    assert.ok(data.frames.some(x=>x.pose?.startsWith('hero-mastery-'+journal.observed.pose+'-')),'wrong rendered variant')
    assert.ok(data.frames.every(x=>x.dots.length===9))
    assert.ok(fs.statSync(path.join(framesDir,'3.png')).size>25000,'empty canvas')
    assert.ok(data.labels.includes(journal.observed.name),JSON.stringify(data.labels))
    const designed=data.cues.filter(c=>c.actor==='hero'&&c.type==='pose'&&/^hero-(turn|plant|mastery)-/.test(c.pose)).map(c=>c.pose)
    const observed=data.frames.filter((f,i)=>/^hero-(turn|plant|mastery)-/.test(f.pose)&&f.pose!==data.frames[i-1]?.pose).map(f=>f.pose)
    if(designed.join(' ')!==observed.join(' '))log('POSE-CHECK',designed.join(' '),observed.join(' '))
    assert.ok(data.frames.some(x=>x.edge?.phase==='strike'),'no contact')
    await Promise.all(downloads)
    assert.equal(downloads.length,route.battles.length)
    journal.native=[]
    for(const row of journal.battles){
      const native=JSON.parse(fs.readFileSync(path.join(folder,'fight-'+row.fight+'.json'),'utf8'))
      assert.equal(native.result,'won')
      assert.equal(native.log.length,row.turns.length)
      native.log.forEach((turn,i)=>{
        const played=row.turns[i],expected=route.battles[row.fight-1].turns[i]
        assert.deepEqual(turn.hp,[played.after,played.afterEnemy])
        assert.equal(!!turn.plan.focus,played.focus)
        assert.equal(turn.plan.mastery,expected.mastery??undefined)
        if(turn.plan.art||expected.art){
          assert.equal(turn.plan.art,expected.pose)
          if(expected.art)assert.equal(turn.plan.art,expected.art)
          played.art=turn.plan.art
          if(row.fight===journal.observed.fight&&turn.turn===journal.observed.turn)journal.observed.art=turn.plan.art
        }
        if(turn.plan.mastery)journal.native.push([row.fight,turn.turn,turn.plan.mastery])
      })
    }
    assert.ok(journal.native.some(([n,t,m])=>n===journal.observed.fight&&t===journal.observed.turn&&m===journal.observed.name))
    log('complete',journal.observed.name,downloads.length,'battles',journal.battles.reduce((a,b)=>a+b.turns.length,0),'turns')
    assert.deepEqual(errors,[])
    save(path.join(folder,'journal.json'),{...journal,steps,errors,viewport,designed,observedPoses:observed})
  }catch(e){
    log('failed',e.message.slice(0,430))
    await page.screenshot({path:path.join(folder,'error.png')}).catch(()=>{})
    save(path.join(folder,'error.json'),{journal:await page.evaluate(()=>window.historyOfRun).catch(()=>null),errors,steps,error:e.stack})
    throw e
  }finally{const v=page.video();await ctx.close();if(v){await v.saveAs(path.join(folder,'play.webm'));await v.delete()}}
}
;(async()=>{
  let server, browser
  try{
    if(!process.env.EXTERNAL){
      if(!fs.existsSync(path.resolve(stageName,'melee.html')))throw Error('Missing melee.html in '+stageName)
      server=require('node:child_process').spawn(process.execPath,[path.join(__dirname,'serve-play.cjs'),stageName,String(port)],{windowsHide:true})
      await new Promise((ok,fail)=>{server.stdout.once('data',ok);server.once('exit',()=>fail(Error('server failed')))})
    }
    const graphics=process.platform==='win32' ? ['--use-gl=angle','--use-angle=d3d11'] : []
    browser=await chromium.launch({args:[...graphics,'--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
    const keys=process.argv.slice(2)
    if(keys[0]==='all')keys.splice(0,1,...['hero','liv','karna','sera','ines'].flatMap(id=>[0,1,2,3].map(i=>id+'-'+i)))
    if(keys.length===0)throw Error('name required')
    let clips=Promise.resolve()
    const queue=key=>{
      if(!process.env.CLIP_PYTHON)return
      clips=clips.then(()=>new Promise(ok=>{
        const child=require('node:child_process').spawn(process.env.CLIP_PYTHON,['-X','utf8',path.join(__dirname,'clips.py'),key],{stdio:'inherit',windowsHide:true})
        child.once('error',error=>{console.error(error);process.exitCode=1;ok()})
        child.once('exit',code=>{if(code!==0){console.error('GIF '+key+' failed '+code);process.exitCode=1}ok()})
      }))
    }
    const runner=async()=>{while(keys.length){const key=keys.shift();try{await runOne(browser,key);if(!process.env.OPENING_CASE)queue(key)}catch(e){console.log(key,e.stack.slice(0,450));process.exitCode=1}}}
    await Promise.all(Array.from({length:Number(process.env.LANES||1)},runner))
    await clips
  }finally{await browser?.close();server?.kill()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
