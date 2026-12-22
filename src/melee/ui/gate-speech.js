// The order belongs to the script. An inner line is not another character
// speaking through the actor. Keep it with the line it precedes or answers.
export function gateTurns(lines) {
  const turns = [];
  for (const [who, text] of lines) {
    const last = turns.at(-1);
    if (who === 'inner' || who === 'narrator') {
      const thought = { who, text };
      if (last && !last.thought) last.thought = { ...thought, after: true };
      else turns.push({ thought });
    } else if (last && !last.who) {
      Object.assign(last, { who, text });
    } else if (last?.who === who && !last.thought && last.text.length + text.length < 50) {
      last.text += ' ' + text;
    } else turns.push({ who, text });
  }
  return turns;
}

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const overlap = (x, y, w, h, b) =>
  Math.max(0, Math.min(x + w, b.x + b.w) - Math.max(x, b.x)) *
  Math.max(0, Math.min(y + h, b.y + b.h) - Math.max(y, b.y));

// Fit a measured Korean line in the view, never in the button row. Prefer
// the air above a speaker, then the space on either side of their face.
// An off-camera voice points out of the shot, not at the other actor.
export function placeSpeech({ width, height, w, h, mouth, avoid, inset = 10 }) {
  const { x, y, radius } = mouth;
  const gap = radius + 17;
  const left = clamp(x, inset, width - inset);
  const top = clamp(y, inset, height - inset);
  const outside = x < 0 ? 'left' : x > width ? 'right' : y < 0 ? 'top' : y > height ? 'bottom' : null;
  const off = !!outside;
  const candidates = [];
  function offer(a, b, side, cost) {
    if (off) side = outside;
    a = Math.round(clamp(a, inset, width - w - inset));
    b = Math.round(clamp(b, inset, height - h - inset));
    // Clamping a corner to the edge of a short screen may leave the
    // speaker beside the bubble. Point along the greater separation.
    if (!off) {
      const horizontal = Math.max(a - x, x - a - w);
      const verticalGap = Math.max(b - y, y - b - h);
      if (horizontal > verticalGap && horizontal > 0) side = x < a ? 'left' : 'right';
      else if (verticalGap > 0) side = y < b ? 'top' : 'bottom';
    }
    const vertical = side === 'top' || side === 'bottom';
    const pin = vertical ? clamp(left - a, 19, w - 19) : clamp(top - b, 16, h - 16);
    const dx = left - a - (vertical ? pin : side === 'left' ? 0 : w);
    const dy = top - b - (!vertical ? pin : side === 'top' ? 0 : h);
    const away = { top: dy, bottom: -dy, left: dx, right: -dx }[side];
    const penalty = avoid.reduce((sum, box) => sum + overlap(a, b, w, h, box) * box.weight, 0);
    const score = cost + Math.hypot(dx, dy) + penalty + (away > 0 ? 1000 : 0);
    candidates.push({ x: a, y: b, side, pin, score, off });
  }
  for (const t of [.5, .22, .78]) {
    offer(left - w*t, top - gap - h, 'bottom', 0);
    offer(left - gap - w, top - h*t, 'right', 16);
    offer(left + gap, top - h*t, 'left', 16);
    offer(left - w*t, top + gap, 'top', 44);
    if (off) {
      offer(x < 0 ? 0 : width - w, height*t - h/2, outside, -35);
      // On short phones the intertitle already occupies the left edge.
      const caption = avoid[0];
      if (caption) offer(caption.x + caption.w + 12, height*t - h/2, outside, 0);
    }
  }
  // Also allow a wider offset, e.g. when Yeon's face is immediately
  // beside the fighter and the third voice comes from the tower.
  for (const edge of [inset, width - w - inset]) {
    offer(edge, top - gap - h, 'bottom', 20);
    offer(edge, top + gap, 'top', 60);
    offer(edge, height - h - inset, 'top', 95);
    offer(edge, inset, 'bottom', 75);
  }
  for (const box of avoid) {
    // In landscape a speaker can be in the shadow under the caption.
    // Leave space for the tail in the gap beside the text.
    if (!off && box === avoid[0]) {
      const after = box.x + box.w + 12;
      offer(after, top - h/2, 'left', 18);
      offer(after, top + gap, 'top', 45);
    }
    offer(box.x + box.w + 3, top - gap - h, 'bottom', 12);
    offer(box.x - w - 3, top - gap - h, 'bottom', 12);
    offer(left - w/2, box.y - h - 7, 'bottom', 8);
    offer(left - w/2, box.y + box.h + 4, 'top', 22);
  }
  return candidates.sort((a, b) => a.score - b.score)[0];
}
