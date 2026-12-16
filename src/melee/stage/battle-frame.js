// Keep the scene in one coordinate system. The reserved hand area changes
// the framing, never the aspect ratio of a fighter or a card's hit target.
export function battleFrame(width, height, hand, W = 480, H = 270, desktop = false) {
  const usable = Math.max(1, height - hand);
  const scale = Math.min(Math.max(1, width) / W, usable / H);
  const x = Math.round((width - W * scale) / 2);
  const centre = (usable - H * scale) / 2;
  // On the scaled desktop board, feet settle at y=230 and the hand
  // starts 55 world pixels above the board's lower edge. Lift the play
  // plane just enough to leave a two-pixel gap, without shrinking actors.
  const y = Math.round(desktop ? centre + (H - 230 - 55 - 2) * scale : centre);
  // One extra world pixel covers subpixel floors at fractional DPR.
  const screen = {
    x: Math.floor(-x / scale) - 1, y: Math.floor(-y / scale) - 1,
    w: Math.ceil(width / scale) + 3, h: Math.ceil(height / scale) + 3,
  };
  return { scale, x, y, screen };
}

// Reflect only the margins, break up the lower reflection at pixel
// intervals, and sink distant details into the frame colour of this arena.
export function reflectionRow(n, height) {
  const ripple = Math.sin(n * .47) + Math.cos(n * 2.21);
  return {
    source: Math.max(0, height - 1 - n),
    drift: Math.round(Math.min(1, n / 24) * (ripple * 4 + 2 * Math.sin(n * .14))),
    opacity: .28 * Math.max(0, 1 - n / 180) ** 2,
  };
}
