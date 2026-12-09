import { hex } from '../../vendor/pixelfx/core/index.js';
import art from '../../../assets/melee/effects-v2/sera-iron-gate/iron-gate.json' with { type: 'json' };

const palette = art.palette.map(hex);
const preparation = art.contact - 1;
export const ironGateLeadSeconds = art.ms[preparation] / 1000;
const impactMs = art.ms[art.contact];
const shearMs = impactMs + art.ms[art.contact + 1];
const durationMs = shearMs + art.ms[art.contact + 2];

function paint(painter, index) {
  for (const [tone, points] of art.frames[index]) {
    if (points.length === 1) painter.px(...points[0], palette[tone]);
    else painter.polyline(points, palette[tone]);
  }
}

export const ironGatePreparation = {
  meta: { duration: ironGateLeadSeconds },
  draw(painter, time) {
    if (time < ironGateLeadSeconds) paint(painter, preparation);
  },
};

export const ironGateImpact = {
  meta: { duration: durationMs / 1000 },
  draw(painter, time) {
    const elapsed = time * 1000;
    if (elapsed >= durationMs) return;
    const phase = elapsed < impactMs ? 0 : elapsed < shearMs ? 1 : 2;
    paint(painter, art.contact + phase);
  },
};
