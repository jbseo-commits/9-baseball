import { readFileSync } from 'node:fs';
import { Container, Sprite, Texture, TextureSource } from 'pixi.js';
import { expect, it } from 'vitest';
import { SunsetLayers, vistaTransform } from '../../src/melee/stage/sunset-layers.js';
import { catchSpray } from '../../src/melee/stage/clash-fx.js';

it('has three matching native layers, with actual transparency on court and foreground', () => {
  for (const plane of ['sky', 'court', 'near']) {
    const file = readFileSync(new URL('../../assets/melee/stages/layers/sunset-' + plane + '.webp', import.meta.url));
    expect(file.toString('ascii', 8, 16)).toBe('WEBPVP8L');
    const flags = file.readUInt32LE(21);
    expect([1 + (flags & 0x3fff), 1 + ((flags >> 14) & 0x3fff)]).toEqual([480, 270]);
    expect(Boolean(flags & 0x10000000)).toBe(plane !== 'sky');
  }
});

it('moves the far skyline more slowly than the crenellations and suppresses motion on request', () => {
  const a = vistaTransform({ x: 250, y: 150, z: 1.2 }, 0, 0, false);
  const b = vistaTransform({ x: 200, y: 150, z: 1.2 }, 0, 0, false);
  const skyTravel = (50 + b.x - a.x) * 1.2;
  expect(skyTravel).toBeGreaterThan(0);
  expect(skyTravel).toBeLessThan(50 * 1.2 * .5);
  expect(vistaTransform({ x: 220, y: 130, z: 1.5 }, 2, 3, true)).toEqual({ x: 0, y: 0, scale: 1 });
});

it('keeps the sun behind the wall, the lamp in the court and the cut edges outside the visible frame', () => {
  const root = new Container(), far = new Container(), front = new Container(), world = new Container();
  root.addChild(far, world, front);
  const glow = new Container(), sun = new Sprite(), fire = new Sprite();
  glow.addChild(sun, fire);
  far.addChild(glow);
  const stage = { root, world, ambient: { glows: [sun, fire] }, parallax: { far, front },
    hero: { view: { x: 160 } }, archer: { view: { x: 300 } }, accentBounds: { x: 0, y: 0, w: 480, h: 270 } };
  const art = [1, 2].map(() => new Texture({ source: new TextureSource({ width: 480, height: 270 }) }));
  const layers = new SunsetLayers(stage, art);
  expect(far.children[0]).toBe(layers.vista);
  expect(layers.vista.mask).toBe(layers.aperture);
  expect(sun.parent).toBe(layers.vista);
  expect(fire.parent).toBe(glow);
  expect(root.getChildIndex(layers.frame)).toBeGreaterThan(root.getChildIndex(world));
  expect(layers.frame.eventMode).toBe('none');
  const update = () => layers.update(stage, { x: 240, y: 152, z: 1.2 }, 0, 0);
  update();
  expect(layers.pieces.every(s => s.visible)).toBe(true);
  stage.hero.view.x = 20;
  update();
  expect(layers.pieces[2].visible).toBe(false);
  stage.accentBounds = { x: 0, y: -160, w: 480, h: 810 };
  update();
  expect(layers.pieces.every(s => s.visible)).toBe(true);
  expect(layers.pieces[0].y).toBeLessThan(-160);
  expect(layers.pieces[2].y).toBeGreaterThan(650);
  root.destroy({ children: true });
  layers.destroy();
  for (const t of art) {
    expect(t.source.destroyed).toBe(false);
    t.destroy(true);
  }
});

it('puts the player-facing tail behind the eyes without splitting the parry point', () => {
  const sample = rear => {
    const rays = [];
    const p = { line() {}, dot() {}, glow() {}, tri() {}, arc() {}, glowLine: (...v) => rays.push(v) };
    catchSpray.draw(p, .03, { parry: true, precise: true, rear });
    return rays[0];
  };
  const back = sample(true), front = sample(false);
  expect(back[0]).toBeLessThan(-60);
  expect(back[2]).toBe(front[0]);
  expect(front[0]).toBeGreaterThanOrEqual(-4);
  expect(front[2]).toBeGreaterThan(60);
});
