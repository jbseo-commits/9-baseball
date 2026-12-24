import { Sprite, Texture } from 'pixi.js';
import { Rng } from '../../vendor/pixelfx/core/index.js';
import { makeCanvas } from './pixel-layer.js';
import { stainColors } from './impact-debris.js';

// A single reusable cel per fighter. The current frame's white silhouette
// clips the split and drips at the edges of the actual armour or clothing.
export class Wound {
  constructor(actor) {
    const size = actor.white.texture.width;
    const canvas = makeCanvas(size, size);
    this.g = canvas.getContext('2d');
    this.tex = Texture.from(canvas, true);
    this.tex.source.scaleMode = 'nearest';
    this.sprite = new Sprite(this.tex);
    this.sprite.anchor.copyFrom(actor.sprite.anchor);
    this.sprite.eventMode = 'none';
    actor.view.addChild(this.sprite);
  }

  apply(actor, hit, age) {
    const s = this.sprite;
    s.visible = true;
    s.rotation = actor.sprite.rotation;
    s.skew.x = actor.sprite.skew.x;
    s.scale.copyFrom(actor.sprite.scale);
    s.alpha = hit.lethal ? .94 : .88 * Math.min(1, (.67 - age) / .25);
    const step = hit.solid ? 5 : Math.min(5, Math.floor(age * 13));
    const mask = actor.white.texture;
    if (this.hit === hit && this.mask === mask && this.step === step) return;
    this.hit = hit;
    this.mask = mask;
    this.step = step;
    const { row, i } = actor.cur;
    const contact = hit.dir < 0 ? actor.art.socketsAt(row, i)[hit.zone] : actor.art.pointsAt(row, i).chest;
    const ctx = this.g;
    const { x, y, width, height } = mask.frame;
    const { trim, orig = mask.frame } = mask; // 몸 크기로 잘라 둔 그림은 칸 안의 제자리에 놓는다
    ctx.clearRect(0, 0, orig.width, orig.height);
    drawWound(ctx, contact, hit, step);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask.source.resource, x, y, width, height, trim?.x ?? 0, trim?.y ?? 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    this.tex.source.update();
  }
}

function drawWound(g, centre, hit, step) {
  const inks = stainColors(hit.material).map(c => '#' + c.toString(16).padStart(6, '0'));
  const rng = new Rng(hit.seed);
  const reach = hit.lethal ? 16 : 10;
  const slope = hit.dir * (hit.finisher ? -.78 : -.46);
  const dot = (x, y, w, h, shade) => {
    g.fillStyle = inks[shade];
    g.fillRect(Math.round(centre.x + x), Math.round(centre.y + y), w, h);
  };
  for (let x = -reach; x <= reach; x++) {
    const y = slope * x + Math.sin(x * .7) + rng.range(-1, 1);
    const d = Math.round((1 - Math.abs(x / reach)) * (hit.solid ? 2 : 4));
    dot(x, y - 1, 1, d + 2, 0);
    dot(x, y, 1, Math.max(1, d), hit.solid ? 1 : 2);
    if (rng.range(0, 1) < .6) dot(x, y - 1, 1, 1, hit.solid ? 4 : 3);
    if (x % 7 === 0) {
      const n = Math.floor(step * rng.range(1.2, 3.6));
      for (let j = 1; j <= n; j++) {
        const dx = hit.solid ? (x > 0 ? j : -j) * .69 + Math.sin(j) : Math.sin(j * .3);
        dot(x + dx, y + j, 2, 1, hit.solid ? 0 : 1);
        dot(x + dx, y + j, 1, 1, hit.solid ? 3 : 2);
      }
      if (n && !hit.solid) dot(x, y + n, 2, 2, 2);
    }
  }
}
