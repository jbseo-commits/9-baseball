import { hex } from '../../vendor/pixelfx/core/index.js';
import art from '../../../assets/melee/effects-v2/ines-erased-distance/erased-distance.json' with { type: 'json' };

const palette = art.palette.map(hex);
const preparation = art.contact - 1;
export const erasedDistanceLeadSeconds = art.ms[preparation] / 1000;
const peakMs = art.ms[art.contact];
const decayMs = peakMs + art.ms[art.contact + 1];
const durationMs = decayMs + art.ms[art.contact + 2];

function paint(painter, frame) {
  for (const [tone, points] of art.frames[frame]) {
    if (points.length === 1) painter.px(...points[0], palette[tone]);
    else painter.polyline(points, palette[tone]);
  }
}

export const erasedDistancePreparation = {
  meta: { duration: erasedDistanceLeadSeconds },
  draw(painter, time) {
    if (time < erasedDistanceLeadSeconds) paint(painter, preparation);
  },
};

export const erasedDistanceImpact = {
  meta: { duration: durationMs / 1000 },
  draw(painter, time) {
    const elapsed = time * 1000;
    if (elapsed >= durationMs) return;
    const frame = elapsed < peakMs ? 0 : elapsed < decayMs ? 1 : 2;
    paint(painter, art.contact + frame);
  },
};
