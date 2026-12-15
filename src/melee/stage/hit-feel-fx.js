import { hex } from '../../vendor/pixelfx/core/index.js';
import { BLOOM_FALL, BLOOM_RISE, BLOOM_TONES, bloomBand, bloomCurve } from './hit-feel-model.js';

const colors = Object.fromEntries(Object.entries(BLOOM_TONES).map(([k, v]) => [k, hex(v.color)]));

/** Hit-feel trial: a stepped pixel glow that swells after the hit-stop, then fades (see hit-feel-model.js). */
export const impactBloom = {
  meta: { duration: BLOOM_RISE + BLOOM_FALL },
  draw(p, t, { tone = 'precise', dim = 1 }) {
    const look = BLOOM_TONES[tone] ?? BLOOM_TONES.precise;
    const { level, scale } = bloomCurve(t);
    const k = level * look.peak * dim;
    if (k <= 0.01) return;
    const r = look.radius * scale;
    const c = colors[tone] ?? colors.precise;
    p.shade(-r, -r, r, r, (x, y, o) => {
      const band = bloomBand(Math.hypot(x, y) / r);
      if (!band) return;
      o.l = c;
      o.k = band * k;
    });
  },
};
