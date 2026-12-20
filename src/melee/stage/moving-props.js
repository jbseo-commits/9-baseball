import { Rectangle, Sprite, Texture } from 'pixi.js';
import { makeCanvas } from './pixel-layer.js';
import { drawChain, drawGuidon, drawPier, drawStandard } from './court-cloth.js';
import { maple, poppies, relic, flock } from './roadside.js';

// Pack small native-pixel drawings into a single shared upload. Each
// sprite stays in its original camera band, with no per-frame texture churn.
const cells = [
  [0, 0, 160, 58], [160, 0, 91, 120], [0, 122, 120, 101], [121, 122, 120, 93],
  [252, 0, 61, 126], [0, 224, 320, 42], [253, 130, 40, 70],
];

export class MovingProps {
  constructor(stage, layers, sky, near) {
    this.sky = sky;
    this.near = near;
    this.pier = makeCanvas(61, 126);
    const stones = this.pier.getContext('2d');
    stones.translate(-423, -10);
    drawPier(stones);
    const sheet = makeCanvas(320, 266);
    this.ctx = sheet.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = Texture.from(sheet, true);
    this.atlas.source.scaleMode = 'nearest';
    this.maps = cells.map(cell => new Texture({ source: this.atlas.source, frame: new Rectangle(...cell) }));
    layers.pieces.forEach((s, i) => { s.texture = this.maps[i]; });
    this.flag = new Sprite(this.maps[4]);
    this.flag.position.set(423, 10);
    this.guidon = new Sprite(this.maps[6]);
    this.guidon.position.set(323, 55);
    this.birds = new Sprite(this.maps[5]);
    this.birds.position.set(28, 65);
    this.guidon.eventMode = this.flag.eventMode = this.birds.eventMode = 'none';
    const wall = stage.parallax.far;
    wall.addChildAt(this.flag, wall.getChildIndex(stage.bg) + 1);
    wall.addChildAt(this.guidon, wall.getChildIndex(this.flag) + 1);
    layers.vista.addChildAt(this.birds, layers.vista.getChildIndex(stage.ambient.glows[0]));
    this.update(0);
  }

  update(time) {
    const index = Math.floor(time * 12);
    if (index === this.index) return;
    this.index = index;
    const g = this.ctx, t = index / 12;
    g.clearRect(0, 0, 320, 266);
    for (const [i, [x, y, w, h]] of cells.entries()) {
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      if (i === 0) maple(g, this.near, t);
      if (i === 1) drawChain(g, t);
      if (i === 2) relic(g, this.near, t);
      if (i === 3) poppies(g, this.near, t);
      if (i === 4) {
        g.drawImage(this.pier, 0, 0);
        g.translate(-423, -10);
        drawStandard(g, t);
      }
      if (i === 5) {
        g.translate(-28, -65);
        flock(g, this.sky, t);
      }
      if (i === 6) drawGuidon(g, t);
      g.restore();
    }
    this.atlas.source.update();
  }

  destroy() {
    for (const s of [this.flag, this.birds, this.guidon]) if (!s.destroyed) s.destroy();
    for (const map of this.maps) map.destroy();
    this.atlas.destroy(true);
    this.ctx = this.pier = this.near = this.sky = null;
  }
}
