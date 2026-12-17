import { Graphics } from 'pixi.js';
import { gust, leafAt } from './sunset-model.js';

const rust = [0xd84b1c, 0xa31c13, 0xff9626, 0xd13912];
const leaf = [
  ['..x..', 'x.xx.', '.#x#+', '..#..'],
  ['..xx.', '.x#+.', '.#x..', '#....'],
  ['....+', '.xxx.', '##...'],
  ['...x.', '.x#+.', '..##.', '...#.'],
];

// Three values and a transparent silhouette. The narrow side catches the sun
// for just one cel. Even the leaves nearest the camera use integer pixels.
function flutter(g, i, t, near) {
  const { x, y, turn, alpha } = leafAt(i, t, near);
  const rows = leaf[turn % 4], reverse = turn >= 4;
  const color = rust[i % rust.length];
  const k = near ? 2 : 1;
  for (let j = 0; j < rows.length; j++) {
    for (let col = 0; col < 5; col++) {
      const c = rows[j][col];
      if (c === '.') continue;
      const ink = c === '+' ? 0xffc84a : c === 'x' ? color : 0x631521;
      g.rect(x + (reverse ? 4 - col : col) * k, y + j * k, k, k).fill({ color: ink, alpha });
    }
  }
}

// The remains of a red sash caught on the arrows of the abandoned cart.
function pennant(g, t) {
  const tension = gust(t, 60);
  const len = 21 + Math.round(8 * tension);
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const y = 154 + Math.round(u * (4 - tension * 8 + 3 * Math.sin(t * 5 - u * 8)));
    const width = i > len - 6 ? 2 : 4;
    const light = Math.sin(u * 9 - t * 5);
    g.rect(58 + i, y, 1, width + 1).fill(0x541223);
    g.rect(58 + i, y, 1, width - 1).fill(light > .15 ? 0xd9351b : 0x931825);
    if (light > .64) g.rect(58 + i, y, 1, 1).fill(0xff913a);
    if (i > len - 7 && i < len - 2) g.rect(58 + i, y + 3, 1, 1).fill(0x9a1920);
  }
}

function water(g, t) {
  // Broken glints stay within the reflection painted into the paving stones.
  for (let j = 0; j < 23; j++) {
    const n = j % 8;
    const wave = Math.sin(j * 9 + t * (1.65 + (j % 3) * .35));
    if (wave < -.32) continue;
    const y = [195, 199, 204, 212, 217, 226, 236, 241][n] + (j % 3);
    const x = 215 + Math.round(13 * Math.sin(j * 30.2) + n + wave * 4);
    const width = Math.round((1 + wave) * (2 + j % 5));
    g.rect(x, y, width, 1).fill({ color: 0xffce62, alpha: .38 + wave * .3 });
    if (wave > .64) g.rect(x + 2, y, 1 + j % 4, 1).fill(0xfff6c4);
  }
  for (let i = 0; i < 3; i++) {
    const u = (t * .48 + i * .36) % 1;
    if (u > .45) continue;
    const x = [58, 199, 421][i], y = [226, 214, 193][i];
    const r = Math.round(1 + u * 24);
    const ink = { color: 0xffc473, alpha: .42 - .9 * u };
    for (const s of [-1, 1]) {
      g.rect(x - r, y + s, r * 2, 1).fill(ink);
      g.rect(x + s * (r + 1), y, 2, 1).fill(ink);
    }
  }
}

// Each fulfilled promise hangs a tiny lamp on the broken wall. Draw them
// behind both fighters, in the same band as the stone, never in the HUD.
export function homeLights(g, t, count) {
  const wall = [[194, 149], [283, 149], [160, 149], [313, 149], [124, 149], [211, 158],
    [177, 158], [267, 158], [142, 158], [299, 158], [105, 158], [91, 149]];
  for (let i = 0; i < Math.min(count, wall.length); i++) {
    const [x, y] = wall[i];
    const wind = Math.round(gust(t - .15, x) * 1.5);
    const glow = .14 + .04 * Math.sin(t * 6 + i * 4);
    g.rect(x - 5, y - 5, 11, 10).fill({ color: 0xff8e24, alpha: glow });
    g.rect(x - 2, y - 3, 5, 7).fill(0x512321);
    g.rect(x - 3, y - 3, 7, 1).fill(0x361f21);
    g.rect(x - 1, y - 2, 3, 5).fill(0xff963a);
    g.rect(x, y, 1, 2).fill(0xffeda3);
    g.rect(x + wind, y - 1, 1, 2).fill(0xffde74);
  }
}

export class GateWind {
  constructor(parallax, reducedMotion, depth, lights = 0) {
    this.lights = lights;
    this.still = reducedMotion;
    this.floor = parallax.far.addChild(new Graphics());
    this.air = parallax.atmos.addChild(new Graphics());
    if (depth) this.front = parallax.front.addChild(new Graphics());
    for (const g of [this.floor, this.air, this.front]) if (g) g.eventMode = 'none';
    this.update(0);
  }

  update(time) {
    const frame = this.still ? 0 : Math.floor(time * 12);
    if (this.frame === frame) return;
    this.frame = frame;
    const t = frame / 12;
    water(this.floor.clear(), t);
    pennant(this.floor, t);
    if (this.lights) homeLights(this.floor, t, this.lights);
    this.air.clear();
    this.front?.clear();
    for (let i = 0; i < 11; i++) flutter(this.air, i, t, false);
    if (this.front) for (let i = 0; i < 3; i++) {
      // A foreground leaf only crosses the outer margins. Keep the centre
      // behind the fighters, even during a tight parry or a camera snap.
      const { x, y } = leafAt(i, t, true);
      flutter(x < 35 || x > 445 || y > 244 ? this.front : this.air, i, t, true);
    }
  }

  destroy() {
    for (const g of [this.floor, this.air, this.front]) if (g && !g.destroyed) g.destroy();
  }
}
