import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { MeleeStage, W, H } from '../stage.js';
import { StoryClock, gateShot, wakingArt } from './direction.js';
import yeonUrl from '../../../../assets/melee/prologue/yeon-poses.webp';

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => u * u * (3 - 2 * u);
const C = { ink: 0x101b21, dark: 0x17252b, stone: 0x34464a, edge: 0x627373, wood: 0x3f352c, grain: 0x625040, light: 0xa68d62, rope: 0xa9956f, gold: 0xe0c58b, teal: 0x9ddace };

// Clip atlas coordinates to the doorway without introducing a second GPU mask inside the stage mask.
// `orig` and `trim` keep the full pose's anchor and world position when the door opens.
export function doorwayTexture(texture, worldX) {
  const { frame } = texture, w = frame.width, h = frame.height;
  const left = Math.max(0, .52 * w + (worldX - 105) / .5);
  const right = Math.min(w, .52 * w + (worldX - 57) / .5);
  const top = Math.max(0, h * 690 / 712 + (127 - 212) / .5);
  const bottom = Math.min(h, h * 690 / 712 + (214 - 212) / .5);
  return new Texture({
    source: texture.source,
    frame: new Rectangle(frame.x + left, frame.y + top, right - left, bottom - top),
    orig: new Rectangle(0, 0, w, h), trim: new Rectangle(left, top, right - left, bottom - top),
  });
}

// The prologue owns one stage. Battles borrow it; neither a dialogue nor a new exchange replaces its canvas.
export class GateStage extends MeleeStage {
  constructor(host, options) {
    super(host, { ...options, heroArt: wakingArt(options.heroArt) });
    this.storyMode = true;
    this.flags = { hand: false, open: false, secured: false, cut: false, braced: false, water: false, ropeRevealed: false };
    this.storyClock = new StoryClock((cue, silent) => this.storyCue(cue, silent));
    this.response = null;
    this.openAmount = 0;
    this.waterAmount = 0;
    this.returnAmount = 0;
  }

  async init() {
    await super.init();
    if (this.destroyed) return;
    const tex = await Assets.load(yeonUrl);
    if (this.destroyed) return;
    tex.source.scaleMode = 'nearest';
    this.setBack = new Container();
    this.setFront = new Container();
    this.world.addChildAt(this.setBack, this.world.getChildIndex(this.archer.view));
    this.world.addChildAt(this.setFront, this.world.getChildIndex(this.overlay));
    this.wall = new Graphics(); this.door = new Graphics(); this.cord = new Graphics(); this.props = new Graphics();
    this.light = new Graphics(); this.details = new Graphics();
    this.drawHouse();
    this.npcFrames = {
      stand: new Texture({ source: tex.source, frame: new Rectangle(15, 0, 85, 178) }),
      reach: new Texture({ source: tex.source, frame: new Rectangle(120, 0, 118, 178) }),
      brace: new Texture({ source: tex.source, frame: new Rectangle(260, 0, 132, 178) }),
      map: new Texture({ source: tex.source, frame: new Rectangle(407, 0, 128, 178) }),
    };
    this.npcWindowFrames = Object.fromEntries(Object.entries(this.npcFrames).map(([pose, texture]) => [pose, doorwayTexture(texture, pose === 'brace' ? 63 : 80)]));
    this.npcPose = 'stand';
    this.yeon = new Sprite(this.npcFrames.stand);
    this.yeon.anchor.set(.52, 690 / 712); this.yeon.scale.set(-.5, .5); this.yeon.position.set(80, 212);
    this.yeon.tint = 0xd5e2d9;
    this.hand = new Sprite(new Texture({ source: tex.source, frame: new Rectangle(123, 104, 34, 16) }));
    this.hand.anchor.set(.5); this.hand.scale.set(-.64, .64); this.hand.position.set(99, 210); this.hand.visible = false;
    this.setBack.addChild(this.wall, this.light, this.yeon, this.door);
    this.setFront.addChild(this.cord, this.props, this.hand, this.details);
    this.archer.sprite.tint = 0x91a5a4;
    this.fogBack.alpha = .18; this.fogFront.alpha = .055;
    this.layout();
    return this;
  }

  drawHouse() {
    const g = this.wall;
    // Stone guardhouse set into the existing gate: three-value masonry, a warm sliver of occupied interior.
    g.rect(49, 119, 64, 98).fill(C.ink).rect(53, 124, 55, 89).fill(0x0a141a);
    for (let j = 0; j < 8; j++) for (const x of [47, 105]) {
      g.rect(x, 124 + j * 11, 10, 10).fill(j % 3 ? C.stone : C.dark);
      g.rect(x + 1, 124 + j * 11, 9, 1).fill(C.edge);
      g.rect(x + 2, 128 + j * 11, 2, 2).fill(0x455a5d);
    }
    g.poly([46, 123, 56, 109, 103, 109, 116, 123]).fill(C.dark);
    g.rect(54, 116, 52, 5).fill(C.stone).rect(55, 115, 49, 1).fill(C.edge);
    g.rect(48, 213, 68, 4).fill(C.dark).rect(48, 213, 68, 1).fill(C.edge);
    // Chalk at a crouching person's height; hand marks are low, projectile scars above it.
    g.rect(12, 167, 37, 2).fill({ color: 0xb6c7ba, alpha: .7 });
    for (let i = 0; i < 7; i++) {
      const x = 15 + i * 5, y = 181 + (i % 3) * 4;
      g.rect(x, y, 3, 3).fill(0x839995).rect(x, y - 3, 1, 4).fill(0x839995).rect(x + 2, y - 2, 1, 3).fill(0x839995);
      g.rect(14 + i * 5, 138 + (i % 4) * 5, 1, 6).fill(C.ink);
    }
    this.door.position.set(58, 126);
    const d = this.door;
    // A barred sight opening keeps Yeon's face and bracing hands visible before the door can open.
    d.rect(0, 0, 45, 9).rect(0, 46, 45, 39).rect(0, 9, 8, 37).rect(37, 9, 8, 37).fill(0x1b211f);
    for (let i = 0; i < 6; i++) {
      const x = i * 7 + 1;
      d.rect(x, 1, 6, 7).rect(x, 46, 6, 38).fill(i % 2 ? C.wood : 0x493d30);
      if (i === 0 || i === 5) d.rect(x, 8, 6, 38).fill(C.wood);
      d.rect(x + 1, 48, 1, 34).fill(C.grain);
      for (let k = 0; k < 2; k++) d.rect(x + 2, 50 + k * 16 + i, 1, 8).fill(0x302f29);
    }
    for (const x of [17, 29]) d.rect(x, 9, 2, 37).fill(C.ink).rect(x, 9, 1, 36).fill(C.edge);
    for (const y of [8, 46, 74]) {
      d.rect(0, y, 45, 4).fill(0x171f21).rect(0, y, 44, 1).fill(0x6b7972);
      for (const x of [3, 39]) d.rect(x, y + 1, 2, 2).fill(C.light);
    }
    d.rect(31, 45, 5, 8).fill(C.ink).rect(32, 45, 3, 1).fill(C.light);
  }

  layout() {
    if (!this.app) return;
    if (!this.storyMode) { super.layout(); return; }
    const { width, height } = this.app.screen;
    const portrait = height > width;
    const band = portrait ? Math.max(260, height - Math.min(280, height * .34) - 60) : Math.max(200, height - 82);
    const s = portrait ? band / H : Math.max(width / W, band / H);
    this.root.scale.set(s);
    this.root.position.set(Math.round((width - W * s) / 2), portrait ? 64 : Math.round((height - H * s) / 2) - 25);
    this.fitScale = s;
  }

  async direct(id, response) {
    if (!this.app || this.destroyed) return false;
    this.storyMode = true; this.response = response; this.activeShot = id;
    this.setMarksHidden(true); this.setPlan(null);
    this.camera.mode = 'story'; this.camera.from = null;
    this.layout();
    const shot = gateShot(id);
    if (shot.camera) this.camera.cur = { ...shot.camera };
    const done = this.storyClock.start(shot);
    if (this.reducedMotion) this.skipStory();
    const completed = await done;
    if (completed) this.settleStory();
    return completed;
  }

  skipStory() {
    this.storyClock.skip();
    for (const actor of [this.hero, this.archer]) actor.show(actor.clock.settle(this.actorT));
    this.settleStory();
  }
  settleStory() {
    if (this.storyCamera) { this.camera.cur = this.storyCamera.to; this.storyCamera = null; }
    if (this.heroTravel) this.finishHeroReturn();
    this.openAmount = this.flags.open ? 1 : 0;
    this.waterAmount = this.flags.water ? 1 : 0;
    this.returnAmount = this.flags.returnWater ? 1 : 0;
    this.warningFlight = null;
    this.renderSet(0);
  }

  enterBattle() {
    this.storyClock.cancel(); this.settleStory(); this.storyMode = false;
    this.hero.view.scale.x = 1;
    this.hero.view.alpha = 1; this.archer.view.alpha = 1;
    this.layout();
  }
  setGateResolution(result) { this.gateResolution = result; }
  updateStoryLights() {
    // An empty additive canvas is unnecessary and can contaminate subsequent batches on some WebGL paths.
    // Actual authored light pixels still participate during a hit; alpha-only black is not light.
    for (const layer of [this.fxBack, this.fx, this.screenFx, this.impactFx]) {
      if (layer) layer.lightSprite.visible = this.glowEnabled !== false && layer.live > 0 && layer.frame.light.some((pixel) => (pixel & 0xffffff) !== 0);
    }
  }
  runCue(c, silent) {
    super.runCue(c, silent);
    if (c.type === 'hp' && c.enemy <= 0 && this.gateResolution?.index === 3 && this.gateResolution.passed) {
      this.flags.cut = true; this.flags.secured = true;
    }
  }

  storyCue(cue, silent) {
    const { type, value } = cue;
    if (type === 'sound') { this.sound?.play(value); return; }
    if (type === 'camera') {
      if (silent || this.reducedMotion) { this.storyCamera = null; this.camera.cur = { ...value }; }
      else this.storyCamera = { from: { ...this.camera.cur }, to: value, t: 0, duration: .7 };
    } else if (type === 'hero') {
      this.hero.setPose(value, this.actorT);
      if (silent) this.hero.show(this.hero.clock.settle(this.actorT));
    } else if (type === 'heroX') this.hero.x = value;
    else if (type === 'archer') this.archer.setPose(value, this.actorT);
    else if (type === 'npc') this.npcPose = value;
    else if (type === 'knock') this.knockTime = this.realT;
    else if (type === 'warningArrow') { this.flags.arrowLanded = true; if (!silent) this.warningFlight = { t: 0, x: this.archer.x - 28, y: this.archer.y - 67 }; }
    else if (type === 'heroReturn') {
      const from = this.hero.x + this.hero.offset(this.actorT).dx;
      this.hero.hold = { dx: 0, dy: 0 }; this.hero.tweens = [];
      if (silent) this.finishHeroReturn();
      else { this.hero.x = from; this.heroTravel = { from, to: 160, t: 0 }; this.hero.setPose('hero-step-back', this.actorT); }
    } else if (type === 'cooperate') {
      this.cooperateAt = this.realT;
      if (!silent) this.sound?.play(this.response === 'knock' ? 'doorKnock' : 'rope');
    } else this.flags[type] = value;
  }

  finishHeroReturn() {
    this.hero.x = 160; this.heroTravel = null;
    this.hero.view.scale.x = -1;
    this.hero.setPose('hero-ready', this.actorT);
  }

  updateCamera(dt) {
    if (!this.storyMode) { super.updateCamera(dt); return; }
    const c = this.storyCamera;
    if (c) {
      c.t += dt; const u = ease(clamp(c.t / c.duration));
      this.camera.cur = { x: mix(c.from.x, c.to.x, u), y: mix(c.from.y, c.to.y, u), z: mix(c.from.z, c.to.z, u) };
      if (u === 1) this.storyCamera = null;
    }
    const cam = this.camera.cur;
    if (!cam) return;
    // Clamp to the actually visible crop, rather than the wide combat frame, on portrait phones.
    const half = Math.min(W / 2, this.app.screen.width / (2 * this.fitScale)) / cam.z;
    const hh = H / (2 * cam.z);
    const x = clamp(cam.x, half, W - half), y = clamp(cam.y, hh, H - hh);
    this.world.scale.set(cam.z);
    this.world.position.set(W / 2 - x * cam.z, H / 2 - y * cam.z);
  }

  tick(dt) {
    // Pixi's capped simulation step is suitable for impacts; story timing should not stretch into a long wait on a slow GPU.
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const elapsed = this.lastFrame ? Math.min(this.storyMode ? 1 : .05, (now - this.lastFrame) / 1000) : dt;
    this.lastFrame = now;
    const step = typeof document !== 'undefined' && document.hidden ? 0 : elapsed;
    this.storyClock?.advance(step);
    super.tick(step);
    if (this.heroTravel) {
      const a = this.heroTravel; a.t += step; const u = ease(clamp(a.t / 1.1));
      this.hero.x = mix(a.from, a.to, u); this.hero.apply(this.actorT);
      if (u === 1) this.finishHeroReturn();
    }
    this.renderSet(step);
    this.updateStoryLights();
  }

  renderSet(dt) {
    if (!this.cord) return;
    const f = this.flags;
    this.yeon.texture = (f.open ? this.npcFrames : this.npcWindowFrames)[this.npcPose];
    this.yeon.x = this.npcPose === 'brace' ? 63 : 80;
    this.openAmount = mix(this.openAmount, f.open ? 1 : 0, Math.min(1, dt * 2.8));
    this.waterAmount = mix(this.waterAmount, f.water ? 1 : 0, Math.min(1, dt * 2.5));
    this.returnAmount = mix(this.returnAmount, f.returnWater ? 1 : 0, Math.min(1, dt * 2));
    this.door.scale.x = 1 - this.openAmount * .91;
    this.hand.visible = f.hand && !f.open;
    this.hand.x = 100 - this.waterAmount * 8;
    this.light.clear().rect(58, 126, 46, 87).fill({ color: 0xc8a56a, alpha: .12 + this.openAmount * .11 });
    this.light.poly([59, 213, 103, 213, 130 + this.openAmount * 18, 248, 63, 245]).fill({ color: 0xe6bd70, alpha: .06 + this.openAmount * .12 });
    const g = this.cord; g.clear();
    // Bell, clapper and safety cleat: dark rim, bronze body and a single restrained edge light.
    g.rect(270, 36, 23, 3).fill(C.dark).rect(280, 39, 3, 10).fill(C.light);
    g.poly([274, 48, 288, 48, 292, 64, 270, 64]).fill(C.ink);
    g.poly([276, 49, 286, 49, 289, 61, 273, 61]).fill(0x766549);
    g.rect(276, 49, 2, 9).fill(C.light).rect(270, 62, 23, 3).fill(C.light).rect(273, 65, 17, 1).fill(C.dark);
    const sway = f.tension && !f.secured && !this.reducedMotion ? Math.sin(this.realT * 9) * 1.4 : 0;
    g.rect(280 + sway, 58, 2, 9).fill(C.gold);
    const axle = this.archer.x + 2, ay = this.archer.y - 4;
    const paths = [[88, 179, 216, 175, 265, 65, 281 + sway, 63], f.cut ? [216, 175, 221, 200, 218, 230] : [216, 175, axle, ay]];
    for (const points of paths) {
      g.poly(points, false).stroke({ color: C.ink, width: 3.5, alpha: .95 });
      g.poly(points, false).stroke({ color: f.ropeRevealed ? C.rope : 0x625d4e, width: 1.2, alpha: .95 });
    }
    if (!f.cut) g.roundRect(axle - 5, ay - 4, 10, 5, 1).stroke({ color: C.light, width: 1.5 });
    g.rect(211, 169, 10, 11).fill(C.ink).rect(212, 170, 8, 2).fill(C.light).rect(213, 172, 2, 9).fill(C.stone);
    if (f.secured) g.rect(211, 175, 11, 3).fill(C.gold).rect(212, 175, 9, 1).fill(0xffedbc);
    if (f.braced) g.rect(59, 155, 42, 4).fill(C.grain).rect(60, 155, 40, 1).fill(C.light);
    const p = this.props; p.clear();
    const bottleX = f.returnWater ? 87 + this.returnAmount * 14 : mix(108, 88, this.waterAmount);
    if (!f.water || this.waterAmount < .98 || f.returnWater) {
      p.rect(bottleX, 206, 3, 2).fill(0x9d7f4b).rect(bottleX - 1, 209, 5, 8).fill(C.ink);
      p.rect(bottleX, 209, 3, 7).fill(f.returnWater ? 0x739b98 : 0x5faaa8).rect(bottleX, 210, 1, 5).fill(0xc6e7d6);
    }
    // Embedded and scattered arrows share the same diagonal; their shadows stay on the paving.
    for (const [x, y, len] of [[149, 249, 18], [171, 242, 11], [132, 247, 8]]) {
      p.moveTo(x, y + 1).lineTo(x + len, y - 4).stroke({ color: C.ink, width: 2 });
      p.moveTo(x, y).lineTo(x + len, y - 5).stroke({ color: C.light, width: 1 });
      p.poly([x + len, y - 5, x + len - 3, y - 5, x + len - 1, y - 3]).fill(0x9ca7a0);
    }
    if (f.arrowLanded) p.moveTo(95, 171).lineTo(119, 163).stroke({ color: C.light, width: 1.5 });
    if (this.warningFlight) {
      const a = this.warningFlight; a.t += dt; const u = clamp(a.t / .28), x = mix(a.x, 95, u), y = mix(a.y, 171, u);
      p.moveTo(x, y).lineTo(x + 20, y - 2).stroke({ color: C.gold, width: 1.5 });
      if (u === 1) this.warningFlight = null;
    }
    const d = this.details; d.clear();
    const knock = this.realT - (this.knockTime ?? -99);
    if (knock < 1.4 && !this.reducedMotion) for (const at of [0, .22, .85]) {
      const u = (knock - at) / .45;
      if (u >= 0 && u < 1) d.circle(99, 188, 2 + u * 8).stroke({ color: C.gold, width: .8, alpha: (1 - u) * .8 });
    }
    if (this.activeShot === 'secured' && !f.secured && this.response === 'knock') {
      const t = this.realT - (this.cooperateAt ?? -99);
      if ([0, .22, .85].some((v) => Math.abs(t - v) < .12)) d.rect(60, 154, 41, 2).fill(C.gold);
    }
    // Dawn is a restrained shift in occupied doorway light, not a new disconnected background.
    if (f.open) this.archer.sprite.tint = 0xc9d2ca;
  }

  destroy() {
    this.storyClock.cancel();
    for (const t of Object.values(this.npcFrames ?? {})) t.destroy(false);
    for (const t of Object.values(this.npcWindowFrames ?? {})) t.destroy(false);
    super.destroy();
  }
}
