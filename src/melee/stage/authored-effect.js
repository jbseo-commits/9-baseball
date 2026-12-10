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

// Weight and light for the authored 1 px stroke art. The artist's strokes stay the skeleton; at play size they
// get a body (2 px, a dark rim on the contact frames) and a hot core, the first two frames after contact flash
// white-hot, and the light buffer carries the hit: a glow along the bright strokes, a core light at the contact
// point and a short shock ring. Light strength by beat: wind-up, hero frame, peak, decay, tail.
const HERO_MS = 34;
const LIGHT = { lead: 0.22, hero: 1, peak: 0.72, decay: 0.34, tail: 0.12 };
const RING_MS = 80;
const RIM = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function shifted(points, dx, dy) {
  return dx || dy ? points.map(([x, y]) => [x + dx, y + dy]) : points;
}

export function authoredEffect({ frames, ms, palette, contact }, secondsCutoff = false) {
  const colors = palette.map(hex);
  const top = colors.length - 1;
  const strokes = typeof frames[0] === 'string' ? frames.map(unpackStrokeFrame) : frames;
  const lead = ms[contact - 1] / 1000;
  const peakMs = ms[contact];
  const decayMs = peakMs + ms[contact + 1];
  const durationMs = decayMs + ms[contact + 2];
  const duration = durationMs / 1000;

  function line(painter, points, color) {
    if (points.length === 1) painter.px(...points[0], color);
    else painter.polyline(points, color);
  }

  // weight 0: as drawn (+1 px body); 1: + dark rim and hot core; 2: hero frame, the whole body white-hot
  function paint(painter, index, weight) {
    const frame = strokes[index];
    if (weight >= 1) {
      for (const [tone, points] of frame) {
        if (tone < 2) continue;
        for (const [dx, dy] of RIM) line(painter, shifted(points, dx, dy), colors[1]);
      }
    }
    for (const [tone, points] of frame) {
      if (tone < 2) { line(painter, points, colors[tone]); continue; }
      const color = weight >= 2 ? colors[Math.max(tone, top - 1)] : colors[tone];
      line(painter, points, color);
      line(painter, shifted(points, 0, 1), color);
    }
    if (weight >= 1) {
      for (const [tone, points] of frame) {
        if (tone >= top - 1) line(painter, points, colors[weight >= 2 ? top : Math.min(top, tone + 1)]);
      }
    }
  }

  function light(painter, index, k, elapsed = -1) {
    if (k <= 0) return;
    const glow = colors[top - 1];
    for (const [tone, points] of strokes[index]) {
      if (tone < top - 2) continue;
      if (points.length === 1) { painter.glow(...points[0], 4, glow, 0.2 * k); continue; }
      for (let i = 1; i < points.length; i += 2) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[Math.min(points.length - 1, i + 1)];
        painter.glowLine(x0, y0, x1, y1, 5, glow, 0.16 * k);
      }
    }
    painter.glow(0, 0, 14 + 10 * k, colors[top], 0.55 * k);
    if (elapsed >= 0 && elapsed < RING_MS) {
      const u = elapsed / RING_MS;
      painter.glowRing(0, 0, 5 + 18 * u, 3, glow, 0.42 * (1 - u) ** 2);
    }
  }

  return {
    lead,
    preparation: {
      meta: { duration: lead },
      draw(painter, time) {
        if (time >= lead) return;
        paint(painter, contact - 1, 0);
        light(painter, contact - 1, LIGHT.lead * Math.min(1, time / lead + 0.3));
      },
    },
    impact: {
      meta: { duration },
      draw(painter, time) {
        const elapsed = time * 1000;
        if (secondsCutoff ? time >= duration : elapsed >= durationMs) return;
        const phase = elapsed < peakMs ? 0 : elapsed < decayMs ? 1 : 2;
        const hero = elapsed < HERO_MS;
        paint(painter, contact + phase, hero ? 2 : phase === 0 ? 1 : 0);
        light(painter, contact + phase, hero ? LIGHT.hero : [LIGHT.peak, LIGHT.decay, LIGHT.tail][phase], elapsed);
      },
    },
  };
}
