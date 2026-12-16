import { expect, it } from 'vitest';
import { manifestArt } from '../../src/melee/art/encounter-assets.js';
import { Actor } from '../../src/melee/stage/stage.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { beginRecoilReturn, sampleRecoilReturn } from '../../src/melee/stage/recoil-return.js';
import boss from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';
import shield from '../../assets/melee/ash-shield-burst/manifest.json';

function enemy(manifest) {
  const art = manifestArt(manifest, '');
  const clock = new ClipClock(art);
  const actor = {
    art, clock, alive: true,
    show(key) { if (key) this.key = key; },
    pose(name, t, opts) {
      this.returnStep = beginRecoilReturn(this, name, t, opts);
      this.show(clock.set(name, t, opts));
    },
    draw(t) {
      if (!sampleRecoilReturn(this, t)) this.show(clock.tick(t));
      expect(this.key).toBe(clock.cur.row + ':' + clock.cur.i);
      return this.key;
    },
  };
  actor.pose('hurt', 0);
  expect(actor.draw(.27)).toBe('hurt:1');
  return actor;
}

it('stands ASH-B01 back up on its own planted drawings instead of jumping by 60 pixels', () => {
  const a = enemy(boss);
  a.pose('idle', .3);
  const samples = [0, .05, .11, .16, .22].map(t => a.draw(.3 + t));
  expect(samples).toEqual(['hurt:0', 'transition:2', 'transition:1', 'transition:0', 'idle:0']);
  const boxes = samples.map(key => {
    const [row, i] = key.split(':');
    return a.art.boundsAt(row, Number(i));
  });
  expect(boxes.every(b => b[3] === 144)).toBe(true);
  expect(boxes.map(b => b[1])).toEqual([64, 62, 31, 17, 13]);
  expect(a.clock.t0).toBe(.3);
});

it('allows hit-stop and rebasing without changing the idle phase or shield anchor', () => {
  const a = enemy(shield);
  a.pose('idle', .3);
  expect(a.draw(.315)).toBe('hurt:0');
  expect(a.draw(.315)).toBe('hurt:0');
  a.clock.rebase(-.3);
  expect(a.draw(.06)).toBe('recover:1');
  expect(a.draw(.12)).toBe('idle:0');
  expect(a.draw(.24)).toBe('idle:1');
  expect(a.returnStep).toBeNull();
});

it('keeps the lowered second-phase stance and never plays a phase change', () => {
  const a = enemy(boss);
  a.pose('phase2Idle', .3);
  expect(a.draw(.31)).toBe('hurt:0');
  expect(a.draw(.36)).toBe('recover2:1');
  expect(a.draw(.42)).toBe('phase2Idle:0');
});

it.each(['tell', 'defeat', 'hurt'])('yields immediately to %s', name => {
  const a = enemy(boss);
  a.pose('idle', .3);
  a.draw(.32);
  a.pose(name, .33);
  expect(a.draw(.34)).toBe(name + ':0');
  expect(a.returnStep).toBeNull();
});

it('bypasses reduced motion and releases the cel immediately when skipping', () => {
  const a = enemy(boss);
  a.alive = false;
  a.pose('idle', .3);
  expect(a.draw(.31)).toBe('idle:0');
  const b = enemy(boss);
  b.pose('idle', .3);
  b.draw(.35);
  b.show(b.clock.settle(.35));
  expect(b.draw(.35)).toMatch(/^idle:/);
  expect(b.returnStep).toBeNull();
});

it('keeps the rise when the end of the turn repeats idle 89 ms after the hit reset', () => {
  const bossActor = enemy(boss);
  Actor.prototype.setPose.call(bossActor, 'idle', .401);
  expect(bossActor.draw(.476)).toBe('transition:2');
  Actor.prototype.setPose.call(bossActor, 'idle', .490);
  expect(bossActor.draw(.493)).toBe('transition:2');
  expect(bossActor.draw(.522)).toBe('transition:1');
  expect(bossActor.draw(.581)).toBe('transition:0');
  expect(bossActor.draw(.671)).toMatch(/^idle:/);
});
