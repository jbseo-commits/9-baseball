import { beforeAll, expect, it } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const arts = {};
beforeAll(async () => { for (const id of ['hero', 'liv']) arts[id] = (await loadFlow(castArt(id))).art; });
const shot = (index, kind, extra) => ({ type: 'shot', index, zone: [1, 4, 7][index % 3], kind, playerDamage: kind === 'hit' ? 9 : 0, enemyDamage: kind === 'parry' ? 8 : 0, playerHp: 80, enemyHp: 60 - index * 8, ...extra });
const volley = shots => [{ type: 'volley', shots: shots.length, distance: 'close', defense: { cards: [], modifiers: [], links: [] } }, ...shots];
const run = (who, events, extra) => { const a = arts[who]; return compileTurn(events, { overlap: true, doctrineArt: true, cutChain: who, cutFighter: who, exchangeMoves: a.exchangeMoves, liveDefense: a.liveDefense, whirl: a.whirl,
  masteryMotion: a.masteryMotion, guardFilms: a.catches, slip: a.slip, leapThrust: true, ...extra }); };
const leap = s => s.cues.filter(c => c.reel === 'climax');

it('answers a fully caught volley with the leaping thrust, landing on the same single hit', () => {
  for (const who of ['hero', 'liv']) for (const kinds of [['parry', 'parry', 'parry'], ['guard', 'guard', 'parry'], ['guard', 'parry', 'guard', 'parry']]) {
    const events = volley(kinds.map((k, i) => shot(i, k))), now = run(who, events), old = run(who, events, { leapThrust: false });
    const [wind, cut] = leap(now);
    expect([wind.beat, cut.beat]).toEqual(['wind', 'cut']);
    for (const c of [wind, cut]) expect(arts[who].clip(reelPose(arts[who], c)).row).toBe('flow');
    const last = s => s.cues.filter(c => c.type === 'contact').at(-1).t;
    expect(last(now)).toBe(last(old)); // 막는 시각은 그대로
    const hits = s => s.cues.filter(c => c.type === 'number' && c.actor === 'archer').map(c => c.value);
    expect(hits(now)).toEqual(hits(old));
    expect(now.cues.findLast(c => c.type === 'number' && c.actor === 'archer').t).toBeCloseTo(cut.t, 2);
    expect(wind.t).toBeGreaterThan(last(now) + .25); // 마지막 쳐 내기가 먼저 보인다
    expect(now.duration - old.duration).toBeGreaterThan(.2);
    expect(now.duration - old.duration).toBeLessThan(1);
    expect(now.cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > wind.t && c.t < cut.t)).toHaveLength(0);
    for (const c of now.cues) expect(Number.isFinite(c.t)).toBe(true);
  }
});

it('stays out of a turn that was hit, too short, ended on a guard, from range, or with reduced motion', () => {
  const none = (kinds, extra, events = volley(kinds.map((k, i) => shot(i, k)))) => expect(leap(run('hero', events, extra))).toHaveLength(0);
  none(['parry', 'hit', 'parry']);
  none(['parry', 'parry']);
  none(['parry', 'parry', 'guard']);
  none(['parry', 'parry', 'parry'], { reducedMotion: true });
  none([], {}, volley([0, 1, 2].map(i => shot(i, 'parry'))).map(e => e.type === 'volley' ? { ...e, distance: 'mid' } : e));
  none([], {}, volley([shot(0, 'parry'), shot(1, 'parry'), shot(2, 'parry', { finisher: true })]));
});

it('can end the fight on the thrust', () => {
  const cues = run('hero', [...volley([shot(0, 'parry'), shot(1, 'parry'), shot(2, 'parry', { enemyHp: 0 })]), { type: 'end', result: 'won' }]).cues;
  const cut = cues.find(c => c.reel === 'climax' && c.beat === 'cut');
  expect(cues.find(c => c.pose === 'archer-down').t).toBeGreaterThan(cut.t);
  expect(cues.find(c => c.pose === 'hero-victory').t).toBeGreaterThan(cut.t);
});
