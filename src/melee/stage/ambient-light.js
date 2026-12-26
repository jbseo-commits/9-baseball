// The arena's living light & animated backdrop scenery, drawn over the painted backdrop without touching it:
// each lamp breathes and throws a stepped glow, chimneys puff pixel smoke, braziers/furnaces flicker with embers,
// mist drifts across valleys/marshes, water spouts splash, and fighters carry rim light + wet-stone reflections.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { flicker, lampOnBody, smokePuff, streakRow } from './ambient-model.js';
import { gust } from './sunset-model.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The lamps use four bands. Large fields subdivide those same bands
 * to keep the ordered dithering from becoming a screen-sized grid. */
export function glowTexture(r, subdivisions = 1) {
  const size = r * 2 + 1;
  const levels = [0, .12, .26, .45, .7];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - r, (y - r) * 1.25) / r;
    if (d >= 1) continue;
    const v = (1 - d) ** 1.6 * 4 * subdivisions;
    const band = Math.floor(v), frac = v - band;
    const step = band + (frac * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? 1 : 0);
    const scaled = step / subdivisions;
    const index = Math.min(3, Math.floor(scaled));
    const a = levels[index] + (levels[index + 1] - levels[index]) * (scaled - index);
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
  constructor(lights, actors, { reducedMotion = false, fx = null, rimBoost = 0 } = {}) {
    this.lights = lights;
    this.actors = actors;
    this.reducedMotion = reducedMotion;
    this.fx = fx;
    this.rimBoost = Math.max(0, Math.min(0.20, rimBoost));
    this.textures = [];
    this.scenery = new Graphics();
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
    // a white copy of each frame just behind the body, two px toward the lamp: only its edge shows, as a rim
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
    if (step !== this.step) {
      this.step = step;
      this.drawStreaks(time, step);
      this.drawScenery(step);
    }
    this.actors.forEach((a, i) => this.mirror(a, this.mirrors[i], step));
    this.actors.forEach((a, i) => this.rim(a, this.rims[i], time, flash));
  }

  drawScenery(step) {
    const g = this.scenery;
    g.clear();
    if (!this.fx || this.reducedMotion) return;

    // 1. Drifting valley/marsh/canal mist bands (whole-pixel horizontal strips)
    for (let i = 0; i < (this.fx.mists?.length ?? 0); i++) {
      const m = this.fx.mists[i];
      const span = Math.max(16, m.x1 - m.x0 - m.w);
      const x = Math.round(m.x0 + ((step * m.speed * 1.4 + i * 37) % span));
      g.rect(x, m.y, m.w, 2).fill({ color: m.color, alpha: m.alpha });
      g.rect(x + 4, m.y - 1, Math.max(6, m.w - 8), 1).fill({ color: m.color, alpha: m.alpha * 0.7 });
    }

    // 2. Pulsing magic rifts / distant lightning cracks (gate)
    for (let i = 0; i < (this.fx.rifts?.length ?? 0); i++) {
      const rf = this.fx.rifts[i];
      const pulse = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(step * 0.45 + i * 2.1));
      for (let dy = 0; dy < rf.h; dy += 3) {
        const jx = Math.round(Math.sin(dy * 0.35 + step * 0.25 + i) * 1.6);
        g.rect(rf.x + jx, rf.y + dy, 2, 2).fill({ color: rf.color, alpha: pulse });
      }
    }

    // 3. Chimney smoke, steam exhaust & brazier wisps (pixel-cluster puffs)
    for (const cfg of this.fx.smokes ?? []) {
      for (let i = 0; i < cfg.count; i++) {
        const p = smokePuff(cfg, i, step);
        if (p.alpha <= 0.03) continue;
        // Pixel-cluster cross shape for organic 1-bit/16-bit smoke look
        g.rect(p.x - p.r, p.y - Math.max(1, p.r - 1), p.r * 2 + 1, Math.max(2, p.r * 2 - 1)).fill({ color: cfg.color, alpha: p.alpha });
        g.rect(p.x - Math.max(1, p.r - 1), p.y - p.r, Math.max(2, p.r * 2 - 1), p.r * 2 + 1).fill({ color: cfg.color, alpha: p.alpha * 0.8 });
      }
    }

    // 4. Flickering pixel flame tongues + rising embers
    for (let fi = 0; fi < (this.fx.flames?.length ?? 0); fi++) {
      const f = this.fx.flames[fi];
      const sway = Math.round(Math.sin(step * 0.85 + fi * 1.9) * 1.5);
      const lift = (step + fi * 2) % 3;
      const hw = Math.max(1, Math.floor(f.w / 2));
      const tipH = Math.max(2, Math.floor(f.h * 0.55) + lift);
      g.rect(f.x - hw, f.y - 3, f.w, 4).fill({ color: 0xff8a2c, alpha: 0.48 });
      const wind = f.wind ? gust(step / 12, f.x) : 0;
      if (f.wind) {
        // The foot stays in the brazier as the crest and sparks blow away.
        const height = tipH + 3 - Math.round(wind * 2);
        for (let j = 1; j <= height; j++) {
          const u = j / height;
          const x = f.x + Math.round(u * u * (wind * 7 + sway));
          const width = Math.round((1 - u) * hw);
          g.rect(x - width, f.y - j, width * 2 + 1, 1).fill({ color: 0xffad31, alpha: .74 });
          if (j < height - 2) g.rect(x - 1, f.y - j, 2, 1).fill({ color: 0xfff4b8, alpha: .85 });
        }
      } else {
        g.rect(f.x - Math.max(1, hw - 1) + sway, f.y - tipH, Math.max(2, f.w - 2), tipH).fill({ color: 0xffc658, alpha: 0.58 });
        g.rect(f.x + sway, f.y - Math.max(2, tipH - 2), 2, Math.max(2, tipH - 3)).fill({ color: 0xfff4b8, alpha: 0.72 });
      }

      for (let e = 0; e < f.embers; e++) {
        const ph = ((step * 0.09) + e / f.embers + fi * 0.23) % 1;
        const ex = Math.round(f.x + Math.sin(ph * 9 + e * 2.4) * (hw + 3) + wind * ph * 16);
        const ey = Math.round(f.y - 4 - ph * (f.h + 14));
        g.rect(ex, ey, 1, 1).fill({ color: e % 2 === 0 ? 0xffd274 : 0xff8432, alpha: (1 - ph) * 0.85 });
      }
    }

    // 5. Canal water spouts (foundry)
    for (let si = 0; si < (this.fx.spouts?.length ?? 0); si++) {
      const sp = this.fx.spouts[si];
      const drop = (step + si * 2) % 3;
      g.rect(sp.x, sp.y + drop, 2, sp.h - 2).fill({ color: sp.color, alpha: 0.55 });
      g.rect(sp.x - 2 - (drop % 2), sp.y + sp.h, 6 + (drop % 2) * 2, 1).fill({ color: sp.color, alpha: 0.45 });
    }

    // 6. Wet-stone rain puddle ripples
    const rip = this.fx.ripples;
    if (rip) {
      for (let i = 0; i < rip.count; i++) {
        const life = (step + i * 5) % 12;
        if (life > 6) continue;
        const seed = Math.floor((step + i * 5) / 12) * 13 + i * 47;
        const rx = 44 + ((seed * 73) % 392);
        const ry = rip.y0 + ((seed * 31) % Math.max(8, rip.y1 - rip.y0));
        const rw = 2 + life;
        g.rect(rx - rw, ry, rw * 2, 1).fill({ color: 0x8edee2, alpha: 0.34 * (1 - life / 7) });
      }
    }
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
          g.rect(Math.round((l.reflectionX ?? l.x) - w / 2) + wobble, l.floor + r, w, 1).fill({ color: l.color, alpha: 0.5 * fade * fade * k });
      }
    });
  }

  mirror(a, s, step) {
    const wet = this.fx ? (this.fx.ripples?.count ?? 0) > 0 : true;
    const lift = a.cutTravel?.lift ?? a.stride?.lift ?? 0;
    const liftFade = Math.max(0, 1 - lift / 28);
    s.visible = wet && liftFade > 0.05 && a.view.visible && a.view.alpha > 0.05;
    if (!s.visible) return;
    // the reflection lives in world space: carry the view's own flip (a fighter turned to face left)
    const facing = Math.sign(a.view.scale.x || 1);
    s.texture = a.sprite.texture;
    s.anchor.copyFrom(a.sprite.anchor); // each cel can stand on its own foot mark
    s.rotation = -a.sprite.rotation * facing;
    s.scale.set(a.sprite.scale.x * a.view.scale.x, -a.sprite.scale.y * Math.abs(a.view.scale.y) * 0.86);
    s.skew.x = -a.sprite.skew.x * facing;
    const ripple = this.reducedMotion ? 0 : ((step + a.view.x) % 3) - 1;
    s.position.set(a.view.x + ripple, a.view.y + 1 + Math.round(lift * 0.45));
    s.alpha = 0.3 * a.view.alpha * liftFade;
  }

  rim(a, s, time, flash) {
    s.texture = a.white.texture;
    s.anchor.copyFrom(a.sprite.anchor);
    s.rotation = a.sprite.rotation;
    s.scale.copyFrom(a.sprite.scale);
    s.skew.x = a.sprite.skew.x;
    const lamp = lampOnBody(this.lights, a.view.x, a.view.y - 40, time);
    if (flash > 0.02) {
      // lightning from the sky: a cold line along the top of the body
      s.tint = 0xd8f0ff;
      s.position.set(0, -2);
      s.alpha = Math.min(0.6, flash * 3);
    } else {
      // the rim sits inside the (possibly flipped) view: its local x turns with the fighter
      s.tint = lamp.amount > .22 ? lamp.color : (a.keyLight ?? lamp.color);
      const side = lamp.side || Math.sign(240 - a.view.x);
      // 한 칸만 비친다. 두 칸이면 오려 붙인 것처럼 보인다 (작가 확정 2026-12-26)
      s.position.set(side * Math.sign(a.view.scale.x || 1), -1);
      s.alpha = Math.min(0.44, .14 + this.rimBoost * .6 + .24 * lamp.amount);
    }
  }

  /** The sprites go with the stage's display tree; only the generated glow textures are ours. */
  destroy() {
    for (const texture of this.textures) texture.destroy(true);
    this.textures = [];
  }
}
