import map from '../../../assets/melee/prologue/listening-door.json';

// She stands before the side gate. The world is 640x500: the light through the
// crack is at x = 340, the ring at 404. The window slides so that the crack
// reaches her face, and her drawing always runs off the left and lower edges.
const [, , WIDE, TALL] = map.frames.door;
const [, , , BUST] = map.frames.hero;
const [RING_X, RING_Y] = map.handle;
const CRACK = 340;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function listeningDoorLayout(width, height) {
  const scale = Math.max(1, width / WIDE, height / TALL, Math.min(width / 304, height / 164));
  const w = Math.min(WIDE, Math.ceil(width / scale)), h = Math.min(TALL, Math.ceil(height / scale));
  const left = Math.max(w - WIDE, Math.min(Math.round(w * .77) - RING_X, -90));
  const top = clamp(Math.round(RING_Y - h * .5), 0, TALL - h);
  return {
    scale, w, h, place: [left, -top],
    seat: [Math.min(-2, left + CRACK - 247), Math.max(RING_Y - 100 - top, h - BUST)],
  };
}
