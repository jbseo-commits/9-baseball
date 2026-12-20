import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { gust } from './sunset-model.js';

// The bar and the exposed pole are part of each painting. Only cloth takes
// the travelling fold. Dimensions and pole edges are native texture pixels.
const banners = {
  'mid-war-banner':  { pole: 20, split: 76, hem: 83, width: 43 },
  'mid-blue-banner': { pole: 23, split: 64, hem: 87, width: 51 },
};

// Pivot x, maximum radians, frequency and response delay. A hook carries
// through a gust longer than the short pendulums on the paired lamp post.
const pendulums = {
  'mid-foundry-chain': [18.5, .042, 2.62, .36],
  'mid-gibbet-cage': [19.5, .024, 1.93, .64],
  'mid-ash-lantern': [14, .056, 2.87, .23],
  'fg-chandelier': [40, .018, 1.75, .76],
};

export class PropWind {
  constructor(textures, still) {
    this.textures = textures;
    this.still = still;
    this.folds = [];
    this.hangers = [];
  }

  mount(art, id, x, y) {
    const banner = banners[id];
    const post = id === 'mid-double-lantern-post';
    if (this.still || (!banner && !post) ||
        (banner && (art.width !== banner.width || art.height !== 92)) ||
        (post && (art.width !== 56 || art.height !== 108))) {
      const s = new Sprite(art);
      s.position.set(x, y);
      if (!this.still && pendulums[id]) this.hang(s, x, ...pendulums[id]);
      return s;
    }

    const root = new Container();
    root.position.set(x, y);
    // Crops own only their view. ParallaxStage disposes them alongside
    // the flame frames, leaving the shared Assets texture intact.
    const cut = (left, top, w, h) => {
      const frame = new Rectangle(art.frame.x + left, art.frame.y + top, w, h);
      const t = new Texture({ source: art.source, frame });
      this.textures.push(t);
      const piece = root.addChild(new Sprite(t));
      piece.position.set(left, top);
      return piece;
    };

    if (post) {
      cut(0, 0, 56, 24);
      cut(17, 24, 22, 26);
      cut(0, 50, 56, 58);
      this.hang(cut(0, 24, 17, 26), x, 8.5, .083, 4.34, .12);
      this.hang(cut(39, 24, 17, 26), x + 39, 8.5, .077, 4.09, .18);
    } else {
      const { pole, split, hem, width } = banner;
      cut(0, 0, width, 26);
      cut(pole, split, 3, 92 - split);
      // Paired two-pixel wefts preserve the emblem and the original tears.
      // Below the split the loose tails pass in front of the fixed staff.
      for (let row = 26; row < hem; row += 2) {
        const u = (row - 26) / (hem - 26);
        const ranges = row < split ? [[0, width]] : [[0, pole], [pole + 3, width - pole - 3]];
        for (const [left, w] of ranges) {
          const s = cut(left, row, w, Math.min(2, hem - row));
          this.folds.push({ s, left, u, x: x + pole });
        }
      }
    }
    return root;
  }

  hang(s, x, pin, amplitude, rate, lag) {
    s.anchor.set(pin / s.width, 0);
    s.x += pin;
    this.hangers.push({ s, x: x + pin, amplitude, rate, lag });
  }

  update(t) {
    if (this.still) return;
    for (const { s, x, amplitude, rate, lag } of this.hangers) {
      const phase = t - x / 185 - lag;
      const wind = gust(t - lag, x);
      s.rotation = -amplitude * (.74 * (wind * 2 - 1) + .36 * Math.sin(phase * rate));
    }
    const frame = Math.floor(t * 12);
    if (frame === this.frame) return;
    this.frame = frame;
    for (const { s, left, u, x } of this.folds) {
      const time = frame / 12 - .64 * u;
      const wind = gust(time, x);
      const roll = Math.sin((time - x / 185) * 5.1 - u * 2);
      s.x = left + Math.round(u * ((wind - .35) * 5.4 + roll * (1 + wind)));
    }
  }

  destroy() {
    this.hangers.length = this.folds.length = 0;
  }
}
