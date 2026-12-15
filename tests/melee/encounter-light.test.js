import { describe, expect, it, vi } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { enemyProfile, gradeEnemy } from '../../src/melee/stage/enemy-light.js';
import { framePeriod, strikePaint, MeleeStage } from '../../src/melee/stage/stage.js';
import { EncounterEffects, flightTarget } from '../../src/melee/stage/encounter-effects.js';
import { pathAt } from '../../src/melee/stage/projectile-art.js';
import { compileTurn, STATE_CUES } from '../../src/melee/stage/timeline.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { releaseTell, fallingEmbers } from '../../src/melee/stage/growth-fx.js';

const ids = 'BELL-B01 KILN-B01 KILN-E03 KILN-N01 TIDE-N04 GLASS-N04 NAIL-E01 KITE-B01 KITE-E01 KITE-E02 KITE-E03 KITE-N04 BELL-E01 ASH-N02 ASH-E01 ASH-E02 ROOT-N04 TIDE-E02 TIDE-N02 NAIL-N02 TIDE-B01'.split(' ');
const volley = { type: 'volley', turn: 1, distance: 'mid', shots: 1, defense: { cards: [], fighter: 'hero', links: [] } };

describe('encounter lights', () => {
  it.each(ids)('%s matches the authored sockets without duplicating floor carriers', async id => {
    expect(enemyProfile(id)).toBeDefined();
    const { encounter } = await loadEncounter(id, 'gate');
    for (const pattern of encounter.patterns) {
      const shots = pattern.releases.map((socket, index) => ({
        type: 'shot', index, kind: 'hit', playerHp: 92, playerDamage: 8, enemyDamage: 0, enemyHp: 60,
        visual: { pattern, socket, first: !index }, ground: !!pattern.ground, zone: pattern.zones[index] ?? pattern.zones[0],
      }));
      const events = [{ ...volley, shots: shots.length }, ...shots];
      const { cues } = compileTurn(events, { doctrineArt: true });
      const tells = cues.filter(c => c.type === 'releaseTell');
      expect(tells.map(c => c.socket)).toEqual(pattern.releases.map(s => s.point));
      expect(tells.every(c => !!c.ground === !!pattern.ground)).toBe(true);
      expect(tells.every(c => c.travel === (pattern.ground ? 'slide' : pattern.travel))).toBe(true);
      const launches = cues.filter(c => c.type === 'ordnance' && !c.back);
      launches.forEach((c, i) => {
        expect(tells[i].t + .17).toBeCloseTo(c.t, 3);
        if (!c.ground) expect(tells[i].kind).toBe(c.kind);
      });
      expect(compileTurn(events, { doctrineArt: true, reducedMotion: true }).cues.some(c => c.type === 'releaseTell')).toBe(false);
    }
    expect(STATE_CUES.has('releaseTell')).toBe(false);
  });

  it('does not charge the enemy twice on a returning flight', () => {
    const socket = { at: .1, point: [34, 65] };
    const pattern = { index: 4, tellSeconds: .45, tell: 'tell', release: 'release', recovery: 'recover',
      releaseSeconds: .58, recoverSeconds: .3, flightMs: 310, secondContactMs: 580,
      travel: 'return', releases: [socket] };
    const shots = [false, true].map((returning, index) => ({
      type: 'shot', index, kind: 'guard', playerHp: 80, playerDamage: 0, enemyDamage: 0, enemyHp: 64,
      zone: 4, visual: { pattern, socket, first: !index, returning },
    }));
    const { cues } = compileTurn([{ ...volley, shots: 2 }, ...shots], { doctrineArt: true });
    expect(cues.filter(c => c.type === 'ordnance')).toHaveLength(2);
    expect(cues.filter(c => c.type === 'releaseTell')).toHaveLength(1);
  });

  it('keeps cel boundaries and alpha intact; no correction on other enemies', () => {
    const pixels = new Uint8ClampedArray(8 * 4 * 4).fill(255);
    pixels[3] = 0;
    const init = pixels.slice();
    gradeEnemy(pixels, 8, 4, 4, enemyProfile('ROOT-B01'));
    expect(pixels).toEqual(init);
    gradeEnemy(pixels, 8, 4, 4, enemyProfile('KITE-B01'));
    expect(pixels[4 * 11]).toBeLessThan(255);
    expect(pixels[4 * 12]).toBe(255);
    expect(pixels.filter((_, i) => i % 4 === 3)).toEqual(init.filter((_, i) => i % 4 === 3));
  });

  it('keeps the leading ray on the first segment while the enemy recoils, without rotating the whole effect', () => {
    const spawn = vi.fn();
    const stage = { actorT: 0, fx: { spawn }, archer: { world: (x,y,t) => ({ x: x + t, y }) }, wardPoint: () => ({ x: 65, y: 110 }) };
    MeleeStage.prototype.runShow.call(stage, { type: 'releaseTell', socket: [240, 110], zone: 7, span: .17, travel: 'arc' }, 0, 0);
    const [,opts, { follow }] = spawn.mock.calls[0];
    expect(opts.angle).toBeUndefined();
    expect(opts.x).toBe(240);
    stage.actorT = 8;
    follow(opts);
    expect(opts.x).toBe(248);
    const p = pathAt(opts, stage.wardPoint(), .08, 'arc');
    expect(opts.bearing).toBeCloseTo(Math.atan2(p.y - 110, p.x - 248));
    expect(opts.bearing).toBeLessThan(0);
  });

  it('aims at the extended guard across the release point, and the body on a hit', () => {
    const spawn = vi.fn();
    const stage = { actorT: 0, fx: { spawn }, archer: { world: (x, y) => ({ x, y }) },
      hero: { world: (x, y) => ({ x, y }), art: { socketsStart: () => ({ 5: { x: 183, y: 125 } }) } },
      wardPoint: vi.fn(() => ({ x: 224, y: 125 })) };
    const cue = { type: 'releaseTell', socket: [191, 133], zone: 5, span: .17, travel: 'arc', kind: 'guard', contactPose: 'hero-ward-5' };
    MeleeStage.prototype.runShow.call(stage, cue, 0, 0);
    expect(stage.wardPoint).toHaveBeenCalledWith(5, 0, 'hero-ward-5');
    expect(Math.cos(spawn.mock.calls[0][1].bearing)).toBeGreaterThan(0);
    expect(flightTarget(stage, { ...cue, kind: 'hit' })(0).x).toBe(183);
  });

  it('clears a cancelled floor warning and marks a planned evade', () => {
    const shot = { ground: true, visual: { pattern: { zones: [6, 8] } } };
    const stage = { state: { phase: 'plan', intent: { shots: [{}, shot] } }, hero: { x: 120, y: 160 }, plan: { liveCount: 1 } };
    const ground = { clear: vi.fn(), rect: vi.fn(), fill: vi.fn() };
    const fx = { stage, ground, air: ground, behind: ground, arms: [] };
    EncounterEffects.prototype.draw.call(fx, 0);
    expect(ground.fill).not.toHaveBeenCalled();
    stage.plan = { liveCount: 2, evade: true };
    EncounterEffects.prototype.draw.call(fx, 0);
    expect(ground.fill).toHaveBeenCalledWith(expect.objectContaining({ color: 0xa2ffe7 }));
  });

  it.each(['hero', 'liv', 'karna', 'ines', 'sera'])('continues the outer rim on the first %s fall frame without striking the centre again', fighter => {
    const frame = createFrame(240, 180);
    const fx = createFx(fallingEmbers, { x: 95, y: 95, floor: 42, theta: 0, fighter });
    fx.draw(frame);
    expect(frame.color.filter(Boolean).length).toBeGreaterThan(24);
    for (let y = 90; y <= 100; y++)
      expect(frame.color.slice(y * 240 + 90, y * 240 + 101).some(Boolean)).toBe(false);
  });

  it('gives the ground, furnace and bell distinct signals and keeps finishing fragments coloured', () => {
    function sample(mod, options) {
      const frame = createFrame(240, 180);
      const fx = createFx(mod, { x: 95, y: 95, span: .17, bearing: Math.PI, floor: 58, theta: 0, ...options });
      fx.update(.08);
      fx.draw(frame);
      const pixels = frame.color.filter(Boolean);
      expect(pixels.length).toBeGreaterThan(20);
      return pixels;
    }
    const bell = sample(releaseTell, { bell: true });
    expect(sample(releaseTell, { ground: true })).not.toEqual(bell);
    expect(sample(releaseTell, { kiln: true, fire: true })).not.toEqual(bell);
    expect(sample(fallingEmbers, { fighter: 'liv', move: 'thornfieldSweep' }))
      .not.toEqual(sample(fallingEmbers, { fighter: 'hero', move: 'pitchBlackPierce' }));
  });
});

it('filters transient frame jitter, resets after a pause, and adds no latency to overdue sounds', () => {
  const period = framePeriod(.05, .06);
  expect(period).toBeCloseTo(.053);
  expect(strikePaint(framePeriod(period, .12), .0175)).toBeCloseTo(.021, 3);
  expect(framePeriod(period, .5)).toBeCloseTo(1/60);
  expect(strikePaint(period, 0)).toBe(0);
  expect(strikePaint(1/60, .04)).toBe(0);
  expect(strikePaint(period, period)).toBeLessThan(strikePaint(period, .025));
  expect(strikePaint(.08, .02)).toBeLessThanOrEqual(.021);
});
