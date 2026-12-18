import { describe, expect, it } from 'vitest';
import { CROW, DECAL_CAP, DECAL_TTL, MOTE_DEPTHS, STAGE_LIFE, addDecal, birdAt, decalColorFor, decalPixels, flock, keyTint, lifeFor, lookAhead, makeMotes, stepMotes } from '../../src/melee/stage/stage-life-model.js';
import { STAGE_IDS } from '../../src/melee/stage/parallax-model.js';

describe('stage life', () => {
  it('lights every stage with its own key, haze and motes', () => {
    expect(Object.keys(STAGE_LIFE).sort()).toEqual(Object.keys(STAGE_IDS).sort());
    expect(lifeFor('nowhere')).toBe(STAGE_LIFE.gate);
  });

  it('leans a colour toward the key light without crushing it', () => {
    expect(keyTint(0xffffff, 0xffffff, 0.5)).toBe(0xffffff);
    const warm = keyTint(0xffffff, 0xff6a4a, 0.15);
    expect(warm >> 16).toBe(255);
    expect(warm & 255).toBeGreaterThanOrEqual(Math.round(255 * 0.85 + 0x90 * 0.15) - 1);
    const gate = keyTint(0xffffff, STAGE_LIFE.gate.key, STAGE_LIFE.gate.keyMix);
    const ash = keyTint(0xffffff, STAGE_LIFE.ash.key, STAGE_LIFE.ash.keyMix);
    expect(gate).not.toBe(ash);
    expect(ash >> 16).toBeGreaterThan(gate >> 16);
    expect(warm & 255).toBeLessThan(255);
  });

  it('spreads motes in three depths, small and slow behind, big and fast in front, and wraps them', () => {
    expect(MOTE_DEPTHS.map((d) => d.size)).toEqual([1, 1, 2]);
    const layers = makeMotes('embers', 3);
    expect(makeMotes('embers', 3)).toEqual(layers);
    expect(layers.map((l) => l.length)).toEqual(MOTE_DEPTHS.map((d) => d.count));
    stepMotes(layers, 30, 1);
    for (const m of layers.flat()) { expect(m.x).toBeGreaterThanOrEqual(-4); expect(m.x).toBeLessThanOrEqual(484); expect(m.y).toBeGreaterThanOrEqual(-4); expect(m.y).toBeLessThanOrEqual(274); }
  });

  it('flies a flock across the whole sky and beats two wing frames', () => {
    expect(CROW.map((f) => f.length)).toEqual([3, 3]);
    const f = flock(5, 10);
    const [b] = f.birds;
    expect(birdAt(f, b, 10).x).toBeGreaterThan(480);
    expect(birdAt(f, b, f.until).x).toBeLessThan(0);
    expect(new Set(Array.from({ length: 6 }, (_, i) => birdAt(f, b, 10 + i / 12).frame))).toEqual(new Set([0, 1]));
  });

  it('marks the floor by how hard the blow was and keeps only the latest marks', () => {
    let d = [];
    for (let i = 0; i < DECAL_CAP + 5; i++) d = addDecal(d, { x: i, y: 230, amp: [2.4, 4, 11][i % 3], seed: i });
    expect(d).toHaveLength(DECAL_CAP);
    expect(d.at(-1).x).toBe(DECAL_CAP + 4);
    expect(new Set(d.map((m) => m.kind))).toEqual(new Set(['scuff', 'crack', 'scorch']));
    for (const m of d) for (const [, dy, w] of decalPixels(m)) { expect(Math.abs(dy)).toBeLessThanOrEqual(3); expect(w).toBeGreaterThan(0); }
  });

  it('leads a dash by a capped few px and settles back when still', () => {
    let lead = 0;
    for (let i = 0; i < 60; i++) lead = lookAhead(lead, 400, 1 / 60);
    expect(lead).toBeCloseTo(9, 0);
    for (let i = 0; i < 120; i++) lead = lookAhead(lead, 0, 1 / 60);
    expect(Math.abs(lead)).toBeLessThan(0.1);
  });

  it('assigns material-matched decal colors and 8-14s time decay TTLs', () => {
    expect(DECAL_TTL).toEqual({ scuff: 8, crack: 11, scorch: 14 });
    expect(decalColorFor('kiln')).not.toBe(decalColorFor('gate'));
    expect(decalColorFor('unknown')).toBe(decalColorFor('gate'));
    const stamped = addDecal([], { x: 100, y: 220, amp: 7, seed: 1, t: 2.5 });
    expect(stamped[0]).toMatchObject({ kind: 'scorch', t: 2.5, ttl: 14 });
  });
});
