import { placeLayer, WORLD_LAYER } from './stage-layers.js';
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { glowTexture } from './ambient-light.js';
import { fieldBeat, fieldBounds, fieldPlan } from './field-score.js';

const clamp = v => Math.min(1, Math.max(0, v));
const px = Math.round;
const ink = {
  draw: [0xff5129, 0xffbe6d],
  guard: [0x328cff, 0xb5efff],
  parry: [0xff922c, 0xfff3a5],
  hero: [0xfe143e, 0xffbc71],
  moon: [0x7c5cff, 0xe4dbff], // 달빛 관통
  liv: [0xffa821, 0xfff0bd], // 되돌리고 베는 빛. 막기는 위의 guard 색이다
};

function shine(s, x, y, rx, ry, tint, strength, angle = 0) {
  s.position.set(x, y);
  s.scale.set(rx / 112, ry / 89.6);
  s.tint = tint;
  s.alpha = clamp(strength);
  s.rotation = angle;
}

// Broken light under the feet. The wet highlights spread toward the
// viewer, separated by dark seams across the flagstones.
function glints(g, x, floor, spread, color, strength, drift) {
  for (let i = 0; i < 27; i++) {
    const n = i / 27;
    const width = (6 + i * 17 % 29) * (.72 + .42 * n) * Math.sqrt(spread);
    const shift = (i * 53 % 71 - 35) * (.24 + n) * spread;
    const y = px(floor - 9 + 1.6 * i + n * n * 34);
    const left = px(x + shift - width * .5 + Math.sin(i * 13 + drift) * 3);
    const alpha = strength * (1 - n) ** 1.52 * (i % 4 ? .54 : 1);
    g.rect(left, y, px(width), i % 3 ? 1 : 2).fill({ color, alpha });
  }
}

// Telegraph direction with the air around the duel, leaving the middle
// clear for the real weapon, projectiles, numbers and the nine sockets.
function wake(g, near, x, y, floor, b, color, edge, u, strength, kind, hook) {
  const out = 1 - (1 - u) ** 3;
  const push = kind === 'return' ? 1 : -1;
  const draw = kind === 'draw';
  const radius = draw ? 1 - out : out;
  const reach = Math.max(150, push > 0 ? b.x + b.w - x : x - b.x);
  for (let i = 0; i < 22; i++) {
    const slope = (i * 53 % 97 - 52) / 92;
    const d = (.08 + .84 * radius) * (.3 + i * 43 % 79 / 80) * reach;
    const len = (i % 5 ? .08 : .39) * reach * (1 - u);
    const start = x + push * d;
    const top = y + slope * d;
    const tip = start + len * push;
    const hard = i % 5 !== 0;
    const width = hard ? .6 : 3.6;
    g.poly([start, top, tip, top + len * slope, start, top + width])
      .fill({ color: hard ? edge : color, alpha: strength * (hard ? .95 : .5) });
  }
  if (draw) return;
  // Two travelling crests leave the impact at different speeds.
  for (const side of [-1, 1]) {
    const r = (side === push ? .75 : .47) * b.w * out;
    const offset = r * .1;
    const lip = f => floor + 2 + Math.sin(f * Math.PI) * (7 + 12 * u) - 10 * f;
    for (let j = 0; j < 16; j++) {
      const f = j / 16;
      const x0 = x + side * (offset + (r - offset) * f);
      const end = x0 + side * (r - offset) * (j % 5 === 2 ? .039 : .063);
      const y0 = lip(f), y1 = lip(f + 1 / 16);
      const w = (1 - u) * (1 + 1.9 * Math.sin(f * Math.PI));
      g.poly([x0, y0, end, y1, end, y1 + w, x0, y0 + w])
        .fill({ color: j % 5 === 1 ? edge : color, alpha: strength * .83 });
    }
  }
  // Flecks in the near plane surge past the frame. Leave the central
  // half free even on narrow phones.
  for (let i = 0; i < 26; i++) {
    const f = (i * 41 % 67) / 67;
    const left = i % 2 === 0;
    const x0 = b.x + b.w * (left ? .25 - f * .26 : .75 + f * .26) + push * (out - .52) * 41;
    const y0 = b.y + b.h * (.08 + (i * 31 % 47) / 54) - 50 * out * (hook ? 1 : .6);
    const w = (i % 4 ? 5 : 21) * (1 - u) * push;
    const v = hook ? -Math.abs(w) * .54 : w * .21;
    near.poly([x0, y0, x0 + w, y0 + v, x0 + w * .35, y0 + v * .35 + 2])
      .fill({ color: i % 3 ? edge : color, alpha: strength * (i % 4 ? 1 : .64) });
  }
}

export class FieldLight {
  constructor(stage) {
    this.hook = stage.heroArt.id === 'liv';
    this.texture = glowTexture(112, 4);
    this.back = new Container();
    this.back.eventMode = 'none';
    this.shade = new Sprite(Texture.WHITE);
    this.shade.tint = 0x06091b;
    this.back.addChild(this.shade);
    const light = () => {
      const lamp = new Sprite(this.texture);
      lamp.anchor.set(.5);
      lamp.blendMode = 'add';
      this.back.addChild(lamp);
      return lamp;
    };
    this.left = light();
    this.right = light();
    this.pool = light();
    this.burst = light();
    this.shaft = light();
    this.stone = light();
    this.sky = new Graphics();
    this.back.addChild(this.sky);
    this.near = new Graphics();
    this.near.eventMode = 'none';
    placeLayer(stage.world, this.back, WORLD_LAYER.FIELD_BACK);
    placeLayer(stage.world, this.near, WORLD_LAYER.FIELD_NEAR);
    this.reset();
  }

  reset() {
    this.beat = null;
    this.chain = 0;
    this.back.visible = this.near.visible = false;
    this.sky.clear();
    this.near.clear();
  }

  cue(cue, point) {
    const beat = fieldBeat(cue, this.chain);
    this.chain = beat?.chain || 0;
    this.beat = beat && { ...beat, x: point.x, y: point.y, age: 0 };
  }

  render(stage, dt) {
    const planning = !stage.script && stage.camera.mode === 'plan' && stage.state?.phase === 'plan' && stage.plan;
    const show = (planning || stage.script) && !stage.marksHidden && stage.accentBounds;
    if (!show) {
      if (this.back.visible) this.reset();
      return;
    }
    this.back.visible = true;
    this.near.visible = false;
    const g = this.sky.clear();
    this.near.clear();
    const b = fieldBounds(stage.accentBounds, stage.world);
    const h = stage.hero, a = stage.archer;
    const plan = planning ? fieldPlan(planning) : null;
    const t = stage.reducedMotion ? 0 : stage.realT;
    // Keep a little of the arena's light under the plan. A committed defence
    // still switches the hero to the same turquoise on every road.
    const heroLight = plan?.safe ? 0x19eec3 : stage.road?.left ?? 0x488dff;
    const enemyLight = plan?.safe ? 0x9990b7 : stage.road?.right ?? 0xff602b;
    const breathe = .026 * Math.sin(2.8 * t);
    const fill = (plan ? .43 : .22) * (stage.sunset ? .55 : 1);
    const energy = plan?.safe ? .17 + plan.links * .085 : 0;
    this.shade.position.set(b.x - 1, b.y - 1);
    this.shade.scale.set(b.w + 2, b.h + 2);
    this.shade.alpha = stage.sunset ? (plan ? .055 : .015) : (plan ? .2 : .09);
    shine(this.left, h.x - 21, h.y - 70, 157, 134, heroLight, fill + energy + breathe);
    shine(this.right, a.x + 18, a.y - 63, 138, 114, enemyLight, fill - breathe);
    shine(this.pool, h.x, h.y, 127, 22, heroLight, fill + energy);
    glints(g, h.x, h.y, 1.14, plan?.safe ? 0x71ffdf : stage.road?.left ?? 0x86d7ff, fill + energy, t * 2);
    glints(g, a.x, a.y, .89, plan?.safe ? 0xb39ada : stage.road?.right ?? 0xffb064, fill, t * 2 + 3);
    if (plan?.step) {
      // Advance is conditional. Lower odds dim the inlaid chevrons.
      const gap = a.x - h.x;
      for (let j = 0; j < 3; j++) {
        const x = h.x + gap * .5 + (j - 1) * 10;
        const y = (h.y + a.y) / 2 + 3;
        const k = (.68 + .29 * Math.sin(t * 5 - j)) * plan.step;
        g.poly([x - 6, y - 3, x + 2, y, x - 6, y + 3, x - 1, y]).fill({ color: 0xffdf8a, alpha: k });
      }
    }
    this.burst.alpha = this.shaft.alpha = this.stone.alpha = 0;
    if (!this.beat || !stage.script) return;
    const { x, y, kind, power, span, age } = this.beat;
    const u = clamp(age / span);
    this.beat.age += dt * stage.speed;
    if (u >= 1) { this.beat = null; return; }
    const outgoing = kind === 'return';
    const [color, edge] = ink[!outgoing ? kind : stage.cutPass?.move === 'heroMoon' ? 'moon' : stage.heroArt.id];
    const floor = outgoing || kind === 'draw' ? a.y : h.y;
    const weight = power * (1 - u) ** 1.55 * (stage.phrase ? .69 : 1);
    this.shade.alpha += .51 * weight;
    shine(this.burst, x, y, 196 + u * 215, 171, color, 1.4 * weight);
    shine(this.shaft, x, y, b.w * .91, 14 + u * 50, edge, .9 * weight, outgoing ? (this.hook ? -.22 : .18) : -.07);
    shine(this.stone, x, floor + 2, 164 + u * 223, 35, color, 1.58 * weight);
    glints(g, x, floor, 2.1 + 3 * u, edge, clamp(weight * 1.8), u * 8);
    this.near.visible = true;
    wake(g, this.near, x, y, floor, b, color, edge, u, clamp(weight), kind, this.hook);
  }

  destroy() { this.texture.destroy(true); }
}
