// The Pixi side of depth-layers-model.js: light, air and near silhouettes around the pixel-art combat plane.
// Behind the fighters: light shafts and fire blooms ride the far band (locked to the painted moon and fires) and the
// horizon haze rides the atmosphere band. In front: the near plane, hard-edged pixel silhouettes at the screen's edges
// and small square motes, which moves further than the fighters when the camera pans, zooms or shakes. Every texture is
// baked once into a small canvas at half resolution and drawn with linear filtering, so the soft edges cost no
// filter at run time. No layer takes pointer input. `?depth=0` turns the whole set off.
import { Container, Sprite, Texture } from 'pixi.js';
import { makeCanvas } from './pixel-layer.js';
import { flicker } from './ambient-model.js';
import { bodyBox, overlaps, veilAlpha } from './parallax-model.js';
import {
  bloomsFor, breathe, depthPresetFor, hazeAt, motesFor, moteAt, nearInk, nearTransform, pixelSilhouette, placeNear, rng, shaftQuad,
} from './depth-layers-model.js';

const RES = 0.5; // baked textures are drawn at half the frame's resolution and scaled back up, smooth
const OFF = 4000; // the shadow trick: shapes are drawn far off the canvas and only their blurred shadow lands on it

const BLOOM = [[0, 1], [0.22, 0.52], [0.5, 0.17], [0.78, 0.04], [1, 0]];

const mixWhite = (c, t) => {
  const m = (v) => Math.round(v + (255 - v) * t);
  return (m((c >> 16) & 255) << 16) | (m((c >> 8) & 255) << 8) | m(c & 255);
};

const hex = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

function band() {
  const c = new Container();
  c.eventMode = 'none';
  c.interactiveChildren = false;
  return c;
}

function bake(w, h, draw) {
  const c = makeCanvas(Math.max(2, Math.ceil(w * RES)), Math.max(2, Math.ceil(h * RES)));
  const g = c.getContext('2d');
  g.scale(RES, RES);
  draw(g);
  const texture = Texture.from(c);
  texture.source.scaleMode = 'linear';
  return texture;
}

/** Moves the drawing OFF frame px left in canvas space, whatever mirror is set, so its shadow lands back in place. */
function shiftOff(g) {
  const m = g.getTransform();
  g.setTransform(m.a, m.b, m.c, m.d, m.e - OFF * RES, m.f);
}

/** Fills whatever `path(g)` traces in `color`, blurred by `blur` frame px (a Gaussian via the canvas shadow, Safari-safe). */
function softFill(g, color, blur, path, stroke = 0) {
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur * RES * 2;
  g.shadowOffsetX = OFF * RES;
  shiftOff(g);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.beginPath();
  path(g);
  if (stroke) { g.lineWidth = stroke; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); } else g.fill();
  g.restore();
}

// ---- near-plane silhouettes: rough shapes, cut to whole pixels ----

const SHAPE = {
  column(g, w, h) {
    g.rect(0, 18, w, 10); g.rect(3, 28, w - 6, 8); g.rect(7, 36, w - 14, h - 66); g.rect(2, h - 30, w - 4, 30);
  },
  pipe(g, w, h) {
    const p = w * 0.32;
    g.rect(p, 0, w - p * 1.4, h);
    for (let y = 40; y < h; y += 78) g.rect(p - 5, y, w - p * 1.4 + 10, 9);
    g.rect(p - 3, 0, w, 16);
  },
  cloth(g, w, h) {
    g.rect(-6, 4, w + 12, 5); // the pole
    g.moveTo(2, 9); g.lineTo(w - 2, 9);
    g.quadraticCurveTo(w + 3, h * 0.5, w - 4, h);
    g.lineTo(w * 0.5, h - 22); g.lineTo(4, h);
    g.quadraticCurveTo(-4, h * 0.5, 2, 9);
  },
  chain(g, w, h, piece) {
    // big links: a chain this close to the lens is as wide as a hand
    const end = h - (piece.hook || piece.lantern ? 34 : 0);
    for (let y = 9, i = 0; y < end; y += 15, i++) {
      if (i % 2) { g.moveTo(w / 2, y - 9); g.lineTo(w / 2, y + 9); } else { g.moveTo(w / 2 + 7, y); g.ellipse(w / 2, y, 7, 10.5, 0, 0, Math.PI * 2); }
    }
    if (piece.hook) { g.moveTo(w / 2, end); g.lineTo(w / 2, end + 14); g.moveTo(w / 2, end + 16); g.arc(w / 2 - 8, end + 16, 8, 0, Math.PI, false); }
    if (piece.lantern) { g.rect(w / 2 - 9, end + 2, 18, 5); g.rect(w / 2 - 8, end + 7, 16, 20); g.rect(w / 2 - 10, end + 27, 20, 4); }
  },
  rubble(g, w, h, piece, rand) {
    // 깨진 돌: 모난 덩어리를 겹쳐 쌓는다. 어느 것도 제 너비를 넘지 않는다
    for (let x = 0; ;) {
      const r = Math.min(7 + rand() * 11, h * 0.55), top = h - r * (1 + rand() * 0.5);
      if (x + r * 2 > w) break;
      g.moveTo(x, h);
      g.lineTo(x + r * 0.15, top + r * (0.5 + rand() * 0.3));
      g.lineTo(x + r * (0.5 + rand() * 0.3), top);
      g.lineTo(x + r * (1.2 + rand() * 0.3), top + r * rand() * 0.25);
      g.lineTo(x + r * 1.85, top + r * (0.6 + rand() * 0.3));
      g.lineTo(x + r * 2, h);
      g.closePath();
      x += r * (1.1 + rand() * 0.6);
    }
  },
  grass(g, w, h, piece, rand) {
    for (let i = 0; i < 22; i++) {
      const x = rand() * w, tall = h * (0.4 + rand() * 0.6), lean = (rand() - 0.5) * 26;
      g.moveTo(x - 2.2, h); g.quadraticCurveTo(x + lean * 0.3, h - tall * 0.6, x + lean, h - tall);
      g.quadraticCurveTo(x + lean * 0.3 + 1.5, h - tall * 0.5, x + 2.2, h);
    }
  },
  spikes(g, w, h, piece, rand) {
    g.rect(0, h * 0.5, w, 4); g.rect(0, h * 0.78, w, 4);
    for (let x = 4; x < w; x += 13) {
      const top = h * (0.08 + rand() * 0.16);
      g.rect(x, top + 8, 3.4, h - top - 8);
      g.moveTo(x - 2.5, top + 9); g.lineTo(x + 1.7, top); g.lineTo(x + 5.9, top + 9);
    }
  },
  stake(g, w, h) {
    g.moveTo(w / 2 - 3, 18); g.lineTo(w / 2 + 3, 18); g.lineTo(w / 2 + 2, h); g.lineTo(w / 2 - 2, h); // the blade
    g.rect(w / 2 - 11, 14, 22, 4); g.rect(w / 2 - 2, 2, 4, 12); g.ellipse(w / 2, 2, 3.4, 3.4, 0, 0, Math.PI * 2);
  },
};

function branch(g, w, h, rand) {
  // a gnarled limb from the corner, tapering as it reaches into the frame, with a few twigs; each limb is one
  // closed outline (all wound the same way, so overlaps fill instead of cutting holes)
  const limb = (x, y, ang, len, width, depth) => {
    const pts = [[x, y, width]];
    let a = ang;
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      a += (rand() - 0.5) * 0.5;
      const [px, py] = pts[i - 1];
      pts.push([px + Math.cos(a) * len / steps, py + Math.sin(a) * len / steps, width * (1 - i / steps) + 0.8]);
    }
    const side = (sgn) => pts.map(([px, py, lw], i) => {
      const [qx, qy] = pts[Math.min(i + 1, steps)], [ox, oy] = pts[Math.max(i - 1, 0)];
      const dx = qx - ox, dy = qy - oy, n = Math.hypot(dx, dy) || 1;
      return [px - (dy / n) * lw / 2 * sgn, py + (dx / n) * lw / 2 * sgn];
    });
    const l = side(1), r = side(-1).reverse();
    g.moveTo(...l[0]);
    for (const p of [...l.slice(1), ...r]) g.lineTo(...p);
    g.closePath();
    pts.slice(2, steps).forEach(([px, py, lw], i) => {
      if (depth > 0 && rand() < 0.55) limb(px, py, ang + (i % 2 ? -1 : 1) * (0.5 + rand() * 0.6), len * 0.42, lw * 0.7, depth - 1);
    });
  };
  limb(-8, h * 0.14, 0.3, w * 0.86, 15, 2);
  limb(-6, h * 0.02, 0.95, h * 0.7, 10, 1);
}

const NEAR_PAD = 22;

/** 앞 소품. 흐리지 않고 무대와 같은 크기의 도트로 자른다 (작가 확정 2026-12-26). 장면을 보는 쪽 가장자리만 빛을 받는다. */
function nearTexture(piece, ink, key, flip, seed) {
  const pad = NEAR_PAD, { w, h } = piece.box, W = Math.ceil(w + pad * 2), H = Math.ceil(h + pad * 2);
  const canvas = makeCanvas(W, H), g = canvas.getContext('2d');
  g.translate(pad, pad);
  if (flip) { g.translate(w, 0); g.scale(-1, 1); }
  g.fillStyle = g.strokeStyle = '#fff';
  g.beginPath();
  if (piece.kind === 'branch') branch(g, w, h, rng(seed));
  else SHAPE[piece.kind](g, w, h, piece, rng(seed));
  if (piece.kind === 'chain') { g.lineWidth = 4; g.stroke(); } else g.fill();
  const image = g.getImageData(0, 0, W, H);
  pixelSilhouette(image.data, W, H, { ink, lit: mixWhite(key, .12), stone: ['column', 'pipe'].includes(piece.kind) ? w : 0, smooth: piece.kind === 'pipe', x0: pad, flip });
  g.putImageData(image, 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

function shaftTexture(s, color) {
  const q = shaftQuad(s);
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const pad = 28;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  const texture = bake(w, h, (g) => {
    g.translate(-x0, -y0);
    const [a, b, c, d] = q;
    const grad = g.createLinearGradient(s.x, s.y, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
    grad.addColorStop(0, hex(color, 0.9));
    grad.addColorStop(0.35, hex(color, 0.55));
    grad.addColorStop(1, hex(color, 0));
    g.save();
    g.shadowColor = hex(color, 0.9);
    g.shadowBlur = 10 * RES * 2;
    g.shadowOffsetX = OFF * RES;
    shiftOff(g);
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath();
    g.fill();
    g.restore();
  });
  return { texture, x: x0, y: y0 };
}

/** A soft round light: `stops` [offset, alpha] from the centre out (a bloom falls off fast, a bokeh disc stays flat). */
function radialTexture(r, color, stops) {
  return bake(r * 2, r * 2, (g) => {
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    for (const [o, a] of stops) grad.addColorStop(o, hex(color, a));
    g.fillStyle = grad;
    g.fillRect(0, 0, r * 2, r * 2);
  });
}

function hazeTexture(haze, color) {
  const top = haze.y - haze.up, h = haze.up + haze.down;
  const texture = bake(4, h, (g) => {
    for (let y = 0; y < h; y++) {
      g.fillStyle = hex(color, hazeAt(haze, top + y + 0.5));
      g.fillRect(0, y, 4, 1);
    }
  });
  return { texture, top };
}

export class DepthLayers {
  /** The arena's depth layers, or null when it has no preset or they are switched off (`?depth=0`). */
  static for(backdropKey, { W = 480, H = 270, enabled = true, reducedMotion = false, wide = 0 } = {}) {
    const preset = enabled ? depthPresetFor(backdropKey) : null;
    return preset ? new DepthLayers(backdropKey, preset, { W, H, reducedMotion, wide }) : null;
  }

  constructor(key, preset, { W, H, reducedMotion, wide }) {
    this.key = key;
    this.preset = preset;
    this.W = W; this.H = H;
    this.reducedMotion = reducedMotion;
    this.textures = [];
    const keep = (t) => { this.textures.push(t); return t; };

    // behind the fighters, on the far band: shafts from the sky light, then blooms on the fires
    this.shafts = band();
    this.shaftSprites = preset.shafts.map((s, i) => {
      const { texture, x, y } = shaftTexture(s, preset.key);
      keep(texture);
      const sp = new Sprite(texture);
      sp.position.set(x, y); sp.scale.set(1 / RES); sp.blendMode = 'add';
      this.shafts.addChild(sp);
      return { sp, alpha: s.alpha, seed: i };
    });
    this.blooms = band();
    this.bloomSprites = bloomsFor(key).map((b) => {
      const sp = new Sprite(keep(radialTexture(b.r, b.color, BLOOM)));
      sp.anchor.set(0.5); sp.position.set(b.x, b.y); sp.scale.set(1 / RES); sp.blendMode = 'add';
      this.blooms.addChild(sp);
      return { sp, alpha: b.alpha, seed: b.seed };
    });

    // the horizon haze, on the atmosphere band: it spans the scenery border on wide screens too
    const { texture: hazeTex, top } = hazeTexture(preset.haze, preset.air);
    keep(hazeTex);
    this.haze = new Sprite(hazeTex);
    this.haze.position.set(-wide - 120, top);
    this.haze.width = W + 2 * wide + 240;
    this.haze.height = preset.haze.up + preset.haze.down;
    this.haze.eventMode = 'none';

    // in front of the fighters: the near plane
    this.near = band();
    const ink = nearInk(key);
    this.pieces = preset.near.map((piece, i) => {
      const box = placeNear(piece, { x: 0, y: 0, w: W, h: H }, W, H);
      const flip = piece.edge === 'right' || (piece.edge !== 'left' && piece.at > 0.5);
      const texture = keep(nearTexture({ ...piece, box }, ink, preset.key, flip, key.length * 131 + i * 17));
      const sp = new Sprite(texture);
      this.near.addChild(sp);
      return { piece, sp };
    });
    this.moteTex = Texture.WHITE;
    this.layout({ x: 0, y: 0, w: W, h: H });
  }

  /** Re-anchors the near plane to the visible rect (frame coordinates), on resize. */
  layout(screen) {
    this.screen = screen;
    for (const { piece, sp } of this.pieces) {
      const box = placeNear(piece, screen, this.W, this.H);
      sp.position.set(box.x - NEAR_PAD, box.y - NEAR_PAD);
    }
    for (const m of this.motes ?? []) m.sp.destroy();
    const { motes } = this.preset;
    this.motes = motesFor(this.key, screen).map((m) => {
      const sp = new Sprite(this.moteTex);
      sp.anchor.set(0.5);
      sp.width = sp.height = Math.max(1, Math.round(m.r / 5)); // 초점 나간 동그라미 대신 도트 티끌
      sp.tint = motes.color;
      sp.blendMode = 'add';
      this.near.addChild(sp);
      return { m, sp };
    });
    this.update(0, { z: 1, x: this.W / 2, y: this.H / 2 }, { z: 1, x: this.W / 2, y: this.H / 2 });
  }

  /** Breathes the lights, drifts the motes and moves the near plane with the camera (`rest`: the plan camera). */
  update(t, cam, rest, sx = 0, sy = 0) {
    const time = this.reducedMotion ? 0 : t;
    for (const s of this.shaftSprites) s.sp.alpha = s.alpha * breathe(time, s.seed);
    for (const b of this.bloomSprites) b.sp.alpha = b.alpha * (0.7 + 0.3 * flicker(time, b.seed));
    const { motes } = this.preset;
    for (const { m, sp } of this.motes) {
      const p = moteAt(m, time, motes.drift, this.screen);
      sp.position.set(p.x, p.y);
      sp.alpha = motes.alpha * p.glow;
    }
    const tr = nearTransform(cam, rest, sx, sy, this.W, this.H);
    this.near.scale.set(tr.scale);
    this.near.position.set(tr.x, tr.y);
  }

  /** Thins a near piece to a veil while it stands in front of a fighter, like the foreground framing does. */
  occlude(fighterBounds, dt) {
    const bodies = fighterBounds.map(bodyBox);
    for (const { sp } of this.pieces) {
      if (sp.destroyed) continue;
      const b = sp.getBounds();
      // the canvas has a margin: test the drawn shape, not its padding
      const inset = { x: b.x + b.width * 0.12, y: b.y + b.height * 0.12, width: b.width * 0.76, height: b.height * 0.76 };
      sp.alpha = veilAlpha(sp.alpha, bodies.some((body) => overlaps(inset, body)), dt, { veil: 0.22 });
    }
  }

  destroy() {
    for (const c of [this.shafts, this.blooms, this.near]) if (!c.destroyed) c.destroy({ children: true });
    if (!this.haze.destroyed) this.haze.destroy();
    for (const t of this.textures) t.destroy(true);
    this.textures = [];
  }
}
