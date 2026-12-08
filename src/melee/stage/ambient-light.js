// The arena's living light, drawn over the painted backdrop without touching it: each lamp breathes and throws a
// stepped glow, its light runs down the wet stone as a shimmering streak, both fighters stand in their own
// reflection, and the nearest lamp (or the lightning) catches their outline as a rim. All world-space, whole px.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { flicker, lampOnBody, streakRow } from './ambient-model.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A white radial glow in four hard bands with ordered-dither edges, so it reads as pixel light, not a blur. */
function glowTexture(r) {
  const size = r * 2 + 1;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - r, (y - r) * 1.25) / r;
    if (d >= 1) continue;
    const v = (1 - d) ** 1.6 * 4;
    const band = Math.floor(v), frac = v - band;
    const step = band + (frac * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0);
    const a = [0, 0.12, 0.26, 0.45, 0.7][Math.min(4, step)];
    const i = (y * size + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

export class AmbientLight {
  constructor(lights, actors, { reducedMotion = false } = {}) {
    this.lights = lights;
    this.actors = actors;
    this.reducedMotion = reducedMotion;
    this.textures = [];
    this.glow = new Container();
    this.glows = lights.map((l) => {
      const texture = glowTexture(l.r);
      this.textures.push(texture);
      const s = new Sprite(texture);
      s.anchor.set(0.5);
      s.position.set(l.x, l.y);
      s.tint = l.color;
      s.blendMode = 'add';
      this.glow.addChild(s);
      return s;
    });
    this.streaks = new Graphics();
    this.streaks.blendMode = 'add';
    this.reflections = new Container();
    this.mirrors = actors.map((a) => {
      const s = new Sprite();
      s.anchor.copyFrom(a.sprite.anchor);
      s.tint = 0x6c8796;
      this.reflections.addChild(s);
      return s;
    });
    // a white copy of each frame just behind the body, one px toward the lamp: only its edge shows, as a rim
    this.rims = actors.map((a) => {
      const s = new Sprite();
      s.anchor.copyFrom(a.sprite.anchor);
      s.blendMode = 'add';
      s.alpha = 0;
      a.view.addChildAt(s, a.view.getChildIndex(a.sprite));
      return s;
    });
    this.step = -1;
  }

  /** After the actors have been posed this frame. t: real seconds; flash: the lightning's current strength. */
  update(t, flash = 0) {
    const time = this.reducedMotion ? 0 : t;
    this.glows.forEach((s, i) => { s.alpha = 0.72 * flicker(time, i); });
    const step = Math.floor(time * 12);
    if (step !== this.step) { this.step = step; this.drawStreaks(time, step); }
    this.actors.forEach((a, i) => this.mirror(a, this.mirrors[i], step));
    this.actors.forEach((a, i) => this.rim(a, this.rims[i], time, flash));
  }

  drawStreaks(time, step) {
    const g = this.streaks;
    g.clear();
    this.lights.forEach((l, i) => {
      const length = Math.min(120, 270 - l.floor), k = flicker(time, i);
      for (let r = 0; r < length; r += 1) {
        if (!streakRow(r, step, i)) continue;
        const fade = 1 - r / length;
        const w = Math.max(1, Math.round((l.r / 6) * (0.6 + fade * 0.6)));
        const wobble = Math.round(Math.sin(r * 0.7 + step * 0.9 + i) * (1 + r / 40));
        g.rect(Math.round(l.x - w / 2) + wobble, l.floor + r, w, 1).fill({ color: l.color, alpha: 0.5 * fade * fade * k });
      }
    });
  }

  mirror(a, s, step) {
    s.visible = a.view.visible && a.view.alpha > 0.05;
    if (!s.visible) return;
    // the reflection lives in world space: carry the view's own flip (a fighter turned to face left)
    const facing = Math.sign(a.view.scale.x || 1);
    s.texture = a.sprite.texture;
    s.rotation = -a.sprite.rotation * facing;
    s.scale.set(a.sprite.scale.x * a.view.scale.x, -a.sprite.scale.y * Math.abs(a.view.scale.y) * 0.86);
    s.skew.x = -a.sprite.skew.x * facing;
    const ripple = this.reducedMotion ? 0 : ((step + a.view.x) % 3) - 1;
    s.position.set(a.view.x + ripple, a.view.y + 1);
    s.alpha = 0.3 * a.view.alpha;
  }

  rim(a, s, time, flash) {
    s.texture = a.white.texture;
    s.rotation = a.sprite.rotation;
    s.scale.copyFrom(a.sprite.scale);
    s.skew.x = a.sprite.skew.x;
    const lamp = lampOnBody(this.lights, a.view.x, a.view.y - 40, time);
    if (flash > 0.02) {
      // lightning from the sky: a cold line along the top of the body
      s.tint = 0xd8f0ff;
      s.position.set(0, -1);
      s.alpha = Math.min(0.6, flash * 3);
    } else {
      // the rim sits inside the (possibly flipped) view: its local x turns with the fighter
      s.tint = lamp.color;
      s.position.set(lamp.side * Math.sign(a.view.scale.x || 1), -1);
      s.alpha = lamp.amount > 0 ? 0.14 + 0.45 * lamp.amount : 0;
    }
  }

  /** The sprites go with the stage's display tree; only the generated glow textures are ours. */
  destroy() {
    for (const texture of this.textures) texture.destroy(true);
    this.textures = [];
  }
}
