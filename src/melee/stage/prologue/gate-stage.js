import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { MeleeStage, POS, W, H } from '../stage.js';
import { StoryClock, WARNING, gateShot, wakingArt, wakingReel, gateSubject, gateZoom, releasedArcher, releasesCord } from './direction.js';
import yeonUrl from '../../../../assets/melee/prologue/yeon-exit.webp';
import yeonAtlas from '../../../../assets/melee/prologue/yeon-exit.json';
import archUrl from '../../../../assets/melee/prologue/postern.webp';
import { drawRig } from './rope.js';
import { ROOT_LAYER, WORLD_LAYER, placeLayer } from '../stage-layers.js';
import { gateAnkle, gateMetal } from './fasteners.js';
import { doorMoment, makeDoorReaction } from './door-reaction.js';
import reactionUrl from '../../../../assets/melee/prologue/yeon-at-door.png';
import bellUrl from '../../../../assets/melee/prologue/vault-bell.png';
// The 4 KiB door, shackle and arrows travel with this lazy scene chunk.
import hardwareUrl from '../../../../assets/melee/prologue/gate-iron.png?inline';
import { exitFrame, yeonPose, YEON_INSIDE, YEON_OUTSIDE, YEON_EXIT_DURATION } from './yeon-motion.js';

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => u * u * (3 - 2 * u);
const KNOCK_LIGHT = 0xe0c58b;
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
    this.heroArt = wakingReel(this.heroArt);
    this.storyMode = true;
    this.enemyArt = releasedArcher(this.enemyArt);
    this.hasTrap = options.heroArt?.id === 'ines';
    this.flags = { hand: false, open: false, secured: false, cut: false, braced: false, water: false, ropeRevealed: false };
    this.storyClock = new StoryClock((cue, silent) => this.storyCue(cue, silent));
    this.response = null;
    this.openAmount = 0;
    this.waterAmount = 0;
    this.npcOutside = false; this.npcTime = 0; this.cutTime = 0;
  }

  async init() {
    await super.init();
    if (this.destroyed) return;
    if (this.hasTrap) this.attachOrdnance();
    // Optional. A late response must not hold the prologue or cut into a
    // warning that already started with the regular door.
    Assets.load(reactionUrl).then((tex) => {
      if (this.destroyed || !tex?.source || tex.source.destroyed) return;
      const reaction = makeDoorReaction(tex.source);
      reaction.layer.position.set(W / 2, H / 2);
      placeLayer(this.root, reaction.layer, ROOT_LAYER.SCREEN + 1);
      this.reaction = reaction;
    }).catch(() => { /* The normal door and arrow are always available. */ });
    const [tex, archTex, metal, detail] = await Promise.all([
      Assets.load(yeonUrl), Assets.load(archUrl), Assets.load(hardwareUrl),
      Assets.load(bellUrl).catch(() => null), // normal gate bell doubles for the close-up offline
    ]);
    if (this.destroyed) return;
    tex.source.scaleMode = 'nearest';
    archTex.source.scaleMode = 'nearest';
    this.setBack = new Container();
    this.setFront = new Container();
    // Sorting by depth would otherwise move an inserted child back to zero.
    placeLayer(this.world, this.setBack, WORLD_LAYER.SHADOWS + 1);
    placeLayer(this.world, this.setFront, WORLD_LAYER.ENEMY + 1);
    this.metal = gateMetal(metal.source, detail);
    this.wall = new Graphics(); this.door = new Container(); this.cordBack = new Graphics();
    this.light = new Graphics(); this.details = new Graphics();
    this.arch = new Sprite(archTex); this.arch.position.set(22, 76);
    this.doorFace = this.metal.doorFace; this.doorBrace = this.metal.doorBrace; this.doorArrow = this.metal.embedded;
    this.door.addChild(this.doorFace, this.doorBrace, this.doorArrow);
    this.drawHouse();
    this.npcFrames = Object.fromEntries(Object.entries(yeonAtlas.frames).map(([name, data]) => [name, new Texture({ source: tex.source, frame: new Rectangle(...data.frame) })]));
    this.npcWindowFrames = Object.fromEntries(Object.entries(this.npcFrames).map(([pose, texture]) => [pose, doorwayTexture(texture, YEON_INSIDE.x, yeonAtlas.frames[pose].facing)]));
    this.npcPose = 'stand';
    this.yeon = new Sprite(this.npcFrames.stand);
    this.yeon.anchor.set(.5, 118 / 128); this.yeon.tint = 0xe0e9dc;
    this.npcShadow = new Graphics(); this.npcLayer = new Container(); this.npcLayer.addChild(this.npcShadow, this.yeon);
    this.setBack.addChild(this.wall, this.metal.stone, this.arch, this.light, this.npcLayer, this.door, ...this.metal.back, this.cordBack, this.metal.wrap);
    this.setFront.addChild(...this.metal.front, this.details);
    this.archer.sprite.tint = 0x91a5a4;
    this.fogBack.alpha = .18; this.fogFront.alpha = .055;
    this.layout();
    return this;
  }

  drawHouse() {
    const g = this.wall;
    g.ellipse(81, 220, 58, 8).fill({ color: 0x0a1117, alpha: .42 });
    g.rect(56, 123, 51, 92).fill(0x0b151a);
    this.door.position.set(57, 116);
    this.doorArrow.position.set(ARROW_IMPACT[0] - this.door.x, ARROW_IMPACT[1] - this.door.y);
  }

  setStoryFrame(rect) {
    this.storyFrame = rect;
    if (this.storyMode) this.layout();
  }

  layout() {
    if (!this.app) return;
    if (!this.storyMode) { super.layout(); return; }
    const { width, height } = this.app.screen;
    const frame = this.storyFrame ?? { x: 0, y: 0, w: width, h: height };
    // Fit to the actual space between menu and dialogue, even if that
    // space is on the left of the screen or the user increases the font.
    const s = Math.max(frame.w / W, frame.h / H);
    this.root.scale.set(s);
    this.root.position.set(Math.round(frame.x + (frame.w - W*s)/2), Math.round(frame.y + (frame.h - H*s)/2));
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
    this.lastFrame = 0; // Time spent looking at an inspection does not advance the next shot.
    this.storyMode = true; this.response = response; this.activeShot = id;
    this.setMarksHidden(true); this.setPlan(null);
    this.camera.mode = 'story'; this.camera.from = null;
    this.layout();
    if (id === 'reunion-knock' || id === 'reunion-water') this.restArcher();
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
  // 이야기 동안 연 쪽을 보고 비켜서 있었다면, 싸움이 시작될 때 제자리로 돌아와 앞을 본다
  takeBattleMark() {
    if (this.hero.x !== 172) return;
    this.hero.x = POS.far.hero; this.hero.view.scale.x = 1;
    this.hero.setPose('hero-ready', this.actorT);
  }
  // 말하는 사람이 화면 밖이면 카메라가 찾아간다. 이미 보이면 그대로 둔다. 움직였을 때만 도착을 알리는 약속을 돌려준다.
  lookAt(who) {
    const actor = { fighter: this.hero, archer: this.archer, yeon: this.yeon }[who];
    if (!actor || !this.app || this.destroyed || !this.storyMode || this.storyClock.active) return null;
    const z = this.world.scale.x, half = (this.storyFrame?.w ?? this.app.screen.width) / (2 * this.fitScale * z);
    // 작은 창 안의 연은 구석에 보이는 것만으로는 모자라다. 창을 화면 가운데로 데려온다
    const near = who === 'yeon' && !this.flags.open ? 24 : half - 18;
    if (Math.abs(actor.x - (W / 2 - this.world.position.x) / z) <= near) return null;
    const to = { x: actor.x, y: who === 'yeon' ? 171 : this.camera.cur.y, z: Math.min(this.camera.cur.z, 1.45) };
    if (this.reducedMotion) {
      this.storyCamera = null; this.camera.cur = to;
      this.updateCamera(0); this.app.render();
      return null;
    }
    this.storyCamera = { from: { ...this.camera.cur }, fromZoom: z, to, t: 0, duration: .45 };
    return new Promise(resolve => { this.arrived = resolve; });
  }
  settleStory() {
    this.arrived?.(); this.arrived = null;
    if (this.storyCamera) { this.camera.cur = this.storyCamera.to; this.storyCamera = null; }
    if (this.heroTravel) this.finishHeroReturn();
    if (this.slackStep) this.moveArcher(this.slackStep.duration);
    // Settling the step hands off to the *first* cel of the kneel.
    // A skip must show the hand on the ground before the next line.
    if (this.archer?.pose === 'gate-rest') this.archer.show(this.archer.clock.settle(this.actorT));
    this.openAmount = this.flags.open ? 1 : 0;
    this.doorOpenTime = this.openAmount;
    this.waterAmount = this.flags.water ? 1 : 0;
    if (this.npcExit) { this.npcOutside = true; this.npcExit = null; }
    this.npcTime = 10;
    if (this.flags.cut) this.cutTime = 3;
    if (this.warningFlight) this.flags.arrowLanded = true;
    this.warningFlight = null;
    this.closeDoorShot = false;
    this.reaction?.draw(null);
    this.renderSet(0);
  }

  restArcher() {
    const a = this.archer;
    if (a.pose === 'archer-down' || a.pose === 'gate-rest' || a.pose === 'gate-slack') return;
    const from = a.x + a.offset(this.actorT).dx;
    a.x = from; a.tweens = []; a.hold = { dx: 0, dy: 0 };
    const duration = this.enemyArt.clip('gate-slack').total;
    this.slackStep = { from, to: Math.max(from, POS.mid.archer), elapsed: 0, duration };
    a.setPose('gate-slack', this.actorT);
  }

  moveArcher(dt) {
    const a = this.slackStep;
    a.elapsed += dt;
    const u = clamp(a.elapsed / a.duration);
    this.archer.x = mix(a.from, a.to, ease(u));
    this.archer.apply(this.actorT);
    if (u >= 1) this.slackStep = null;
  }

  useBattleFrame(host) {
    const original = this.host;
    const mount = target => {
      this.host = target;
      target.appendChild(this.app.canvas);
      this.app.resizeTo = target;
      this.app.resize();
    };
    mount(host);
    return () => {
      if (this.destroyed || !this.app) return;
      mount(original);
    };
  }

  // The sprite can face back towards the door. In that case the cell
  // transform is mirrored once more by the actor's outer container.
  speakingFace() {
    const head = this.heroSockets()[1];
    const p = this.hero.painted(head.x, head.y);
    if (this.hero.view.scale.x < 0) p.x = 2*this.hero.view.x - p.x;
    return p;
  }

  voicePoints() {
    const at = (p, radius) => ({ ...this.toClient(p), radius: radius * this.fitScale * this.world.scale.x });
    return {
      fighter: at(this.speakingFace(), 14),
      archer: at(this.archerPoint('head'), 14),
      yeon: at({ x: this.yeon.x, y: this.yeon.y - 69*this.yeon.scale.y }, 11*this.yeon.scale.y),
    };
  }

  enterBattle() {
    this.storyClock.cancel(); this.settleStory(); this.storyMode = false; this.lastFrame = 0;
    this.hero.view.scale.x = 1;
    this.takeBattleMark();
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
    if (!this.flags.cut && releasesCord(this.gateResolution, c)) {
      this.flags.cut = true; this.flags.secured = true;
      this.cutTime = silent ? 3 : 0;
    }
  }

  storyCue(cue, silent) {
    const { type, value } = cue;
    if (type === 'sound') {
      // Direct links may have no user gesture. Never queue a suspended
      // heartbeat that would play when the next scene unlocks the audio.
      if (this.activeShot !== 'wake' || globalThis.navigator?.userActivation?.hasBeenActive) this.sound?.play(value);
      return;
    }
    if (type === 'camera') {
      if (silent || this.reducedMotion) { this.storyCamera = null; this.camera.cur = { ...value }; }
      else this.storyCamera = {
        from: { ...this.camera.cur }, fromZoom: this.world.scale.x, to: value, t: 0, start: cue.at,
        duration: value.detail === 'bell' ? .47 : value.detail === 'threshold' ? .34 : .7,
      };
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
        this.npcLayer.zIndex = WORLD_LAYER.HERO - 1;
        this.world.addChildAt(this.npcLayer, this.world.getChildIndex(this.hero.view));
      }
    }
    else if (type === 'heroFace') this.hero.view.scale.x = value;
    else if (type === 'knock') this.knockTime = this.realT;
    else if (type === 'warningArrow') {
      this.flags.arrowLanded = false;
      this.closeDoorShot = !silent && !this.reducedMotion && !!this.reaction;
      this.warningFlight = silent ? null : this.archerPoint('release');
    }
    else if (type === 'arrowLanded') {
      this.flags.arrowLanded = true;
      this.warningFlight = null;
      this.metal?.flight.position.set(...ARROW_IMPACT);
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
    const w = this.storyFrame?.w ?? this.app.screen.width;
    const h = this.storyFrame?.h ?? this.app.screen.height;
    let cam = this.camera.cur;
    if (!cam) return;
    const target = gateSubject(this.activeShot, c?.to ?? cam, w, this.fitScale);
    let z = gateZoom(this.activeShot, target, w, h, this.fitScale);
    if (c) {
      const clock = this.storyClock?.active;
      c.t = clock && c.start != null ? clock.t - c.start : c.t + dt;
      const u = ease(clamp(c.t / c.duration));
      z = mix(c.fromZoom, z, u);
      cam = u === 1 ? target : { x: mix(c.from.x, target.x, u), y: mix(c.from.y, target.y, u), z };
      this.camera.cur = u === 1 ? c.to : cam;
      if (u === 1) { this.storyCamera = null; this.arrived?.(); this.arrived = null; }
    } else cam = target;
    if (this.activeShot === 'wake' && !this.reducedMotion && this.storyClock.active) {
      const t = this.storyClock.active.t;
      const inhale = ease(clamp((t - .46) / .9)) * (1 - ease(clamp((t - 1.36) / 1.04)));
      z *= 1 + .044 * inhale;
    }
    const half = Math.min(W / 2, w / (2 * this.fitScale)) / z;
    const hh = Math.min(H / 2, h / (2 * this.fitScale)) / z;
    const x = half >= W / 2 ? W / 2 : clamp(cam.x, half, W - half), y = hh >= H / 2 ? H / 2 : clamp(cam.y, hh, H - hh);
    this.world.scale.set(z);
    this.world.position.set(W / 2 - x * z, H / 2 - y * z);
  }

  tick(dt) {
    // Pixi's capped simulation step is suitable for impacts; story timing should not stretch into a long wait on a slow GPU.
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const elapsed = this.lastFrame ? Math.min(this.storyMode ? 1 : .05, (now - this.lastFrame) / 1000) : dt;
    this.lastFrame = now;
    const step = dt === 0 || (typeof document !== 'undefined' && document.hidden) ? 0 : elapsed;
    this.storyClock?.advance(step);
    super.tick(step);
    if (this.heroTravel) {
      const a = this.heroTravel; a.t += step; const u = ease(clamp(a.t / 1.1));
      this.hero.x = mix(a.from, a.to, u); this.hero.apply(this.actorT);
      if (u === 1) this.finishHeroReturn();
    }
    if (this.slackStep) this.moveArcher(step);
    this.renderSet(step);
    this.updateStoryLights();
  }

  renderSet(dt) {
    if (!this.metal) return;
    const f = this.flags;
    this.renderNpc(dt);
    this.doorOpenTime = f.open ? Math.min(1, (this.doorOpenTime ?? 0) + dt) : 0;
    this.openAmount = ease(this.doorOpenTime);
    this.waterAmount = mix(this.waterAmount, f.water ? 1 : 0, Math.min(1, dt * 2.5));
    this.door.scale.x = Math.cos(this.openAmount * 1.38);
    this.door.skew.y = -this.openAmount * .16;
    this.doorBrace.visible = f.braced && !f.open;
    this.doorArrow.visible = !!f.arrowLanded;
    this.light.clear().rect(58, 126, 46, 87).fill({ color: 0xc8a56a, alpha: .035 + this.openAmount * .025 });
    this.light.poly([59, 213, 103, 213, 133, 248, 63, 245]).fill({ color: 0xe6bd70, alpha: .035 + this.openAmount * .065 });
    if (f.cut) this.cutTime += dt;
    const time = this.reducedMotion ? 0 : this.realT;
    const ankle = gateAnkle(this.archer, this.actorT);
    const focusBell = this.storyMode && this.camera.cur.y < 100 && this.camera.cur.z > 2;
    const end = this.metal.present({ flags: f, ankle, time, waterAmount: this.waterAmount, focusBell });
    // After the cut, even a moving or collapsing archer cannot drag the
    // released rope. The dangling piece falls from its last actual contact.
    if (!f.cut || !this.boundAt) this.boundAt = end;
    drawRig(this.cordBack, { flags: f, open: this.openAmount, cutTime: this.cutTime, time, ankle: this.boundAt });
    const flight = this.metal.flight;
    const clock = this.storyClock?.active;
    const at = clock?.shot.id === 'warning' ? clock.t : null;
    if (this.warningFlight) {
      const a = this.warningFlight;
      const u = clamp((at - WARNING.loose) / (WARNING.hit - WARNING.loose));
      flight.position.set(Math.round(mix(a.x, ARROW_IMPACT[0], u)), Math.round(mix(a.y, ARROW_IMPACT[1], u)));
    }
    const cutaway = this.closeDoorShot && at != null ? doorMoment(at) : null;
    flight.visible = !!this.warningFlight && !cutaway;
    if (this.closeDoorShot) {
      const w = this.storyFrame?.w ?? this.app.screen.width;
      const h = this.storyFrame?.h ?? this.app.screen.height;
      this.reaction.draw(cutaway, w / this.fitScale, h / this.fitScale);
    }
    const d = this.details; d.clear();
    if (clock?.shot.id === 'wake' && !this.reducedMotion && clock.t > 1.34) {
      // One ragged plume. The pixels part as they cool, then disappear.
      // The down pose has a bowed head. Its upper hit socket sits
      // above the mouth. Keep the art and combat coordinates untouched.
      const head = this.heroSockets()[1];
      const lips = this.hero.painted(head.x + 5, head.y + 10);
      for (let i = 0; i < 13; i++) {
        const u = (clock.t - 1.34 - i*.026) / .69;
        if (u <= 0 || u >= 1) continue;
        const x = Math.round(lips.x + u * (13 + i%4*3));
        const y = Math.round(lips.y + 4*Math.sin(4*u + i) + 4*u - u*u*(14 + i%5));
        d.rect(x, y, 5-Math.floor(4*u), 2).fill({ color: 0xe2f2f0, alpha: Math.sin(Math.PI*u)*.63 });
      }
    }
    const knock = this.realT - (this.knockTime ?? -99);
    if (knock < 1.4 && !this.reducedMotion) for (const at of [0, .22, .85]) {
      const u = (knock - at) / .45;
      if (u >= 0 && u < 1) d.circle(99, 188, 2 + u * 8).stroke({ color: KNOCK_LIGHT, width: .8, alpha: (1 - u) * .8 });
    }
    if (this.activeShot === 'secured' && !f.secured && this.response === 'knock') {
      const t = this.realT - (this.cooperateAt ?? -99);
      if ([0, .22, .85].some((v) => Math.abs(t - v) < .12)) d.circle(98, 168, 2).stroke({ color: KNOCK_LIGHT, width: 1, alpha: .5 });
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
    this.metal?.release();
    this.reaction?.release();
    for (const t of Object.values(this.npcFrames ?? {})) t.destroy(false);
    for (const t of Object.values(this.npcWindowFrames ?? {})) t.destroy(false);
    super.destroy();
    // Pixi shares pending image requests across visits. Unloading a pending
    // texture destroys it on arrival, even if the next visit now owns it.
    // A late sheet stays in Pixi's cache until that visit closes.
    const loaded = [yeonUrl, archUrl, hardwareUrl, bellUrl, reactionUrl].filter(url => Assets.cache.has(url));
    if (loaded.length) Assets.unload(loaded).catch(() => {});
  }
}
