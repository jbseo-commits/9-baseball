// Coordinates measured on the 480x270 expedition painting. The old gate's
// moon, rifts and second flame belong to the separate prologue scene.
const sunset = {
  // At a 20:9 crop the sun sat directly underneath the health gauge.
  // The far enemy stands at y=214. Leave eight pixels of stone behind him.
  offset: 15,
  recipe: { groundY: 191, mid: [], fg: [], props: [], fx: [] },
  weather: { rain: false, thunder: false },
  shadow: 0x190f20,
  road: { left: 0xffc473, right: 0xffdb94 },
  life: { key: 0xffce96, keyMix: .23, haze: 0x863f38, hazeAlpha: .055,
    motes: 'dust', colors: [0xf89641, 0xffcc77, 0xe17b27], birds: false },
  lights: [
    { x: 172, y: 79, color: 0xffce74, r: 29, floor: 195, reflectionX: 217 },
    { x: 356, y: 159, color: 0xff8028, r: 18, floor: 192 },
    { x: 419, y: 139, color: 0xffb85a, r: 23, floor: 191 },
  ],
  fx: { flames: [{ x: 356, y: 162, w: 7, h: 11, embers: 5, wind: true }] },
};

export function gateAtDusk(open, key, enabled = true) {
  return open && key === 'gate' && enabled ? sunset : null;
}

// One gust passes across the court, visible first in the tree and then in
// the pennant. This clock never consumes a gameplay random number.
export function gust(t, x) {
  const u = t - x / 185;
  return .54 + .28 * Math.sin(u * 1.62) + .18 * Math.sin(u * 3.26 + .7);
}

export function leafAt(i, t, near) {
  const cycle = (near ? 5.9 : 9.3) + (i * 13 % 7) * .48;
  const u = (t / cycle + i * .618034 + (near ? .37 : 0)) % 1;
  const phase = u * 21 + i * 2.1;
  const start = (i * 79) % 191 - (near ? 76 : 4);
  const drift = u * (near ? 425 : 227);
  const wind = gust(t, start + drift);
  return {
    x: Math.round(start + drift + (6 + wind * 10) * Math.sin(phase)),
    y: Math.round((near ? 278 : 209) * u + 5 * Math.sin(phase * 1.6) - 7),
    turn: (Math.floor(t * 7 + i * 4) % 8),
    alpha: Math.max(0, Math.min(1, (1 - u) * 9, u * 14)),
  };
}
