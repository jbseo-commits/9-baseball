import { describe, expect, it } from 'vitest';
import { Texture, TextureSource } from 'pixi.js';
import { CELL } from '../../src/melee/art/assets.js';
import { Actor } from '../../src/melee/stage/stage.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

// A landed blow has to read as weight: a hit-stop on contact and a body thrown back that stays back a beat.
const shotEvent = (over = {}) => ({
  type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0.35, precise: false, finisher: false,
  covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 120, ...over,
});
const volley = (distance = 'far') => ({ type: 'volley', turn: 1, distance, shots: 1, retreat: false });
const knocks = (s, actor) => s.cues.filter((c) => c.type === 'knock' && c.actor === actor);

describe('hit feel', () => {
  it('a light arrow hit still freezes for at least 60ms and throws the hero back with a held recoil', () => {
    const s = compileTurn([volley(), shotEvent({ kind: 'hit', playerDamage: 4 })]);
    expect(s.freezes[0].d).toBeGreaterThanOrEqual(0.06);
    const [knock] = knocks(s, 'hero');
    expect(knock.shape).toBe('recoil');
    expect(Math.abs(knock.dx)).toBeGreaterThanOrEqual(9);
  });

  it('every counter that lands on the archer freezes the scene and knocks the archer back at least 12px', () => {
    for (const distance of ['far', 'mid', 'close']) {
      const s = compileTurn([volley(distance), shotEvent({ kind: 'parry', enemyDamage: 6 })]);
      const contact = knocks(s, 'archer').find((c) => c.shape === 'recoil');
      expect(contact, distance).toBeTruthy();
      expect(contact.dx, distance).toBeGreaterThanOrEqual(12);
      expect(s.freezes.some((f) => Math.abs(f.t - contact.t) < 0.001 && f.d >= 0.05), distance).toBe(true);
    }
  });

  it('the shadow-step trade counter is no longer the one strike without a hit-stop', () => {
    const s = compileTurn([volley('close'), shotEvent({ kind: 'evade', shadow: true, enemyDamage: 6 })]);
    const contact = knocks(s, 'archer').find((c) => c.shape === 'recoil');
    expect(contact).toBeTruthy();
    expect(s.freezes.some((f) => Math.abs(f.t - contact.t) < 0.001 && f.d >= 0.06)).toBe(true);
  });

  it('a recoil snaps out, holds at full distance, and is home again by its end', () => {
    const texture = new Texture({ source: new TextureSource({ width: CELL, height: CELL }) });
    const art = { frames: [{ key: 'idle:0', x: 0, y: 0 }], clip: () => ({ row: 'idle', loop: true, total: 1 }), frameAt: () => ({ i: 0 }) };
    const actor = new Actor(art, texture, texture, 0xffffff);
    actor.tweens.push({ t0: 0, dur: 1, dx: -20, dy: 0, shape: 'recoil' });
    expect(actor.offset(0.2).dx).toBeCloseTo(-20);
    expect(actor.offset(0.4).dx).toBeCloseTo(-20);
    expect(Math.abs(actor.offset(0.999).dx)).toBeLessThan(0.5);
  });
});
