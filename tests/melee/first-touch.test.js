import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import sheet from '../../assets/melee/prologue/first-touch.json';
import gate from '../../assets/melee/prologue/bread-at-gate.json';
import { touchTimings, touchAt, paintTouch } from '../../src/melee/art/first-touch.js';

const touch=decodePNG(readFileSync('assets/melee/prologue/first-touch.png'));
const bread=decodePNG(readFileSync('assets/melee/prologue/bread-at-gate.png'));

// Count only painted, opaque contact pixels, not intersecting frame bounds.
const masks=new Map();
function mask(image,atlas,name) {
  if(masks.has(name))return masks.get(name);
  const [x,y,w,h]=atlas[name],coords=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    if (image.data[4*((y+j)*image.width+x+i)+3]) coords.push(j*1000+i);
  }
  masks.set(name,coords);
  return coords;
}
function contact(a,[x,y],b,[u,v]) {
  const p=new Set(b);
  return a.reduce((n,coord)=>n+Number(p.has(coord+(y-v)*1000+x-u)),0);
}

it('has intact hard pixel edges, four finger positions and five different poses on each side of the quay',()=>{
  const alpha=new Set();
  for(let i=3;i<touch.data.length;i+=4) alpha.add(touch.data[i]);
  expect([...alpha].sort()).toEqual([0,255]);
  for(const [name,[x,y,w,h]] of Object.entries(sheet)) {
    expect(x+w<=touch.width && y+h<=touch.height).toBe(true);
    expect(mask(touch,sheet,name).length).toBeGreaterThan(80);
  }
  for(const key of ['palm','thumb','linen','liv','guest']) {
    const count=key==='liv'||key==='guest'?5:4;
    const silhouettes=new Set(Array.from({length:count},(_,i)=>mask(touch,sheet,key+i).join(',')));
    expect(silhouettes.size).toBe(count);
  }
});

it('the loaf stays supported and the sentry takes its weight before the baker lets go',()=>{
  const {contact:cue,end,sounds}=touchTimings.bread;
  expect(sounds[0][0]).toBe(cue);
  const hands=t=>{
    const {pose,grip,baker,sentry,bread:xy}=touchAt('bread',t);
    const loaf=mask(bread,gate,'loaf');
    return [contact(loaf,xy,mask(bread,gate,'baker'+pose),baker),
      contact(loaf,xy,mask(bread,gate,'sentry'+grip),sentry)];
  };
  expect(hands(0)[1]).toBe(0);
  expect(Math.min(...hands(cue))).toBeGreaterThan(200);
  expect(hands(end)[0]).toBe(0);
  for(let t=0;t<=end;t+=17)expect(Math.max(...hands(t))).toBeGreaterThan(200);
});

it('Liv and the person on the pier meet at the cue, the listener watches Yeon cross the line, the armoured glove takes the bare hand',()=>{
  const pilot=t=>{
    const {x,y,pose,received}=touchAt('landing',t);
    return contact(mask(touch,sheet,'liv'+pose),[40+x,44+y],mask(touch,sheet,'guest'+received),[128,44]);
  };
  const t=touchTimings.landing.contact;
  expect(pilot(0)).toBe(0);
  for(let ms=t;ms<=touchTimings.landing.end;ms+=17) expect(pilot(ms)).toBeGreaterThan(18);
  expect(touchAt('together',0).foot).toBeGreaterThan(183);
  expect(touchAt('together',3100)).toMatchObject({actor:'empty-hand',foot:132});
  const palm=t=>{
    const {glove,pose,linen}=touchAt('hand',t);
    return contact(mask(touch,sheet,'palm'+pose),glove,mask(touch,sheet,'linen'+pose),linen);
  };
  expect(palm(0)).toBe(0);
  expect(palm(touchTimings.hand.contact)).toBeGreaterThan(500);
  expect(palm(touchTimings.hand.end)).toBeGreaterThan(palm(touchTimings.hand.contact));
});

it('draws every layer on whole pixels, including a still poster and a late foreground',()=>{
  const source={}, backdrop={}, calls=[];
  const g={fillRect(){}, save(){}, translate(){}, scale(){}, restore(){}, drawImage(...args){calls.push(args);}};
  for(const [shot,{end}] of Object.entries(touchTimings)) {
    for(const t of [0,720,1130,end]) {
      paintTouch(g,source,null,shot,t);
      expect(paintTouch(g,source,backdrop,shot,t,touch,'liv')).toBe(t>=touchTimings[shot].contact?'held':'reach');
    }
  }
  expect(calls.some(([s])=>s===touch)).toBe(true);
  expect(calls.every(([, ...points])=>points.every(Number.isInteger))).toBe(true);
});

it('changes the approach without moving the spoken contact, the boat or the reduced-motion poster', () => {
  for (const shot of ['hand','landing']) {
    const {contact,end} = touchTimings[shot];
    const at = contact * .63;
    const first = touchAt(shot,at,'together');
    const late = touchAt(shot,at,'rift');
    expect(first).not.toEqual(late);
    if (shot === 'landing') expect(late.x).toBe(first.x);
    for (const gesture of ['together','wait','insist','hurt','change','rift']) {
      expect(touchAt(shot,contact - 1,gesture).held).toBe(false);
      expect(touchAt(shot,contact,gesture)).toEqual(touchAt(shot,contact));
      expect(touchAt(shot,end,gesture)).toEqual(touchAt(shot,end));
    }
  }
});
