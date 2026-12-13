import { MASTERY_FX } from '../../src/melee/stage/mastery-fx.js';
import { describe, expect, it } from 'vitest';
import { createFrame, createFx, hex } from '../../src/vendor/pixelfx/core/index.js';
import { unbreakableBraceImpact, unbreakableBracePreparation } from '../../src/melee/stage/unbreakable-brace-fx.js';
import { ossuarySealImpact, ossuarySealPreparation } from '../../src/melee/stage/ossuary-seal-fx.js';
import { tornVeilImpact, tornVeilPreparation } from '../../src/melee/stage/torn-veil-fx.js';
import { daggerEdge, forgeContact, shadowSkid, shieldFooting, shieldGuard } from '../../src/melee/stage/technique-fx.js';
import { erasedDistanceImpact, erasedDistancePreparation } from '../../src/melee/stage/erased-distance-fx.js';
import { spinningEdgeImpact, spinningEdgePreparation } from '../../src/melee/stage/spinning-edge-fx.js';
import { pitchBlackPierceImpact, pitchBlackPiercePreparation } from '../../src/melee/stage/pitch-black-pierce-fx.js';
import { ashBraceOrbitImpact, ashBraceOrbitPreparation } from '../../src/melee/stage/ash-brace-orbit-fx.js';
import { ironGateImpact, ironGatePreparation } from '../../src/melee/stage/iron-gate-fx.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { twinScars, twinScarsLead, twinScarsWindup } from '../../src/melee/stage/twin-scars-fx.js';
import { thornfieldSweepImpact, thornfieldSweepPreparation } from '../../src/melee/stage/thornfield-sweep-fx.js';
import { redWedgeImpact, redWedgePreparation } from '../../src/melee/stage/red-wedge-fx.js';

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

it('leaves a low smoke trail behind the passing foot and fades into a few embers', () => {
  const origin = { x: 202, y: 186 };
  const draw = (effect, time) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(time);
    fx.draw(frame);
    return frame;
  };
  const bright = hex('#8fa99e') >>> 0;
  const lead = draw(erasedDistancePreparation, .01);
  const peak = draw(erasedDistanceImpact, .01);
  const tail = draw(erasedDistanceImpact, .13);
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(bright);
  expect(peak.color.filter(Boolean).length).toBeGreaterThan(lead.color.filter(Boolean).length * 4);
  expect(tail.color.filter(Boolean).length).toBeLessThan(lead.color.filter(Boolean).length);
  expect(lead.color.includes(bright) || tail.color.includes(bright)).toBe(false);
  expect(peak.color.some((color, i) => color && i % peak.w < origin.x - 44)).toBe(true);
});

it('carries the hook sweep behind the contact point and clears it on recovery', () => {
  const origin = { x: 260, y: 222 };
  const draw = (effect, time) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(time);
    fx.draw(frame);
    return frame;
  };
  const count = (frame) => frame.color.filter(Boolean).length;
  const bright = hex('#f2ecd3') >>> 0;
  const lead = draw(spinningEdgePreparation, .01);
  const peak = draw(spinningEdgeImpact, .02);
  const recovery = draw(spinningEdgeImpact, .14);
  expect(count(lead)).toBeGreaterThan(0);
  expect(count(recovery)).toBeLessThan(count(lead));
  expect(count(peak)).toBeGreaterThan(count(lead) * 2);
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(bright);
  expect(lead.color.includes(bright) || recovery.color.includes(bright)).toBe(false);
});

it('focuses the thrust flash at the sword tip before the steel trace fades', () => {
  const origin = { x: 264, y: 175 };
  const draw = (effect, time) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(time);
    fx.draw(frame);
    return frame;
  };
  const bright = hex('#f7efdc') >>> 0;
  const lead = draw(pitchBlackPiercePreparation, .01);
  const peak = draw(pitchBlackPierceImpact, .01);
  const tail = draw(pitchBlackPierceImpact, .12);
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(bright);
  expect(peak.color.filter(Boolean).length).toBeGreaterThan(lead.color.filter(Boolean).length * 4);
  expect(tail.color.filter(Boolean).length).toBeLessThan(lead.color.filter(Boolean).length);
  expect(lead.color.includes(bright) || tail.color.includes(bright)).toBe(false);
});

it('builds two ash arcs around the haft and leaves the brightest point on its contact', () => {
  const origin = { x: 201, y: 196 };
  const draw = (effect, time) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(time);
    fx.draw(frame);
    return frame;
  };
  const bright = hex('#f6e6bd') >>> 0;
  const lead = draw(ashBraceOrbitPreparation, .01);
  const peak = draw(ashBraceOrbitImpact, .01);
  const tail = draw(ashBraceOrbitImpact, .13);
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(bright);
  expect(peak.color.filter(Boolean).length).toBeGreaterThan(lead.color.filter(Boolean).length * 4);
  expect(tail.color.filter(Boolean).length).toBeLessThan(lead.color.filter(Boolean).length);
  expect(lead.color.includes(bright) || tail.color.includes(bright)).toBe(false);
});

it('charges, hits the shield contact, then dissipates farther ahead', () => {
  const origin = { x: 196, y: 196 };
  const draw = (effect, time) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(time);
    fx.draw(frame);
    return frame;
  };
  const warmup = draw(ironGatePreparation, .01);
  const peak = draw(ironGateImpact, .01);
  const tail = draw(ironGateImpact, .137);
  const hot = hex('#fff4df') >>> 0;
  expect(warmup.color.some((color) => color !== 0)).toBe(true);
  expect(warmup.color.includes(hot)).toBe(false);
  expect(peak.color[origin.y * peak.w + origin.x + 3]).toBe(hot);
  expect(tail.color.some((color) => color !== 0)).toBe(true);
  expect(tail.color[origin.y * tail.w + origin.x + 3]).toBe(0);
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
  const windup = play.cues.find(({ fx }) => fx === 'twinScarsLead');
  const strike = play.cues.find(({ type, pose }) => type === 'pose' && pose === cue.pose);
  expect(cue).toMatchObject({ type: 'fx', at: 'technique', t: strike.t });
  expect(strike.t - windup.t).toBeCloseTo(twinScarsLead, 3);
  expect(doctrineContacts[cue.pose]).toEqual([144, 83]);
  const reduced = compileTurn(events, { masteryMotion, reducedMotion: true });
  expect(reduced.cues).toContainEqual(expect.objectContaining({ type: 'fx', fx: 'crossRiposte', t: strike.t }));
  for (const type of ['hp', 'dash', 'phase']) {
    expect(reduced.cues.filter((cue) => cue.type === type)).toEqual(play.cues.filter((cue) => cue.type === type));
  }
  const rip = compileTurn([events[0], { ...events[1], mastery: { name: '찢어진 장막', mode: 'rip' } }, events[3]], { masteryMotion });
  expect(rip.cues.some(({ fx }) => fx === 'twinScars')).toBe(false);
  expect(rip.cues.some(({ fx }) => fx === 'tornVeil')).toBe(true);
});

it('draws the largest opaque cluster at the weapon tip and shrinks it into hard pixels', () => {
  const origin = { x: 200, y: 100 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const fx = createFx(effect, origin);
    fx.update(age);
    fx.draw(frame);
    return frame;
  };
  const onset = draw(twinScarsWindup, 0.015), peak = draw(twinScars, 0.01), residue = draw(twinScars, 0.14);
  const lit = ({ light }) => light.filter(Boolean).length;
  expect(lit(peak)).toBeGreaterThan(lit(onset));
  expect(lit(peak)).toBeGreaterThan(lit(residue));
  const count = ({ color }) => color.filter(Boolean).length;
  expect(count(peak)).toBeGreaterThan(count(onset) * 4);
  expect(count(residue)).toBeLessThan(count(onset));
  expect(peak.color[origin.y * peak.w + origin.x]).toBe(hex('#ffe7ef') >>> 0);
});

it('cuts downward into the glaive contact and leaves smaller, low fragments', () => {
  const origin = { x: 259, y: 222 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, origin);
    instance.update(age);
    instance.draw(frame);
    return frame;
  };
  const lead = draw(thornfieldSweepPreparation, .02);
  const peak = draw(thornfieldSweepImpact, .02);
  const tail = draw(thornfieldSweepImpact, .13);
  const count = ({ color }) => color.reduce((sum, value) => sum + Number(!!value), 0);
  expect(peak.color[origin.y * peak.w + origin.x]).toBeTruthy();
  expect(count(peak)).toBeGreaterThan(count(lead));
  expect(count(lead)).toBeGreaterThan(count(tail));
  expect(count(tail)).toBeGreaterThan(0);
  expect(count(draw(thornfieldSweepImpact, .15))).toBe(0);
  expect(peak.color.some((color, index) => color && Math.floor(index / peak.w) > origin.y + 7)).toBe(true);
});

it('splits the red wedge at the saber contact and leaves a short ground residue', () => {
  const origin = { x: 225, y: 232 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, origin);
    instance.update(age);
    instance.draw(frame);
    return frame;
  };
  const lead = draw(redWedgePreparation, .02);
  const peak = draw(redWedgeImpact, .02);
  const tail = draw(redWedgeImpact, .13);
  const count = ({ color }) => color.reduce((sum, value) => sum + Number(!!value), 0);
  expect(peak.color[origin.y * peak.w + origin.x]).toBeTruthy();
  expect(count(peak)).toBeGreaterThan(count(lead));
  expect(count(lead)).toBeGreaterThan(count(tail));
  expect(count(tail)).toBeGreaterThan(0);
  expect(count(draw(redWedgeImpact, .15))).toBe(0);
  expect(peak.color.some((color, index) => color && index % peak.w > origin.x + 4
    && Math.floor(index / peak.w) > origin.y)).toBe(true);
});

it('splits the haft impact horizontally and lets the ash settle below it', () => {
  const origin = { x: 201, y: 196 };
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, origin);
    instance.update(age);
    instance.draw(frame);
    return Array.from(frame.color.entries()).filter(([, color]) => color);
  };
  const lead = draw(unbreakableBracePreparation, .02);
  const peak = draw(unbreakableBraceImpact, .02);
  const tail = draw(unbreakableBraceImpact, .13);
  const hot = hex('#fff4d7') >>> 0;
  expect(peak).toContainEqual([origin.y * 480 + origin.x, hot]);
  expect(lead.some(([, color]) => color === hot)).toBe(false);
  expect(peak.length).toBeGreaterThan(lead.length);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(lead.length);
  expect(tail.every(([index]) => Math.floor(index / 480) > origin.y)).toBe(true);
  expect(draw(unbreakableBraceImpact, .15)).toHaveLength(0);
});

it('locks the light along the shield face and clears before its pose changes', () => {
  const x = 185, y = 205;
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, { x, y });
    instance.update(age);
    instance.draw(frame);
    return Array.from(frame.color.entries()).filter(([, color]) => color);
  };
  const lead = draw(ossuarySealPreparation, .02);
  const peak = draw(ossuarySealImpact, .02);
  const tail = draw(ossuarySealImpact, .105);
  const hot = hex('#fff3d8') >>> 0;
  expect(peak).toContainEqual([y * 480 + x, hot]);
  expect(lead.some(([, color]) => color === hot)).toBe(false);
  expect(peak.every(([index]) => Math.abs(index % 480 - x) <= 12)).toBe(true); // + the 1 px contact rim
  expect(peak.length).toBeGreaterThan(lead.length);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(lead.length);
  expect(draw(ossuarySealImpact, .12)).toHaveLength(0);
});

it('cuts a narrow diagonal at the dagger contact and leaves small violet fragments', () => {
  const x = 245, y = 157;
  const draw = (effect, age) => {
    const frame = createFrame(480, 270);
    const instance = createFx(effect, { x, y });
    instance.update(age);
    instance.draw(frame);
    return Array.from(frame.color.entries()).filter(([, color]) => color);
  };
  const lead = draw(tornVeilPreparation, .02);
  const peak = draw(tornVeilImpact, .02);
  const tail = draw(tornVeilImpact, .105);
  const hot = hex('#fff0df') >>> 0;
  expect(peak).toContainEqual([y * 480 + x, hot]);
  expect(lead.some(([, color]) => color === hot)).toBe(false);
  expect(peak.every(([index]) => Math.abs(index % 480 - x) <= 15)).toBe(true);
  expect(peak.length).toBeGreaterThan(lead.length);
  expect(tail.length).toBeGreaterThan(0);
  expect(tail.length).toBeLessThan(lead.length);
  expect(draw(tornVeilImpact, .12)).toHaveLength(0);
});

it('gives every authored mastery hit light: brightest on the hero frame, fading by the tail', () => {
  for (const [key, { impact, preparation }] of Object.entries(MASTERY_FX)) {
    const draw = (effect, age) => {
      const frame = createFrame(480, 270);
      const instance = createFx(effect, { x: 240, y: 135 });
      instance.update(age);
      instance.draw(frame);
      return frame;
    };
    const lit = ({ light }) => light.reduce((sum, v) => sum + ((v >>> 24) & 0xff ? 1 : (v & 0xffffff ? 1 : 0)), 0);
    const solid = ({ color }) => color.filter(Boolean).length;
    const hero = draw(impact, 0.012), peak = draw(impact, 0.045), lead = draw(preparation, 0.005);
    expect(lit(hero), key).toBeGreaterThan(lit(lead));
    expect(lit(hero), key).toBeGreaterThanOrEqual(lit(draw(impact, impact.meta.duration * 0.85)));
    expect(solid(peak), key).toBeGreaterThan(0);
  }
});

describe('complete 20/20 authored mastery VFX coverage', () => {
  it.each([
    ['shieldHold-tempo', '#ffffff'],
    ['shieldRush-tempo', '#fff7e4'],
    ['scarfBreak-tempo', '#fff4e4'],
    ['ironPoint-crush', '#fbf5e6'],
    ['emberHew-rip', '#fff4d0'],
    ['emberHew-crush', '#fff5d6'],
    ['shadowStep-guard', '#f2ebd4'],
    ['hookBind-guard', '#f6f0d8'],
    ['hookBind-retreat', '#fbf4dc'],
  ])('renders %s with lead -> hot contact peak -> decaying tail', (key, hotHex) => {
    const entry = MASTERY_FX[key];
    expect(entry).toBeDefined();
    const origin = { x: 240, y: 150 };
    const draw = (effect, time) => {
      const frame = createFrame(480, 270);
      const fx = createFx(effect, origin);
      fx.update(time);
      fx.draw(frame);
      return frame;
    };
    const count = (frame) => frame.color.filter(Boolean).length;
    const bright = hex(hotHex) >>> 0;
    const lead = draw(entry.preparation, 0.01);
    const peak = draw(entry.impact, 0.01);
    // The tail is sampled late in each effect's own life: shield effects end sooner (white gap: 126 ms).
    const tail = draw(entry.impact, entry.impact.meta.duration * 0.85);
    expect(peak.color[origin.y * peak.w + origin.x]).toBe(bright);
    expect(count(peak)).toBeGreaterThan(count(lead) * 3);
    expect(count(tail)).toBeGreaterThan(0);
    expect(count(tail)).toBeLessThan(count(lead));
    expect(lead.color.includes(bright) || tail.color.includes(bright)).toBe(false);
  });

  it('registers authored VFX for all 20 mastery variants', () => {
    expect(Object.keys(MASTERY_FX)).toHaveLength(20);
  });
});
