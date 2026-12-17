import { expect, it } from 'vitest';
import { fieldBeat, fieldBounds, fieldPlan, planFocus } from '../../src/melee/stage/field-score.js';
import { FieldLight } from '../../src/melee/stage/field-light.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';

const plan = { valid: true, connect: 1, move: 'advance', moveChance: .52,
  shots: [{ guard: 1, parry: .35 }, { guard: 0, ground: true, evade: 1 }] };

it('lights the safe side only when every live threat is fully answered', () => {
  expect(fieldPlan(plan)).toEqual({ safe: true, links: 1, step: .52 });
  for (const shot of [{ guard: .6 }, { red: true, guard: 0, mitigated: true }, { ground: true, evade: 0 }]) {
    const risky = { ...plan, shots: [...plan.shots, shot] };
    expect(fieldPlan(risky).safe).toBe(false);
    expect(fieldPlan({ ...risky, liveCount: 2 }).safe).toBe(true);
    expect(fieldPlan({ ...risky, interrupt: true }).safe).toBe(true);
  }
  expect(fieldPlan({ ...plan, valid: false })).toEqual({ safe: false, links: 0, step: 0 });
  expect(fieldPlan({ ...plan, shots: [] }).safe).toBe(false);
});

it('separates a catch from the counter, resets broken chains and never lights a hit as a rescue', () => {
  const light = Object.create(FieldLight.prototype);
  light.chain = 0;
  const catchAt = { x: 180, y: 132 }, target = { x: 275, y: 100 };
  const parry = { type: 'contact', kind: 'parry' };
  light.cue(parry, catchAt);
  const first = light.beat.power;
  light.cue({ type: 'outline', kind: 'counter' }, target);
  expect(light.beat).toMatchObject({ ...target, kind: 'return', chain: 1 });
  light.cue({ type: 'bowFocus' }, target);
  light.cue(parry, catchAt);
  expect(light.beat.power).toBeGreaterThan(first);
  expect(light.beat).toMatchObject({ ...catchAt, kind: 'parry', chain: 2 });
  light.cue({ ...parry, kind: 'hit' }, null);
  expect(light.beat).toBeNull();
  expect(light.chain).toEqual(0);
  expect(fieldBeat({ ...parry, kind: 'guard' }, 2)).toMatchObject({ kind: 'guard', chain: 0 });
  expect(fieldBeat({ ...parry, pierceGuard: true })).toBeNull();
  expect(fieldBeat({ ...parry, ground: true })).toBeNull();
  expect(fieldBeat({ ...parry, precise: true }).power).toBeGreaterThan(first);
});

it('covers the visible sky and margins through a zoom and a moving camera', () => {
  expect(fieldBounds({ x: -85, y: -40, w: 650, h: 410 },
    { scale: { x: 1.25 }, position: { x: 40, y: -15 } })).toEqual({ x: -100, y: -20, w: 520, h: 328 });
});

it.each([0, 34, 58])('centres the close duel with %i clearance and respects the pocket command column', clearance => {
  const stage = Object.create(MeleeStage.prototype);
  stage.encounterAssets = true;
  stage.enemyArt = { idleHeight: 112, clearance };
  stage.planAspect = 915 / 412;
  const p = stage.positions('close');
  const { x, z } = stage.cameraTarget('plan', 'close');
  // When zooming out would expose the left edge, stop at the painted boundary.
  expect(x).toBeCloseTo(Math.max(240 / z, (p.hero + p.archer) / 2 + 9));
  expect(planFocus(p, 1.85, 12)).toBe(p.hero + 122);
  expect(planFocus(p, 1)).toBe(p.hero + 110);
  expect(planFocus({ hero: 118, archer: 392 }, 2.2)).toBe(245);
});

it('leaves room for the opening duel below the short forecast without moving either actor', () => {
  const stage = Object.create(MeleeStage.prototype);
  stage.planAspect = 667 / 320;
  const p = stage.positions('close');
  const { x, y, z } = stage.cameraTarget('plan', 'close');
  expect(x).toBe((p.hero + p.archer) / 2 + 9);
  expect(135 + (94 - y) * z).toBeGreaterThan(63);
  expect(135 + (236 - y) * z).toBeLessThan(238);
  expect(stage.positions('close')).toEqual(p);
});

it.each([4 / 3, 1.5, 1.6])('keeps both silhouettes inside the opening landscape at aspect %f', aspect => {
  const stage = Object.create(MeleeStage.prototype);
  stage.planAspect = aspect;
  const { x, z } = stage.cameraTarget('plan', 'far');
  const p = stage.positions('far');
  expect(x - 240 / z).toBeLessThan(p.hero - 61);
  expect(x + 240 / z).toBeGreaterThan(p.archer + 55);
  expect(stage.cameraTarget('plan', 'close').x).toBeLessThan(216);
});
