import { hex } from '../../vendor/pixelfx/core/index.js';
import art from '../../../assets/melee/effects-v2/karna-ash-brace-orbit/ash-brace-orbit.json' with { type: 'json' };

const palette = art.palette.map(hex);
const preparation = art.contact - 1;
export const ashBraceOrbitLeadSeconds = art.ms[preparation] / 1000;
const peakMs = art.ms[art.contact];
const arcMs = peakMs + art.ms[art.contact + 1];
const durationMs = arcMs + art.ms[art.contact + 2];

function paint(painter, frame) {
  for (const [tone, points] of art.frames[frame]) {
    if (points.length === 1) painter.px(...points[0], palette[tone]);
    else painter.polyline(points, palette[tone]);
  }
}

export const ashBraceOrbitPreparation = {
  meta: { duration: ashBraceOrbitLeadSeconds },
  draw(painter, time) {
    if (time < ashBraceOrbitLeadSeconds) paint(painter, preparation);
  },
};

export const ashBraceOrbitImpact = {
  meta: { duration: durationMs / 1000 },
  draw(painter, time) {
    const elapsed = time * 1000;
    if (elapsed >= durationMs) return;
    const frame = elapsed < peakMs ? 0 : elapsed < arcMs ? 1 : 2;
    paint(painter, art.contact + frame);
  },
};
