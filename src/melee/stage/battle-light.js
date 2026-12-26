import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { glowTexture } from './ambient-light.js';

// Draw all the long strokes in the combat plane. They remain attached to the
// actors through zoom, shake, letterboxing, and a change of orientation.
const scarlet = { shadow: 0x150519, deep: 0x7b092f, fire: 0xff2048, edge: 0xff704a, hot: 0xffedb6 };
const violet = { shadow: 0x0c0a22, deep: 0x33246e, fire: 0x7c5cff, edge: 0xb9a4ff, hot: 0xf6f0ff }; // 달빛 관통만 쓰는 색 (작가 확정 2026-12-26)
const tide = { shadow: 0x031222, deep: 0x005c66, fire: 0x00ebbc, edge: 0x74ffc8, hot: 0xf2ffcd };
const amber = { shadow: 0x160c03, deep: 0x7a4310, fire: 0xffa821, edge: 0xffd76a, hot: 0xfff6cf }; // 리브의 공격
const unit = x => Math.min(1, Math.max(0, x));
const out = t => 1 - (1 - unit(t)) ** 3;
const px = Math.round;

// Taper both ends rather than letting the camera crop a thick stroke.
function shard(g, x, y, dx, dy, half, color, alpha) {
  if (alpha < .012 || half <= 0) return;
  const k = half / (Math.hypot(dx, dy) || 1);
  const u = x + dx * .34, v = y + dy * .34;
  g.poly([px(x), px(y), px(u - dy * k), px(v + dx * k), px(x + dx), px(y + dy),
    px(u + dy * k), px(v - dx * k)]).fill({ color, alpha: unit(alpha) });
}

// A tilted crescent. Its width peaks behind the target, leaving the open
// side toward the hand. The front lip meets the floor on its return.
function curl(g, x, y, rx, ry, lean, start, turn, width, color, alpha) {
  if (alpha < .015 || turn < .05 || width < .35) return;
  const rim = [], inside = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, a = start - turn * u, c = Math.cos(a), s = Math.sin(a);
    const r = Math.sin(u * Math.PI) * width;
    rim.push(px(x + c * rx), px(y + s * ry - c * lean));
    if (i && i < 40) inside.push(px(y + s * (ry - r) - c * lean), px(x + c * (rx - r)));
  }
  g.poly(rim.concat(inside.reverse())).fill({ color, alpha: unit(alpha) });
}

function sword(g, front, x, y, floor, k, t, a, pal, finish) {
  const u = out(t / .185), open = .18 + .82 * u;
  const rise = finish ? .23 : .41;
  const r = (finish ? 510 : 365) * k;
  const origin = Math.min((floor - y) / rise, 174);
  const from = x - origin, base = y + origin * rise;
  const range = (origin + r) * open;
  const burn = a * (1 - unit(t / .37));
  // The two halves of the cleft travel at different speeds.
  for (const [dy, depth, hue, alpha] of [[0, 28, pal.deep, .7], [-2, 12, pal.fire, .95], [-1, 5, pal.edge, 1], [0, 2, pal.hot, 1]]) {
    shard(g, from, base + dy, range, -range * rise, depth * k, hue, alpha * a);
  }
  for (const side of [-1, 1]) {
    const d = side * (12 + 32 * u) * k;
    shard(g, from - 12, base + d, range * .83, -range * rise - d * .62,
      3 * k, pal.fire, a * .68);
  }
  // A second, thinner arc follows the rising shoulder into recovery.
  const turn = 2.7 * out(t / .26);
  const cx = x - 38 * k, cy = y + 3;
  curl(g, cx, cy, 163 * k, 67 * k, 42 * k, 1.05 - t, turn, 14 * k, pal.fire, a * .88);
  curl(g, cx, cy, 165 * k, 69 * k, 42 * k, 1.05 - t, turn, 3, pal.hot, a);
  shard(front, x - 50, y + 50 * rise, range * .7, -range * rise * .7, 2.4, pal.hot, burn);
}

function hookArc(g, front, x, floor, k, t, a, pal) {
  const u = out(t / .21);
  const width = (79 + 119 * u) * k, height = (32 + 65 * u) * k;
  const tilt = 36 * k;
  const iy = floor - 13 - height * .83;
  const turn = 3.53 * out((t + .027) / .245);
  const start = 2.95 - .64 * u - .75 * t;
  // A breaking crest grows up the far side and curls over, all behind the
  // bodies. A much shallower near edge races across the wet stone.
  for (const [outset, w, color, alpha] of [[5, 31, pal.deep, .86], [0, 19, pal.fire, .93],
    [0, 7, pal.edge, 1], [1, 2, pal.hot, .98], [12, 2, pal.edge, .75]]) {
    curl(g, x - 54 * k, iy, width + outset, height + outset, tilt, start, turn, w * k, color, a * alpha);
  }
  const sweep = 3.16 * out(t / .18);
  curl(front, x - 19, floor - 7, 142 * k, 15 * k, 9, 3.28 - t * 1.44, sweep, 5, pal.fire, a * .85);
  curl(front, x - 19, floor - 7, 143 * k, 16 * k, 9, 3.28 - t * 1.44, sweep, 1.8, pal.hot, a);
  for (let i = 0; i < 5; i++) {
    const f = out((t - .016 * i) / .16);
    const dx = (32 + 27 * i) * k, h = (62 + 14 * i) * k * f;
    const base = floor - 5, startX = x - 9 + dx;
    shard(g, startX, base, .52 * h, -h, 7 * k, pal.fire, a * f);
    shard(g, startX, base, .54 * h, -h, 2, pal.hot, a * f);
  }
}

function reflection(g, x, floor, size, a, t, pal, hook) {
  const r = size * out((t + .022) / .29);
  if (r < 1) return;
  for (let i = 0; i < 25; i++) {
    const side = i % 2 ? 1 : -1;
    const dy = (i * 17 % 29) - 10;
    const length = r * (.22 + (i % 8) * .093);
    const from = x + side * (r - length) * (.2 + .8 * unit(t / .4));
    shard(g, from, floor + dy, length * side, -dy * .2, i % 3 ? .8 : 2,
      i % 5 ? pal.fire : pal.hot, a * (.13 + .07 * (i % 6)));
  }
  // The fragments keep travelling after the pose stops. Both height
  // and the reflected glow fade as the fragments settle.
  for (let i = 0; i < 21; i++) {
    const v = (i * 41 % 29) / 29;
    const h = (.18 + .82 * v) * (hook ? 115 : 72);
    const age = unit((t - (i * 13 % 7) * .009) / (.31 + .22 * v));
    if (!age || age >= 1) continue;
    const side = (i % 3 === 0 ? -1 : 1);
    const dx = side * r * (.1 + (i * 7 % 19) / 24);
    const y = floor - 4 * age * (1 - age) * h;
    shard(g, x + dx, y, -side * (4 + 9 * v), (1 - 2 * age) * (hook ? 18 : 8),
      i % 5 ? 1.1 : 2, i % 3 ? pal.edge : pal.hot, a);
  }
}

// The dark sun in the cathedral sky opens only for a completed deck
// technique. Its two halves part along the stroke while both actors hold.
function eclipse(g, x, y, frame, pal, hook) {
  const { age, gather, fade } = frame;
  const split = out(age / .37);
  const force = age < 0 ? out((age + .32) / .32) : 1;
  const alpha = force * fade;
  if (alpha < .04) return;
  const tilt = hook ? -.86 : -.39;
  const r = 34 + 31 * force + 22 * split;
  for (const side of [-1, 1]) {
    const a = tilt + (side < 0 ? Math.PI : 0);
    const u = x + side * (hook ? 29 : 14) * split;
    const v = y + side * 23 * split;
    const arc = [];
    for (let i = 0; i <= 36; i++) {
      const t = a + Math.PI * i / 36;
      arc.push(px(u + r * Math.cos(t)), px(v + r * Math.sin(t)));
    }
    g.poly(arc).fill({ color: pal.shadow, alpha: .77 * alpha * (1 - .78 * split) });
    curl(g, u, v, r + 2, r + 2, 0, a + Math.PI, Math.PI, 5, pal.fire, alpha);
    curl(g, u, v, r + 3, r + 3, 0, a + Math.PI, Math.PI, 1.6, pal.hot, alpha);
    for (let i = 0; i < 13; i++) {
      const t = a + Math.PI * (i + .5) / 13;
      const c = Math.cos(t), s = Math.sin(t);
      const radius = r + 6 + (i % 3) * split * 11;
      const length = (i % 3 ? 6 : 23) * (.75 + .55 * gather + .94 * split);
      shard(g, u + radius * c, v + radius * s, c * length, s * length,
        i % 3 ? .9 : 2.5, i % 3 ? pal.hot : pal.edge, alpha * .74);
    }
  }
}

export class BattleLight {
  constructor(world, shadows, hero, fighter) {
    this.hook = fighter === 'liv';
    this.pal = this.hook ? tide : scarlet;
    this.back = new Container();
    world.addChildAt(this.back, world.getChildIndex(shadows));
    this.dark = new Sprite(Texture.WHITE);
    this.dark.tint = this.pal.shadow;
    this.dark.position.set(-800, -800);
    this.dark.scale.set(2100, 2100);
    this.back.addChild(this.dark);
    this.glow = glowTexture(144, 3);
    const lamp = () => {
      const s = new Sprite(this.glow);
      s.anchor.set(.5);
      s.blendMode = 'add';
      this.back.addChild(s);
      return s;
    };
    this.halo = lamp();
    this.foot = lamp();
    this.beam = lamp();
    this.sky = new Graphics();
    this.near = new Graphics();
    this.back.addChild(this.sky);
    world.addChildAt(this.near, world.getChildIndex(hero.view) + 1);
    this.reset();
  }

  reset() {
    this.back.visible = this.near.visible = false;
    this.hit = this.anchor = null;
  }

  render(frame, stage) {
    if (!frame) {
      if (this.back.visible) this.reset();
      return;
    }
    const { age, kind, strength, shade, gather, drive, light, fade } = frame;
    const { hook, sky, near } = this;
    const pal = hook && kind !== 'support' ? amber : stage.cutPass?.move === 'heroMoon' && kind !== 'support' ? violet : this.pal;
    this.dark.tint = pal.shadow;
    const h = stage.hero, support = kind === 'support';
    const floor = support ? h.y : stage.archer.y;
    const planted = h.plant ?? h.view;
    const target = support ? { x: planted.x, y: floor - 55 }
      : kind === 'riposte' && age >= 0 ? stage.counterPoint(stage.actorT) : stage.archerPoint('chest');
    if (frame.beat !== this.hit && age >= 0) {
      this.hit = frame.beat;
      this.quiet = (kind === 'cut' || kind === 'mastery' || kind === 'riposte') && !!stage.heroArt?.quiet?.has(h.pose);
      const blade = h.bladeTrace;
      const tip = blade?.phase === 'strike' && (kind === 'cut' || kind === 'mastery') && blade.tips[blade.primary];
      this.anchor = { x: tip ? tip.x : target.x, y: tip ? tip.y : target.y };
    }
    const { x, y } = age < 0 ? target : this.anchor;
    this.back.visible = this.near.visible = true;
    this.dark.alpha = shade;
    sky.clear();
    near.clear();
    const k = strength, power = Math.min(1, k * (drive + light));
    const centre = planted.x + (x - planted.x) * drive;
    this.halo.position.set(centre, y);
    this.halo.scale.set(.5 + 1.3 * drive, .45 + .725 * drive);
    this.halo.tint = pal.fire;
    this.halo.alpha = unit(.5 * gather + power);
    this.foot.position.set(centre, floor + 1);
    this.foot.scale.set(.55 + 1.95 * drive, .105 + .335 * drive);
    this.foot.tint = hook ? pal.fire : pal.edge;
    this.foot.alpha = unit(.38 * gather + 1.15 * power);
    this.beam.position.set(x, y);
    this.beam.rotation = hook ? -.04 : -.37;
    this.beam.scale.set(2.5 * k, .07 + light * .255);
    this.beam.tint = pal.edge;
    this.beam.alpha = unit(light * k);
    if (kind === 'mastery') {
      if (this.sun?.beat !== frame.beat) {
        this.sun = { beat: frame.beat, x: (stage.hero.x + stage.archer.x) / 2, y: floor - 84 };
      }
      eclipse(sky, this.sun.x, this.sun.y, frame, pal, hook);
    }
    if (age < 0) {
      const side = hook ? 1 : -1;
      for (let i = 0; i < 7; i++) {
        const d = (i * 53 % 79) - 47;
        const drift = 55 * (1 - gather);
        shard(sky, planted.x - 32 - drift, floor - 54 + d, -120 - i * 16, d * side,
          i === 3 ? 3 : 1, i % 3 ? pal.fire : pal.edge, gather * .58);
      }
      return;
    }
    if (support) {
      // A defensive technique opens over its owner. No enemy contact.
      const u = out(age / .28);
      curl(sky, x, y, 66 + 35 * u, 71 + 12 * u, 0, 2.81, 5.52 * u, 7, pal.edge, fade);
    } else if (kind === 'riposte') {
      // The final return breaks past the far shoulder. A second, lower
      // wave and the reflection keep moving while the feet are planted.
      const sweep = out(age / .19), a = fade * (1 - unit(age / .32));
      const slope = hook ? -.15 : .18;
      const reach = 84 + 116 * sweep;
      for (const [dy, width, ink, gain] of [[0, 13, pal.deep, .72], [0, 6, pal.fire, .92], [-1, 2, pal.hot, .94]]) {
        shard(sky, x - 68, y - slope * 68 + dy, reach + 68, (reach + 68) * slope, width, ink, a * gain);
      }
      const u = out((age - .035) / .21);
      curl(sky, x - 22 + 30 * u, y, 30 + 62 * u, 24 + 39 * u, hook ? 23 : -19,
        1.72, (hook ? 4.35 : 3.52) * u, 8 * fade, pal.edge, a * .9);
      shard(near, x - 34, y, 72 + 64 * sweep, 0, 1.65, pal.hot, a);
    } else if (this.quiet) { // 칼의 자취가 이미 그림에 있다
    } else if (hook) hookArc(sky, near, x, floor, k, age, fade * k, pal);
    // 이어 그린 내려찍기에는 제 칼 궤적이 있다. 가로 광선을 겹치지 않는다.
    else if (kind !== 'finisher' || !stage.heroArt?.reelUrl) sword(sky, near, x, y, floor, k, age, fade * k, pal, kind === 'finisher');
    reflection(sky, x, floor, (support ? 125 : 275) * k, fade * k, age, pal, hook);
    if (stage.ambient?.rims) {
      for (const [i, rim] of stage.ambient.rims.entries()) {
        if (support && i !== 0) continue;
        rim.tint = pal.edge;
        rim.alpha = Math.max(rim.alpha, power * .89);
        const actor = stage.ambient.actors?.[i];
        const facing = Math.sign(actor?.view?.scale?.x || 1);
        rim.position.set((i ? -2 : 2) * facing, -1);
      }
    }
  }

  destroy() { this.glow.destroy(true); }
}
