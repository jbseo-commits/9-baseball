'use strict'
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const out = path.resolve(process.env.OUT || 'artifacts/practice')
const port = process.env.PORT || '5450'
const fighters = ['karna','sera','ines','hero','liv']
// Legal disconnected two-card plans with a guard, parry and hit in the same turn.
// Pairs are zero-based hand index and 1-based body key.
const controls = {
  hero:[[0,2],[2,8]],liv:[[0,4],[2,6]],karna:[[1,5],[2,1]],
  sera:[[1,5],[2,7]],ines:[[1,7],[2,5]]
}
const ids = process.argv.slice(2)
if (!ids.length || ids[0] === 'all') ids.splice(0,ids.length,...fighters,...fighters.map(id=>id+'-miss'))
if (ids[0] === 'duels') ids.splice(0,ids.length,...fighters.slice(0,3).flatMap(id=>[id+'-heavy',id+'-hits']))
assert(ids.every(id=>/^(karna|sera|ines|hero|liv)(-miss|-heavy|-hits)?$/.test(id)||id==='ines-release'))
assert.equal(new Set(ids).size,ids.length)
const save = (filename,value)=>fs.writeFileSync(filename,JSON.stringify(value,null,2))
async function observe() {
  const asset = performance.getEntriesByType('resource').find(r=>/\/stage-[^/]+\.js$/.test(r.name))
  const Stage = Object.values(await import(asset.name)).find(m=>m?.prototype?.updateGhosts)
  const { tick,runCue,drawOverlay } = Stage.prototype
  const start=performance.now(), wall=()=>Math.round(performance.now()-start)
  const events={ scripts:[...document.scripts].map(s=>s.src).filter(Boolean),stage:asset.name,
    frames:[],cues:[],snapshots:[],outcomes:[],hp:[],textures:[],dots:[] }
  window.proof=events
  let active,hit=-1,stamp=0,overlay=[],seen=new Set()
  const sources=new Map()
  const doc=selector=>document.querySelector(selector)
  const watch=()=>{
    const row=doc('.melee-contact')
    if(row && !events.outcomes.some(o=>o.order===Number(row.dataset.contactOrder))){
      events.outcomes.push({t:wall(),order:Number(row.dataset.contactOrder),
        label:row.firstElementChild.textContent,result:row.lastElementChild.textContent})
    }
    const bar=['hero','enemy'].map(who=>parseInt(doc('.melee-hp.s-'+who+' .melee-hp-bar span')?.textContent))
    if(bar.every(Number.isFinite)&&events.hp.at(-1)?.bar.join()!==bar.join())events.hp.push({bar,t:wall()})
  }
  watch()
  new MutationObserver(watch).observe(doc('.melee-root'),{subtree:true,childList:true,characterData:true,attributes:true})
  window.inspectPlan = name=>{
    if(!active || active.script || !active.bodyPreview)return false
    events.snapshots.push({name,t:wall(),zones:active.heroZones(),marks:active.bodyPreview,armed:!active.marksHidden})
    return true
  }
  // Inspect the actual diamond draw calls; the socket list alone cannot prove the marks were drawn.
  Stage.prototype.drawOverlay=function(t){
    overlay=[]
    if(!this.script)return drawOverlay.call(this,t)
    const g=this.overlay, poly=g.poly, own=Object.hasOwn(g,'poly')
    g.poly=function(points,...rest){
      if(points?.length===8&&points[2]-points[0]===2&&points[4]===points[0]&&points[5]-points[1]===4)
        overlay.push([points[0],points[3]])
      return poly.call(this,points,...rest)
    }
    try{return drawOverlay.call(this,t)}finally{if(own)g.poly=poly;else delete g.poly}
  }
  Stage.prototype.runCue=function(c,silent){
    const result=runCue.call(this,c,silent)
    if(silent||c.type==='pose'&&c.actor!=='hero')return result
    const keep=['pose','contact','label','hp','ordnance','arrow','bladeTurn','wardSweep','wardClash','fx','approvedNine']
    if(!keep.includes(c.type))return result
    if(c.type==='pose')stamp++
    if(c.type==='contact')hit=c.shot
    const {visual,...entry}=c
    if(visual?.pattern?.choreography)entry.choreography=true
    events.cues.push({...entry,wall:wall(),stamp})
    return result
  }
  Stage.prototype.tick=function(dt){
    const result=tick.call(this,dt)
    active=this
    if(!this.script)return result
    const at=wall(), hero=this.hero,pic=hero.sprite,pose=hero.pose
    if(!events.started){
      events.started=at
      events.liveDefense=this.heroArt.liveDefense??null
      events.exchanges=this.heroArt.exchangeMoves??{}
      events.distance=this.state?.distance
      events.contacts=this.heroArt.contactMarks??null
      events.fighter=this.heroArt.id
      events.speed=this.speed
    }
    const sockets=this.heroZones()
    const correct=sockets.filter((s,i)=>Math.round(s.x)===overlay[i]?.[0] && Math.round(s.y)===overlay[i]?.[1]).length
    events.dots.push([this.sceneT,overlay.length,correct])
    const prev=events.frames.at(-1)
    const key=[stamp,hit,pose,hero.cur?.row,hero.cur?.i].join('/')
    if(prev?.key===key)return result
    this.app.renderer.render(this.app.stage)
    const local=([x,y])=>{const p=this.world.toLocal({x:x-pic.anchor.x*160,y:y-pic.anchor.y*160},pic);return [p.x,p.y]}
    const projected=overlay.map(([x,y])=>{const p=this.world.toGlobal({x,y});return [p.x,p.y]})
    const painted=this.heroSockets().map(s=>local([s.x,s.y]))
    const target=this.heroArt.contactMarks?.[pose]
    const ttl=pic.texture,src=ttl.source.resource
    const { x,y,width,height }=ttl.frame
    const file=src?.src?.split('/').at(-1)?.slice(-120)
    if(!sources.has(src))sources.set(src,sources.size)
    const k=[sources.get(src),file,x,y,width,height].join(',')
    if(!seen.has(k)) {
      const surface=document.createElement('canvas')
      surface.width=width;surface.height=height
      surface.getContext('2d').drawImage(src,x,y,width,height,0,0,width,height)
      events.textures.push({k,file,x,y,width,height,png:surface.toDataURL()})
      seen.add(k)
    }
    events.frames.push({key,pose,row:hero.cur?.row,cell:hero.cur?.i,t:this.sceneT,wall:at,stamp,hit,projected,
      painted,sockets:sockets.map(s=>[s.x,s.y]),target:target?local(target):undefined,
      point:target && hit>=0 ? this.wardPoint(this.bodyContact.zone,this.actorT,pose):undefined,
      k,marks:this.bodyPreview?.map(m=>m.precise?'gold':m.card?'cyan':'cream'),
      png:this.app.canvas.toDataURL()})
    return result
  }
}
async function run(browser,name){
  const id=name.split('-')[0],negative=name.endsWith('-miss')
  const duel=name.endsWith('-heavy')?1:name.endsWith('-hits')?3:name==='ines-release'?2:0
  const dir=path.join(out,name),to=file=>path.join(dir,file)
  fs.mkdirSync(dir,{recursive:true})
  const viewport={width:864,height:486}
  const ctx=await browser.newContext({viewport,reducedMotion:'no-preference',recordVideo:{dir:to('tmp'),size:viewport}})
  const page=await ctx.newPage(),start=Date.now(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  try {
    const query=duel?'duel=1&start='+(duel===2?'mid':'close')+'&fighter='+id+'&seed='+duel:'finalDeck='+id
    await page.goto('http://127.0.0.1:'+port+'/melee.html?'+query)
    let mastery=null,placements=[]
    if(!duel){
      mastery=await page.locator('h1').innerText()
      placements=(await page.locator('.final-deck-copy li strong').allTextContents())
        .map(text=>Number(text.match(/\((\d)\)/)?.[1]))
      assert.equal(placements.length,3)
      assert(placements.every(val=>val>=1&&val<=9))
      // These two default hands parry every covered zone on this seed.
      // Use the normal hand picker to include an untrained defense in the control.
      if(negative && (id==='liv'||id==='sera')){
        const picker=page.locator('details.final-deck-hand:has(.final-deck-slots)')
        await picker.locator('summary').click()
        const slots=picker.locator('.final-deck-slots button')
        await slots.nth(2).click()
        await slots.nth(3).click()
        await picker.locator('summary').click()
      }
      await page.getByRole('button',{name:'9연타 도전'}).click()
    }
    const hand=page.locator('.melee-hand .melee-card:not(.is-basic)')
    await hand.first().waitFor()
    // The paired-knife practice uses a special return for the abdomen.
    // The same fighter in an ordinary duel can show the standard recovery.
    const opening=[]
    if(duel===2){
      for(const key of ['5','4']){
        const card=await hand.nth(0).locator('strong').innerText()
        await hand.nth(0).focus()
        await page.keyboard.press('Enter')
        await page.keyboard.press(key)
        opening.push([card,key])
        await page.locator('.melee-go').click()
        await page.locator('.melee-turn').filter({hasText:String(opening.length+1)+'턴'}).waitFor()
      }
    }
    await page.evaluate(observe)
    await page.waitForFunction(()=>!!window.inspectPlan?.('draw'))
    const snap=async file=>page.screenshot({path:to(file+'.png')})
    await snap('draw')
    const cards=await hand.locator('strong').allTextContents()
    const selected=duel===1?[[1,2],[0,null]]:duel===2?[[1,8]]:duel===3?[[0,2]]:negative?controls[id]:placements.map((k,i)=>[i,k])
    for(const [i,button] of selected){
      await hand.nth(i).focus()
      await page.keyboard.press('Enter')
      if(button!=null)await page.keyboard.press(String(button))
      await page.waitForTimeout(220)
    }
    if(!duel){
      const reserve=page.locator('.melee-mastery')
      await reserve.click()
      assert.equal(await reserve.getAttribute('aria-pressed'),'true')
    }
    const connect=await page.evaluate(()=>document.querySelector('.melee-connect')?.innerText||null)
    await page.waitForTimeout(420)
    assert(await page.evaluate(()=>window.inspectPlan('plan')))
    await snap('plan')
    const startTurnMs=Date.now()-start
    await page.locator('.melee-go').click()
    await page.locator('.melee-turn').filter({hasText:String(opening.length+2)+'턴'}).waitFor({timeout:90000})
    await snap('after')
    const endTurnMs=Date.now()-start
    const data=await page.evaluate(()=>window.proof)
    function writeImages(entries,folder) {
      fs.mkdirSync(to(folder),{recursive:true})
      entries.forEach((entry,i)=>{
        const filename=folder+'/'+String(i).padStart(3,'0')+'.png'
        const bytes=Buffer.from(entry.png.split(',')[1],'base64')
        fs.writeFileSync(to(filename),bytes)
        entry.image=filename
        delete entry.png
      })
    }
    writeImages(data.frames,'frames')
    writeImages(data.textures,'textures')
    save(to('record.json'),{name,negative,id,mastery,cards,selected,query,duel,opening,
      connect,startTurnMs,endTurnMs,errors,...data})
    assert.deepEqual(errors,[])
    assert.equal(data.outcomes.length,duel?3:9)
    if(duel===1)assert(data.frames.some(f=>f.pose==='hero-heavy-counter'))
    if(duel===2)assert(data.frames.some(f=>f.pose==='hero-release-7'))
    if(duel===3)assert(data.outcomes.every(o=>o.result==='피격'))
    if(!duel)assert.equal(data.outcomes.some(o=>o.result==='피격'),negative)
    if(!duel&&!negative)assert(data.cues.some(c=>c.text===mastery))
    if(negative)assert(data.outcomes.some(o=>o.result==='가드'))
    assert.equal(data.cues.some(c=>c.text==='9존 연속 방어'),!negative&&!duel)
    console.log(name,'time',endTurnMs,'live',!!data.liveDefense,'display',data.frames.length,
      data.outcomes.map(c=>c.result).join('/'),data.hp.at(-1).bar)
    await page.waitForTimeout(300)
  } catch(error){
    await page.screenshot({path:to('error.png')}).catch(()=>{})
    throw error
  } finally {
    const video=page.video()
    await ctx.close()
    if(video){await video.saveAs(to('play.webm'));await video.delete()}
  }
}
;(async()=>{
  let server,browser
  try{
    const stage=process.env.STAGE||'dist'
    if(!fs.existsSync(path.resolve(stage,'melee.html')))throw Error('Missing built melee.html')
    server=spawn(process.execPath,[path.join(__dirname,'serve-play.cjs'),stage,String(port)],{windowsHide:true})
    await new Promise((ok,fail)=>{server.stdout.once('data',ok);server.once('exit',()=>fail(Error('server failed')))})
    const graphics=process.platform==='win32'?['--use-gl=angle','--use-angle=d3d11']:[]
    browser=await chromium.launch({args:[...graphics,'--disable-background-timer-throttling','--disable-renderer-backgrounding']})
    const lane=async()=>{
      while(ids.length){
        const name=ids.shift()
        try{await run(browser,name)}catch(error){console.error(name,error);process.exitCode=1}
      }
    }
    await Promise.all(Array.from({length:Number(process.env.LANES||1)},lane))
  } finally { await browser?.close();server?.kill() }
})().catch(error=>{console.error(error);process.exitCode=1})
