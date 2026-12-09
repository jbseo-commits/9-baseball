import { hex } from '../../vendor/pixelfx/core/index.js';
import art from '../../../assets/melee/effects-v2/liv-spinning-edge/spinning-edge.json' with { type: 'json' };

const palette = art.palette.map(hex);
const preparation = art.contact - 1;
export const spinningEdgeLeadSeconds = art.ms[preparation] / 1000;
const peakMs = art.ms[art.contact];
const arcMs = peakMs + art.ms[art.contact + 1];
const durationMs = arcMs + art.ms[art.contact + 2];

function paint(painter, frame) {
  for (const [tone, points] of art.frames[frame]) {
    if (points.length === 1) painter.px(...points[0], palette[tone]);
    else painter.polyline(points, palette[tone]);
  }
}

export const spinningEdgePreparation = {
  meta: { duration: spinningEdgeLeadSeconds },
  draw(painter, time) {
    if (time < spinningEdgeLeadSeconds) paint(painter, preparation);
  },
};

export const spinningEdgeImpact = {
  meta: { duration: durationMs / 1000 },
  draw(painter, time) {
    const elapsed = time * 1000;
    if (elapsed >= durationMs) return;
    const frame = elapsed < peakMs ? 0 : elapsed < arcMs ? 1 : 2;
    paint(painter, art.contact + frame);
  },
};
