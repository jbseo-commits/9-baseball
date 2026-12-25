import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import sheet from '../../assets/melee/prologue/first-touch.json';
import gate from '../../assets/melee/prologue/bread-at-gate.json';
import answer from '../../assets/melee/prologue/bell-answer.json';
import { KNOCKS, knockAt, quay, oath, touchTimings, touchAt, paintTouch } from '../../src/melee/art/first-touch.js';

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

it('has intact hard pixel edges and different poses for everyone who reaches out',()=>{
  const alpha=new Set();
  for(let i=3;i<touch.data.length;i+=4) alpha.add(touch.data[i]);
  expect([...alpha].sort()).toEqual([0,255]);
  for(const [name,[x,y,w,h]] of Object.entries(sheet)) {
    expect(x+w<=touch.width && y+h<=touch.height).toBe(true);
    expect(mask(touch,sheet,name).length).toBeGreaterThan(80);
  }
  for(const [key,count] of [['hero',4],['yeon',3],['liv',3],['guest',5]]) {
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

it('Liv and the person on the pier meet at the cue, the listener watches Yeon cross the line, the swordswoman takes the child\'s hand',()=>{
  const pilot=t=>{
    const {x,y,pose,received}=touchAt('landing',t);
    return contact(mask(touch,sheet,'liv'+pose),[quay.liv[0]+x,quay.liv[1]+y],mask(touch,sheet,'guest'+received),quay.guest);
  };
  const t=touchTimings.landing.contact;
  expect(pilot(0)).toBe(0);
  for(let ms=t;ms<=touchTimings.landing.end;ms+=17) expect(pilot(ms)).toBeGreaterThan(18);
  expect(touchAt('together',0).foot).toBeGreaterThan(183);
  expect(touchAt('together',3100)).toMatchObject({actor:'empty-hand',foot:132});
  const clasp=t=>{
    const {hero,yeon,pose,stance}=touchAt('hand',t);
    return contact(mask(touch,sheet,'hero'+pose),hero,mask(touch,sheet,'yeon'+stance),yeon);
  };
  expect(clasp(0)).toBe(0);
  for(let ms=touchTimings.hand.contact;ms<=touchTimings.hand.end;ms+=17) expect(clasp(ms)).toBeGreaterThan(30);
  // Only the two hands meet. She never leans over the child.
  expect(clasp(touchTimings.hand.end)).toBeLessThan(260);
  expect(touchAt('hand',touchTimings.hand.end)).toMatchObject({hero:oath.hero,yeon:oath.yeon});
  // The child stands no taller than the kneeling swordswoman, and clearly shorter than the standing one.
  const tall=name=>{const rows=mask(touch,sheet,name).map(c=>Math.floor(c/1000));return Math.max(...rows)-Math.min(...rows)+1;};
  expect(tall('yeon2')).toBeLessThanOrEqual(tall('hero3')+2);
  expect(tall('yeon2')/tall('sheathed')).toBeLessThan(.86);
});

it('draws every layer on whole pixels, including a still poster and a late foreground',()=>{
  const source={}, backdrop={}, calls=[];
  const g={fillRect(){}, save(){}, translate(){}, scale(){}, restore(){}, drawImage(...args){calls.push(args);}};
  for(const [shot,{end}] of Object.entries(touchTimings)) {
    for(const t of [0,720,1130,end]) {
      paintTouch(g,source,null,shot,t,undefined,'hero');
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

it('lands the pommel on the first bell at each knock and lets the bell swing only once she has let go', () => {
  const image = decodePNG(readFileSync('assets/melee/prologue/bell-answer.png'));
  const alpha = (name, x, y) => {
    const [u, v, w, h] = answer[name];
    return x >= 0 && y >= 0 && x < w && y < h ? image.data[((v + y) * image.width + u + x) * 4 + 3] : 0;
  };
  const gap = (fighter, t) => {
    // Opaque pixels of weapon and bell sharing a cell, exactly as they are painted.
    const { back, bell } = knockAt(t);
    const [, , w, h] = answer[fighter];
    const x0 = answer.flank[0] - answer.tip[0] + 3 - back, y0 = answer.flank[1] - answer.tip[1] - Math.round(back * .72);
    let shared = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha(fighter, x, y) && alpha('bell' + bell, x + x0, y + y0)) shared++;
    return shared;
  };
  expect(KNOCKS).toEqual([0, 220, 850]);
  for (const fighter of ['hero', 'liv']) {
    for (const at of KNOCKS) {
      expect(knockAt(at)).toMatchObject({ back: 0, bell: 0 });
      expect(gap(fighter, at), fighter + at).toBeGreaterThan(0);
      expect(gap(fighter, at), fighter + at).toBeLessThan(160);
    }
    for (const t of [110, 540, 1500, 3000]) expect(gap(fighter, t), fighter + t).toBe(0);
  }
  expect(new Set([900, 1150, 1400, 1600].map(t => knockAt(t).bell)).size).toBe(4);
  expect(knockAt(touchTimings.reply.end).bell).toBe(0);
  expect(touchTimings.reply.poster).toBe(KNOCKS[2]);
  const values = new Set();
  for (let i = 3; i < image.data.length; i += 4) values.add(image.data[i]);
  expect([...values].sort()).toEqual([0, 255]);
});
