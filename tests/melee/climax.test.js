import { beforeAll, expect, it } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { DARK_FILMS, darkFrame, darkSpan, darkness } from '../../src/melee/stage/blackout.js';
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

it('plays every frame of the sent film after the hit, and covers the stage for all of it', () => {
  for (const film of Object.values(DARK_FILMS)) {
    const { cut, out } = darkSpan(film), wind = .56;
    expect(cut).toBeLessThan(1.6); // 보상이라도 오래 붙들지 않는다
    expect(darkFrame(film, -wind, wind)).toBe(film.first);
    expect(darkFrame(film, 0, wind)).toBe(film.hit);
    const shown = new Set(Array.from({ length: 400 }, (_, i) => darkFrame(film, i / 200, wind)));
    for (let n = film.hit; n <= film.end; n++) expect(shown.has(n)).toBe(true);
    for (let age = -wind + .06; age <= cut; age += .02) expect(darkness(film, age, wind)).toBe(1);
    expect(darkness(film, -wind - .1, wind)).toBeCloseTo(0, 5);
    expect(darkness(film, cut + out, wind)).toBeCloseTo(0, 5);
  }
});

it('waits for the film without moving the hit or the damage, and starts it with any lead or readying card', () => {
  for (const who of ['hero', 'liv']) {
    const events = volley([0, 1, 2].map(i => shot(i, 'parry'))), dark = darkSpan(DARK_FILMS[who]);
    const old = run(who, events), now = run(who, events, { darkFilm: dark });
    const hit = s => s.cues.findLast(c => c.type === 'number' && c.actor === 'archer');
    expect([hit(now).t, hit(now).value]).toEqual([hit(old).t, hit(old).value]);
    expect(now.duration).toBeGreaterThanOrEqual(hit(now).t + dark.cut + dark.out);
    expect(now.duration - old.duration).toBeLessThan(1.4);
    for (const extra of [{}, { lead: .7 }, { lead: .7, empower: { span: .4, quick: true } }]) {
      const s = run(who, events, { darkFilm: dark, ...extra }), c = s.cues.find(c => c.type === 'blackout');
      expect(c.t + c.wind).toBeCloseTo(hit(s).t, 2); // 앞에 무엇이 끼어도 찌르는 장과 피해가 함께 온다
    }
    expect(run(who, events, { darkFilm: dark, reducedMotion: true }).cues.some(c => c.type === 'blackout')).toBe(false);
    expect(run(who, volley([shot(0, 'parry'), shot(1, 'guard'), shot(2, 'guard')]), { darkFilm: dark }).cues.some(c => c.type === 'blackout')).toBe(false);
  }
});

it('lets the enemy fall inside the film and stands ready before the stage comes back', () => {
  for (const who of ['hero', 'liv']) {
    const dark = darkSpan(DARK_FILMS[who]);
    const s = run(who, [...volley([shot(0, 'parry'), shot(1, 'parry'), shot(2, 'parry', { enemyHp: 0 })]), { type: 'end', result: 'won' }], { darkFilm: dark });
    const film = s.cues.find(c => c.type === 'blackout'), hit = film.t + film.wind, lifted = hit + dark.cut;
    expect(s.cues.find(c => c.pose === 'archer-down').t).toBeLessThan(lifted);
    const hero = s.cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > hit + .01);
    expect(hero[0].pose).toBe('hero-ready');
    expect(hero[0].t).toBeLessThan(lifted);
    expect(s.cues.find(c => c.pose === 'hero-victory').t).toBeGreaterThan(lifted);
  }
});
