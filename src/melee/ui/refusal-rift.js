// A slit torn in the field, centred on the eyes. All distances below are
// logical pixels in a 400x198 strip. No battle RNG or full-screen textures.
const OPEN = [.08, .35, ...Array(14).fill(1), .94, .86, .75, .58, .32, .12, .03];
export const RIFT_MS = OPEN.length * 40;
const ink = '#09050c';
const blood = [ink, '#580c20', '#d52534', '#ff9866'];
const sap = [ink, '#50411b', '#b7b529', '#ffef9c'];
const round = Math.round;

// Repeatable clusters. Keep the torn edges still through the hold.
const grain = i => ((i * 173 + i * i * 23) % 557) / 557;
function filament(ctx, x, y, dx, dy, length, color) {
  ctx.fillStyle = color;
  for (let i = 0; i <= length; i++) ctx.fillRect(round(x + dx * i), round(y + dy * i), 1, 1);
}

function tear(ctx, light, gap) {
  // Two independently torn edges; the red seam briefly burns on the tips.
  for (let x = 0; x < 400; x++) {
    const flank = Math.abs(x - 200) / 200;
    for (const side of [-1, 1]) {
      const i = side < 0 ? x : 400 - x;
      const notch = grain(i >> 4) * 6 + grain(i >> 2) * 4 + grain(i) * 3;
      const spike = ((i + 13) % 39) ** 2 / 92 * flank;
      const radius = (side < 0 ? 68 : 50) - flank * 12 - notch + spike;
      const y = round(91 + (200 - x) * .028 + side * radius * gap);
      ctx.clearRect(x, y, 1, side * 200);
      const tooth = round((3 + grain(i >> 1) * 6 + spike) * gap);
      ctx.fillStyle = ink;
      ctx.fillRect(x, y - side * tooth, 1, side * (tooth + 5));
      ctx.fillStyle = light[grain(i >> 3) > .71 ? 2 : 1];
      ctx.fillRect(x, y + side * 3, 1, side * (1 + round(notch / 4)));
      if (grain(i) < .18) ctx.fillRect(x, y + side * round(7 + notch), 1, side * 2);
    }
  }
}

// Tension releases from the centre out. Wire splinters travel along the
// severed ends before the heavier droplets fall away from the face.
function recoil(ctx, colors, tick, fear) {
  const t = Math.min(1, tick / 10);
  const release = 1 - (1 - t) ** 3;
  for (const sign of [-1, 1]) {
    for (let n = 0; n < 28; n++) {
      const j = n + (sign === 1 ? 90 : 0);
      const dir = n % 2 ? 1 : -1;
      const slope = (grain(j) * .65 + .08) * dir;
      const d = 18 + (40 + grain(j + 21) * 146) * release;
      const x = 200 + sign * d;
      const y = 90 + (d * slope + dir * 12) * release + t * t * (fear ? 19 : 9);
      const len = round((.1 + grain(j + 3)) * (1 - t) * (fear ? 25 : 55));
      if (len < 1) continue;
      filament(ctx, x, y, sign, slope, len, colors[1]);
      filament(ctx, x, y + 1, sign, slope, len * .76, colors[2]);
      if (n % 3 === 0) filament(ctx, x, y + 2, sign, slope, len * .46, colors[3]);
    }
  }
}

export function drawRift(ctx, face, fighter, frame) {
  const fear = fighter === 'liv';
  const colors = fear ? sap : blood;
  const gap = OPEN[frame] ?? 0;
  const kick = [0, 0, 4, -2, 1][frame] ?? 0;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 400, 198);
  if (face) ctx.drawImage(face, 0, (fear ? -3 : -11) + kick, 400, 167);
  tear(ctx, colors, gap);
  if (frame < 10) recoil(ctx, colors, frame, fear);
  // A second catch in Liv's gaze lands with the missed heartbeat.
  const glint = (fear ? [0, 0, 8, 5, 2, 0, 0, 11, 6, 3] : [0, 0, 20, 15, 9, 4])[frame];
  if (glint) {
    const [x, y] = fear ? [169, 73] : [147, 88];
    ctx.fillStyle = colors[3];
    ctx.fillRect(x - glint, y + kick, glint * 2, 1);
    ctx.fillStyle = '#fff6d9';
    ctx.fillRect(x, y + kick - (glint >> 2), 1, 1 + (glint >> 1));
  }
}
