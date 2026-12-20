// The arena's life between the depth bands (see stage-life-model.js): the stage's key light laid over the fighters
// and midground, a haze between the far painting and the midground, motes in three depths, crows over the sky,
// and the marks a fight leaves on the floor. All of it draws on the 480x270 pixel grid, nothing takes input.
import { Graphics, Sprite, Texture } from 'pixi.js';
import { CROW, MOTE_DEPTHS, addDecal, birdAt, decalColorFor, decalPixels, flock, keyTint, lifeFor, makeMotes, rng, stepMotes } from './stage-life-model.js';
import { makeCanvas } from './pixel-layer.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Haze that thickens toward the floor line in hard dithered steps (no smooth gradient). */
function hazeTexture(W, H, color, alpha, floor) {
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const [r, gr, b] = [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  for (let y = 0; y < H; y++) {
    // densest a little above the floor, thinning toward the sky and fading out on the floor itself
    const u = y < floor ? Math.max(0, 1 - (floor - 8 - y) / 150) : Math.max(0, 1 - (y - floor) / 26);
    const level = u * 4;
    for (let x = 0; x < W; x++) {
      const step = Math.floor(level) + ((level % 1) * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0);
      if (!step) continue;
      const i = (y * W + x) * 4;
      img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b;
      img.data[i + 3] = Math.round(255 * alpha * Math.min(4, step) / 4);
    }
  }
  g.putImageData(img, 0, 0);
  const t = Texture.from(c);
  t.source.scaleMode = 'nearest';
  return t;
}

export class StageLife {
  constructor(backdropKey, { parallax, actors, world, before, W = 480, H = 270, seed = 1, reducedMotion = false, life }) {
    this.life = life ?? lifeFor(backdropKey);
    this.decalColor = decalColorFor(backdropKey);
    this.now = 0;
    this.W = W; this.H = H;
    this.reducedMotion = reducedMotion;
    this.seed = seed;
    const floor = parallax.recipe.groundY - 20;
    // 1. key light: a multiply leaning toward the stage's light, so fighters and props sit in the same air
    this.actors = actors;
    for (const a of actors) {
      a.sprite.tint = keyTint(a.sprite.tint, this.life.key, this.life.keyMix, 0x99);
      a.keyLight = this.life.key;
    }
    parallax.mid.tint = keyTint(0xffffff, this.life.key, this.life.keyMix * .56);
    // 2. depth haze over the far painting, under the midground
    this.hazeTex = hazeTexture(W, H, this.life.haze, this.life.hazeAlpha, floor);
    this.haze = new Sprite(this.hazeTex);
    // 3. motes in three depths, 4. crows over the far sky
    this.moteLayers = makeMotes(this.life.motes, seed, W, H);
    this.motes = MOTE_DEPTHS.map(() => new Graphics());
    this.crows = new Graphics();
    this.flocks = [];
    this.nextFlock = 4 + rng(seed + 7)() * 6;
    parallax.far.addChild(this.crows, this.motes[0], this.haze);
    parallax.atmos.addChild(this.motes[1]);
    parallax.front.addChild(this.motes[2]);
    // 5. floor marks under the fighters' shadows
    this.decals = [];
    this.decalLayer = new Graphics();
    world.addChildAt(this.decalLayer, world.getChildIndex(before));
    for (const g of [this.crows, this.decalLayer, ...this.motes]) g.eventMode = 'none';
    this.dirtyDecals = false;
  }

  /** A blow landed at a fighter's feet: leave a mark there for the rest of the fight. */
  mark(x, y, amp) {
    this.decals = addDecal(this.decals, { x, y: y - 1, amp, seed: (this.seed * 131 + this.decals.length * 17 + Math.round(x)) >>> 0, t: this.now });
    this.dirtyDecals = true;
  }

  update(t, dt) {
    const live = this.reducedMotion ? 0 : dt;
    stepMotes(this.moteLayers, live, t, this.W, this.H);
    this.moteLayers.forEach((list, depth) => {
      const g = this.motes[depth].clear();
      const d = MOTE_DEPTHS[depth];
      const color = depth === 2 ? 0x16121a : this.life.colors[depth];
      for (const m of list) {
        // drizzle reads as short streaks behind the fighters; everything else is a square mote
        if (this.life.motes === 'drizzle' && depth < 2) g.rect(Math.round(m.x), Math.round(m.y), 1, depth ? 3 : 2);
        else g.rect(Math.round(m.x), Math.round(m.y), d.size, d.size);
      }
      g.fill({ color, alpha: d.alpha * (this.life.motes === 'embers' && depth < 2 ? 0.6 + 0.4 * Math.sin(t * 4 + depth) : 1) });
    });
    // crows: a flock every 12-22 s on stages with an open sky
    if (this.life.birds && !this.reducedMotion) {
      this.nextFlock -= dt;
      if (this.nextFlock <= 0) {
        this.flocks.push(flock((this.seed + Math.floor(t * 10)) >>> 0, t, this.W));
        this.nextFlock = 12 + rng(Math.floor(t * 100))() * 10;
      }
      this.flocks = this.flocks.filter((f) => t < f.until);
      const g = this.crows.clear();
      for (const f of this.flocks) for (const b of f.birds) {
        const { x, y, frame } = birdAt(f, b, t, this.W);
        CROW[frame].forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') g.rect(x + i, y + j, 1, 1); }));
      }
      g.fill({ color: 0x0c0a10, alpha: 0.85 });
    }
    this.now = t;
    if (this.decals.length) {
      const alive = this.decals.filter((d) => d.t == null || t - d.t < (d.ttl ?? 11));
      if (alive.length !== this.decals.length) this.decals = alive;
      this.dirtyDecals = true;
    }
    if (this.dirtyDecals) this.drawDecals();
  }

  drawDecals() {
    this.dirtyDecals = false;
    const g = this.decalLayer.clear();
    const n = this.decals.length;
    this.decals.forEach((d, i) => {
      const age = (n - 1 - i) / Math.max(1, n);
      const timeFade = d.t != null && d.ttl ? Math.max(0, 1 - Math.max(0, this.now - d.t) / d.ttl) : 1;
      const alpha = (0.5 - age * 0.25) * timeFade;
      if (alpha <= 0.01) return;
      for (const [dx, dy, w] of decalPixels(d)) g.rect(d.x + dx, d.y + dy, w, 1);
      g.fill({ color: this.decalColor, alpha });
      if (d.kind === 'scorch') {
        // a burnt rim takes the stage's light
        for (const [dx, dy, w] of decalPixels(d)) if (Math.abs(dy) === 2) g.rect(d.x + dx, d.y + dy, w, 1);
        g.fill({ color: this.life.key, alpha: alpha * 0.35 });
      }
    });
  }

  destroy() {
    this.hazeTex.destroy(true);
  }
}
