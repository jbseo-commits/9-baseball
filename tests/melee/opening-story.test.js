import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import atlas from '../../assets/melee/prologue/bread-at-gate.json';
import { speechScore } from '../../src/melee/ui/speech-score.js';
import { WORLD_INTRO } from '../../src/melee/campaign/world-lore.js';
import { openingVoiceDelay, awakenAt, handoffAt, openingGrid, openingSounds, paintOpening, posterTime } from '../../src/melee/art/opening-story.js';

const modes = ['bell','kiln','road','gate'];
const sizes = [[320,360],[390,530],[568,165],[658,190],[844,256],[1280,490],[768,797]];

it('brings the toll and the release within one film frame of the final syllables', () => {
  for (const [shot, who, sound] of [['bell', '문지기의 어머니', 'firstToll'], ['road', '관문의 사수', 'loose']]) {
    const [text] = WORLD_INTRO.find(scene => scene.art === shot).lines;
    const end = openingVoiceDelay + speechScore(text, who).at(-1).at;
    const [time] = openingSounds[shot].find(([,key]) => key === sound);
    expect(Math.abs(end-time)).toBeLessThan(1000 / 30);
  }
});

it('the bell stops both arms, the lofted bread touches stone at the second cue', () => {
  const [[toll],[stone]] = openingSounds.bell;
  for (const [width,height] of sizes) {
    const [w,h]=openingGrid('bell',width,height);
    const at=t=>handoffAt(t,w,h);
    const caught=at(toll);
    expect(caught.phase).toBe('frozen');
    for(let i=toll;i<3200;i+=19) {
      const sample=at(i);
      expect(sample.baker).toEqual(caught.baker);
      expect(sample.sentry).toEqual(caught.sentry);
      expect(sample.frame).toBe(caught.frame);
    }
    expect(at(0).baker[0]).toBeLessThan(caught.baker[0]);
    expect(at(0).sentry[0]).toBeGreaterThan(caught.sentry[0]);
    expect(at(posterTime.bell).phase).toBe('fallen');
    expect(at(posterTime.bell).bread[1]).toBe(h-16);
    expect(at(stone-1).phase).toBe('frozen');
    expect(at(stone).phase).toBe('fallen');
    expect(at(stone+100).bread[1]).toBeLessThan(at(stone).bread[1]);
    expect(at(stone+500).bread[1]).toBe(at(stone).bread[1]);
  }
});

it('responds to the second toll with a different last gesture while preserving the first grip', () => {
  for (const ego of [false,true]) {
    expect(awakenAt(810,ego)).toBe(0);
    expect(awakenAt(1499,ego)).toBeGreaterThanOrEqual(5);
    expect(awakenAt(3000,ego)).toBe(ego ? 6 : 0);
  }
});

it('all frames are present with hard edges, and refs never run outside the sheet on rotation', () => {
  const png=decodePNG(readFileSync('assets/melee/prologue/bread-at-gate.png'));
  const alpha=new Set();
  for(let i=3;i<png.data.length;i+=4)alpha.add(png.data[i]);
  expect([...alpha].sort()).toEqual([0,255]);
  const frames=new Set();
  for(const [name,[x,y,w,h]] of Object.entries(atlas)) {
    expect([x+w<=png.width, y+h<=png.height]).toEqual([true,true]);
    if(!name.startsWith('wake'))continue;
    const unique=[];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)unique.push(png.data[4*((j+y)*png.width+i+x)+3]);
    frames.add(Buffer.from(unique).toString('hex'));
  }
  expect(frames.size).toBe(7);
  for(const art of modes)for(const [ww,hh] of sizes){
    const [width,height]=openingGrid(art,ww,hh);
    const calls=[];
    const context={ canvas:{width,height}, clearRect(){}, fillRect(){}, drawImage(...args){ calls.push(args); } };
    for(const t of [0,posterTime[art],1220,3200]) paintOpening(context,art,png,{},t,true);
    expect(calls.length).toBeGreaterThan(0);
    for(const [source,u,v,w,h,...pixels] of calls){
      if(source===png) expect(u+w<=png.width && v+h<=png.height).toBe(true);
      expect(pixels.every(Number.isInteger)).toBe(true);
    }
  }
});
