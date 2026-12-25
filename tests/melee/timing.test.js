import { beforeAll, expect, it } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { LATE, PERFECT, grade, pickTarget, timed, timedDefense, windowOf } from '../../src/melee/engine/timing.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

let art;
beforeAll(async () => { art = (await loadFlow(castArt('hero'))).art; });
const film = (events, extra) => compileTurn(events, { overlap: true, doctrineArt: true, cutChain: 'hero', cutFighter: 'hero', drawnParry: true, exchangeMoves: art.exchangeMoves,
  liveDefense: art.liveDefense, whirl: art.whirl, masteryMotion: art.masteryMotion, guardFilms: art.catches, slip: art.slip, leapThrust: true, lead: .7, ...extra });
const turns = () => ['far', 'mid', 'close'].flatMap(startDistance => Array.from({ length: 25 }, (_, seed) => {
  const battle = createBattle(seed + 1, { fighter: 'hero', startDistance });
  return { battle, plan: STRATEGIES.greedy(battle) };
}));
const shots = r => r.events.filter(e => e.type === 'shot');

it('judges a press by how far it is from the contact', () => {
  expect(grade('pure', 0)).toBe('perfect');
  expect(grade('pure', -.1)).toBe('good');
  expect(grade('pure', -.13)).toBe('miss');
  expect(grade('pure', LATE + .01)).toBe('miss');
  expect(windowOf('cards', .7)).toBeGreaterThan(windowOf('cards', .35)); // 좋은 카드일수록 넓다
  expect(windowOf('pure', .7)).toBe(windowOf('pure', .1));
  expect(windowOf('cards', .35)).toBeGreaterThan(PERFECT);
  expect(timedDefense('pure', 'good', 0)).toEqual({ kind: 'parry', showy: true });
  expect(timedDefense('pure', undefined, 1)).toEqual({ kind: 'guard', showy: false });
  expect(timedDefense('cards', 'good', .4)).toEqual({ kind: 'parry', showy: false });
  expect(timedDefense('cards', undefined, 1).kind).toBe('parry'); // 정밀 받기는 늘 패링
  expect(pickTarget([{ shot: 0, offset: -.9 }])).toBeNull(); // 아직 먼 화살은 헛손질로 세지 않는다
  expect(pickTarget([{ shot: 0, offset: -.3 }, { shot: 1, offset: -.9 }]).shot).toBe(0);
});

it('never changes where or when the arrows land, only whether a covered one is parried', () => {
  let seen = 0;
  for (const { battle, plan } of turns()) for (const rule of ['pure', 'cards']) {
    const none = commitTurn(battle, plan, { rule, marks: [] }), all = commitTurn(battle, plan, { rule, marks: Array(9).fill('perfect') });
    shots(all).forEach((e, i) => {
      const other = shots(none)[i];
      expect([e.zone, e.covered, e.ground]).toEqual([other.zone, other.covered, other.ground]);
      if (!timed(e)) { expect(e.kind).toBe(other.kind); return; }
      seen++;
      expect(e.kind).toBe('parry');
      expect(e.playerDamage).toBe(0);
      expect(other.playerDamage).toBe(0); // 놓쳐도 막기는 한다
      if (rule === 'pure') expect(other.kind).toBe('guard');
    });
  }
  expect(seen).toBeGreaterThan(60);
});

it('keeps every already shown contact in place when the rest of the turn is rewritten', () => {
  const at = s => s.cues.filter(c => c.type === 'contact').map(c => c.t);
  let checked = 0;
  for (const { battle, plan } of turns()) {
    const marks = [], start = shots(commitTurn(battle, plan, { rule: 'pure', marks }));
    let before = film(commitTurn(battle, plan, { rule: 'pure', marks }).events);
    expect(at(before)[0] ?? 1).toBeGreaterThan(.9); // 첫 화살 전에 읽을 틈이 있다
    for (const e of start) {
      if (!timed(e)) continue;
      marks[e.index] = 'perfect';
      const next = commitTurn(battle, plan, { rule: 'pure', marks: [...marks] }), after = film(next.events);
      const n = after.cues.filter(c => c.type === 'contact').findIndex(c => c.shot === e.index);
      expect(at(after).slice(0, n + 1)).toEqual(at(before).slice(0, n + 1));
      checked++;
      if (next.state.phase !== 'plan') break;
      before = after;
    }
  }
  expect(checked).toBeGreaterThan(40);
});

it('holds a guard long enough to be seen', () => {
  for (const { battle, plan } of turns()) {
    const script = film(commitTurn(battle, plan, { rule: 'pure', marks: [] }).events), clock = turnClock(script);
    for (const c of script.cues) if (c.type === 'contact' && c.kind === 'guard') expect(clock.time(c.t + .3) - clock.time(c.t)).toBeGreaterThan(.48);
  }
});

it('leaves an ordinary battle exactly as it was', () => {
  for (const { battle, plan } of turns().slice(0, 20)) {
    const plain = commitTurn(battle, plan);
    expect(commitTurn(battle, plan, null)).toEqual(plain);
    expect(film(plain.events, { lead: 0 })).toEqual(film(plain.events, { lead: undefined }));
  }
});
