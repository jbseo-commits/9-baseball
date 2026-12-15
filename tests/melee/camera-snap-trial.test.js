import { describe, expect, it } from 'vitest';
import { STATE_CUES, compileTurn } from '../../src/melee/stage/timeline.js';
import {
  SNAP_FOCUS, SNAP_IN, SNAP_OUT, SNAP_ZOOM, snapCurve, snapDone, snapFocus, snapZoom,
} from '../../src/melee/stage/camera-snap-model.js';

const shotEvent = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far') => ({ type: 'volley', turn: 1, distance, shots: 1, retreat: false });
const byType = (s, type) => s.cues.filter((c) => c.type === type);

describe('camera snap trial model', () => {
  it('jumps in within about two frames, holds through the hit-stop, then lets go', () => {
    expect(SNAP_ZOOM).toBeGreaterThanOrEqual(1.25);
    expect(SNAP_IN).toBeLessThanOrEqual(2 / 60 + 1e-9);
    expect(snapCurve(0).s).toBe(0);
    expect(snapCurve(SNAP_IN / 2).s).toBeGreaterThan(0.5);
    expect(snapCurve(SNAP_IN).s).toBe(1);
    expect(snapCurve(0.12, 0.15).s).toBe(1); // still inside the hold
    expect(snapCurve(0.15 + SNAP_OUT / 2, 0.15).s).toBeCloseTo(0.5, 5);
    expect(snapCurve(0.15 + SNAP_OUT, 0.15).s).toBeCloseTo(0, 5);
    let prev = 1;
    for (let t = 0.15; t <= 0.15 + SNAP_OUT; t += 0.01) {
      const { s } = snapCurve(t, 0.15);
      expect(s).toBeLessThanOrEqual(prev + 1e-9);
      prev = s;
    }
    expect(snapDone(0.15 + SNAP_OUT - 0.01, 0.15)).toBe(false);
    expect(snapDone(0.15 + SNAP_OUT, 0.15)).toBe(true);
    expect(snapDone(SNAP_IN + SNAP_OUT, 0)).toBe(true); // no hold: in, then straight out
  });

  it('a second snap starts from the one on screen instead of dropping back', () => {
    expect(snapCurve(0, 0.1, 0.6).s).toBe(0.6);
    expect(snapCurve(0.01, 0.1, 0.6).s).toBeGreaterThan(0.6);
    expect(snapCurve(0, 0.1, 0.6).u).toBe(0);
    expect(snapCurve(SNAP_IN, 0.1, 0.6).u).toBe(1);
  });

  it('zooms by SNAP_ZOOM and leans the centre part way toward the contact', () => {
    expect(snapZoom(0)).toBe(1);
    expect(snapZoom(1)).toBeCloseTo(SNAP_ZOOM, 9);
    expect(snapFocus({ x: 240, y: 146 }, { x: 300, y: 126 }, 0)).toEqual({ x: 240, y: 146 });
    const f = snapFocus({ x: 240, y: 146 }, { x: 300, y: 126 }, 1);
    expect(f.x).toBeCloseTo(240 + 60 * SNAP_FOCUS, 9);
    expect(f.y).toBeCloseTo(146 - 20 * SNAP_FOCUS, 9);
  });
});

describe('camera snap trial cues', () => {
  it('a precise parry snaps at the blade on the contact frame and holds for its hit-stop', () => {
    const s = compileTurn([volley('far'), shotEvent({ kind: 'parry', precise: true, enemyDamage: 4 })]);
    const contact = byType(s, 'contact')[0].t;
    const stop = s.freezes.find((f) => f.t === contact).d;
    const [snap] = byType(s, 'snap');
    expect(snap).toMatchObject({ at: 'blade', zone: 4 });
    expect(snap.t).toBeCloseTo(contact, 5);
    expect(snap.hold).toBeCloseTo(stop, 5);
  });

  it('a close 강반격 snaps on the archer at its strike and holds for that hit-stop', () => {
    const s = compileTurn([volley('close'), shotEvent({ kind: 'parry', heavy: true, enemyDamage: 18, enemyHp: 90 })]);
    const snaps = byType(s, 'snap').filter((c) => c.at === 'archer');
    expect(snaps).toHaveLength(1);
    const strike = byType(s, 'shake').filter((c) => c.big).at(-1).t;
    expect(snaps[0].t).toBeCloseTo(strike, 5);
    expect(snaps[0].hold).toBeCloseTo(s.freezes.find((f) => f.t === strike).d, 5);
  });

  it('a range 강반격 snaps on the archer too', () => {
    const s = compileTurn([volley('far'), shotEvent({ kind: 'parry', heavy: true, enemyDamage: 18, enemyHp: 90 })]);
    expect(byType(s, 'snap').filter((c) => c.at === 'archer')).toHaveLength(1);
  });

  it('ordinary parries, plain counters, guards and hits never snap', () => {
    for (const [distance, over] of [
      ['far', { kind: 'parry', enemyDamage: 4 }],
      ['close', { kind: 'parry', enemyDamage: 6, enemyHp: 110 }],
      ['far', { kind: 'guard' }],
      ['far', { kind: 'hit', covered: false, playerDamage: 12 }],
    ]) {
      expect(byType(compileTurn([volley(distance), shotEvent(over)]), 'snap')).toHaveLength(0);
    }
  });

  it('snap cues are show-only: a skip never runs them, and the turn keeps its freezes', () => {
    expect(STATE_CUES.has('snap')).toBe(false);
    const s = compileTurn([volley('close'), shotEvent({ kind: 'parry', heavy: true, precise: true, enemyDamage: 18, enemyHp: 90 })]);
    const snaps = byType(s, 'snap');
    expect(snaps.length).toBeGreaterThan(0);
    for (const c of snaps) expect(s.freezes.find((f) => Math.abs(f.t - c.t) < 1e-9)?.d).toBeCloseTo(c.hold, 9);
  });
});
