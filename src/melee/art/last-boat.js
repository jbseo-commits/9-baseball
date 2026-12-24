// Liv's last boat, on its own 640x500 painted world. The window slides over
// it: a tall phone keeps the sky and the mooring post, a flat one keeps the
// sun, the empty seats and her eyes. She is a separate drawing, so she can
// step aside from the bow when there is room.
const WORLD = [640, 500];
const HEAD = 260;
// Window height -> first row of the world it shows.
const LOOK = [[150, 236], [168, 232], [262, 196], [404, 88], [492, 0]];

function rowFor(h) {
  const last = LOOK.at(-1);
  if (h <= LOOK[0][0]) return LOOK[0][1];
  if (h >= last[0]) return last[1];
  const i = LOOK.findIndex(([tall]) => tall >= h);
  const [[a, from], [b, to]] = [LOOK[i - 1], LOOK[i]];
  return Math.round(from + (to - from) * (h - a) / (b - a));
}

export function lastBoatLayout(width, height) {
  const scale = Math.max(1, width / WORLD[0], height / WORLD[1], Math.min(width / 304, height / 164));
  const w = Math.min(WORLD[0], Math.ceil(width / scale)), h = Math.min(WORLD[1], Math.ceil(height / scale));
  const top = Math.min(rowFor(h), WORLD[1] - h);
  const left = Math.min(0, Math.max(w - WORLD[0], Math.round(w * .625) - 370));
  return {
    scale, w, h, place: [left, -top],
    seat: [Math.min(-2, Math.round(-88 + (w - 304) * (w < 304 ? .625 : .28))), HEAD - 2 - top],
  };
}
