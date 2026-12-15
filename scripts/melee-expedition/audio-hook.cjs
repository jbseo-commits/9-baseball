'use strict';
// Replay-only probe for scripts/melee-expedition/live.cjs. No microphone, system mixer,
// playback policy, storage or game logic access. Only the local game's post-compressor mix.
// await hook.install(page) before goto; in travel: await window.__audio275.enable(start)
// in the selected fight, await window.__audio275.begin(start) before arm(), optionally
// window.__audio275.note(c) before each runCue, await window.__audio275.end() before
// disarm(). After travel, await hook.save(page, folder). All wall times are in ms.
// A capture.json frame is at (frame.wall - audio.startWall)/1000 s in battle.wav.

function init(bank) {
  if (window !== window.top || window.__audio275 || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  const taps = new WeakMap();
  const now = () => performance.now();
  const root = () => document.querySelector('.melee-root');
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const insist = (ok, text) => { if (!ok) throw Error('audio275: ' + text); };
  let enabled, recording, last, zero;
  // Observe only the game's compressor output. The normal connection is never replaced.
  const originalConnect = DynamicsCompressorNode.prototype.connect;
  DynamicsCompressorNode.prototype.connect = function (...args) {
    const result = Reflect.apply(originalConnect, this, args);
    const pageRoot = root();
    if (pageRoot && args[0] === this.context.destination) {
      taps.set(pageRoot, { ctx: this.context, compressor: this, started: [] });
    }
    return result;
  };

  // These are actual source starts, not sounds inferred from the animation cues.
  // combat.json holds { bank: { cue: [[start, duration], ...] } }; a fighter's own take is named fighter:cue.
  const flat = (table) => Object.entries(table).flatMap(([name, cues]) => Array.isArray(cues) ? [[name, cues]]
    : Object.entries(cues).flatMap(([id, takes]) => takes.map((take) => [name === 'core' ? id : `${name}:${id}`, take])));
  const sections = flat(bank || {
    guard: [.055,.23], guardHeavy: [.34,.31], parry: [.705,.29], parryPrecise: [1.05,.42],
    hit: [1.525,.26], slash: [1.84,.24], counter: [2.135,.22], heavyCounter: [2.41,.38], finisher: [2.845,.67]
  });
  for (const Type of [AudioBufferSourceNode, OscillatorNode]) {
    const originalStart = Type.prototype.start;
    Type.prototype.start = function (...args) {
      const wall = now();
      const result = Reflect.apply(originalStart, this, args);
      const tap = taps.get(root());
      if (!tap || tap.ctx !== this.context) return result;
      const ctxTime = this.context.currentTime;
      const [when = 0, offset = 0, duration] = args;
      const section = sections.find(([,v]) => v[0] === offset && v[1] === duration);
      const id = section?.[0] || (Type === OscillatorNode ? 'synth' :
        this.loop ? (this.buffer?.duration === 4 ? 'rain' : this.buffer?.duration === 24 ? 'bed' : 'music') : 'noise');
      const unit = { wall, id, contextTime: ctxTime, scheduled: Math.max(ctxTime, when), offset, duration,
        rate: this.playbackRate?.value, loop: this.loop, bufferSeconds: this.buffer?.duration,
        waveform: this.type, frequency: this.frequency?.value };
      if (this.loop) tap.started.push(unit);
      if (recording && recording.tap === tap) recording.events.push(unit);
      return result;
    };
  }
  // The audio render thread sends blocks with their true first sample positions.
  // The node has zero outputs, so it cannot feed a second copy back into the mix.
  const worklet = `class Collector extends AudioWorkletProcessor {
    constructor() {
      super();
      this.on = false;
      this.n = 0;
      this.port.onmessage = ({data}) => {
        if (data === 'begin') {
          this.on = true;
          this.first = true;
        } else if (data === 'end') {
          this.on = false;
          this.flush();
          this.port.postMessage({ type: 'end' });
        }
      };
    }
    flush() {
      if (!this.n) return;
      const data = this.buffer;
      this.port.postMessage({type:'data', at:this.at, count:this.n, data}, [data.buffer]);
      this.n = 0;
    }
    process(inputs) {
      if (!this.on) return true;
      const [left, right = left] = inputs[0];
      if (!left) { this.flush(); return true; }
      if (this.first) { this.port.postMessage({ type:'begin', at:currentFrame }); this.first = false; }
      if (this.n && (this.at + this.n !== currentFrame || this.n + left.length > this.buffer.length/2)) this.flush();
      if (!this.n) {
        this.buffer = new Float32Array(Math.max(2048, left.length)*2);
        this.at = currentFrame;
      }
      for (let i = 0; i < left.length; i++) {
        this.buffer[this.n*2] = left[i];
        this.buffer[this.n*2+1] = right[i];
        this.n++;
      }
      if (this.n*2 === this.buffer.length) this.flush();
      return true;
    }
  }`;
  async function enable(start) {
    insist(Number.isFinite(start), 'pass travel start (performance.now())');
    zero = start;
    const target = root();
    const button = target?.querySelector('.melee-audio');
    insist(button && !button.disabled, 'sound control not ready');
    if (enabled?.target === target && enabled.tap.ctx.state === 'running' && button.getAttribute('aria-pressed') === 'false') return;
    const mutedBefore = button.getAttribute('aria-pressed') === 'true';
    if (typeof window.__enableUI275 === 'function') {
      await window.__enableUI275();
    } else {
      // For direct page.addInitScript(init) in an already activated tab.
      const clickSound = async () => {
        button.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true,pointerType:'mouse'}));
        button.click();
        await delay(30);
      };
      if (!mutedBefore) await clickSound();
      await clickSound();
    }
    const tap = taps.get(target);
    insist(tap, 'no game audio context after UI click');
    insist(button.getAttribute('aria-pressed') === 'false', 'sound control still muted');
    const { ctx } = tap;
    const limit = now() + 4000;
    while (ctx.state !== 'running' && now() < limit) await delay(30);
    insist(ctx.state === 'running', 'audio suspended; use hook.install for trusted button clicks');
    insist(ctx.audioWorklet, 'AudioWorklet requires a secure local origin');
    if (!tap.node) {
      const source = 'registerProcessor("melee275", ' + worklet + ');';
      const blob = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
      try { await ctx.audioWorklet.addModule(blob); } finally { URL.revokeObjectURL(blob); }
      tap.node = new AudioWorkletNode(ctx, 'melee275', {numberOfInputs:1,numberOfOutputs:0,
        channelCount:2,channelCountMode:'explicit'});
      tap.compressor.connect(tap.node);
    }
    const musicLimit = now()+1600;
    while (now()<musicLimit && !tap.started.some(e => e.id === 'music')) await delay(30);
    enabled = {tap,target, mutedBefore, soundOn:button.getAttribute('aria-pressed') === 'false'};
  }
  function anchor(tape) {
    const { ctx } = tape.tap;
    const pair = ctx.getOutputTimestamp?.();
    const wall = now() - tape.zero;
    const point = {wall, contextTime:ctx.currentTime};
    if (pair?.performanceTime > 0 && pair.contextTime > 0) {
      point.outputWall = pair.performanceTime - tape.zero;
      point.outputTime = pair.contextTime;
    }
    tape.anchors.push(point);
  }
  function request(tape, type) {
    return new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(Error('audio275: timed out waiting for '+type)), 4000);
      tape[type] = data => { clearTimeout(timer); resolve(data); };
      tape.tap.node.port.postMessage(type);
    });
  }
  async function begin(start = zero) {
    insist(!recording, 'duplicate begin');
    if (!enabled || enabled.target !== root()) await enable(start);
    const { tap, mutedBefore, soundOn } = enabled;
    insist(tap.ctx.state === 'running', 'audio not running');
    const tape = recording = {tap,mutedBefore,soundOn,zero:start,blocks:[],anchors:[],events:[],notes:[],
      requested:now()-start, header:tap.started.slice()};
    tap.node.port.onmessage = ({data}) => {
      if (data.type === 'data') tape.blocks.push(data);
      else tape[data.type]?.(data);
    };
    anchor(tape);
    tape.timer = setInterval(()=>anchor(tape), 50);
    const first = await request(tape,'begin');
    return {frame:first.at,sampleRate:tap.ctx.sampleRate};
  }
  function note(c) {
    if (!recording || !c) return;
    const { t, type, fx, id, pose, actor, shot, kind, zone, text, mastery } = c;
    recording.notes.push({wall:now()-recording.zero,t,type,fx,id,pose,actor,shot,kind,zone,text,mastery:!!mastery});
  }
  async function end() {
    const tape = recording;
    insist(tape, 'end requires begin');
    try { await request(tape,'end'); }
    finally { clearInterval(tape.timer); recording = null; }
    anchor(tape);
    tape.tap.node.port.onmessage = null;
    const {ctx} = tape.tap, sampleRate = ctx.sampleRate;
    insist(tape.blocks.length,'no post-compressor audio');
    const firstFrame = tape.blocks[0].at;
    // Some Chromium builds report a repeated currentFrame for one render
    // quantum, then immediately catch up. Both blocks carry real samples.
    const corrections = [];
    for (let i=1;i<tape.blocks.length-1;i++) {
      const b=tape.blocks[i], prev=tape.blocks[i-1];
      const expected=prev.at+prev.count;
      if (b.at===expected) continue;
      let end=expected;
      // Buffering can repeat the clock for multiple blocks. Never interpolate
      // samples. Use message order only if the next absolute anchor confirms it.
      for (let j=i;j<Math.min(i+8,tape.blocks.length-1);j++) {
        end+=tape.blocks[j].count;
        if (tape.blocks[j+1].at!==end) continue;
        let at=expected;
        for (let n=i;n<=j;n++) {
          const part=tape.blocks[n];
          corrections.push({sample:at-firstFrame,delta:part.at-at});
          part.at=at;
          at+=part.count;
        }
        break;
      }
    }
    const samples = Math.max(...tape.blocks.map(b=>b.at+b.count))-firstFrame;
    const gaps=[];
    const pcm = new DataView(new ArrayBuffer(samples*4));
    let peak=0, energy=0, clipped=0, cursor=0;
    for (const b of tape.blocks) {
      const overlap = Math.max(0, firstFrame+cursor-b.at);
      if (overlap) gaps.push({sample:cursor,count:-overlap});
      if(b.at > firstFrame+cursor) {
        // Preserve the render clock when there was no connected source.
        gaps.push({sample:cursor,count:b.at-firstFrame-cursor});
        cursor = b.at-firstFrame;
      }
      for (let i=overlap*2;i<b.count*2;i++) {
        const v=b.data[i];
        peak=Math.max(peak,Math.abs(v)); energy+=v*v;
        if (Math.abs(v)>=1) clipped++;
        pcm.setInt16((b.at-firstFrame)*4+i*2,Math.max(-32768,Math.min(32767,Math.round(v*32768))),true);
      }
      cursor+=Math.max(0,b.count-overlap);
    }
    insist(Number.isFinite(peak) && peak>.0001, 'invalid or silent audio');
    const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
    const render = tape.anchors.map(x=>x.wall - x.contextTime*1000);
    const output = tape.anchors.filter(x=>Number.isFinite(x.outputWall)).map(x=>x.outputWall-x.outputTime*1000);
    const supported=output.length>=3 && Math.abs(median(output)-median(render))<300;
    const offsets = supported?output:render;
    const offset=median(offsets);
    const startWall=firstFrame*1000/sampleRate+offset;
    const durationMs=samples*1000/sampleRate;
    const event=e=>({...e,wall:e.wall-tape.zero,scheduledWall:offset+e.scheduled*1000,
      sample:Math.round(e.scheduled*sampleRate)-firstFrame});
    const bytes = new Uint8Array(pcm.buffer), chunks=[];
    for (let i=0;i<bytes.length;i+=24576) chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
    last={chunks,metadata:{source:'game post-compressor PCM',file:'battle.wav',channels:2,bits:16,sampleRate,samples,
      firstFrame,startWall,endWall:startWall+durationMs,durationMs,requestedWall:tape.requested,
      wallOrigin:tape.zero,perfTimeOrigin:performance.timeOrigin,
      clock:supported?'getOutputTimestamp':'render clock',offsetMs:offset,
      clockMADms:median(offsets.map(v=>Math.abs(v-offset))),renderOffsetMs:median(render),
      baseLatencyMs:ctx.baseLatency*1000,outputLatencyMs:ctx.outputLatency*1000,
      corrections,gaps,peak,rms:Math.sqrt(energy/(samples*2)),clipped,
      soundOn:tape.soundOn,mutedBefore:tape.mutedBefore,
      loops:tape.header.map(event),events:tape.events.map(event),notes:tape.notes,anchors:tape.anchors}};
    return {startWall, durationMs, peak};
  }
  window.__audio275 = { enable, begin, note, end, read:()=>last };
}
async function install(page, sections) {
  await page.exposeFunction('__enableUI275', async () => {
    const audio = page.locator('.melee-root button.melee-audio');
    // A real pointerdown requests unlock(), even if the button started in the on position.
    if (await audio.getAttribute('aria-pressed') === 'false') await audio.click({timeout:4500});
    await page.locator('.melee-root button.melee-audio[aria-pressed=true]').click({timeout:4500});
    await page.locator('.melee-root button.melee-audio[aria-pressed=false]').waitFor({timeout:4500});
  });
  await page.addInitScript(init,sections);
}
async function save(page,folder) {
  const data = await page.evaluate(()=>window.__audio275.read());
  if (!data) throw Error('audio275: no completed recording');
  const fs=require('node:fs'), path=require('node:path');
  const pcm=Buffer.concat(data.chunks.map(s=>Buffer.from(s,'base64')));
  const info=data.metadata;
  if (pcm.length!==info.samples*4) throw Error('audio275: PCM length mismatch');
  const h=Buffer.alloc(44);
  h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);
  h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);
  h.writeUInt32LE(info.sampleRate,24);h.writeUInt32LE(info.sampleRate*4,28);
  h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
  fs.writeFileSync(path.join(folder,info.file),Buffer.concat([h,pcm]));
  fs.writeFileSync(path.join(folder,'audio.json'),JSON.stringify(info,null,2));
  return info;
}
module.exports={init, install, save};
