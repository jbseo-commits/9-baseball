import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { reelPose, withReel } from '../../src/melee/art/reel.js';
import { BLOWS, blowsFor } from '../../src/melee/stage/action-stage-model.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';

const shot = (zone, damage, over = {}) => ({ type: 'shot', index: 0, zone, red: false, profile: 'rush', kind: 'hit', precise: false,
  covered: false, playerDamage: damage, enemyDamage: 0, playerHp: 60, enemyHp: 50, ...over });
const hitCue = (e, opts) => compileTurn([e], { doctrineArt: true, ...opts }).cues.find(c => c.pose?.startsWith('hero-hit-'));

for (const id of ['hero', 'liv']) {
  const art = withReel(battleArt(FIGHTER_ART[id]));
  const levels = ['high', 'mid', 'low'];

  it(id + ' shows where a light hit landed and braces against a strong one', () => {
    const first = levels.map(l => art.clip('hero-hit-' + l).frames[0].i);
    expect(new Set(first).size).toBe(3);
    const longest = l => art.clip('hero-brace-hit-' + l).frames.reduce((a, b) => (b.d > a.d ? b : a)).i;
    expect(new Set(levels.map(longest)).size).toBe(3); // 버티는 자세도 높이마다 다르다
    for (const l of levels) {
      expect(art.clip('hero-brace-hit-' + l).frames[0].i).toBe(first[levels.indexOf(l)]);
      expect(art.clip('hero-hit-' + l).next).toBe('hero-ready');
      expect(art.clip('hero-brace-hit-' + l).total).toBeLessThanOrEqual(.36);
    }
  });

  it(id + ' keeps the nine sights on the drawn body, apart from the attack cels', () => {
    for (const l of levels) for (const name of ['hero-hit-' + l, 'hero-brace-hit-' + l]) {
      const clip = art.clip(name), body = art.socketsStart(name);
      expect(body).toHaveLength(9);
      expect(art.socketsAt(clip.row, clip.frames[0].i)).toBe(body);
      for (const s of body) { expect(s.x).toBeGreaterThan(10); expect(s.x).toBeLessThan(150); expect(s.y).toBeGreaterThan(20); expect(s.y).toBeLessThan(165); }
      expect(body[1].y).toBeLessThan(body[7].y);
      expect(body[7].y).toBeLessThan(Math.max(body[6].y, body[8].y));
    }
    const cut = art.clip('hero-reel-quickCut-cut');
    expect(art.socketsAt(cut.row, cut.frames[0].i)).toBe(art.socketsStart('hero-reel-quickCut-cut'));
  });
}

it('asks for the brace only when the hit is heavy, and never under reduced motion', () => {
  expect(hitCue(shot(4, 9)).brace).toBeUndefined();
  expect(hitCue(shot(4, 15)).brace).toBe(true);
  expect(hitCue(shot(1, 8, { red: true })).brace).toBe(true);
  expect(hitCue(shot(4, 15), { reducedMotion: true }).brace).toBeUndefined();
  const art = withReel(battleArt(FIGHTER_ART.hero));
  expect(reelPose(art, { pose: 'hero-hit-low', brace: true })).toBe('hero-brace-hit-low');
  expect(reelPose(FIGHTER_ART.ines, { pose: 'hero-hit-low', brace: true })).toBeNull();
});

it('holds the brace long enough to read without stalling the turn', () => {
  const span = damage => {
    const { cues, duration, freezes = [], slows = [] } = compileTurn([shot(4, damage)], { doctrineArt: true });
    const { time } = turnClock({ cues, duration, freezes, slows });
    const at = cues.find(c => c.pose?.startsWith('hero-hit-')).t;
    return time(cues.find(c => c.pose === 'hero-ready' && c.t > at).t) - time(at);
  };
  expect(span(15)).toBeGreaterThan(.3);
  expect(span(15)).toBeLessThan(.55);
  expect(span(9)).toBeLessThan(span(15));
});

it('draws a small mark for a light hit so the flinch stays visible', () => {
  const kind = c => blowsFor({ type: 'contact', kind: 'hit', ...c }, { hero: { x: 0, y: 0 } })[0].kind;
  expect([kind({ playerDamage: 9 }), kind({ playerDamage: 15 }), kind({ playerDamage: 9, red: true }), kind({ playerDamage: 4, lethal: true })])
    .toEqual(['nick', 'hurt', 'hurt', 'hurt']);
  const size = k => Math.max(...BLOWS[k].cuts.map(c => c.back + c.front));
  expect(size('nick')).toBeLessThan(size('hurt') * .5);
});
