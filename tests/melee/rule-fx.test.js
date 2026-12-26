import { expect, it } from 'vitest';
import { createFrame } from '../../src/vendor/pixelfx/core/index.js';
import { RULE_KINDS, drawRule } from '../../src/melee/stage/rule-fx.js';
import { RULES, rulePackets } from '../../src/melee/engine/rules/index.js';
import { dice } from '../../src/melee/engine/rules/kit.js';

const scene = more => ({ id: 'BELL-N01', fx: 'echo', tone: 'steady', t: .4, phase: 1, e: { x: 340, y: 220, w: 70, h: 80 }, hero: { x: 120, y: 222, h: 96 }, spots: [{ x: 124, y: 170 }], ...more });
const paint = more => { const b = createFrame(480, 270), f = createFrame(480, 270); drawRule(b, f, scene(more)); return [...b.color, ...b.light, ...f.color, ...f.light].reduce((h, v, i) => v ? (Math.imul(h, 31) + v + i) | 0 : h, 7); };

it('draws every kind of rule differently, and moves', () => {
  const seen = new Set();
  for (const fx of RULE_KINDS) for (const armor of [.5]) {
    const now = paint({ fx, armor, gauge: [2, 3] });
    expect(now, fx).not.toBe(7);
    expect(paint({ fx, armor, gauge: [2, 3], t: .9 }), fx).not.toBe(now);
    seen.add(now);
  }
  expect(seen.size).toBe(RULE_KINDS.length);
});

it('shows how far a rule has gone: each notch and the opening look different', () => {
  for (const fx of ['charge', 'heat', 'lamps', 'water', 'root', 'nail', 'glass', 'fuse']) {
    expect(new Set([0, 1, 2, 3].map(v => paint({ fx, gauge: [v, 3] }))).size, fx).toBeGreaterThanOrEqual(3);
  }
  for (const fx of ['door', 'shell', 'burrow']) expect(paint({ fx, armor: .5 }), fx).not.toBe(paint({ fx, armor: 1.5 }));
  expect(paint({ tone: 'open' })).not.toBe(paint({ tone: 'steady' }));
});

it('gives every enemy a picture for its rule', () => {
  for (const id of Object.keys(RULES)) {
    const plan = RULES[id].plan({ n: 1, d: 'far', phase: 1, m: {}, answer: null, dice: dice({ seed: 1, encounter: { id } }) });
    expect(RULE_KINDS, `${id} ${plan.fx}`).toContain(plan.fx);
    expect(rulePackets(id).length, id).toBeGreaterThan(3);
  }
});
