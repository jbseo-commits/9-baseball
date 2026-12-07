import { PRECISE_SOURCE, withPrecise } from './fixtures.js';
import { describe, expect, it } from 'vitest';
import { commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn, counterWeight, frozenAt, frozenBefore, hitWeight, slowAt } from '../../src/melee/stage/timeline.js';

const shotEvent = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far') => ({ type: 'volley', turn: 1, distance, shots: 1, retreat: false });
const byType = (s, type) => s.cues.filter((c) => c.type === type);

describe('melee timeline', () => {
  it('puts the music on exact impacts and treats a guarded piercing hit as a guard sound', () => {
    const script = compileTurn([
      volley('mid'),
      shotEvent({ kind: 'guard' }),
      shotEvent({ index: 1, kind: 'parry', precise: true, enemyDamage: 12 }),
      shotEvent({ index: 2, kind: 'hit', pierceGuard: true, red: true, playerDamage: 3 }),
      shotEvent({ index: 3, kind: 'evade' }),
      { type: 'cancel', index: 4, special: true },
    ]);
    const contacts = script.score.filter(({ kind }) => ['guard', 'precise', 'evade'].includes(kind));
    expect(contacts.map(({ t }) => t)).toEqual(byType(script, 'contact').map(({ t }) => t));
    expect(contacts.map(({ kind }) => kind)).toEqual(['guard', 'precise', 'guard', 'evade']);
    expect(script.score.filter(({ kind }) => kind === 'counter').map(({ t }) => t))
      .toEqual(byType(script, 'sfx').filter(({ id }) => id === 'counterCrit').map(({ t }) => t));
    expect(script.score.some(({ kind }) => kind === 'pickup')).toBe(true);
  });

  it('deduplicates a heavy counter and puts the finisher chord on the cut before the damage cue', () => {
    const heavy = compileTurn([volley('close'), shotEvent({ kind: 'parry', heavy: true, enemyDamage: 16 })]);
    expect(byType(heavy, 'sfx').filter(({ id }) => ['heavyCounter', 'counterCrit'].includes(id))).toHaveLength(2);
    expect(heavy.score.filter(({ kind }) => kind === 'counter')).toHaveLength(1);
    const finish = compileTurn([volley('close'), shotEvent({ kind: 'parry', precise: true, finisher: true, enemyDamage: 40 })]);
    const windup = byType(finish, 'pose').find(({ pose }) => pose === 'hero-finisher-ready').t;
    const cut = byType(finish, 'pose').find(({ pose }) => pose === 'hero-finisher-cut').t;
    expect(finish.score.filter(({ t }) => t >= windup && t <= cut)).toMatchObject([
      { kind: 'rest', t: windup },
      { kind: 'finisher', t: cut, drum: 'crash' },
    ]);
    expect(byType(finish, 'hp').find(({ enemy }) => enemy === 120).t).toBeGreaterThan(cut);
  });

  it('a normal shot never plays the red strong-attack telegraph (regression: red was a boolean)', () => {
    const s = compileTurn([volley(), shotEvent({ red: false })]);
    expect(byType(s, 'fx').some((c) => c.fx === 'redCharge')).toBe(false);
    expect(byType(s, 'label').some((c) => c.text === '강공격')).toBe(false);
    expect(byType(s, 'arrow')[0].red).toBe(false);
  });

  it('a red shot charges, is labelled and flies faster', () => {
    const normal = compileTurn([volley(), shotEvent({ kind: 'hit', covered: false, playerDamage: 6 })]);
    const red = compileTurn([volley(), shotEvent({ red: true, kind: 'hit', covered: false, playerDamage: 10 })]);
    expect(byType(red, 'fx').some((c) => c.fx === 'redCharge')).toBe(true);
    expect(byType(red, 'label').some((c) => c.text === '강공격')).toBe(true);
    expect(byType(red, 'arrow')[0].dur).toBeLessThan(byType(normal, 'arrow')[0].dur);
    expect(byType(red, 'fx').some((c) => c.fx === 'heroHitBig')).toBe(true);
  });

  it('raises the guard before contact, never after', () => {
    for (const kind of ['guard', 'parry']) {
      const s = compileTurn([volley(), shotEvent({ kind, enemyDamage: kind === 'parry' ? 4 : 0 })]);
      const contact = byType(s, 'contact')[0].t;
      const guard = s.cues.find((c) => c.type === 'pose' && c.pose === 'hero-guard-mid');
      expect(guard.t).toBeLessThan(contact);
    }
  });

  it('hit-stop is longest on a parry, shorter on a guard, shortest on a hit', () => {
    const stop = (kind) => compileTurn([volley(), shotEvent({ kind, enemyDamage: kind === 'parry' ? 4 : 0, playerDamage: kind === 'hit' ? 6 : 0 })]).freezes[0].d;
    expect(stop('parry')).toBeGreaterThan(stop('guard'));
    expect(stop('guard')).toBeGreaterThan(stop('hit'));
  });

  it('far and mid counters return the arrow; a close counter is a sword lunge', () => {
    const far = compileTurn([volley('far'), shotEvent({ kind: 'parry', enemyDamage: 4 })]);
    expect(byType(far, 'arrow').some((c) => c.back)).toBe(true);
    expect(byType(far, 'lunge')).toHaveLength(0);
    const close = compileTurn([volley('close'), shotEvent({ kind: 'parry', enemyDamage: 16 })]);
    expect(byType(close, 'lunge')).toHaveLength(1);
    expect(byType(close, 'fx').some((c) => c.fx === 'counterSlash')).toBe(true);
  });

  it('the finisher dims, slows, cuts through with an impact frame and knocks the archer back', () => {
    const s = compileTurn([volley('close'), shotEvent({ kind: 'parry', precise: true, finisher: true, enemyDamage: 40 }), { type: 'cancel', index: 1 }]);
    for (const type of ['dim', 'teleport', 'impactFrame', 'afterimage']) expect(byType(s, type).length).toBe(1);
    expect(s.slows.length).toBeGreaterThan(0);
    expect(slowAt(s, s.slows[0].t + 0.01)).toBeLessThan(1);
    expect(byType(s, 'number').find((c) => c.actor === 'archer').tone).toBe('finisher');
  });

  it('after the cut-through the hero flashes home before the archer reels back (regression: they overlapped)', () => {
    const s = compileTurn([
      volley('close'),
      shotEvent({ kind: 'parry', precise: true, finisher: true, enemyDamage: 40 }),
      { type: 'cancel', index: 1 },
      { type: 'move', from: 'close', to: 'mid', reason: 'knockback' },
    ]);
    const tps = byType(s, 'teleport');
    expect(tps.map((c) => c.to)).toEqual(['pastArcher', 'home']);
    expect(tps[1].distance).toBe('mid');
    const dash = byType(s, 'dash')[0];
    expect(dash.who).toBe('archer');
    expect(dash.t).toBeGreaterThan(tps[1].t);
    // the archer is lifted in place, not thrown into the hero who now stands behind them
    expect(byType(s, 'knock').find((c) => c.actor === 'archer').dx).toBeLessThan(20);
    expect(byType(s, 'label').find((c) => c.text === '사격 중단').at).toBe('archerFeet');
  });

  it('is sorted, bounded and deterministic over real battles', () => {
    let st = createBattle(31);
    let turns = 0;
    while (st.phase === 'plan' && turns < 30) {
      const r = commitTurn(st, STRATEGIES.greedy(st));
      const a = compileTurn(r.events), b = compileTurn(r.events);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      for (let i = 1; i < a.cues.length; i++) expect(a.cues[i].t).toBeGreaterThanOrEqual(a.cues[i - 1].t);
      expect(a.cues.at(-1).t).toBeLessThanOrEqual(a.duration);
      const hps = byType(a, 'hp');
      if (hps.length) expect(hps.at(-1)).toMatchObject({ player: r.state.player.hp, enemy: r.state.enemy.hp });
      if (r.state.phase === 'plan') expect(byType(a, 'phase').at(-1).phase).toBe('plan');
      else expect(byType(a, 'result')[0].result).toBe(r.state.phase);
      for (const f of a.freezes) expect(frozenAt(a, f.t + f.d / 2)).toBe(true);
      st = r.state;
      turns++;
    }
    expect(st.phase).not.toBe('plan');
  });

  it('actors stand still through hit-stop: frozen time is counted once, even when freezes overlap', () => {
    const script = { freezes: [{ t: 1, d: 0.2 }, { t: 1.1, d: 0.2 }, { t: 2, d: 0.1 }] };
    expect(frozenBefore(script, 0.5)).toBe(0);
    expect(frozenBefore(script, 1.1)).toBeCloseTo(0.1);
    expect(frozenBefore(script, 1.5)).toBeCloseTo(0.3); // 1.0–1.3 merged
    expect(frozenBefore(script, 3)).toBeCloseTo(0.4);
    // over a real parry turn: the actor clock never runs backwards and stops inside every freeze
    const s = compileTurn([volley(), shotEvent({ kind: 'parry', enemyDamage: 4 })]);
    let prev = -1;
    for (let t = 0; t <= s.duration; t += 0.01) {
      const at = t - frozenBefore(s, t);
      expect(at).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = at;
    }
    const f = s.freezes[0];
    const a0 = f.t - frozenBefore(s, f.t), a1 = f.t + f.d * 0.9 - frozenBefore(s, f.t + f.d * 0.9);
    expect(a1).toBeCloseTo(a0);
  });

  it('a hit lands as hard as the damage it does: a graze is lighter than a heavy arrow (red is never light)', () => {
    expect(hitWeight(6)).toBe(0);
    expect(hitWeight(15)).toBeGreaterThan(hitWeight(9));
    expect(hitWeight(10, true)).toBeGreaterThanOrEqual(0.6);
    const turn = (dmg, red = false) => compileTurn([volley(), shotEvent({ kind: 'hit', covered: false, red, playerDamage: dmg })]);
    const graze = turn(6), heavy = turn(22), red = turn(10, true);
    expect(heavy.freezes[0].d).toBeGreaterThan(graze.freezes[0].d);
    expect(red.freezes[0].d).toBeGreaterThanOrEqual(0.09);
    expect(byType(heavy, 'shake')[0].amp).toBeGreaterThan(byType(graze, 'shake')[0].amp);
    expect(Math.abs(byType(heavy, 'knock')[0].dx)).toBeGreaterThan(Math.abs(byType(graze, 'knock')[0].dx));
    expect(byType(heavy, 'whiteout')[0].alpha).toBeGreaterThan(byType(graze, 'whiteout')[0].alpha);
    expect(byType(graze, 'fx').some((c) => c.fx === 'heroHitBig')).toBe(false);
    expect(byType(heavy, 'fx').some((c) => c.fx === 'heroHitBig')).toBe(true);
    expect(counterWeight(16)).toBeGreaterThan(counterWeight(4));
  });

  it('a clean guard pays off: block pose, boots skid, steel glint, camera give; a red guard is heavier', () => {
    const plain = compileTurn([volley(), shotEvent({ kind: 'guard' })]);
    const red = compileTurn([volley(), shotEvent({ kind: 'guard', red: true })]);
    const contact = byType(plain, 'contact')[0].t;
    expect(plain.cues.some((c) => c.t === contact && c.pose === 'hero-ward-4')).toBe(true);
    expect(byType(plain, 'fx').some((c) => c.fx === 'guardSkid' && c.at === 'heroFeet')).toBe(true);
    expect(byType(plain, 'zoom')).toHaveLength(1);
    expect(byType(plain, 'flash')[0].color).toBe(0xcdeef4);
    expect(red.freezes[0].d).toBeGreaterThan(plain.freezes[0].d);
    expect(Math.abs(byType(red, 'knock')[0].dx)).toBeGreaterThan(Math.abs(byType(plain, 'knock')[0].dx));
    expect(byType(red, 'fx').some((c) => c.fx === 'guardHeavy')).toBe(true);
    expect(byType(red, 'label').some((c) => c.text === '강공격 막기!')).toBe(true);
  });

  it('repeated plain results play faster and stack their label; big beats keep full length', () => {
    const shots = (n, over = {}) => Array.from({ length: n }, (_, i) => shotEvent({ index: i, kind: 'guard', ...over }));
    const nocks = (s) => s.cues.filter((c) => c.pose === 'archer-nock').map((c) => c.t);
    const gaps = (ts) => ts.slice(1).map((t, i) => t - ts[i]);
    const guards = compileTurn([volley(), ...shots(3)]);
    const g = gaps(nocks(guards));
    expect(g[1]).toBeLessThan(g[0]);
    expect(byType(guards, 'label').map((c) => c.text)).toEqual(['막기', '막기 ×2', '막기 ×3']);
    // a run of red guards is never compressed
    const reds = compileTurn([volley(), ...shots(3, { red: true })]);
    const r = gaps(nocks(reds));
    expect(r[1]).toBeCloseTo(r[0], 3);
    // a parry between two guards restarts the run
    const mixed = compileTurn([volley(), shotEvent({ kind: 'guard' }), shotEvent({ index: 1, kind: 'parry', enemyDamage: 4 }), shotEvent({ index: 2, kind: 'guard' })]);
    expect(byType(mixed, 'label').filter((c) => c.text.startsWith('막기')).map((c) => c.text)).toEqual(['막기', '막기']);
  });

  it('reduced motion softens shakes', () => {
    const s = withPrecise(createBattle(2));
    const { events } = commitTurn(s, { ...emptyPlan(), covers: [{ source: PRECISE_SOURCE, zone: 4 }] });
    const full = byType(compileTurn(events), 'shake').map((c) => c.amp);
    const soft = byType(compileTurn(events, { reducedMotion: true }), 'shake').map((c) => c.amp);
    soft.forEach((a, i) => expect(a).toBeLessThan(full[i]));
  });

  it('lands partial piercing damage on the guard frame with its own result label', () => {
    const impact = shotEvent({ kind: 'hit', red: true, pierceGuard: true, playerDamage: 5, playerHp: 95 });
    const script = compileTurn([volley(), impact]);
    const [contact] = byType(script, 'contact');
    expect(byType(script, 'pose')).toContainEqual(expect.objectContaining({ t: contact.t, pose: 'hero-ward-4' }));
    expect(byType(script, 'fx')).toContainEqual(expect.objectContaining({ t: contact.t, at: 'blade', fx: 'guardHeavy' }));
    expect(byType(script, 'number')).toContainEqual(expect.objectContaining({ t: contact.t, value: 5, tone: 'hurt' }));
    expect(byType(script, 'hp').at(-1)).toMatchObject({ player: 95 });
  });
});
