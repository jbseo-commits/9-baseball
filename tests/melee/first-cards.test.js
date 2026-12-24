import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { sampleReel, starterReel } from '../../src/melee/art/starter-showcase.js';
import { DOCTRINE_MOTION } from '../../src/melee/stage/technique-motion.js';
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

it.each(paths)('registers all arrow catches and holds the battle painting for %s/%s', (fighter,id) => {
  const kind = doctrinesFor(fighter).find(d=>d.id===id).technique;
  const reel = starterReel(fighter,kind);
  const art = decodePNG(readFileSync('assets/melee/repertoire/'+fighter+'.png'));
  const onWeapon = ({ pose, x, y }, [hx,hy]) => {
    const tx=pose.x+hx-x, ty=pose.y+hy-y;
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
      if (art.data[((ty+j)*art.width+tx+i)*4+3] > 128) return true;
    }
    return false;
  };
  expect(reel.guards).toHaveLength(kind==='hookReap'?2:1);
  for(const [i,guard] of reel.guards.entries()){
    const frame = sampleReel(reel,guard.t);
    expect(frame.transit[i]).toMatchObject({ x:guard.hit[0], y:guard.hit[1], age:0 });
    expect(frame.pose.slot).toBe(guard.pose.slot);
    expect(onWeapon(frame,guard.hit)).toBe(true);
  }
  if(kind==='hookReap') {
    expect(reel.guards.map(g=>g.zone)).toEqual([1,4]);
    expect(reel.guards[0].hit[1]).toBeLessThan(reel.guards[1].hit[1]);
  }
  expect(reel.strike - reel.begin).toBeCloseTo(DOCTRINE_MOTION[kind].strike);
  const contact=sampleReel(reel,reel.strike);
  expect(contact.edge).toEqual(reel.tip);
  expect(onWeapon(contact,reel.tip)).toBe(true);
  const end=sampleReel(reel,reel.duration);
  const poster=skillPicture(fighter,kind);
  expect([end.pose.x,end.pose.y]).toEqual([poster.x,poster.y]);
  expect(reel.url).toBe(poster.url);
  for(let i=0;i<reel.duration*60;i++){
    const f = sampleReel(reel,i/60);
    expect(f.y+f.pose.sole[1]).toBe(132);
  }
});

it('does not play one character’s preview with another character’s weapon', () => {
  expect(starterReel('hero','hookReap')).toBeNull();
  expect(starterReel('liv','ironPoint')).toBeNull();
});
