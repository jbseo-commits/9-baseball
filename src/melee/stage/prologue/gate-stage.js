import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { MeleeStage, POS, W, H } from '../stage.js';
import { StoryClock, gateShot, wakingArt, dialogueZoom } from './direction.js';
import yeonUrl from '../../../../assets/melee/prologue/yeon-exit.webp';
import yeonAtlas from '../../../../assets/melee/prologue/yeon-exit.json';
import archUrl from '../../../../assets/melee/prologue/postern.webp';
import { drawRig } from './rope.js';
import { exitFrame, yeonPose, YEON_INSIDE, YEON_OUTSIDE, YEON_EXIT_DURATION } from './yeon-motion.js';

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => u * u * (3 - 2 * u);
const C = { ink: 0x101b21, dark: 0x17252b, stone: 0x34464a, edge: 0x627373, wood: 0x3f352c, grain: 0x625040, light: 0xa68d62, rope: 0xa9956f, gold: 0xe0c58b, teal: 0x9ddace };
const ARROW_IMPACT = [91, 159];

// Clip atlas coordinates to the doorway without introducing a second GPU mask inside the stage mask.
// `orig` and `trim` keep the full pose's anchor and world position when the door opens.
export function doorwayTexture(texture, worldX = YEON_INSIDE.x, facing = 1) {
  const { frame } = texture, w = frame.width, h = frame.height;
  const a = 64 + (57 - worldX) / (.78 * facing), b = 64 + (105 - worldX) / (.78 * facing);
  const left = Math.max(0, Math.min(a, b)), right = Math.min(w, Math.max(a, b));
  const top = Math.max(0, 118 + (121 - 212) / .78), bottom = Math.min(h, 118 + (214 - 212) / .78);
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
    this.hasTrap = options.heroArt?.id === 'ines';
    this.flags = { hand: false, open: false, secured: false, cut: false, braced: false, water: false, ropeRevealed: false };
    this.storyClock = new StoryClock((cue, silent) => this.storyCue(cue, silent));
    this.response = null;
    this.openAmount = 0;
    this.waterAmount = 0;
    this.returnAmount = 0;
    this.npcOutside = false; this.npcTime = 0; this.cutTime = 0;
  }

  async init() {
    await super.init();
    if (this.destroyed) return;
    if (this.hasTrap) this.attachOrdnance();
    const [tex, archTex] = await Promise.all([Assets.load(yeonUrl), Assets.load(archUrl)]);
    if (this.destroyed) return;
    tex.source.scaleMode = 'nearest';
    archTex.source.scaleMode = 'nearest';
    this.setBack = new Container();
    this.setFront = new Container();
    this.world.addChildAt(this.setBack, this.world.getChildIndex(this.archer.view));
    this.world.addChildAt(this.setFront, this.world.getChildIndex(this.overlay));
    this.wall = new Graphics(); this.door = new Container(); this.cord = new Graphics(); this.cordBack = new Graphics(); this.props = new Graphics();
    this.light = new Graphics(); this.details = new Graphics();
    this.arch = new Sprite(archTex); this.arch.position.set(22, 76);
    this.doorFace = new Graphics(); this.doorBrace = new Graphics(); this.doorArrow = new Graphics();
    this.door.addChild(this.doorFace, this.doorBrace, this.doorArrow);
    this.drawHouse();
    this.npcFrames = Object.fromEntries(Object.entries(yeonAtlas.frames).map(([name, data]) => [name, new Texture({ source: tex.source, frame: new Rectangle(...data.frame) })]));
    this.npcWindowFrames = Object.fromEntries(Object.entries(this.npcFrames).map(([pose, texture]) => [pose, doorwayTexture(texture, YEON_INSIDE.x, yeonAtlas.frames[pose].facing)]));
    this.npcPose = 'stand';
    this.yeon = new Sprite(this.npcFrames.stand);
    this.yeon.anchor.set(.5, 118 / 128); this.yeon.tint = 0xe0e9dc;
    this.npcShadow = new Graphics(); this.npcLayer = new Container(); this.npcLayer.addChild(this.npcShadow, this.yeon);
    this.setBack.addChild(this.wall, this.arch, this.light, this.npcLayer, this.door, this.cordBack);
    this.setFront.addChild(this.cord, this.props, this.details);
    this.archer.sprite.tint = 0x91a5a4;
    this.fogBack.alpha = .18; this.fogFront.alpha = .055;
    this.layout();
    return this;
  }

  drawHouse() {
    const g = this.wall;
    g.ellipse(81, 220, 58, 8).fill({ color: 0x0a1117, alpha: .42 });
    g.rect(56, 123, 51, 92).fill(0x0b151a);
    // Chalk at a crouching person's height; hand marks are low, projectile scars above it.
    g.rect(12, 167, 37, 2).fill({ color: 0xb6c7ba, alpha: .7 });
    for (let i = 0; i < 7; i++) {
      const x = 15 + i * 5, y = 181 + (i % 3) * 4;
      g.rect(x, y, 3, 3).fill(0x839995).rect(x, y - 3, 1, 4).fill(0x839995).rect(x + 2, y - 2, 1, 3).fill(0x839995);
      g.rect(14 + i * 5, 138 + (i % 4) * 5, 1, 6).fill(C.ink);
    }
    this.door.position.set(57, 116);
    const d = this.doorFace;
    d.poly([0, 14, 23, 0, 47, 14, 47, 20, 0, 20]).fill(0x302f26);
    d.rect(0, 18, 6, 78).rect(41, 18, 6, 78).rect(0, 57, 47, 39).fill(0x302f26);
    for (let i = 0; i < 7; i++) {
      const x = i * 7;
      d.rect(x, 58, 6, 37).fill(i % 2 ? 0x39352b : 0x444035);
      d.rect(x + 1, 60 + i % 3, 1, 32).fill(0x565044);
      for (let k = 0; k < 4; k++) d.rect(x + 3, 62 + k * 8 + i % 2, 1, 5).fill(0x252a27);
    }
    for (const x of [12, 35]) d.rect(x, 18, 1, 39).fill(0x253337);
    for (const y of [18, 57, 86]) {
      d.rect(0, y, 47, 3).fill(0x212d2e).rect(1, y, 44, 1).fill(0x5d6860);
      for (const x of [3, 42]) d.rect(x, y + 1, 1, 1).fill(0x938163);
    }
    d.ellipse(42, 52, 2, 3).stroke({ color: 0x798174, width: 1 });
    this.doorBrace.rect(4, 50, 39, 3).fill(0x413b2e).rect(5, 50, 36, 1).fill(0x796b50);
    this.doorArrow.moveTo(ARROW_IMPACT[0] - this.door.x, ARROW_IMPACT[1] - this.door.y).lineTo(55, 37).stroke({ color: 0x655f4e, width: 1 });
    this.doorArrow.rect(52, 36, 3, 1).fill(0xb3beb0);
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

  cameraTarget(mode, distance = this.distance) {
    const target = super.cameraTarget(mode, distance);
    if (mode !== 'plan' || this.storyMode) return target;
    // At the gate there is no expedition sidebar. Include the archer's
    // quiver at long range, and centre the pair on the tall canvas. This
    // same projection drives all nine touch targets and their badges.
    const pair = this.positions(distance);
    const centre = (pair.hero + pair.archer) / 2;
    if (distance === 'far') return { x: centre - 7, y: 149, z: 1.15 };
    if (this.app?.screen?.height > this.app?.screen?.width)
      return { x: centre, y: 147, z: distance === 'close' ? 1.36 : 1.26 };
    return target;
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
    this.doorOpenTime = this.openAmount;
    this.waterAmount = this.flags.water ? 1 : 0;
    this.returnAmount = this.flags.returnWater ? 1 : 0;
    if (this.npcExit) { this.npcOutside = true; this.npcExit = null; }
    this.npcTime = 10;
    if (this.flags.cut) this.cutTime = 3;
    if (this.warningFlight) this.flags.arrowLanded = true;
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
      this.cutTime = silent ? 3 : 0;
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
    else if (type === 'npc') { this.npcPose = value; this.npcTime = silent ? 10 : 0; }
    else if (type === 'npcExit') {
      this.npcPose = 'rest'; this.npcTime = 0;
      this.npcExit = silent ? null : { t: 0 };
      this.npcOutside = silent;
      // On the threshold she leaves the door's depth group, but remains behind the foreground hero.
      if (this.npcLayer && this.world) {
        this.npcLayer.removeFromParent();
        this.world.addChildAt(this.npcLayer, this.world.getChildIndex(this.hero.view));
      }
    }
    else if (type === 'heroFace') this.hero.view.scale.x = value;
    else if (type === 'knock') this.knockTime = this.realT;
    else if (type === 'warningArrow') {
      this.flags.arrowLanded = !!silent;
      this.warningFlight = silent ? null : { t: 0, x: this.archer.x - 28, y: this.archer.y - 67 };
    }
    else if (type === 'heroReturn' || type === 'heroAside' || type === 'heroBattleMark') {
      const from = this.hero.x + this.hero.offset(this.actorT).dx;
      this.hero.hold = { dx: 0, dy: 0 }; this.hero.tweens = [];
      const battle = type === 'heroBattleMark';
      const reunionX = this.heroArt?.id === 'sera' ? 220 : 207; // Keep her lowered shield clear of Yeon's offered map.
      this.heroTravel = { from, to: battle ? POS.far.hero : type === 'heroAside' ? 172 : reunionX, facing: battle ? 1 : -1, pose: battle ? 'hero-ready' : 'hero-rest', t: 0 };
      this.hero.view.scale.x = this.heroTravel.facing;
      if (silent) this.finishHeroReturn();
      else { this.hero.x = from; this.hero.setPose('hero-step-back', this.actorT); }
    } else if (type === 'cooperate') {
      this.cooperateAt = this.realT;
      if (!silent) this.sound?.play(this.response === 'knock' ? 'doorKnock' : 'rope');
    } else this.flags[type] = value;
  }

  finishHeroReturn() {
    const travel = this.heroTravel;
    this.hero.x = travel?.to ?? 207; this.heroTravel = null;
    this.hero.view.scale.x = travel?.facing ?? -1;
    this.hero.setPose(travel?.pose ?? 'hero-rest', this.actorT);
    this.hero.apply?.(this.actorT);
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
    const z = ['reunion-water', 'reunion-knock', 'map'].includes(this.activeShot) ? dialogueZoom(cam.z, this.app.screen.width, this.fitScale) : cam.z;
    // Clamp to the actually visible crop, rather than the wide combat frame, on portrait phones.
    const half = Math.min(W / 2, this.app.screen.width / (2 * this.fitScale)) / z;
    const hh = H / (2 * z);
    const x = half >= W / 2 ? W / 2 : clamp(cam.x, half, W - half), y = hh >= H / 2 ? H / 2 : clamp(cam.y, hh, H - hh);
    this.world.scale.set(z);
    this.world.position.set(W / 2 - x * z, H / 2 - y * z);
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
    this.renderNpc(dt);
    this.doorOpenTime = f.open ? Math.min(1, (this.doorOpenTime ?? 0) + dt) : 0;
    this.openAmount = ease(this.doorOpenTime);
    this.waterAmount = mix(this.waterAmount, f.water ? 1 : 0, Math.min(1, dt * 2.5));
    this.returnAmount = mix(this.returnAmount, f.returnWater ? 1 : 0, Math.min(1, dt * 2));
    this.door.scale.x = Math.cos(this.openAmount * 1.38);
    this.door.skew.y = -this.openAmount * .16;
    this.doorBrace.visible = f.braced && !f.open;
    this.doorArrow.visible = !!f.arrowLanded;
    this.light.clear().rect(58, 126, 46, 87).fill({ color: 0xc8a56a, alpha: .035 + this.openAmount * .025 });
    this.light.poly([59, 213, 103, 213, 133, 248, 63, 245]).fill({ color: 0xe6bd70, alpha: .035 + this.openAmount * .065 });
    if (f.cut) this.cutTime += dt;
    drawRig(this.cordBack, this.cord, { flags: f, open: this.openAmount, cutTime: this.cutTime, time: this.reducedMotion ? 0 : this.realT, ankle: [this.archer.x + 2, this.archer.y - 4] });
    const p = this.props; p.clear();
    const bottleX = mix(108, 88, this.waterAmount);
    if (!f.open && (!f.water || this.waterAmount < .98)) {
      p.rect(bottleX, 206, 3, 2).fill(0x9d7f4b).rect(bottleX - 1, 209, 5, 8).fill(C.ink);
      p.rect(bottleX, 209, 3, 7).fill(f.returnWater ? 0x739b98 : 0x5faaa8).rect(bottleX, 210, 1, 5).fill(0xc6e7d6);
    }
    // Embedded and scattered arrows share the same diagonal; their shadows stay on the paving.
    for (const [x, y, len] of [[149, 249, 18], [171, 242, 11], [132, 247, 8]]) {
      p.moveTo(x, y + 1).lineTo(x + len, y - 4).stroke({ color: C.ink, width: 2 });
      p.moveTo(x, y).lineTo(x + len, y - 5).stroke({ color: C.light, width: 1 });
      p.poly([x + len, y - 5, x + len - 3, y - 5, x + len - 1, y - 3]).fill(0x9ca7a0);
    }
    if (this.warningFlight) {
      const a = this.warningFlight; a.t += dt; const u = clamp(a.t / .28), x = mix(a.x, ARROW_IMPACT[0], u), y = mix(a.y, ARROW_IMPACT[1], u);
      p.moveTo(x, y).lineTo(x + 21, y - 6).stroke({ color: C.gold, width: 1 });
      if (u === 1) { this.warningFlight = null; f.arrowLanded = true; this.doorArrow.visible = true; }
    }
    const d = this.details; d.clear();
    const knock = this.realT - (this.knockTime ?? -99);
    if (knock < 1.4 && !this.reducedMotion) for (const at of [0, .22, .85]) {
      const u = (knock - at) / .45;
      if (u >= 0 && u < 1) d.circle(99, 188, 2 + u * 8).stroke({ color: C.gold, width: .8, alpha: (1 - u) * .8 });
    }
    if (this.activeShot === 'secured' && !f.secured && this.response === 'knock') {
      const t = this.realT - (this.cooperateAt ?? -99);
      if ([0, .22, .85].some((v) => Math.abs(t - v) < .12)) d.circle(98, 168, 2).stroke({ color: C.gold, width: 1, alpha: .5 });
    }
    // Dawn is a restrained shift in occupied doorway light, not a new disconnected background.
    if (f.open) this.archer.sprite.tint = 0xc9d2ca;
  }

  renderNpc(dt) {
    this.npcTime += dt;
    let at = this.npcOutside ? YEON_OUTSIDE : YEON_INSIDE;
    let frame = yeonPose(this.npcPose, this.npcTime);
    if (this.npcExit) {
      this.npcExit.t += dt;
      at = exitFrame(this.npcExit.t); frame = at.frame;
      if (this.npcExit.t >= YEON_EXIT_DURATION) { this.npcOutside = true; this.npcExit = null; }
    }
    this.yeon.texture = (this.flags.open ? this.npcFrames : this.npcWindowFrames)[frame];
    this.yeon.scale.set(at.scale * yeonAtlas.frames[frame].facing, at.scale);
    this.yeon.position.set(at.x, at.y);
    this.npcShadow.clear().ellipse(at.x, at.y + 1, 16 * at.scale, 3 * at.scale).fill({ color: 0x091318, alpha: this.npcOutside || this.npcExit ? .44 : .14 });
  }

  destroy() {
    if (this.destroyed) return; // React cleanup and a late init may both ask
    this.storyClock.cancel();
    for (const t of Object.values(this.npcFrames ?? {})) t.destroy(false);
    for (const t of Object.values(this.npcWindowFrames ?? {})) t.destroy(false);
    super.destroy();
    // prologue-only sheets: free them so replaying the prologue does not keep stacking GPU sources
    Assets.unload([yeonUrl, archUrl]).catch(() => {});
  }
}
