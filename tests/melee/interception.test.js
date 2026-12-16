import { describe, expect, it, vi } from 'vitest';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { PIVOT } from '../../src/melee/art/assets.js';
import { EncounterEffects } from '../../src/melee/stage/encounter-effects.js';
import { Actor, MeleeStage } from '../../src/melee/stage/stage.js';
import { arrowPathAt, pathAt } from '../../src/melee/stage/projectile-art.js';
import { interceptShot } from '../../src/melee/stage/interception.js';

const source = { x: 348.525, y: 147.4 };
function arena(art, zone) {
  const move = art.liveDefense[zone];
  const hero = {
    art, pose: move.guard.open, k: 1.25, x: 118, y: 236,
    hold: { dx: 0, dy: 0 }, tweens: [],
    setPose(pose) { this.pose = pose; },
    world(x, y) { return { x: this.x + (x - PIVOT[0]) * this.k, y: this.y + (y - PIVOT[1]) * this.k }; },
  };
  const layer = { spawn: vi.fn((_fx, options, clock) => ({ options, ...clock })) };
  return Object.assign(Object.create(MeleeStage.prototype), {
    actorT: 0, realT: 0, heroArt: art, hero, archerPoint: () => source,
    archer: { world: () => source }, fx: layer, fxBack: layer, intercepts: new Map(), onCue: vi.fn(),
  });
}

for (const id of ['hero', 'liv']) describe(id + ' last-second defense', () => {
  const art = battleArt(FIGHTER_ART[id]);
  it('uses the exact body ray for the entire arrow flight, including a moving wrist and a late catch', () => {
    for (let zone = 0; zone < 9; zone++) {
      const stage = arena(art, zone);
      const { guard, contact } = art.liveDefense[zone];
      const profile = zone >= 6 ? 'drop' : zone === 4 ? 'sweep' : 'rush';
      const cue = { type: 'arrow', kind: 'guard', zone, shot: zone, dur: .42, profile, contactPose: contact };
      const target = stage.zonePoint(zone);
      stage.launchArrow(cue, 0);
      const { aim, stop, point, item } = stage.intercepts.get(zone);
      expect(aim).toEqual(target);
      expect(stop).toBeLessThan(1);
      expect(point.x).toBeGreaterThan(aim.x);
      expect(point).toEqual(arrowPathAt(source, aim, stop, profile));
      for (const t of [.1, .4, .75, .92, .98]) {
        if (t >= .75) stage.hero.pose = guard.load;
        stage.actorT = t * cue.dur;
        item.follow(item.options, stage.actorT + .016);
        const actual = arrowPathAt(source, target, t * stop, profile);
        expect(item.options.x).toBeCloseTo(actual.x, 5);
        expect(item.options.y).toBeCloseTo(actual.y, 5);
      }
      const a = stage.hero.world(...guard.a), b = stage.hero.world(...guard.b);
      const dx = b.x - a.x, dy = b.y - a.y;
      const v = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
      expect(Math.hypot(point.x - a.x - v * dx, point.y - a.y - v * dy), 'edge ' + zone).toBeLessThan(2.5);
      stage.hero.pose = contact;
      stage.runShow({ ...cue, type: 'contact', directArrow: true, deflect: true }, .42, .42);
      expect(item.until).toBe(0);
      expect(stage.lastBladeContact.point).toEqual(point);
      expect(stage.wardPoint(zone)).toEqual(point);
      expect(stage.fx.spawn.mock.lastCall[1]).toMatchObject(point);
    }
  });

  it('meets the original ray at long, middle and point-blank ranges with an actual receiving pose', () => {
    const lanes = [
      // Actor x, release socket, then 1-based targets for rush / sweep / drop.
      [118, 348.525, 147.4, '1234567', '24568', '13789'],
      [140, 264.8875, 145.7, '1245', '34569', '456789'],
      [158, 191.25, 144, '1234579', '1234579', ''],
      [158, 196.25, 141.5, '234578', '', ''],
    ];
    let steps = 0, changes = 0;
    for (const [hx, x, y, ...targets] of lanes) {
      for (const [i, zones] of targets.entries()) for (const digit of zones) {
        const zone = Number(digit) - 1, profile = ['rush', 'sweep', 'drop'][i];
        const stage = arena(art, zone);
        stage.hero.x = hx;
        stage.distance = hx === 158 ? 'close' : hx === 140 ? 'mid' : 'far';
        const entry = art.liveDefense[zone].guard.close;
        if (stage.distance === 'close' && entry?.open) stage.hero.pose = entry.open;
        stage.archerPoint = () => ({ x, y });
        const cue = { type: 'arrow', shot: 0, zone, kind: 'guard', dur: .22, profile,
          contactPose: art.liveDefense[zone].contact };
        const body = stage.zonePoint(zone);
        stage.launchArrow(cue, 0);
        const shot = stage.intercepts.get(0);
        expect(shot.aim).toEqual(body);
        expect(shot.point).toEqual(arrowPathAt({ x, y }, body, shot.stop, profile));
        stage.runCue({ type: 'pose', t: cue.dur, actor: 'hero', pose: cue.contactPose, catchShot: 0 }, false);
        stage.runShow({ ...cue, type: 'contact', directArrow: true, deflect: true }, cue.dur, cue.dur);
        expect(stage.hero.pose).toBe(shot.pose.contact);
        expect(stage.lastBladeContact.point).toEqual(shot.point);
        if (shot.shift < 0 && stage.distance === 'close') {
          expect(Actor.prototype.offset.call(stage.hero, cue.dur - .09).dx).toBeLessThan(shot.shift * .75);
        }
        const { dx } = Actor.prototype.offset.call(stage.hero, cue.dur);
        const { a, b } = shot.pose.guard;
        const start = stage.hero.world(...a), end = stage.hero.world(...b);
        const vx = end.x - start.x, vy = end.y - start.y;
        const px = shot.point.x - start.x - dx, py = shot.point.y - start.y;
        const f = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx ** 2 + vy ** 2)));
        expect(Math.hypot(px - f * vx, py - f * vy), [hx, digit, profile].join('/')).toBeLessThan(3);
        expect(Actor.prototype.offset.call(stage.hero, cue.dur + .16).dx).toBe(0);
        if (dx) steps++;
        if (shot.pose.contact !== cue.contactPose) changes++;
      }
    }
    expect(steps).toBeGreaterThan(0);
    expect(changes).toBeGreaterThan(0);
  });

  it('keeps the feet planted in reduced motion on a close shot', () => {
    const stage = arena(art, 0);
    stage.hero.x = 158;
    stage.reducedMotion = true;
    stage.archerPoint = () => ({ x: 191.25, y: 144 });
    stage.launchArrow({ type: 'arrow', kind: 'guard', zone: 0, shot: 0, dur: .22,
      profile: 'rush', contactPose: art.liveDefense[0].contact }, 0);
    expect(stage.intercepts.get(0).shift).toBe(0);
    expect(stage.hero.tweens).toEqual([]);
  });

  it('keeps concurrent projectiles on their own body arcs, then reflects from each intercepted point', () => {
    const stage = arena(art, 1);
    const effects = new EncounterEffects(stage);
    const ink = vi.spyOn(effects, 'ink').mockImplementation(() => {});
    const shot = zone => ({ type: 'ordnance', zone, shot: zone, dur: .4, kind: 'parry',
      contactPose: art.liveDefense[zone].contact, visual: {
        pattern: { travel: 'arc', flightMs: 400, choreography: 'shieldBurst' }, socket: { point: [0, 0] },
      } });
    effects.launch(shot(1), 0);
    effects.launch(shot(8), .1);
    const first = stage.intercepts.get(1), second = stage.intercepts.get(8);
    stage.hero.pose = shot(8).contactPose;
    effects.draw(.2);
    expect(ink.mock.calls[0][1]).toEqual(pathAt(source, first.aim, .5 * first.stop, 'arc'));
    expect(ink.mock.calls[1][1]).toEqual(pathAt(source, second.aim, .25 * second.stop, 'arc'));
    effects.contact(shot(1), .4);
    effects.contact(shot(8), .5);
    effects.launch({ ...shot(1), back: true }, .51);
    expect(effects.arms.at(-1).from).toEqual(first.point);
    expect(effects.lastImpact).toEqual(second.point);
  });

  it('leaves floor hazards, wounds, pierces and outbound shots on their own paths', () => {
    const stage = arena(art, 0);
    for (const data of [{ ground: true }, { back: true }, { kind: 'hit' }, { contactPose: undefined }]) {
      expect(interceptShot(stage, { zone: 0, contactPose: art.liveDefense[0].contact, kind: 'guard', ...data },
        source, 0, pathAt)).toBeUndefined();
    }
    expect(stage.intercepts.size).toBe(0);
  });
});
