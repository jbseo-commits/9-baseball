// The arrow point, the glove and the boundary on the stone must fit the
// same visible window. Extend the paving rather than stretching the hand.
export function traceLayout(width, height) {
  const scale = Math.max(width / 606, height / 383, Math.min(width / 200, height / 119));
  const w = Math.ceil(width / scale), h = Math.ceil(height / scale);
  const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
  return {
    scale, w, h, floor: [cx - 305, cy - 194],
    hand: [cx - 100, cy - 78],
  };
}
