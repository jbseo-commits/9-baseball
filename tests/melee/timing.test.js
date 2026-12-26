import { beforeAll, expect, it, vi } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { CARD_DEFS, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { LATE, WINDOW, grade, pickTarget, timed, timedDefense, touchBonus } from '../../src/melee/engine/timing.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { bodyFirst } from '../../src/melee/stage/body-first.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';

let art;
beforeAll(async () => { art = (await loadFlow(castArt('hero'))).art; });
const film = (events, extra) => compileTurn(events, { overlap: true, doctrineArt: true, cutChain: 'hero', cutFighter: 'hero', drawnParry: true, exchangeMoves: art.exchangeMoves,
  liveDefense: art.liveDefense, whirl: art.whirl, masteryMotion: art.masteryMotion, guardFilms: art.catches, slip: art.slip, leapThrust: true, lead: .7, ...extra });
const turns = () => ['far', 'mid', 'close'].flatMap(startDistance => Array.from({ length: 25 }, (_, seed) => {
  const battle = createBattle(seed + 1, { fighter: 'hero', startDistance });
  return { battle, plan: STRATEGIES.greedy(battle) };
}));
const shots = r => r.events.filter(e => e.type === 'shot');

it('judges a press by how far it is from the contact, the same for every card', () => {
  expect(grade(0)).toBe('hit');
  expect(grade(-WINDOW)).toBe('hit');
  expect(grade(-WINDOW - .01)).toBe('miss');
  expect(grade(LATE + .01)).toBe('miss');
  expect(pickTarget([{ shot: 0, offset: -.9 }])).toBeNull(); // 아직 먼 화살은 헛손질로 세지 않는다
  expect(pickTarget([{ shot: 0, offset: -.3 }, { shot: 1, offset: -.9 }]).shot).toBe(0);
});

it('turns the old parry odds into counter damage on a hit', () => {
  expect(touchBonus(.35)).toBe(0);
  expect(touchBonus(.5)).toBe(3); // CONNECT 하나
  expect(touchBonus(.57)).toBe(4);
  expect(touchBonus(1)).toBe(6);
  expect(timedDefense('hit', .57, 'guard')).toEqual({ kind: 'parry', showy: true, bonus: 4 });
  expect(timedDefense(undefined, .57, 'parry')).toEqual({ kind: 'guard', showy: false, bonus: 0 }); // 확률은 끼어들지 않는다
  expect(timedDefense(undefined, 1, 'parry').kind).toBe('parry'); // 정밀 받기는 안 눌러도 패링
  expect(timedDefense('auto', .57, 'parry')).toEqual({ kind: 'parry', showy: false, bonus: 0 }); // 넘기기는 확률대로
  expect(CARD_DEFS.precise.text).toContain('반격 +6');
  expect(CARD_DEFS.reapRoot.text).toContain('맞추면 반격 +4');
  expect(Object.values(CARD_DEFS).filter(d => /%p/.test(d.text ?? '')).map(d => d.name)).toEqual([]);
});

it('never changes where or when the arrows land, only whether a covered one is parried', () => {
  let seen = 0, stronger = 0;
  for (const { battle, plan } of turns()) {
    const none = commitTurn(battle, plan, { marks: [] }), all = commitTurn(battle, plan, { marks: Array(16).fill('hit') }), auto = commitTurn(battle, plan, { marks: Array(16).fill('auto') });
    const strip = r => r.events.map(({ showy, ...e }) => e);
    expect(strip(auto)).toEqual(strip(commitTurn(battle, plan))); // 넘기면 자동 패링과 똑같다
    shots(all).forEach((e, i) => {
      const other = shots(none)[i];
      expect([e.zone, e.covered, e.ground, e.precise]).toEqual([other.zone, other.covered, other.ground, other.precise]);
      if (!timed(e)) { expect(e.kind).toBe(other.kind); return; }
      seen++;
      expect(e.kind).toBe('parry');
      expect([e.playerDamage, other.playerDamage]).toEqual([0, 0]); // 놓쳐도 막기는 한다
      expect(other.kind).toBe(e.chance >= 1 ? 'parry' : 'guard');
      if (e.chance >= 1 && e.enemyDamage > other.enemyDamage) stronger++;
    });
  }
  expect(seen).toBeGreaterThan(40);
  expect(stronger).toBeGreaterThan(3); // 정밀 받기도 맞추면 더 세다
});

it('keeps every already shown contact in place when the rest of the turn is rewritten', () => {
  const at = s => s.cues.filter(c => c.type === 'contact').map(c => c.t);
  let checked = 0;
  for (const { battle, plan } of turns()) {
    const marks = [], start = shots(commitTurn(battle, plan, { marks }));
    let before = film(commitTurn(battle, plan, { marks }).events);
    expect(at(before)[0] ?? 1).toBeGreaterThan(.9); // 첫 화살 전에 읽을 틈이 있다
    for (const e of start) {
      if (!timed(e)) continue;
      marks[e.index] = 'hit';
      const next = commitTurn(battle, plan, { marks: [...marks] }), after = film(next.events);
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
    const script = film(commitTurn(battle, plan, { marks: [] }).events), clock = turnClock(script);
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

it('still shows every number once when a late press swaps the script between the body and the light', () => {
  let checked = 0;
  for (const { battle, plan } of turns()) {
    const guard = bodyFirst(film(commitTurn(battle, plan, { marks: [] }).events));
    const first = shots(commitTurn(battle, plan, { marks: [] })).find(timed);
    if (!first) continue;
    const at = guard.cues.find(c => c.type === 'contact' && c.shot === first.index).t, marks = [];
    marks[first.index] = 'hit';
    const source = film(commitTurn(battle, plan, { marks }).events), whole = bodyFirst(source);
    // 닿고 0.06초 뒤에 누른다: 자세는 나왔고 번쩍임과 숫자는 아직이다
    const now = turnClock(guard).advance(at, .06), runCue = vi.fn();
    const stage = { script: guard, turnClock: turnClock(guard), sceneT: now, hero: {}, runCue };
    MeleeStage.prototype.retarget.call(stage, source, at);
    const told = c => ['number', 'label', 'flash'].includes(c.type) && c.t >= at;
    const shown = [...runCue.mock.calls.map(([c]) => c), ...stage.script.cues.slice(stage.cueIndex)].filter(told);
    const guardShown = guard.cues.filter(c => told(c) && c.t <= now && Math.abs(c.t - at) < .1);
    expect(guardShown).toEqual([]); // 막기의 글자가 먼저 떴다가 패링으로 바뀌지 않는다
    expect(shown).toEqual(whole.cues.filter(told));
    expect(source.cues.find(c => c.type === 'contact' && c.shot === first.index).t).toBe(at);
    checked++;
  }
  expect(checked).toBeGreaterThan(20);
});

it('gives the eye time to follow an arrow before the press', () => {
  const flights = [];
  for (const { battle, plan } of turns()) {
    const script = film(commitTurn(battle, plan, { marks: [] }).events), clock = turnClock(script);
    for (const c of script.cues) if (c.type === 'arrow' && !c.back) flights.push(clock.time(c.t + c.dur) - clock.time(c.t));
  }
  expect(flights.length).toBeGreaterThan(40);
  expect(Math.min(...flights)).toBeGreaterThan(WINDOW * 2); // 판정이 열리기 전에 이미 날아오는 게 보인다
});
