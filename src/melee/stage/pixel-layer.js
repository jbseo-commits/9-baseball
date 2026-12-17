// pixelfx in a Pixi scene: one logical-resolution frame per layer. Effects draw colour (opaque/translucent
// pixels) and light (additive glow) buffers; we upload them as two textures so the glow really adds over the
// scene behind (normal + 'add' blend) instead of being baked as colour over transparency.

import { Sprite, Texture } from 'pixi.js';
import { clearFrame, createFrame, createFx } from '../../vendor/pixelfx/core/index.js';

export class PixelLayer {
  constructor(w, h, { lightK = 1 } = {}) {
    this.w = w;
    this.h = h;
    this.lightK = lightK;
    this.frame = createFrame(w, h);
    this.items = [];
    this.colorCanvas = makeCanvas(w, h);
    this.lightCanvas = makeCanvas(w, h);
    this.colorCtx = this.colorCanvas.getContext('2d');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.colorImg = this.colorCtx.createImageData(w, h);
    this.lightImg = this.lightCtx.createImageData(w, h);
    this.colorTex = Texture.from(this.colorCanvas, true);
    this.lightTex = Texture.from(this.lightCanvas, true);
    for (const t of [this.colorTex, this.lightTex]) t.source.scaleMode = 'nearest';
    this.colorSprite = new Sprite(this.colorTex);
    this.lightSprite = new Sprite(this.lightTex);
    this.lightSprite.blendMode = 'add';
    this.dirty = true;
  }

  /** elapsed() optionally supplies age since the exact cue, excluding hit-stop. */
  spawn(mod, opts = {}, { delay = 0, follow = null, speed = 1, layer = null, until = null, duringStop = false, elapsed = null } = {}) {
    const fx = createFx(mod, opts);
    const item = { fx, delay, follow, speed, layer, until, duringStop, elapsed, age: 0 };
    this.items.push(item);
    return item;
  }

  stopAll() {
    this.items = [];
    this.dirty = true;
  }

  get live() {
    return this.items.length;
  }

  /** Advance by dt (0 during a hit-stop: effects hold their frame) and redraw the textures. */
  update(actorDt, sceneDt = actorDt) {
    if (!this.items.length && !this.dirty) return;
    clearFrame(this.frame);
    const keep = [];
    for (const it of this.items) {
      // A cue may start partway through the tick. Counting the entire
      // spawn tick can remove a fast projectile a frame before impact.
      const dt = it.elapsed ? Math.max(0, it.elapsed() - it.age) : it.duringStop ? sceneDt : actorDt;
      it.age += dt;
      if (it.age < it.delay) { keep.push(it); continue; }
      if (it.until != null && it.age - it.delay >= it.until) continue;
      if (it.follow) it.follow(it.fx.options, it.age - it.delay);
      it.fx.update(dt * it.speed);
      if (it.fx.done()) continue;
      it.fx.draw(this.frame, it.layer ?? undefined);
      keep.push(it);
    }
    this.items = keep;
    this.flush();
    this.dirty = keep.length > 0;
  }

  flush() {
    const { color, light, w, h } = this.frame;
    const c = this.colorImg.data, l = this.lightImg.data, k = this.lightK;
    for (let i = 0, n = w * h; i < n; i++) {
      const j = i * 4;
      const cv = color[i];
      c[j] = cv & 255; c[j + 1] = (cv >>> 8) & 255; c[j + 2] = (cv >>> 16) & 255; c[j + 3] = cv >>> 24;
      const lv = light[i];
      if (lv & 0xffffff) {
        l[j] = Math.min(255, (lv & 255) * k); l[j + 1] = Math.min(255, ((lv >>> 8) & 255) * k); l[j + 2] = Math.min(255, ((lv >>> 16) & 255) * k); l[j + 3] = 255;
      } else {
        l[j] = l[j + 1] = l[j + 2] = 0; l[j + 3] = 255;
      }
    }
    this.colorCtx.putImageData(this.colorImg, 0, 0);
    this.lightCtx.putImageData(this.lightImg, 0, 0);
    this.colorTex.source.update();
    this.lightTex.source.update();
  }

  destroy() {
    this.items = [];
    this.colorSprite.destroy();
    this.lightSprite.destroy();
    this.colorTex.destroy(true);
    this.lightTex.destroy(true);
  }
}

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
