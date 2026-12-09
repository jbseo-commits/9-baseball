import { hex } from '../../vendor/pixelfx/core/index.js';
import art from '../../../assets/melee/effects-v2/ines-twin-scars/twin-scars.json' with { type: 'json' };

const firstVisible = art.contact - 1;
export const twinScarsLead = art.ms[firstVisible] / 1000;
const palette = art.palette.map(hex);
const peakMs = art.ms[art.contact];
const fadeMs = art.ms[art.contact + 1];
const duration = peakMs + fadeMs + art.ms[art.contact + 2];

function paint(p, frame) {
  for (const [tone, points] of art.frames[frame]) {
    if (points.length === 1) p.px(...points[0], palette[tone]);
    else p.polyline(points, palette[tone]);
  }
}

export const twinScarsWindup = {
  meta: { duration: twinScarsLead },
  draw(p, t) {
    if (t < twinScarsLead) paint(p, firstVisible);
  },
};

export const twinScars = {
  meta: { duration: duration / 1000 },
  draw(p, t) {
    if (t >= this.meta.duration) return;
    const ms = t * 1000;
    const phase = ms < peakMs ? 0 : ms < peakMs + fadeMs ? 1 : 2;
    paint(p, art.contact + phase);
  },
};
