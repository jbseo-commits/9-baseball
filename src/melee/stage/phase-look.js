const clamp = n => Math.min(1, Math.max(0, n));

// Only scenery is graded. The small neutral wash takes saturation out
// of the sky while its tint pushes warm walls toward twilight.
export function planLight(amount, planning, dt, reduced) {
  if (reduced || amount == null) return Number(planning);
  return clamp(amount + (planning ? 1 : -1) * dt / .15);
}

export function backdropTint(mix) {
  const channel = n => Math.round(255 - n * mix);
  return channel(64) * 65536 + channel(47) * 256 + channel(26);
}

export function drawLock(g, point, age) {
  if (!point || age < 0 || age >= .15) return;
  const u = age / .15;
  const r = 9 + 12 * (1 - u) ** 2;
  const x = Math.round(point.x), y = Math.round(point.y);
  for (let q = 0; q < 4; q++) {
    const a = q * Math.PI / 2;
    g.arc(x, y, r, a + .13, a + 1.44).stroke({ width: 1.5, color: 0xffebbd, alpha: 1 - u ** 2 });
  }
}
