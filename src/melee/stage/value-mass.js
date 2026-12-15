// The Pixi side of value-mass-model.js: the arena's two value-mass shades (haze, then dark frame) baked once into
// 480x270 nearest-sampled textures that ride the far band over the painted backdrop, under its light glows, the
// fighters and every mark, plus the matching darkening of the scenery sprites on the bands above it. Arenas without
// a preset get nothing.
import { Sprite, Texture } from 'pixi.js';
import { makeCanvas } from './pixel-layer.js';
import { massFade, massPixels, massPresetFor, massTint } from './value-mass-model.js';

export class ValueMass {
  /** The arena's shade, or null when it has no preset or the trial is switched off (`?mass=0`). */
  static for(backdropKey, { W = 480, H = 270, enabled = true } = {}) {
    const preset = enabled ? massPresetFor(backdropKey) : null;
    return preset ? new ValueMass(preset, W, H) : null;
  }

  constructor(preset, W, H) {
    this.preset = preset;
    this.W = W;
    this.textures = [];
    // the haze is laid first and the dark frame over it, so the frame stays dark where the two meet
    this.sprites = ['haze', 'frame'].map((layer) => {
      const c = makeCanvas(W, H);
      const g = c.getContext('2d');
      const img = g.createImageData(W, H);
      img.data.set(massPixels(preset, layer, W, H));
      g.putImageData(img, 0, 0);
      const texture = Texture.from(c);
      texture.source.scaleMode = 'nearest';
      this.textures.push(texture);
      const sprite = new Sprite(texture);
      sprite.eventMode = 'none';
      return sprite;
    });
  }

  /**
   * Darkens the midground props and the foreground framing as much as the dark frame darkens the painting behind
   * them, and lets the midground props sink into the haze as far as the painting does, so a crisp prop does not
   * stand out as the busiest thing behind a fighter.
   */
  tintBands(parallax) {
    const centre = (s) => { const b = s.getLocalBounds(); return [s.x + b.x + b.width / 2, s.y + b.y + b.height / 2]; };
    for (const s of parallax.mid.children) {
      if (s.destroyed || typeof s.getLocalBounds !== 'function') continue;
      const [x, y] = centre(s);
      s.tint = massTint(this.preset, x, y, this.W);
      s.alpha *= massFade(this.preset, x, y, this.W);
    }
    for (const s of parallax.fgSprites ?? []) {
      if (s.destroyed) continue;
      s.tint = massTint(this.preset, ...centre(s), this.W);
    }
  }

  destroy() {
    for (const t of this.textures) t.destroy(true);
    this.textures = [];
  }
}
