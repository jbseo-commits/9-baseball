import { placeLayer, WORLD_LAYER } from './stage-layers.js';
import { Graphics } from 'pixi.js';

// Ground plane only, behind feet and shadows. No combat RNG or screen-space effects.
function stoneFor(key) {
  if (['cinder', 'ashroad', 'flats', 'ironmile', 'kiln', 'ash', 'camp'].includes(key))
    return { dark: 0x251920, face: 0x744838, rim: 0xffad60, wet: false };
  if (key === 'gate') return { dark: 0x101c29, face: 0x43606a, rim: 0xffd594, wet: true };
  return { dark: 0x101924, face: 0x335568, rim: 0x98eadf, wet: true };
}

const px = Math.round;
function chip(g, x, y, w, h, color, alpha) {
  g.rect(px(x), px(y), w, h).fill({ color, alpha });
}

// Foreshortened seams split in opposite directions. Each ledge catches a broken lip of light.
function split(g, { x, y, age }, ink) {
  const fade = Math.min(1, (.68 - age) * 3);
  const reach = Math.min(10, 2 + Math.floor(age * 100));
  for (const side of [-1, 1]) {
    let a = x, b = y;
    for (let i = 0; i < reach; i++) {
      const width = 2 + (i * 7 + side) % 5;
      const left = a - (side < 0 ? width : 0);
      chip(g, left, b, width + 1, i < 3 ? 2 : 1, ink.dark, fade * .92);
      if (i % 3 !== 1) chip(g, left, b - 1, width, 1, ink.rim, fade * .46);
      a += side * width;
      b += i % 4 === 1 ? -side : side;
    }
  }
}

function scatter(g, burst, ink) {
  const { age, x, y, direction, force, big } = burst;
  if (big) split(g, burst, ink);
  const count = big ? 18 : px(10 * force);
  for (let i = 0; i < count; i++) {
    const seed = (i * 37 + x) % 53;
    const t = age / (.21 + force * .13 + seed * .002);
    if (t >= 1) continue;
    const solid = i % 3 === 0;
    const side = big && i % 3 === 1 ? -direction : direction;
    const a = x + side * (seed % 9 + (20 + seed) * force * t);
    const floor = y + (i * 5 % 9) - 4;
    // A short second hop after the stone hits the ground.
    const bounce = solid && t > .74;
    const u = solid ? (bounce ? (t - .74) / .26 : t / .74) : t;
    const rise = (7 + seed % 23) * force * (bounce ? .12 : 1);
    const b = floor - 4 * rise * u * (1 - u);
    const fade = Math.min(1, (1 - t) * 3.5);
    if (solid) {
      const w = 2 + (seed + Math.floor(t * 6)) % (big ? 4 : 2);
      chip(g, a, floor, w + 1, 1, ink.dark, .44 * fade);
      chip(g, a, b, w, w > 3 ? 3 : 2, ink.dark, fade);
      chip(g, a + 1, b - 1, w - 1, 2, ink.face, fade);
      chip(g, a + 1, b - 1, w - 1, 1, ink.rim, .85 * fade);
    } else if (ink.wet) {
      chip(g, a, b, t > .87 ? 4 : 1, t < .28 ? 2 : 1, ink.rim, .78 * fade);
    } else {
      chip(g, a, b + (floor - b) * .6, 2 + px(t * 6), 2, ink.rim, .38 * fade);
    }
  }
}

export class StoneResponse {
  constructor(stage, key) {
    this.stage = stage;
    this.ink = stoneFor(key);
    this.bursts = [];
    this.g = new Graphics();
    this.g.eventMode = 'none';
    placeLayer(stage.world, this.g, WORLD_LAYER.STONE);
  }

  emit(x, y, direction, force, big = false) {
    if (this.bursts.length >= 3) this.bursts.shift();
    this.bursts.push({ x: px(x), y: px(y) + 3, direction, force, big, age: 0 });
  }

  cue(c, point) {
    if (!point) return;
    const { hero, archer } = this.stage;
    if (c.type === 'outline') {
      const big = ['heavy', 'mastery', 'finisher'].includes(c.kind);
      this.emit(point.x, point.feetY ?? archer.y, 1, big ? 1.12 : .72, big);
    } else if (c.type === 'contact' && !c.ground && !c.pierceGuard && ['guard', 'parry'].includes(c.kind)) {
      this.emit(hero.x - 13, hero.y, -1, c.kind === 'parry' ? .68 : .44);
    }
  }

  render(stage, dt) {
    if (!stage.script || stage.marksHidden || stage.reducedMotion) return this.reset();
    const step = stage.move?.hero;
    if (step && this.step !== step && Math.abs(step[1] - step[0]) > 1) {
      const back = Math.sign(step[0] - step[1]);
      this.emit(step[0] + 14 * back, stage.hero.y, back, .76);
    }
    this.step = step;
    if (!this.bursts.length) return;
    this.g.clear();
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const burst = this.bursts[i];
      burst.age += dt * stage.speed;
      if (burst.age >= (burst.big ? .68 : .46)) this.bursts.splice(i, 1);
      else scatter(this.g, burst, this.ink);
    }
  }

  reset() {
    this.step = null;
    if (this.bursts.length) this.g.clear();
    this.bursts.length = 0;
  }

  destroy() {
    if (!this.g.destroyed) this.g.destroy();
    this.stage = null;
    this.bursts.length = 0;
  }
}
