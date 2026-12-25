import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { sampleReel, starterReel } from '../../src/melee/art/starter-showcase.js';
import { skillPicture } from '../../src/melee/art/repertoire.js';
import { cardIllustration } from '../../src/melee/art/premiere.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { deckEntryDef } from '../../src/melee/engine/content.js';
import atlas from '../../assets/melee/first-cards/manifest.json';

const paths = ['hero','liv'].flatMap(fighter => doctrinesFor(fighter).map(d => [fighter,d.id]));

it.each(paths)('uses separate native illustrations for the starter and reward of %s/%s', (fighter, id) => {
  const { lead, payoff } = DECK_CONCEPTS[id];
  const art = [lead,payoff].map(kind => {
    const { fighter: owner, file, focus } = atlas.cards[kind];
    expect(fighter).toBe(owner);
    expect(cardIllustration(fighter,kind)).toContain('/first-cards/' + file);
    expect(cardIllustration(fighter,deckEntryDef(kind + '+').kind)).toBe(cardIllustration(fighter,kind));
    const { width, height, data } = decodePNG(readFileSync('assets/melee/first-cards/' + file));
    expect([width,height]).toEqual([128,96]);
    const colours = new Set();
    let solid = true;
    const mask = [];
    for (let i=0;i<data.length;i+=4) {
      solid &&= data[i+3] === 255;
      colours.add(data.slice(i,i+3).toString());
      mask.push(data[i]+data[i+1]+data[i+2]>340);
    }
    expect(solid).toBe(true);
    expect(colours.size).toBeLessThanOrEqual(72);
    expect(colours.has('0,0,0')).toBe(false);
    expect(mask[focus[1]*width + focus[0]]).toBe(true);
    expect(focus[1]).toBeLessThan(height*.75);
    return mask;
  });
  // A palette swap with the same lit silhouette is insufficient.
  expect(art[0].filter((lit,i) => lit !== art[1][i]).length).toBeGreaterThan(800);
});

it.each(paths)('swats the arrow and lands the technique on the frames of the battle film for %s/%s', (fighter,id) => {
  const kind = doctrinesFor(fighter).find(d=>d.id===id).technique;
  const reel = starterReel(fighter,kind);
  const [w,h] = reel.size;
  expect(reel.url).toContain(`/film-cards/${fighter}-${kind}.webp`);
  expect(skillPicture(fighter,kind).url).toContain(`/film-cards/${fighter}.webp`);
  expect(reel.guards).toHaveLength(kind==='hookReap'?2:1);
  for(const [i,guard] of reel.guards.entries()){
    const { transit, frame } = sampleReel(reel,guard.t);
    expect(transit[i]).toMatchObject({ x:guard.hit[0], y:guard.hit[1], age:0 });
    // The caught arrow is broken in the drawing itself, so the drawing has to change on the very hit.
    expect(sampleReel(reel,guard.t-.001).frame).not.toBe(frame);
    expect(guard.hit[0]).toBeGreaterThan(w/2);
    expect(guard.hit[0]).toBeLessThan(w);
    expect(guard.hit[1]).toBeGreaterThan(0);
    expect(guard.hit[1]).toBeLessThan(132);
    expect(guard.t).toBeGreaterThan(.2);
    expect(guard.t).toBeLessThan(reel.strike-.2);
  }
  if(kind==='hookReap') {
    expect(reel.guards.map(g=>g.zone)).toEqual([1,4]);
    expect(reel.guards[0].hit[1]).toBeLessThan(reel.guards[1].hit[1]);
  }
  expect(sampleReel(reel,reel.strike).frame).not.toBe(sampleReel(reel,reel.strike-.001).frame);
  expect(reel.duration).toBeGreaterThan(reel.strike+.38);
  expect(reel.frames.map(([,t])=>t)).toEqual(reel.frames.map(([,t])=>t).sort((a,b)=>a-b));
  const rows = Math.ceil((1+Math.max(...reel.frames.map(([i])=>i)))/reel.columns);
  for(let i=0;i<=reel.duration*60;i++){
    const { x, y } = sampleReel(reel,i/60);
    expect(x%w+y%h).toBe(0);
    expect(x<reel.columns*w && y<rows*h).toBe(true);
  }
});

it('does not play one character’s preview with another character’s weapon', () => {
  expect(starterReel('hero','hookReap')).toBeNull();
  expect(starterReel('liv','ironPoint')).toBeNull();
});
