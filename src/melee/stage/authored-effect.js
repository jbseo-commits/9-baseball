import { hex } from '../../vendor/pixelfx/core/index.js';

function unpackStrokeFrame(encoded) {
  const bytes = atob(encoded);
  const strokes = [];
  let offset = 0;
  while (offset < bytes.length) {
    const color = bytes.charCodeAt(offset++);
    const count = bytes.charCodeAt(offset++);
    const points = [];
    for (let i = 0; i < count; i++) {
      points.push([bytes.charCodeAt(offset++) - 128, bytes.charCodeAt(offset++) - 128]);
    }
    strokes.push([color, points]);
  }
  return strokes;
}

export function authoredEffect({ frames, ms, palette, contact }, secondsCutoff = false) {
  const colors = palette.map(hex);
  const strokes = typeof frames[0] === 'string' ? frames.map(unpackStrokeFrame) : frames;
  const lead = ms[contact - 1] / 1000;
  const peakMs = ms[contact];
  const decayMs = peakMs + ms[contact + 1];
  const durationMs = decayMs + ms[contact + 2];
  const duration = durationMs / 1000;

  function paint(painter, index) {
    for (const [tone, points] of strokes[index]) {
      if (points.length === 1) painter.px(...points[0], colors[tone]);
      else painter.polyline(points, colors[tone]);
    }
  }

  return {
    lead,
    preparation: {
      meta: { duration: lead },
      draw(painter, time) {
        if (time < lead) paint(painter, contact - 1);
      },
    },
    impact: {
      meta: { duration },
      draw(painter, time) {
        const elapsed = time * 1000;
        if (secondsCutoff ? time >= duration : elapsed >= durationMs) return;
        const phase = elapsed < peakMs ? 0 : elapsed < decayMs ? 1 : 2;
        paint(painter, contact + phase);
      },
    },
  };
}
