import { describe, expect, it } from 'vitest';
import { createFrame, createFx, hex } from '../../src/vendor/pixelfx/core/index.js';
import { daggerEdge, forgeContact, shadowSkid, shieldFooting, shieldGuard } from '../../src/melee/stage/technique-fx.js';

import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { twinScars, twinScarsLead, twinScarsWindup } from '../../src/melee/stage/twin-scars-fx.js';

describe('technique effects follow world anchors', () => {
  it.each([
    ['shield face', shieldGuard, { x: 166, y: 136, drive: true }],
    ['planted boots', shieldFooting, { x: 160, y: 222 }],
    ['enemy body', daggerEdge, { x: 346, y: 146, direction: 1, strong: true }],
    ['shadow at the feet', shadowSkid, { x: 194, y: 221 }],
  ])('renders next to the %s at playfield scale', (_label, effect, args) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, args);
    fx.update(0.12);
    fx.draw(frame);
    const pixels = [];
    for (const [i, color] of frame.color.entries()) {
      if (color) pixels.push([i % frame.w, Math.floor(i / frame.w)]);
    }
    expect(pixels.length).toBeGreaterThan(15);
    expect(pixels.every(([x, y]) => Math.abs(x - args.x) < 68 && Math.abs(y - args.y) < 32)).toBe(true);
  });
});

it('separates a low axe fracture from a raking strike at the same weapon contact', () => {
  const origin = { x: 240, y: 187 };
  const read = (mode) => {
    const frame = createFrame(480, 270);
    const fx = createFx(forgeContact, { ...origin, mode });
    fx.update(.092);
    fx.draw(frame);
    return Array.from(frame.color, (color, i) => color ? [i % frame.w, Math.floor(i / frame.w)] : null).filter(Boolean);
  };
  const crush = read('crush');
  const rip = read('rip');
  expect(crush.some(([x]) => x < origin.x - 10)).toBe(true);
  expect(crush.every(([, y]) => y >= origin.y - 2)).toBe(true);
  expect(rip.some(([, y]) => y <= origin.y - 17)).toBe(true);
  expect(rip.every(([x]) => x >= origin.x)).toBe(true);
});

it('peaks the authored scars on the contact cel and leaves the other branch and reduced motion alone', () => {
  const { masteryMotion, doctrineContacts } = FIGHTER_ART.ines;
  const events = [
    { type: 'volley', distance: 'close' },
    { type: 'followup', kind: 'crossRiposte', enemyDamage: 12, playerHp: 97, enemyHp: 68,
      mastery: { name: '쌍칼 잔흔', mode: 'retreat' } },
    { type: 'move', reason: 'mastery-retreat', to: 'mid' },
    { type: 'turn' },
  ];
  const play = compileTurn(events, { masteryMotion });
  const cue = play.cues.find(({ fx }) => fx === 'twinScars');
  const windup = play.cues.find(({ type }) => type === 'twinScarsLead');
  const strike = play.cues.find(({ type, pose }) => type === 'pose' && pose === cue.pose);
  expect(cue).toMatchObject({ type: 'fx', at: 'technique', t: strike.t });
  expect(strike.t - windup.t).toBeCloseTo(twinScarsLead, 3);
  expect(doctrineContacts[cue.pose]).toEqual([135, 81]);
  const reduced = compileTurn(events, { masteryMotion, reducedMotion: true });
  expect(reduced.cues).toContainEqual(expect.objectContaining({ type: 'fx', fx: 'crossRiposte', t: strike.t }));
  for (const type of ['hp', 'dash', 'phase']) {
    expect(reduced.cues.filter((cue) => cue.type === type)).toEqual(play.cues.filter((cue) => cue.type === type));
  }
  const rip = compileTurn([events[0], { ...events[1], mastery: { name: '찢어진 장막', mode: 'rip' } }, events[3]], { masteryMotion });
  expect(rip.cues.some(({ fx }) => fx === 'twinScars')).toBe(false);
  expect(rip.cues.some(({ fx }) => fx === 'crossRiposte')).toBe(true);
});

it('draws the largest opaque cluster at the weapon tip and shrinks it into hard pixels', () => {
  const origin = { x: 200, y: 100 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(age);
    fx.draw(frame);
    expect(frame.light.some(Boolean)).toBe(false);
    return frame;
  };
  const onset = draw(twinScarsWindup, 0.015), peak = draw(twinScars, 0.01), residue = draw(twinScars, 0.14);
  const count = ({ color }) => color.filter(Boolean).length;
  expect(count(peak)).toBeGreaterThan(count(onset) * 4);
  expect(count(residue)).toBeLessThan(count(onset));
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(hex('#ffe7ef') >>> 0);
});
