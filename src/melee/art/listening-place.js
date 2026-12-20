// The place fills only the space above the conversation. Keep the eyes,
// the handle and the far seat in the same field as the phone turns.
export function recallLayout(width, height) {
  const scale = Math.max(width / 542, height / 366, Math.min(width / 234, height / 129));
  const w = Math.round(width / scale);
  const h = Math.round(height / scale);
  const eye = Math.min(108, Math.round(w * .25));
  const y = Math.floor(h * .52);
  const x = Math.min(232, Math.round(w * .58));
  const hit = Math.min(203, Math.round(h * .58));
  const sun = Math.min(308, Math.round(w * .675));
  const sail = y - 17 + Math.min(39, Math.floor(Math.max(0, h - 149) / 3));
  return {
    scale, w, h,
    listener: [eye - 109, y - 55],
    wall: [x - 232, hit - 205], ring: [x + 17, hit - 26], hand: [x - 149, hit - 18],
    water: [sun - 308, y - 218], empty: [sun - 84, sail],
    jetty: [w - 160, Math.max(sail + 70, h - 106)],
  };
}
