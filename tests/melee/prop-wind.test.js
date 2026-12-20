import { Texture, TextureSource } from 'pixi.js';
import { it, expect } from 'vitest';
import { ParallaxStage } from '../../src/melee/stage/parallax.js';

const art = (width, height) => new Texture({ source: new TextureSource({ width, height }) });
const cam = { x: 240, y: 135, z: 1 };

function scene(reducedMotion = false) {
  const mid = [
    ['mid-war-banner', 43, 92], ['mid-blue-banner', 51, 92],
    ['mid-double-lantern-post', 56, 108], ['mid-gibbet-cage', 39, 104], ['mid-ash-lantern', 28, 88],
  ];
  const recipe = {
    mid: mid.map(([id], i) => ({ id, x: 80 + 60 * i, y: 0, grounded: i < 3 })),
    fg: [{ id: 'mid-foundry-chain', x: 422, y: 0 }], fx: [], props: [],
  };
  const textures = { mid: mid.map(([, w, h]) => art(w, h)), fg: [art(37, 96)] };
  return new ParallaxStage(recipe, textures, { reducedMotion });
}

it('samples every opaque row and cuts around each pole without moving its head or base', () => {
  const stage = scene();
  const [red, blue, post] = stage.farProps.children;
  for (const [root, x, y] of [[red, 20, 76], [blue, 23, 64]]) {
    const [crossbar, pole] = root.children;
    expect(pole.texture.frame).toMatchObject({ x, y, width: 3, height: 92 - y });
    const row = root.children.find(s => s.y === 60);
    const offsets = new Set();
    for (let f = 0; f < 48; f++) {
      stage.update(f / 12, 1 / 12, cam);
      offsets.add(row.x);
      expect([crossbar.x, crossbar.y, pole.x, pole.y]).toEqual([0, 0, x, y]);
      expect(Number.isInteger(row.x)).toBe(true);
    }
    expect(offsets.size).toBeGreaterThan(2);
  }
  const panels = post.children.map(s => s.texture.frame);
  expect(panels.reduce((n, r) => n + r.width * r.height, 0)).toBe(56 * 108);
  const views = [...stage.textures], source = views[0].source;
  stage.destroy();
  expect(views.every(t => t.destroyed)).toBe(true);
  expect(source.destroyed).toBe(false);
});

it('swings independently about the pins, including the foreground chain, and replays deterministically', () => {
  const stage = scene();
  const [bar, stem, foot, left, right] = stage.farProps.children[2].children;
  const rig = [left, right, ...stage.mid.children, stage.fgSprites[0]];
  const pose = time => {
    stage.update(time, 1 / 60, cam);
    return rig.map(s => s.rotation);
  };
  const first = pose(.42);
  expect(new Set(first).size).toBe(5);
  expect(pose(1.4)).not.toEqual(first);
  expect(pose(.42)).toEqual(first);
  expect([bar, stem, foot].every(s => s.rotation === 0)).toBe(true);
  expect(rig.map(s => [s.x, s.y])).toEqual([[8.5, 24], [47.5, 24], [279.5, 0], [334, 0], [440.5, 0]]);
  stage.destroy();
});

it('retains original uncut art with no skew or rotation for reduced motion', () => {
  const stage = scene(true);
  stage.update(2.7, 1 / 60, cam);
  expect(stage.textures).toHaveLength(0);
  for (const s of [...stage.mid.children, ...stage.farProps.children, ...stage.fgSprites]) {
    expect([s.rotation, s.skew.x, s.anchor.x]).toEqual([0, 0, 0]);
  }
  stage.destroy();
});
