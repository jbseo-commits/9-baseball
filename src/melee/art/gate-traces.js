import atlas from '../../../assets/melee/prologue/gate-traces.json';

// One wide plate per clue. The visible window grows around the evidence, so
// the point and its inscription, or the line and the nicks, always stay in it.
export function traceLayout(shot, width, height) {
  const [, , pw, ph] = atlas.frames[shot];
  const [fx, fy] = atlas.focus[shot];
  const scale = Math.max(width / pw, height / ph, Math.min(width / 250, height / 186));
  const w = Math.ceil(width / scale), h = Math.ceil(height / scale);
  const place = (focus, view, plate) => Math.max(view - plate, Math.min(0, Math.round(view / 2 - focus)));
  return { scale, w, h, plate: [place(fx, w, pw), place(fy, h, ph)] };
}

/** Where the inscription or the nicks land on the view, so a voice never covers them. */
export function traceEvidence(shot, width, height) {
  if (!atlas.evidence[shot]) return null;
  const { scale, plate } = traceLayout(shot, width, height);
  const [x, y, w, h] = atlas.evidence[shot];
  return { x: (x + plate[0]) * scale, y: (y + plate[1]) * scale, w: w * scale, h: h * scale };
}
