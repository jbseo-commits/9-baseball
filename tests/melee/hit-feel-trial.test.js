import { describe, expect, it } from 'vitest';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { BLOOM_BANDS, BLOOM_FALL, BLOOM_RISE, SHAKE_SMALL, bloomBand, bloomCurve, tierShake } from '../../src/melee/stage/hit-feel-model.js';

const shotEvent = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far') => ({ type: 'volley', turn: 1, distance, shots: 1, retreat: false });
const byType = (s, type) => s.cues.filter((c) => c.type === type);

describe('hit-feel trial model', () => {
  it('halves ordinary shakes and keeps the big beats at full amplitude', () => {
    expect(SHAKE_SMALL).toBe(0.5);
    expect(tierShake(6, false)).toBe(3);
    expect(tierShake(6, true)).toBe(6);
  });

  it('the bloom swells over the rise, peaks, then fades out over the fall', () => {
    expect(bloomCurve(0).level).toBe(0);
    expect(bloomCurve(BLOOM_RISE / 2).level).toBeGreaterThan(0.5); // ease-out: most of the swell comes early
    expect(bloomCurve(BLOOM_RISE).level).toBeCloseTo(1, 5);
    expect(bloomCurve(BLOOM_RISE + BLOOM_FALL).level).toBeCloseTo(0, 5);
    let prev = 1;
    for (let t = BLOOM_RISE; t <= BLOOM_RISE + BLOOM_FALL; t += 0.02) {
      const { level } = bloomCurve(t);
      expect(level).toBeLessThanOrEqual(prev + 1e-9);
      prev = level;
    }
    expect(bloomCurve(BLOOM_RISE + BLOOM_FALL).scale).toBeGreaterThan(bloomCurve(0.01).scale);
  });

  it('the bloom light steps down in flat rings, not a smooth blur', () => {
    const levels = new Set();
    let prev = Infinity;
    for (let d = 0; d < 1; d += 0.01) {
      const v = bloomBand(d);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
      levels.add(v);
    }
    expect(levels.size).toBe(BLOOM_BANDS);
    expect(bloomBand(1)).toBe(0);
    expect(bloomBand(1.2)).toBe(0);
  });
});

describe('hit-feel trial cues', () => {
  it('a precise parry marks its shake big and blooms at the blade when the hit-stop ends', () => {
    const s = compileTurn([volley('far'), shotEvent({ kind: 'parry', precise: true, enemyDamage: 4 })]);
    const contact = byType(s, 'contact')[0].t;
    const stop = s.freezes.find((f) => f.t === contact).d;
    expect(byType(s, 'shake').find((c) => c.t === contact).big).toBe(true);
    const [bloom] = byType(s, 'bloom');
    expect(bloom).toMatchObject({ at: 'blade', zone: 4, tone: 'precise' });
    expect(bloom.t).toBeCloseTo(contact + stop, 5);
  });

  it('an ordinary parry, guard or hit is not big and does not bloom', () => {
    for (const over of [{ kind: 'parry', enemyDamage: 4 }, { kind: 'guard' }, { kind: 'hit', covered: false, playerDamage: 12 }]) {
      const s = compileTurn([volley('far'), shotEvent(over)]);
      expect(byType(s, 'shake').some((c) => c.big)).toBe(false);
      expect(byType(s, 'bloom')).toHaveLength(0);
    }
  });

  it('a close 강반격 shakes big and blooms on the archer after its hit-stop', () => {
    const s = compileTurn([volley('close'), shotEvent({ kind: 'parry', heavy: true, enemyDamage: 18, enemyHp: 90 })]);
    const big = byType(s, 'shake').filter((c) => c.big);
    expect(big.length).toBeGreaterThan(0);
    const [bloom] = byType(s, 'bloom').filter((c) => c.tone === 'heavy');
    expect(bloom).toMatchObject({ at: 'archer', tone: 'heavy' });
    const strike = big.at(-1).t;
    const stop = s.freezes.find((f) => f.t === strike).d;
    expect(bloom.t).toBeCloseTo(strike + stop, 5);
  });

  it('the finisher keeps its full shake', () => {
    const s = compileTurn([volley('close'), shotEvent({ kind: 'parry', precise: true, finisher: true, enemyDamage: 40, enemyHp: 0 })]);
    expect(byType(s, 'shake').some((c) => c.big && c.amp === 11)).toBe(true);
  });

  it('marking leaves every shake amplitude as it was: the tiering lives in the stage behind the trial switch', () => {
    const s = compileTurn([volley('far'), shotEvent({ kind: 'parry', precise: true, enemyDamage: 4 })]);
    expect(byType(s, 'shake').find((c) => c.big).amp).toBe(5);
    const hit = compileTurn([volley('far'), shotEvent({ kind: 'hit', covered: false, playerDamage: 24 })]);
    expect(byType(hit, 'shake')[0].amp).toBe(9);
    expect('big' in byType(hit, 'shake')[0]).toBe(false);
  });
});
