import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Container } from 'pixi.js';
import { Actor, MeleeStage } from '../../src/melee/stage/stage.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { bladeRibbon } from '../../src/melee/stage/technique-fx.js';
import steps from '../../assets/melee/turns/steps.json';

const png = readFileSync('assets/melee/turns/steps.png');
const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
const pixel = (x, y) => raw.readUInt32BE(y * (480 * 4 + 1) + 1 + x * 4);

it.each(Object.keys(steps))('%s steps on paint with nine distinct sockets and its own palette', id => {
  const art = FIGHTER_ART[id];
  const palette = new Set();
  expect(steps[id]).toHaveLength(id === 'ines' ? 2 : 3);
  for (const [i, cell] of steps[id].entries()) {
    const [x, y] = cell.at, name = 'hero-plant-' + i;
    const { row, frames } = art.clip(name);
    expect(frames[0]).toMatchObject({ x, y, i });
    expect(art.frames.find(f => f.key === row + ':' + i).sheet).toBe('step');
    const body = art.socketsAt(row, i);
    expect(body).toHaveLength(9);
    expect(new Set(body.map(p => p.x + ':' + p.y)).size).toBe(9);
    expect(art.socketsFor(name)).toEqual(body);
    expect(body.map(p => [p.x, p.y])).toEqual(cell.sockets);
    const mark = art.posesByName[name];
    for (const [a, b] of [...cell.sockets, mark.sole, ...mark.edges]) {
      expect(pixel(x + a, y + b) & 255, [id, i, a, b].join('/')).toBe(255);
    }
    let area = 0;
    for (let j = 0; j < 160; j++) {
      for (let k = 0; k < 160; k++) {
        const c = pixel(x + j, y + k);
        if (c) { palette.add(c); area++; }
      }
    }
    expect(area).toBeGreaterThan(1500);
  }
  expect(palette.size).toBeLessThanOrEqual(48);
  expect([...palette].every(c => (c & 255) === 255)).toBe(true);
});

it.each(Object.keys(steps))('%s tracks each visible weapon through all four masteries', id => {
  const heroArt = FIGHTER_ART[id];
  const names = Object.keys(heroArt.masteryMotion).filter(k => k.includes('-'));
  expect(names).toHaveLength(4);
  for (const kind of names) {
    const m = heroArt.masteryMotion[kind];
    expect(m.steps).toBe(3);
    const poses = ['turn-0', 'turn-1', 'plant-0', 'turn-2', 'turn-3', 'plant-1', 'plant-2']
      .map(s => s.replace('-', '-' + kind + '-')).concat(m.beats.map(([i]) => 'mastery-' + kind + '-' + i));
    const strokes = [];
    const fx = { spawn: (effect, arg) => strokes.push([effect, arg]) };
    const hero = { k: 1, plant: {}, painted: (x, y) => ({ x: x + 123, y: y + 70 }) };
    const stage = { heroArt, hero, heroSockets: MeleeStage.prototype.heroSockets, fxBack: fx, fx };
    const tick = () => MeleeStage.prototype.trackSteel.call(stage);
    for (const pose of poses) {
      hero.pose = 'hero-' + pose;
      const mark = heroArt.posesByName[hero.pose];
      expect(mark.edges).toHaveLength(['sera', 'ines'].includes(id) ? 2 : 1);
      expect([...mark.edges.flat(), ...mark.sole, mark.track].every(Number.isFinite)).toBe(true);
      const last = hero.bladeTrace;
      tick();
      if (id === 'ines' && mark.hiddenEdge == null) {
        const { tips, primary } = hero.bladeTrace;
        expect(tips[primary].x).toBe(Math.max(tips[0].x, tips[1].x));
      }
      for (const { from, to, edge } of hero.bladeTrace.paths) {
        expect(from).toEqual(last.tips[edge]);
        expect(to).toEqual(hero.painted(...mark.edges[edge]));
      }
      tick();
      expect(hero.bladeTrace.paths).toHaveLength(0);
    }
    expect(strokes.length).toBeGreaterThanOrEqual(8);
    expect(strokes.every(([mod]) => mod === bladeRibbon)).toBe(true);
    for (const [, stroke] of strokes) {
      if (stroke.splitX == null) continue;
      expect(Number.isFinite(stroke.splitX)).toBe(true);
      expect(strokes.some(([, other]) => other.splitX === stroke.splitX && other.front !== stroke.front)).toBe(true);
    }
    expect(heroArt.posesByName[m.contactPose].phase).toBe('strike');
    stage.reducedMotion = true;
    tick();
    expect(hero.bladeTrace).toBeNull();
  }
});

it('keeps projected feet aligned at equal dash phases across frame rates and speed settings', () => {
  for (const [from, to] of [['far', 'mid'], ['mid', 'close'], ['close', 'far']]) {
    const paths = [];
    for (const fps of [30, 60, 120]) for (const speed of [1, 2]) {
      const world = new Container();
      const stage = Object.assign(Object.create(MeleeStage.prototype), {
        world, hero: { hold: {} }, archer: { hold: {} }, shakes: [], floorLight() {},
        encounterAssets: true, enemyArt: { clearance: 20, idleHeight: 120 },
      });
      const a = stage.positions(from), b = stage.positions(to);
      stage.camera = { mode: 'action', cur: stage.cameraTarget('action', from) };
      stage.move = { view: { ...stage.camera.cur }, to, t0: 0, dur: .4,
        hero: [a.hero, b.hero], archer: [a.archer, b.archer], heroHold: 0, archerHold: 0,
        ay: [a.ay, b.ay], as: [a.as, b.as] };
      const points = [];
      for (let frame = 0; frame <= .4 * fps / speed; frame++) {
        stage.realT = frame / fps;
        stage.sceneT = stage.actorT = frame * speed / fps;
        stage.updateMoves(stage.actorT);
        stage.updateCamera(1 / fps);
        if (frame * speed * 15 % fps === 0) {
          points.push([world.x + world.scale.x * stage.hero.x, world.x + world.scale.x * stage.archer.x,
            world.y + world.scale.y * 236, world.y + world.scale.y * stage.archer.y]);
        }
      }
      expect(points).toHaveLength(7);
      for (const [x, rx, y, ry] of points) {
        expect(x > 0 && rx < 480 && x < rx && y < 270 && ry < 270).toBe(true);
      }
      paths.push(points);
      world.destroy();
    }
    for (const path of paths) expect(path).toEqual(paths[0]);
  }
});

it('uses the rendered transform for a compressed and skewed foot and its weapon', () => {
  const world = new Container(), view = new Container(), sprite = new Container();
  world.addChild(view);
  view.addChild(sprite);
  view.position.set(183, 219);
  sprite.scale.set(1.34, 1.12);
  sprite.rotation = -.11;
  sprite.skew.set(.04, -.08);
  for (const [x, y] of [[43, 143], [119, 51], [83, 71]]) {
    const p = world.toLocal({ x: x - 80, y: y - 144 }, sprite);
    const q = Actor.prototype.painted.call({ sprite, view }, x, y);
    expect(q.x).toBeCloseTo(p.x, 5);
    expect(q.y).toBeCloseTo(p.y, 5);
  }
  world.destroy({ children: true });
});

it('draws a contiguous bevel from current tip to previous tip even on a 25 Hz frame', () => {
  const points = [];
  const p = { blend: (...args) => points.push(args), line() {}, glow() {} };
  const opts = { dx: 53, dy: -80, fighter: 'liv', phase: 'strike', edge: 0 };
  bladeRibbon.draw(p, .04, opts);
  expect(points[0].slice(0, 2)).toEqual([0, 0]);
  expect(points.at(-1).slice(0, 2)).toEqual([53, -80]);
  expect(points.flat().every(Number.isFinite)).toBe(true);
  points.length = 0;
  bladeRibbon.draw(p, .21, opts);
  bladeRibbon.draw(p, 0, { ...opts, dx: 0, dy: 0 });
  expect(points).toHaveLength(0);
});

it('keeps ribbon coordinates finite at short, long and fractional reaches for both hands', () => {
  let invalid = 0;
  function sample(...args) {
    if (!args.every(Number.isFinite)) invalid++;
  }
  const painter = { blend: sample, line: sample, glow: sample };
  // Multiplying PI by the subdivision count before dividing can round
  // past PI. A negative sine to a fractional power cannot be rasterized.
  for (const dx of [11, 24, 45, 50, 81, 42.35, 137.7]) {
    for (const edge of [0, 1]) {
      for (const phase of ['transfer', 'strike', 'recover']) {
        bladeRibbon.draw(painter, .035, { dx, dy: 0, fighter: 'ines', phase, edge });
      }
    }
  }
  expect(invalid).toBe(0);
});

it('supports the lifted front leg with the back boot during the shield rush', () => {
  const { posesByName } = FIGHTER_ART.sera;
  for (const mode of ['breach', 'tempo']) {
    const m = posesByName['hero-mastery-shieldRush-' + mode + '-1'];
    expect(m.sole[1]).toBe(143);
    expect(m.track).toBeLessThan(80);
  }
});
