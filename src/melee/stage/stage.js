import { returnPath } from './echo-steps.js';
// The battle stage: PixiJS scene in a 480x270 logical world (pixel art at integer-ish scale), a camera,
// two actors, pixelfx effect layers, ambient rain/fog/embers and the cue player for compiled turns.
// Rules never run here: the stage replays a script compiled from engine events.

import { Application, Assets, Container, Graphics, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import { ARCHER_ART, ART_SCALE, CELL, PIVOT, bgGateUrl } from '../art/assets.js';
import sunsetUrl from '../../../assets/melee/bg-gate-sunset.webp';
import courtUrl from '../../../assets/melee/stages/layers/sunset-court.webp';
import { SunsetLayers } from './sunset-layers.js';
import { gateAtDusk } from './sunset-model.js';
import { GateWind } from './gate-wind.js';
import { StoneResponse } from './stone-response.js';
import { reelPose, withReel } from '../art/reel.js';
import { loadFlow } from '../art/flow.js';
import { PoseFlow, REST_PACE, STEP, glide, heroPoses, playLoop } from './pose-flow.js';
import { guardBeat } from '../art/reel-guard.js';
import { FIGHTER_ART } from '../art/fighters.js';
import { battleArt } from '../art/repertoire.js';
import { PixelLayer, makeCanvas } from './pixel-layer.js';
import { gradeFighterPixels, hasFighterPalette } from './fighter-palette.js';
import { arrowPathAt, flightArrow, pathAt } from './projectile-art.js';
import { bowFocus, heavyDraw, launchFlare, traceFlight } from './projectile-flare.js';
import { interceptShot } from './interception.js';
import { MODULES, PAL, spawnNumber, spawnRecipe, wardRibbon } from './fx.js';
import { draftContact, exchangeStyle, exchangeEdge, wardClash } from './exchange-fx.js';
import { brokenFlight, cardCatch, guardGlint, footTurn, supportStep, turnArc, bladeRibbon, masterySweep, strideWake, bladeContactSpark, parryAfterglow, doctrineEdge, forgeContact, returnEdge, sealCharge, reapTrail } from './technique-fx.js';
import { MASTERY_FX_CUES } from './mastery-fx.js';
import { echoStroke, braceLight, chainWake, fracture, fallingEmbers, groundResponse, releaseTell, gather, pressureWave, reflectedEdge, releaseLight, risingWake, wardPulse, whirlRing } from './growth-fx.js';
import { STATE_CUES, frozenAt, frozenBefore, slowAt } from './timeline.js';
import { turnClock } from './turn-clock.js';
import { bodyFirst } from './body-first.js';
import { RuleAura } from './rule-fx.js';
import { Blackout, DARK_FILMS } from './blackout.js';
import { restorePlanResolution, trackActionResolution } from './action-resolution.js';
import { cutFloor, cutOffset } from './cut-motion.js';
import { chainOffset, slamFrame } from './cut-chain.js';
import { chainCharge, chainCrack, chainFloor, chainHit, dashStreaks, moonBeam, moonRise, pierceCharge, pierceRings, plungeRing, raiseMotes, skidSparks } from './chain-fx.js';
import { guardLabelY, guardWindows, planPose } from './guard-motion.js';
import { BattleLight } from './battle-light.js';
import { FieldLight } from './field-light.js';
import { planFocus } from './field-score.js';
import { masteryStrides, readStride, strideReach } from './mastery-stride.js';
import { battlePhrases, readPhrase, followPhrase, loadDistance } from './battle-phrase.js';
import { actionZoom, growPush, LABEL_TOP, sceneCamera, shotFor, SHOTS, shotWidth, wideView } from './wide-shot.js';
import { beginRecoilReturn, sampleRecoilReturn } from './recoil-return.js';
import { ClipClock } from './clip-clock.js';
import { WARD_DEFLECT } from '../art/wards.js';
import { coverCells } from '../engine/zones.js';
import { bodyMarks, incomingTargets, previewFlights, placeOrder } from './body-marks.js';
import { liveShots } from '../ui/zone-forecast.js';
import { footprintSpokes } from '../ui/piece-drag.js';
import { EncounterEffects, flightTarget, materialPath } from './encounter-effects.js';
import { AmbientLight } from './ambient-light.js';
import { fxFor, lampOnBody, lightsFor } from './ambient-model.js';
import { ParallaxStage } from './parallax.js';
import { StageLife } from './stage-life.js';
import { tierShake } from './hit-feel-model.js';
import { impactBloom } from './hit-feel-fx.js';
import { injury, impactDebris, impactMaterial } from './impact-debris.js';
import { Wound } from './wound.js';
import { catchSpray, strikeThrough } from './clash-fx.js';
import { battleFrame } from './battle-frame.js';
import { ActionStage, stageBox } from './action-stage.js';
import { sceneryBorder, SIDE } from './scenery-border.js';
import { snapCurve, snapDone, snapFocus, snapZoom } from './camera-snap-model.js';
import { enemyProfile, gradeEnemy } from './enemy-light.js';
import { drawAccent, makeOutline, showOutline, strikeInk } from './strike-accent.js';
import { planLight, backdropTint, drawLock } from './phase-look.js';
import { shadows, roadLights, contactShade, frameContact, cutLanding, cutFocus } from './contact-light.js';
import { ValueMass } from './value-mass.js';
import { DepthLayers } from './depth-layers.js';
import { weatherFor } from './stage-weather-model.js';
import { ROOT_LAYER, WORLD_LAYER, SCREEN_LAYER, placeLayer, parallaxDepthShift } from './stage-layers.js';
import { composeFlash, composeShake, vignetteOverlay } from './screen-fx-model.js';
import { aimDashClear, aimPathVisual } from './hud-readability-model.js';
import { atmosphereFor, emittersFor, makeParticle, silhouetteRim } from './arena-atmosphere-model.js';

export const W = 480;
export const H = 270;
export const CONTEXT_RESTORE_GRACE_MS = 4000;
const HERO_Y = 236;
export const POS = {
  far: { hero: 118, archer: 392, ay: 214, as: 0.74 },
  mid: { hero: 140, archer: 316, ay: 224, as: 0.87 },
  // close: weapons may cross, bodies never (the v1 figures are ~110 world px wide)
  close: { hero: 158, archer: 250, ay: 234, as: 1 },
};
const ease = {
  outCubic: (u) => 1 - (1 - u) ** 3,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  outBack: (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2,
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Zone overlay colours.
const C = { threat: 0xff9857, red: 0xff3a2e, cover: 0x77ecdc, precise: 0xffc23d, link: 0xa5efe6, hover: 0xffffff, ink: 0x0b0f14, cream: 0xffe6ba };

// The planning marks on the hero are drawn in world pixels, like the art: open corner brackets round each zone a shot
// is aimed at, with the shot order in 3x5 digits on a plate at the corner (the same numbers as the 3x3 over the
// enemy's head; several shots on one zone read 1·3). A card that answers it closes the brackets into a frame (gold, with a
// diamond, for the precise catch).
const GLYPH = {
  1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
  dot: ['0', '0', '1', '0', '0'],
  diamond: ['0110', '1111', '1111', '0110'], // even width so it centres on the zone's pixel corner at one-pixel strokes
  diamondSmall: ['010', '111', '010'], // at two-pixel strokes: 6 world px, centred the same way
};
function glyph(g, rows, x, y, px, color, alpha = 1) {
  rows.forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') g.rect(x + i * px, y + j * px, px, px).fill({ color, alpha }); }));
}
/** Corner brackets round [x0,x1]x[y0,y1], outlined in ink like the sprites so they read on armour of the same hue. */
function brackets(g, x0, y0, x1, y1, arm, px, color, alpha) {
  const bars = [];
  for (const [cx, sx] of [[x0, 1], [x1 - px, -1]]) {
    for (const [cy, sy] of [[y0, 1], [y1 - px, -1]]) {
      bars.push([cx + (sx < 0 ? px - arm : 0), cy, arm, px], [cx, cy + (sy < 0 ? px - arm : 0), px, arm]);
    }
  }
  for (const [x, y, w, h] of bars) g.rect(x - 1, y - 1, w + 2, h + 2).fill({ color: C.ink, alpha: 0.85 * alpha });
  for (const [x, y, w, h] of bars) g.rect(x, y, w, h).fill({ color, alpha });
}
/** A closed frame with clipped corners and a faint tint: the zone is answered. */
function frame(g, x0, y0, x1, y1, px, color, alpha) {
  const bars = [[x0 + px, y0, x1 - x0 - 2 * px, px], [x0 + px, y1 - px, x1 - x0 - 2 * px, px], [x0, y0 + px, px, y1 - y0 - 2 * px], [x1 - px, y0 + px, px, y1 - y0 - 2 * px]];
  g.rect(x0 + px, y0 + px, x1 - x0 - 2 * px, y1 - y0 - 2 * px).fill({ color, alpha: 0.16 * alpha });
  for (const [x, y, w, h] of bars) g.rect(x - 1, y - 1, w + 2, h + 2).fill({ color: C.ink, alpha: 0.85 * alpha });
  for (const [x, y, w, h] of bars) g.rect(x, y, w, h).fill({ color, alpha });
}
// The red outer bracket still warns of penetration. Mark the card
// separately on both temples, including during the shot's approach.
export function crownCover(g, x, y, radius, color) {
  for (const side of [-1, 1]) {
    const dx = x + side * (radius + 3);
    g.rect(dx - 2, y - 4, 4, 8).fill({ color: C.ink });
    g.rect(dx - 1, y - 3, 2, 6).fill({ color });
  }
}

/** The shot-order plate hung on the bracket's top-right corner: ink rim, coloured fill, ink digits split by a dot. */
function plate(g, x, y, numbers, px, color) {
  const digits = numbers.map(String);
  const w = digits.length * 6 * px - 3 * px + 2 * px;
  const h = 7 * px;
  const left = x - px, top = y - h + px;
  g.rect(left - px, top - px, w + 2 * px, h + 2 * px).fill({ color: C.ink, alpha: 0.9 });
  g.rect(left, top, w, h).fill({ color });
  digits.forEach((d, i) => {
    glyph(g, GLYPH[d] ?? GLYPH[9], left + px + i * 6 * px, top + px, px, C.ink);
    if (i > 0) glyph(g, GLYPH.dot, left + px + i * 6 * px - 2 * px, top + px, px, C.ink);
  });
  return { left: left - px, right: left + w + px, top: top - px, bottom: top + h + px };
}
/** Interpolate along a sampled flight curve by distance, independent of its speed. */
export function aimHead(points, ratio) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  let left = lengths.reduce((a, b) => a + b, 0) * ratio;
  for (const [i, length] of lengths.entries()) {
    if (length > 0 && left <= length) {
      const a = points[i], b = points[i + 1];
      const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
      return { x: a.x + dx * left, y: a.y + dy * left, dx, dy };
    }
    left -= length;
  }
  return null;
}

export function firstArrow(pointAt, zones, px, ratio) {
  const start = pointAt(0);
  const air = [start];
  for (let step = 1; step <= 40; step++) {
    const p = pointAt(step / 40);
    // At close range the release can be inside a knee's clearance radius.
    // Ignore that marker while moving away, and stop before the next one.
    if (zones.some(z => {
      const distance = Math.hypot(z.x - p.x, z.y - p.y);
      return distance < 17 * px && distance <= Math.hypot(z.x - start.x, z.y - start.y);
    })) break;
    air.push(p);
  }
  if (air.length > 1) return aimHead(air, ratio);
  // Very short segments have no free samples. Mark the initial tangent at
  // the muzzle, with the tail extending back onto the shooter.
  const tip = aimHead([start, pointAt(.08), pointAt(.2), pointAt(1)], .035);
  return tip && { ...tip, x: start.x, y: start.y };
}

/**
 * A dotted line of whole pixels between two zones (the CONNECT link). It starts where the line leaves each end's sight
 * box ([half width, half height]), so it never runs over a mark; zones close enough that nothing is left still get a
 * dot at the midpoint, so the link never disappears.
 */
function dotted(g, a, b, boxA, boxB, px, color, alpha = 1, pulse = null) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (!len) return;
  const exit = ([hw, hh]) => Math.min(Math.abs(dx) > 0 ? (hw * len) / Math.abs(dx) : Infinity, Math.abs(dy) > 0 ? (hh * len) / Math.abs(dy) : Infinity) + 2 * px;
  const from = exit(boxA), to = len - exit(boxB);
  const at = (d) => [Math.round((a.x + (dx * d) / len) / px) * px, Math.round((a.y + (dy * d) / len) / px) * px];
  const dots = [];
  for (let d = from; d <= to; d += 2 * px) dots.push(at(d));
  if (!dots.length && len > 4 * px) dots.push(at(len / 2));
  for (const [x, y] of dots) g.rect(x - 1, y - 1, px + 2, px + 2).fill({ color: C.ink, alpha: 0.6 * alpha }); // all the ink first,
  for (const [x, y] of dots) g.rect(x, y, px, px).fill({ color, alpha }); // so a neighbour's rim never dulls a dot
  if (pulse != null && dots.length > 1) {
    const [x, y] = dots[Math.floor(pulse * dots.length)];
    g.rect(x - 1, y - 1, px + 2, px + 2).fill({ color: 0xeaffff, alpha });
  }
}

/** Breath ~1.5 px at the crown every 2.6 s, a lean ~1.5 px at the crown every 4.3 s; weight 0..1. Feet stay put. */
export function lifeAt(t, phase = 0, weight = 1) {
  if (!weight) return { breath: 0, lean: 0 };
  const tau = Math.PI * 2;
  return {
    breath: weight * 0.012 * (0.5 + 0.5 * Math.sin((t / 2.6) * tau + phase)),
    lean: weight * 0.011 * Math.sin((t / 4.3) * tau + phase * 1.7),
  };
}

/** 자세 큐가 실제로 보여 줄 동작 이름. 막는 자세는 화살을 어디서 받는지에 따라 바뀐다. */
function heroPose(stage, c, reel = reelPose(stage.heroArt, c)) {
  if (reel) return reel;
  const variant = c.swing && !stage.reducedMotion && c.pose + '-' + c.swing;
  if (variant && stage.heroArt.counters?.[variant]) return variant;
  const receive = c.catchShot != null && stage.intercepts?.get(c.catchShot)?.pose;
  return receive?.contact ?? guardBeat(c.pose, stage.received);
}

export class Actor {
  constructor(art, base, white, tint, extra = {}) {
    this.art = art;
    this.textures = new Map();
    this.whites = new Map();
    this.anchors = new Map();
    this.layers = { ...extra };
    this.addFrames(art.frames, [base, white]);
    this.flowKit = null; // 동작 잇기 (art/flow.js). 늦게 도착한다
    this.flow = null;    // 이번 턴의 그림 순서
    this.glide = null;
    this.flowing = null; // 지금 보이는 사이 그림
    this.view = new Container();
    this.sprite = new Sprite();
    this.sprite.anchor.set(PIVOT[0] / CELL, PIVOT[1] / CELL);
    this.sprite.tint = tint;
    this.white = new Sprite();
    this.white.anchor.copyFrom(this.sprite.anchor);
    this.white.alpha = 0;
    if (art.rim != null) {
      this.rim = new Sprite();
      this.rim.anchor.copyFrom(this.sprite.anchor);
      this.rim.tint = art.rim;
      this.rim.alpha = 0.2;
      this.rim.position.set(-1, -1);
      this.view.addChild(this.rim);
    }
    this.view.addChild(this.sprite, this.white);
    this.x = 0; this.y = 0; this.scale = 1;
    this.grow = 1; this.push = 0;
    this.tweens = [];
    this.hold = { dx: 0, dy: 0 };
    this.squash = null;
    this.flash = null;
    this.clock = new ClipClock(art);
    // breathing and a slow lean in the wind while the body holds still (idle, ready, guard): the artist's frames
    // stay as drawn, the whole figure only rises and sways about its planted feet
    this.alive = true;
    this.calm = 0;
    this.lastT = null;
    this.lifeTime = 0;
    this.phase = Math.random() * Math.PI * 2;
  }

  // Transform the same points as Pixi, including the snapped parent, squash
  // and breathing skew. This is evaluated after apply(), never on a future cel.
  painted(cx, cy) {
    const { scale, rotation, skew } = this.sprite;
    const x = (cx - PIVOT[0]) * scale.x, y = (cy - PIVOT[1]) * scale.y;
    return {
      x: this.view.x + x * Math.cos(rotation + skew.y) - y * Math.sin(rotation - skew.x),
      y: this.view.y + x * Math.sin(rotation + skew.y) + y * Math.cos(rotation - skew.x),
    };
  }

  get pose() { return this.clock.pose; }
  get cur() { return this.clock.cur; }

  addFrames(frames, own) {
    for (const f of frames) {
      // 이어 그린 동작은 칸이 크고 발 자리도 다르다
      if (f.cell) this.anchors.set(f.key, [f.pivot[0] / f.cell, f.pivot[1] / f.cell]);
      const [w, h] = f.trim ? f.trim.slice(2) : [f.cell ?? CELL, f.cell ?? CELL];
      const cut = { frame: new Rectangle(f.x, f.y, w, h), ...(f.trim && { orig: new Rectangle(0, 0, f.cell, f.cell), trim: new Rectangle(...f.trim) }) };
      const [colorLayer, whiteLayer] = this.layers[f.sheet] ?? own;
      this.textures.set(f.key, new Texture({ source: colorLayer.source, ...cut }));
      this.whites.set(f.key, new Texture({ source: whiteLayer.source, ...cut }));
    }
  }

  /** 지금 화면에 있는 그림의 장과 자리. 새 그림이 아니면 null */
  get shown() {
    if (this.flowing) return this.flowing;
    const key = this.cur && `${this.cur.row}:${this.cur.i}`, v = this.flowKit?.flowKeys.get(key);
    return v == null ? null : { key, v, place: this.flowKit.graph.body(v) - this.flowKit.flowPivots.get(key) };
  }

  /** 턴 밖에서 보일 그림: 자세를 바꾸는 중이거나, 서 있는 자세의 원본을 계속 튼다. */
  resting(t) {
    const { graph, flowKeys, flowPivots } = this.flowKit;
    if (this.glide) {
      const { t0, t1, path, places } = this.glide;
      if (t >= t0 && t < t1) { const k = Math.floor((t - t0) / (t1 - t0) * path.length); return { v: path[k], place: places[k] }; }
      this.glide = null;
    }
    const key = this.cur && `${this.cur.row}:${this.cur.i}`, v = flowKeys.get(key), age = t - this.clock.t0;
    if (v == null) return null;
    if (!/^hero-(ready|idle)/.test(this.pose)) return playLoop(graph, graph.linger(v), v, age - .1, graph.body(v) - flowPivots.get(key));
    // 턴이 끝나도 숨이 처음으로 되감기지 않게, 보이던 장에서 이어 튼다
    if (this.idleFrom == null || this.idleClock !== this.clock.t0) {
      this.idleFrom = Math.max(0, graph.idle.indexOf(this.flowing?.v));
      this.idleClock = this.clock.t0;
      this.idleStart = t;
    }
    const now = graph.idle[(this.idleFrom + Math.floor(Math.max(0, t - this.idleStart) * REST_PACE / STEP)) % graph.idle.length];
    return { v: now, place: graph.body(now) - 83 };
  }

  /** 자세 시계가 고른 그림 위에, 이어지는 그림을 보여 준다. 부위와 무기의 자리는 자세 시계를 따른다. */
  showFlow(t) {
    const { graph } = this.flowKit;
    const part = this.flow ? this.flow.at(t) : this.resting(t);
    if (part) {
      const key = part.key ?? 'flow:' + graph.film[part.v];
      // 자세 시계도 제 그림을 냈을 수 있으니, 화면에 있는 그림과 견준다
      if (this.drawnKey !== key || this.flowing?.place !== part.place) {
        this.show(key);
        if (!part.key) { // 칸 안에서 몸통이 놓일 자리에 발 기준점을 맞춘다
          const x = (graph.body(part.v) - part.place) / 180;
          for (const s of [this.sprite, this.white, this.rim]) if (s) s.anchor.x = x;
        }
      }
      this.flowing = { key, v: part.v, place: part.place };
    } else if (this.flowing) {
      this.flowing = null;
      if (this.cur) this.show(`${this.cur.row}:${this.cur.i}`);
    }
  }

  /** Sprite px → world px: depth scale times the art's logical scale. */
  get k() { return this.scale * this.grow * ART_SCALE; }

  /** Drawn lane. A grown body moves back so its front edge keeps the contact distance. */
  get laneX() { return this.x + this.push; }

  show(key) {
    if (!key) return;
    this.drawnKey = key;
    this.sprite.texture = this.textures.get(key);
    this.white.texture = this.whites.get(key);
    if (this.rim) this.rim.texture = this.white.texture;
    if (!this.anchors.size) return;
    const foot = this.anchorOf(key);
    for (const s of [this.sprite, this.white, this.rim]) s?.anchor.set(...foot);
  }

  /** Foot anchor of one drawn frame. */
  anchorOf(key) { return this.anchors.get(key) ?? [PIVOT[0] / CELL, PIVOT[1] / CELL]; }

  setPose(name, t = 0, opts) {
    // A turn can ask for idle again while the enemy is still standing up.
    // Do not restart the idle clock or discard the remaining rise drawings.
    if (this.returnStep?.name === name && this.clock.pose === name && this.alive && !opts?.instant && !opts?.keep &&
        t >= this.clock.t0 && t - this.clock.t0 < this.returnStep.frames.at(-1).until) return;
    this.returnStep = opts?.instant ? null : beginRecoilReturn(this, name, t, opts);
    this.poseEnd = opts?.hold == null ? Infinity : t + opts.hold;
    const from = this.flowKit && !this.flow && !opts?.instant ? this.shown : null;
    this.show(this.clock.set(name, t, opts));
    if (from) {
      this.flowing = null;
      const to = this.shown;
      this.glide = to && glide(this.flowKit, from, to, t);
      if (this.glide) this.showFlow(t);
    }
    // A very short hurt clip used to pop back to idle halfway through
    // the attacker's turn. Stretch only that one-shot, in actor time.
    const clip = this.clock.clip;
    this.recoil = clip && !clip.loop && clip.total > 0 && clip.total < opts?.recoilSpan
      ? { clip, duration: opts.recoilSpan } : null;
  }

  /** Play the running one-shot over `duration` seconds, every drawing kept. */
  retime(duration) {
    const { clip } = this.clock;
    if (clip && !clip.loop && clip.total > 0 && duration > 0) this.recoil = { clip, duration };
  }

  animate(t) {
    if (sampleRecoilReturn(this, t)) return;
    const c = this.recoil;
    if (c && this.clock.clip === c.clip) {
      const elapsed = t - this.clock.t0;
      if (elapsed < c.duration) {
        this.show(this.clock.tick(this.clock.t0 + elapsed * c.clip.total / c.duration));
        return;
      }
      this.clock.t0 += c.duration - c.clip.total;
      this.recoil = null;
    }
    this.show(this.clock.tick(Math.min(t, this.poseEnd)));
  }

  /**
   * Offsets from active tweens at scene time t. `rot` is a lean about the feet (radians, + tips forward), `dip`
   * a knee buckle as a fraction of height, squashed toward the feet so they stay planted on their shadow.
   */
  offset(t) {
    let dx = this.hold.dx, dy = this.hold.dy, rot = 0, dip = 0;
    for (const tw of this.tweens) {
      const u = clamp((t - tw.t0) / tw.dur);
      if (tw.shape === 'bounce' || tw.shape === 'lean') {
        const peak = tw.peak ?? .22;
        const k = u < peak ? ease.outCubic(u / peak) : 1 - ease.inOutCubic((u - peak) / (1 - peak));
        dx += (tw.dx ?? 0) * k; dy += (tw.dy ?? 0) * k; rot += (tw.rot ?? 0) * k; dip += (tw.dip ?? 0) * k;
      } else if (tw.shape === 'recoil') {
        // a hit throws the body back fast, it holds there, then it gathers itself and steps home
        const k = u < 0.12 ? ease.outCubic(u / 0.12) : u < 0.42 ? 1 : 1 - ease.inOutCubic((u - 0.42) / 0.58);
        dx += (tw.dx ?? 0) * k; dy += (tw.dy ?? 0) * k;
      } else if (tw.shape === 'slip') { // 막은 힘에 밀려 미끄러지고, 발을 다시 딛고 돌아온다
        const k = u < .4 ? ease.outCubic(u / .4) : u < .58 ? 1 : 1 - ease.inOutCubic((u - .58) / .42);
        dx += tw.dx * k; rot -= .03 * k;
      } else if (tw.shape === 'lunge') {
        const k = u < 0.3 ? ease.outCubic(u / 0.3) : u < 0.65 ? 1 : 1 - ease.inOutCubic((u - 0.65) / 0.35);
        dx += tw.dx * k; rot += (tw.rot ?? 0) * k; dip += (tw.dip ?? 0) * k;
      } else if (tw.shape === 'leap') dx += tw.dx * ease.inOutCubic(u); // drawn jump: only the ground distance
    }
    this.tweens = this.tweens.filter((tw) => t < tw.t0 + tw.dur + 0.01);
    return { dx, dy, rot, dip };
  }

  apply(t) {
    this.animate(t);
    if (this.flowKit) this.showFlow(t);
    const o = this.offset(t);
    if (this.fall) {
      // The legs give way after recoil. Let the authored down drawing
      // take the weight as it reaches the ground, without standing up.
      const { at, down, dir, solid } = this.fall;
      const sag = ease.outCubic(clamp((t - at - .072) / .38)) *
        (down == null ? 1 : 1 - ease.inOutCubic(clamp((t - down) / .19)));
      o.dip += (solid ? .086 : .16) * sag;
      o.rot -= dir * (solid ? .048 : .119) * sag;
    }
    this.view.position.set(Math.round(this.laneX + o.dx), Math.round(this.y + o.dy));
    this.sprite.rotation = o.rot;
    this.white.rotation = o.rot;
    const mark = this.alive && this.art.posesByName?.[this.pose];
    const scale = this.k * (mark?.paintScale ?? 1);
    let sx = scale, sy = scale * (1 - o.dip);
    if (this.squash) {
      const u = clamp((t - this.squash.t0) / this.squash.dur);
      const k = this.squash.k * Math.sin(u * Math.PI) * (1 - u);
      sx *= 1 + k; sy *= 1 - k;
      if (u >= 1) this.squash = null;
    }
    const { breath, lean } = this.life(t);
    sy *= 1 + breath;
    this.sprite.scale.set(sx, sy);
    this.drawnFrame = this.cur;
    this.drawnTime = t;
    this.white.scale.set(sx, sy);
    this.sprite.skew.x = this.white.skew.x = lean;
    if (this.rim) {
      this.rim.rotation = o.rot;
      this.rim.scale.set(sx, sy);
      this.rim.skew.x = lean;
    }
    this.plant = null;
    if (mark) {
      const sole = this.painted(...mark.sole);
      const travel = mark.cut ? this.cutTravel : this.stride;
      const target = this.laneX + (travel?.dx ?? 0) + (mark.track - PIVOT[0]) * this.k + (mark.followLunge ? o.dx : 0);
      // Keep the support foot under load. Root travel (a real dash) is
      // independent of the recoil, breath and weight shifts on the torso.
      this.view.x += Math.round(target - sole.x);
      this.view.y += Math.round(this.y + (travel?.dy ?? 0) - 1 - sole.y);
      this.plant = { ...this.painted(...mark.sole), target, pose: this.pose, phase: mark.phase };
    }
    if (this.flash) {
      const u = clamp((t - this.flash.t0) / this.flash.dur);
      this.white.alpha = (u < 0.5 ? 1 : 1 - (u - 0.5) * 2) * (this.flash.alpha ?? 1);
      this.white.tint = this.flash.color;
      if (u >= 1) { this.flash = null; this.white.alpha = 0; }
    }
    if (this.injury) {
      const age = Math.max(0, t - this.injury.at);
      if (this.injury.lethal || age < .67) {
        this.wound ??= new Wound(this);
        this.wound.apply(this, this.injury, age);
      } else {
        this.injury = null;
        if (this.wound) this.wound.sprite.visible = false;
      }
    }
  }

  /** Idle life at actor time t: a breath (fraction of height) and a lean (skew, radians), eased in and out. */
  life(t) {
    // Actor time rewinds to 0 at every turn: a step backwards counts as one frame, so calm still eases
    // and the breath runs on its own clock without a jump. A hit-stop (t held) holds both.
    const step = this.lastT == null ? 0 : t - this.lastT;
    const dt = step < 0 ? 1 / 60 : Math.min(0.1, step);
    this.lastT = t;
    this.lifeTime += dt;
    // 원본 영상은 이미 숨을 쉰다. 그 위에 몸을 또 늘이고 기울이면 도트가 떨린다
    const still = this.alive && !this.flowKit && /idle|Idle|ready|guard|aim/.test(this.pose ?? '');
    this.calm += ((still ? 1 : 0) - this.calm) * Math.min(1, dt * 4);
    if (this.calm < 0.01) return { breath: 0, lean: 0 };
    return lifeAt(this.lifeTime, this.phase, this.calm);
  }

  /** World point of a cell-space point of the drawn frame. */
  world(cx, cy, t = 0) {
    if (this.plant?.pose === this.pose) return this.painted(cx, cy);
    // Between ticks a cue can aim at a future drawing. Only use the Pixi
    // transform for a frame we have actually applied at this actor time.
    if (this.art.liveDefense && this.cur && this.drawnFrame === this.cur && this.drawnTime === t) return this.painted(cx, cy);
    const o = this.offset(t);
    const vx = (cx - PIVOT[0]) * this.k, vy = (cy - PIVOT[1]) * this.k * (1 - o.dip);
    const c = Math.cos(o.rot), s = Math.sin(o.rot);
    return { x: this.laneX + o.dx + vx * c - vy * s, y: this.y + o.dy + vx * s + vy * c };
  }
}

// A 30 Hz tick can cross Liv's 25 ms catch recovery or the gap between
// Ines' paired-knife drawings. Show each key drawing even at double speed.
export function visiblePoseStep(cues, nextCue, time, dt) {
  let first;
  for (let i = nextCue; i < cues.length && cues[i].t <= time + dt; i++) {
    const c = cues[i];
    if (c.type !== 'pose' || c.actor !== 'hero') continue;
    if (first != null && c.t > first) return (first + c.t) / 2 - time;
    // The next named technique also gets a frame. Idle and ready may
    // yield immediately to an action instead of costing an extra tick.
    if (c.pose?.startsWith('hero-') && !/^hero-(idle|ready)(-|$)/.test(c.pose)) first = c.t;
  }
  return dt;
}

// Keep audio from passing a drawing the renderer must still present.
// The contact pose itself can be scheduled early to cover device latency.
export function nextHeroBeat(cues, index, now, until) {
  for (let i = index; i < cues.length && cues[i].t <= until; i++) {
    const c = cues[i];
    if (c.t > now && c.type === 'pose' && c.actor === 'hero') return c.t;
  }
  return until;
}

// Use wall time for paint prediction. Simulation steps stay capped at 50 ms.
// A hidden tab or a long stall must not skew the next attack.
export function framePeriod(previous, elapsed) {
  if (!(elapsed > 0 && elapsed < .18)) return 1 / 60;
  // A missed refresh in a busy sequence is still a slow frame. Treating
  // it as 60 Hz can fire the next strike while the preparation is visible.
  if (elapsed >= .09) return .08;
  return previous ? .7 * previous + .3 * elapsed : elapsed;
}

export function strikePaint(period, remaining) {
  if (remaining <= 0 || period <= 1 / 60) return 0;
  // The audio bus already accounts for 11ms. A contact almost exactly
  // one tick ahead needs less residual lead than a pose between two ticks.
  const ticks = remaining / period;
  const near = Math.max(0, 1 - Math.abs(1 - ticks) * 4);
  return Math.min(.021, (period - 1 / 60) * (.55 - .36 * near));
}

const contactSounds = new Set([
  'guard', 'guardHeavy', 'parry', 'parryPrecise', 'hit', 'hitBig', 'counter', 'counterCrit', 'heavyCounter', 'finisher',
]);
const strikeOptions = (fighter, c) => ({ fighter, mastery: c.mastery, beat: c.beat, step: c.step });

// Queue sampled impacts only within the current playback speed and visible pose.
// Missed, unavailable or muted samples still use the normal runCue fallback.
export function queueStrikes(stage, next, k, realDt) {
  if (!stage.sound?.scheduleStrike || !stage.queuedAudio || k <= 0 || stage.reducedMotion) return;
  const { cues, slows } = stage.script;
  const clock = stage.turnClock;
  let limit = clock ? clock.advance(next, .12 * k) : next + .12 * k;
  // The integrated clock already accounts for rate changes in the lookahead.
  if (!clock) for (const slow of slows) {
    if (slow.t > next) limit = Math.min(limit, slow.t);
    else if (slow.t + slow.d > next) limit = Math.min(limit, slow.t + slow.d);
  }
  limit = nextHeroBeat(cues, stage.cueIndex, next, limit);
  for (let i = stage.cueIndex; i < cues.length && cues[i].t <= limit; i++) {
    const c = cues[i];
    if (c.type !== 'sfx' || (!c.mastery && !contactSounds.has(c.id)) || stage.queuedAudio.has(c)) continue;
    const remaining = (clock ? clock.time(c.t) - clock.time(next) : c.t - next) / k;
    // A slow renderer can still have an entire visible drawing ahead
    // of the simulated contact. Submit the impact with its pose in that
    // case. Leave the wind-up and faster display lookahead untouched.
    if (stage.paintPeriod >= .035 && remaining > 0 && contactSounds.has(c.id)) continue;
    const paint = strikePaint(stage.paintPeriod ?? realDt, remaining);
    if (stage.sound.scheduleStrike(c.id, remaining + paint, strikeOptions(stage.heroArt.id, c))) {
      stage.queuedAudio.add(c);
    }
  }
}

export class MeleeStage {
  constructor(host, { sound = null, reducedMotion = false, onCue = () => {}, debugSockets = false, encounterAssets, place = null, heroArt = FIGHTER_ART.hero, hitFeel = false, cameraSnap = false, valueMass = true, depthLayers = true, openStage = false, sunset = true, gateLights = 0, actionStage = false, wideShot = null, reel = false, flow = reel, dark = false } = {}) {
    this.dark = dark;
    this.flowOn = flow && reel && !reducedMotion;
    this.shot = SHOTS[wideShot] ?? null;
    this.actionStageOn = actionStage;
    this.gateLights = gateLights;
    this.host = host;
    this.hitFeel = hitFeel; // hit-feel trial: half shake except big beats, plus a pixel bloom on them (hit-feel-model.js)
    this.cameraSnap = cameraSnap; // camera snap trial: 강반격·정밀 패링 jump the camera in at contact (camera-snap-model.js)
    this.valueMassOn = valueMass;
    this.depthOn = depthLayers;
    this.openStage = openStage;
    this.place = place; // 관문의 사수를 다른 곳에서 만날 때의 배경 { key, url } (2장 모닥불)
    this.sunset = gateAtDusk(openStage, encounterAssets?.backdropKey ?? place?.key ?? 'gate', sunset);
    this.sound = sound;
    this.reducedMotion = reducedMotion;
    this.onCue = onCue;
    this.debugSockets = debugSockets;
    this.encounterAssets = encounterAssets;
    const battle = heroArt.masteryMotion ? battleArt(heroArt) : heroArt;
    this.heroArt = reel ? withReel(battle) : battle; // 움직임을 줄여도 같은 사람이어야 한다. 이어지는 동작(flowOn)만 끈다
    this.steelCues = [];
    this.enemyArt = encounterAssets?.art ?? ARCHER_ART;
    this.enemyPhase = 1;
    this.distance = 'far';
    this.camera = { mode: 'plan', from: null, to: null, t0: 0, dur: 0, cur: null };
    this.shakes = [];
    this.zoomPunch = null;
    this.snap = null;
    this.script = null;
    this.sceneT = 0;
    this.actorT = 0; // scene time minus hit-stop: actors hold still inside a freeze
    this.realT = 0;
    this.speed = 1;
    this.plan = null;
    this.hover = null;
    this.destroyed = false;
    this.ghosts = [];
    this.flashes = [];
    this.dimTarget = 0;
    this.seed = 1;
  }

  async init() {
    const app = new Application();
    await app.init({
      backgroundAlpha: 0, antialias: false, resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true, resizeTo: this.host, roundPixels: true, preference: 'webgl', powerPreference: 'high-performance',
    });
    if (this.destroyed) { app.destroy(true); return; }
    this.app = app;
    app.canvas.classList.add('melee-canvas');
    app.canvas.setAttribute('aria-hidden', 'true');
    this.host.appendChild(app.canvas);
    // Phones drop the GL context when the tab is backgrounded or memory is tight, then restore it. Pixi re-uploads
    // on restore, so only report a failure when the context stays lost while the page is visible.
    app.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.armContextLoss(); });
    app.canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(this.contextLossTimer); this.contextLossTimer = null;
      if (!this.destroyed) this.onCue({ type: 'contextRestored' });
    });

    const backdropKey = this.encounterAssets?.backdropKey ?? this.place?.key ?? 'gate';
    this.backdropKey = backdropKey;
    this.atmosphere = atmosphereFor(backdropKey);
    // Night and the road after the storm share gameplay, but no weather or lamps.
    this.weather = this.sunset?.weather ?? weatherFor(backdropKey);
    const layered = this.sunset && this.depthOn;
    const gateUrl = layered ? courtUrl : sunsetUrl;
    const [heroTex, archerTex, bgTex, doctrineTex, masteryTex, turnTex, stepTex, formTex, responseTex, readyTex, travelTex, strikeTex, reelTex, guardTex, wideTex, parallax, gateLayers] = await Promise.all([
      Assets.load(this.heroArt.url),
      this.encounterAssets ? this.loadEnemyTexture() : Assets.load(this.enemyArt.url),
      Assets.load(this.sunset ? gateUrl : this.encounterAssets?.backdrop ?? this.place?.url ?? bgGateUrl),
      !this.heroArt.cells && this.heroArt.doctrineUrl && Assets.load(this.heroArt.doctrineUrl),
      this.heroArt.masteryUrl && Assets.load(this.heroArt.masteryUrl),
      this.heroArt.turnUrl && Assets.load(this.heroArt.turnUrl),
      this.heroArt.stepUrl && Assets.load(this.heroArt.stepUrl),
      this.heroArt.formUrl && Assets.load(this.heroArt.formUrl),
      this.heroArt.responseUrl && Assets.load(this.heroArt.responseUrl),
      this.heroArt.readyUrl && Assets.load(this.heroArt.readyUrl),
      this.heroArt.travelUrl && Assets.load(this.heroArt.travelUrl),
      this.heroArt.strikeUrl && Assets.load(this.heroArt.strikeUrl),
      this.heroArt.reelUrl && Assets.load(this.heroArt.reelUrl),
      this.heroArt.guardUrl && Assets.load(this.heroArt.guardUrl),
      this.heroArt.wideUrl && Assets.load(this.heroArt.wideUrl),
      ParallaxStage.create(backdropKey, { W, H, recipe: this.sunset?.recipe, reducedMotion: this.reducedMotion }),
      layered && SunsetLayers.load(),
    ]);
    for (const t of [heroTex, archerTex, bgTex, doctrineTex, masteryTex, turnTex, stepTex, formTex, responseTex, readyTex, travelTex, strikeTex, reelTex, guardTex, wideTex]) if (t) t.source.scaleMode = 'nearest';
    this.parallax = parallax;
    if (this.destroyed) { this.unloadEnemyTexture(); parallax.destroy(); return; }

    this.root = new Container();
    this.root.sortableChildren = true;
    this.world = new Container();
    this.world.sortableChildren = true;
    placeLayer(this.root, this.world, ROOT_LAYER.WORLD);
    // Only a full battle owns the viewport. The embedded prologue
    // and standalone stages retain their authored 480 × 270 framing.
    if (this.openStage) {
      const border = sceneryBorder(bgTex, backdropKey, W, H, this.valueMassOn && !this.sunset, this.sunset, gateLayers?.[0]);
      this.borderMap = border.texture;
      this.parallax.far.addChild(border);
      for (const { kind, s } of this.parallax.fx) {
        if (kind === 'rays') continue;
        s.tilePosition.x += s.x + SIDE;
        s.x = -SIDE;
        s.width = W + SIDE * 2;
      }
    } else {
      this.clip = new Graphics().rect(0, 0, W, H).fill(0xffffff);
      placeLayer(this.root, this.clip, ROOT_LAYER.CLIP);
      this.root.mask = this.clip;
    }
    app.stage.addChild(this.root);

    this.bg = new Sprite(bgTex);
    this.bgFlash = new Graphics().rect(0, 0, W, H).fill(0xbfe8ff);
    this.bgFlash.alpha = 0;
    this.bgFlash.blendMode = 'add';
    this.fogBack = this.makeFog(this.sunset ? .05 : 0.55, 4);
    this.shadows = new Graphics();
    this.overlay = new Graphics();
    this.ghostLayer = new Container();
    this.shadeLayer = new Container(); // 붉은 그림자의 분신
    this.ghostBack = new Container(); // afterimages that pass behind the archer
    this.fxBack = new PixelLayer(W, H, { lightK: 0.9 });
    this.fx = new PixelLayer(W, H);
    this.rain = new Graphics();
    this.fogFront = this.makeFog(this.sunset ? .025 : this.encounterAssets ? 0.13 : 0.22, 9);

    this.fighterAtlases = [];
    this.whiteAtlases = [this.whiteTexture(heroTex), this.whiteTexture(archerTex)];
    const extra = {};
    for (const [sheet, texture] of Object.entries({ doctrine: doctrineTex, mastery: masteryTex, turn: turnTex, step: stepTex, form: formTex, response: responseTex, ready: readyTex, travel: travelTex, strike: strikeTex, reel: reelTex, guard: guardTex, wide: wideTex })) {
      if (!texture) continue;
      const white = this.whiteTexture(texture);
      this.whiteAtlases.push(white);
      extra[sheet] = [this.fighterTexture(texture, sheet), white];
    }
    this.hero = new Actor(this.heroArt, this.fighterTexture(heroTex), this.whiteAtlases[0], this.sunset ? 0xffffff : 0xeef3f4, extra);
    this.archer = new Actor(this.enemyArt, archerTex, this.whiteAtlases[1], this.encounterAssets ? 0xffffff : 0xdde6e6);
    this.hero.alive = this.archer.alive = !this.reducedMotion;
    if (this.flowOn) this.loadFlow().catch(() => {});
    if (this.flowOn && this.openStage && this.dark) this.loadBlackout().catch(() => {});
    this.hero.setPose('hero-idle-a', 0);
    this.archer.setPose(this.enemyPose('archer-idle'), 0);

    this.road = this.sunset?.road ?? roadLights[backdropKey];
    this.floorShade = this.sunset?.shadow ?? shadows[backdropKey] ?? shadows.gate;
    this.ambient = new AmbientLight(this.sunset?.lights ?? lightsFor(backdropKey), [this.hero, this.archer], { reducedMotion: this.reducedMotion, fx: this.sunset?.fx ?? fxFor(backdropKey), rimBoost: this.atmosphere.silhouetteGlow });
    // depth bands, back to front: the painted backdrop and what is drawn on it, midground props, atmosphere, the
    // combat plane (this.world), then the foreground framing above the fighters and below the screen layers
    // value masses (trial A, every arena): a dithered dark frame and middle haze over the painting and its
    // scenery, under the light glows, so the lamps and the fighters' floor stay the bright masses
    this.valueMass = ValueMass.for(backdropKey, { W, H, enabled: this.valueMassOn && !this.sunset });
    // depth layers (option C, 가안): shafts from the sky light under the glows, smooth blooms over the painted fires,
    // horizon haze on the atmosphere band and an out-of-focus near plane over the fighters (`?depth=0` turns them off)
    this.depth = DepthLayers.for(backdropKey, { W, H, enabled: this.depthOn && !this.sunset, reducedMotion: this.reducedMotion,
      wide: this.openStage ? SIDE : 0 });
    this.parallax.far.addChild(...[this.bg, this.parallax.farProps, this.ambient.scenery, ...(this.valueMass?.sprites ?? []), this.depth?.shafts,
      this.bgFlash, this.ambient.glow, this.depth?.blooms, this.fogBack, this.ambient.streaks].filter(Boolean));
    if (this.depth) this.parallax.atmos.addChildAt(this.depth.haze, 0);
    this.valueMass?.tintBands(this.parallax);
    placeLayer(this.world, this.ambient.reflections, WORLD_LAYER.REFLECTIONS);
    if (this.openStage && this.encounterAssets) this.makePools(backdropKey);
    placeLayer(this.world, this.shadows, WORLD_LAYER.SHADOWS);
    placeLayer(this.world, this.fxBack.colorSprite, WORLD_LAYER.FX_BACK);
    placeLayer(this.world, this.fxBack.lightSprite, WORLD_LAYER.FX_BACK_LIGHT);
    if (this.encounterAssets) {
      this.rule = new RuleAura(PixelLayer, W, H);
      placeLayer(this.world, this.rule.back.colorSprite, WORLD_LAYER.RULE_BACK);
      placeLayer(this.world, this.rule.back.lightSprite, WORLD_LAYER.RULE_BACK_LIGHT);
      placeLayer(this.world, this.rule.front.colorSprite, WORLD_LAYER.RULE_FRONT);
      placeLayer(this.world, this.rule.front.lightSprite, WORLD_LAYER.RULE_FRONT_LIGHT);
    }
    placeLayer(this.world, this.ghostBack, WORLD_LAYER.GHOST_BACK);
    placeLayer(this.world, this.archer.view, WORLD_LAYER.ENEMY);
    placeLayer(this.world, this.ghostLayer, WORLD_LAYER.GHOST_FRONT);
    placeLayer(this.world, this.shadeLayer, WORLD_LAYER.SHADES);
    placeLayer(this.world, this.hero.view, WORLD_LAYER.HERO);
    placeLayer(this.world, this.fx.colorSprite, WORLD_LAYER.FX_FRONT);
    placeLayer(this.world, this.fx.lightSprite, WORLD_LAYER.FX_FRONT_LIGHT);
    placeLayer(this.world, this.overlay, WORLD_LAYER.OVERLAY);
    placeLayer(this.world, this.rain, WORLD_LAYER.RAIN);
    placeLayer(this.world, this.fogFront, WORLD_LAYER.FOG_FRONT);

    placeLayer(this.root, this.parallax.far, ROOT_LAYER.PARALLAX_FAR);
    placeLayer(this.root, this.parallax.mid, ROOT_LAYER.PARALLAX_MID);
    placeLayer(this.root, this.parallax.atmos, ROOT_LAYER.PARALLAX_ATMOS);
    this.planWash = new Graphics().rect(0, 0, W, H).fill(0x10233b);
    this.planWash.alpha = 0;
    placeLayer(this.root, this.planWash, ROOT_LAYER.PLAN_WASH);
    this.strikeBack = new Graphics();
    this.strikeFront = new Graphics();
    placeLayer(this.root, this.strikeBack, ROOT_LAYER.STRIKE_BACK);
    this.outline = makeOutline(this.archer, Sprite);
    this.releaseRing = new Graphics();
    placeLayer(this.world, this.releaseRing, WORLD_LAYER.RELEASE_RING);
    placeLayer(this.root, this.parallax.front, ROOT_LAYER.PARALLAX_FRONT);
    if (this.depth) { this.root.addChildAt(this.depth.near, this.root.getChildIndex(this.parallax.front) + 1); this.depth.near.zIndex = ROOT_LAYER.DEPTH_NEAR; }
    this.life = new StageLife(backdropKey, { parallax: this.parallax, actors: [this.hero, this.archer], world: this.world, before: this.shadows,
      W, H, life: this.sunset?.life, seed: this.seed ?? 1, reducedMotion: this.reducedMotion });
    if (this.sunset) this.wind = new GateWind(parallax, this.reducedMotion, this.depthOn, this.gateLights);
    if (gateLayers) this.gateLayers = new SunsetLayers(this, gateLayers);
    if (this.life?.decalLayer) placeLayer(this.world, this.life.decalLayer, WORLD_LAYER.LIFE_FLOOR);
    if (this.encounterAssets) this.attachOrdnance();
    if (this.actionStageOn && this.sunset) this.actionStage = new ActionStage(this);

    // Screen-space layers: flashes, dim, vignette, impact frame.
    this.screen = new Container();
    this.screen.sortableChildren = true;
    this.dim = new Graphics().rect(0, 0, W, H).fill(0x000000);
    this.dim.alpha = 0;
    this.flashRect = new Graphics().rect(0, 0, W, H).fill(0xffffff);
    this.flashRect.alpha = 0;
    this.vignette = new Sprite(this.vignetteTexture(this.atmosphere.vignetteColor));
    this.vignette.alpha = this.valueMassOn ? 0.28 : this.atmosphere.vignetteAlpha;
    this.hurtVignette = new Sprite(this.vignetteTexture(0xb01818));
    this.hurtVignette.alpha = 0;
    this.parryVignette = new Sprite(this.vignetteTexture(0xffffff));
    this.parryVignette.tint = 0xffe094;
    this.parryVignette.alpha = 0;
    this.parryVignette.blendMode = 'add';
    this.screenFx = new PixelLayer(W, H);
    // the impact frame is authored at 320x180: its own layer, scaled to cover the whole 480x270 view
    this.impactFx = new PixelLayer(320, 180);
    for (const sp of [this.impactFx.colorSprite, this.impactFx.lightSprite]) {
      sp.scale.set(W / 320, H / 180);
      // The radial flash must leave the actor and live blade visible during hitstop.
      sp.alpha = .34;
    }
    placeLayer(this.screen, this.dim, SCREEN_LAYER.DIM);
    placeLayer(this.screen, this.vignette, SCREEN_LAYER.VIGNETTE);
    placeLayer(this.screen, this.hurtVignette, SCREEN_LAYER.HURT_VIGNETTE);
    placeLayer(this.screen, this.parryVignette, SCREEN_LAYER.PARRY_VIGNETTE);
    placeLayer(this.screen, this.screenFx.colorSprite, SCREEN_LAYER.SCREEN_FX);
    placeLayer(this.screen, this.screenFx.lightSprite, SCREEN_LAYER.SCREEN_FX_LIGHT);
    placeLayer(this.screen, this.impactFx.colorSprite, SCREEN_LAYER.IMPACT_FX);
    placeLayer(this.screen, this.impactFx.lightSprite, SCREEN_LAYER.IMPACT_FX_LIGHT);
    placeLayer(this.screen, this.strikeFront, SCREEN_LAYER.STRIKE_FRONT);
    placeLayer(this.screen, this.flashRect, SCREEN_LAYER.FLASH);
    this.screen.zIndex = ROOT_LAYER.SCREEN;
    this.root.addChild(this.screen);
    if (this.openStage && ['hero', 'liv'].includes(this.heroArt.id)) this.field = new FieldLight(this);
    if (this.field && !this.reducedMotion && this.hitFeel) this.stone = new StoneResponse(this, backdropKey);
    if (this.openStage && !this.reducedMotion && ['hero', 'liv'].includes(this.heroArt.id)) {
      this.battleLight = new BattleLight(this.world, this.shadows, this.hero, this.heroArt.id);
      placeLayer(this.world, this.battleLight.back, WORLD_LAYER.BATTLE_LIGHT_BACK);
      placeLayer(this.world, this.battleLight.near, WORLD_LAYER.BATTLE_LIGHT_NEAR);
    }

    this.initRain();
    this.placeActors(this.distance, true);
    this.camera.cur = this.cameraTarget('plan');
    this.layout();
    app.renderer.on('resize', () => this.layout());
    app.ticker.add((tk) => {
      trackActionResolution(this, tk.elapsedMS);
      this.paintPeriod = framePeriod(this.paintPeriod, tk.elapsedMS / 1000);
      // At 12–20 fps a 50 ms clamp used to stretch each exchange. Keep
      // the cap for a suspended tab; visiblePoseStep protects the catches.
      this.tick(Math.min(this.turnClock && tk.elapsedMS < 150 ? .083 : .05, tk.deltaMS / 1000));
    });
    return this;
  }

  async loadEnemyTexture() {
    const source = new Image();
    source.src = this.enemyArt.url;
    await source.decode();
    let atlas = source;
    const profile = enemyProfile(this.encounterAssets?.encounter?.id);
    if (profile) {
      const canvas = makeCanvas(source.naturalWidth, source.naturalHeight);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(source, 0, 0);
        try {
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
          gradeEnemy(pixels.data, pixels.width, pixels.height, CELL, profile);
          ctx.putImageData(pixels, 0, 0);
          atlas = canvas;
        } catch (err) {
          if (err.name !== 'SecurityError') throw err;
        }
      }
    }
    this.enemyTexture = Texture.from(atlas, true);
    return this.enemyTexture;
  }

  unloadEnemyTexture() {
    this.enemyTexture?.destroy(true);
    this.enemyTexture = null;
  }

  enemyPose(pose) {
    if (!this.encounterAssets || !pose.startsWith('archer-')) return pose;
    if (pose === 'archer-down') return 'defeat';
    if (/^archer-(hit|sway|fold|stumble|buckle|kneel|stagger|knockback)$/.test(pose)) return 'hurt';
    return this.enemyPhase === 2 ? 'phase2Idle' : 'idle';
  }

  // Pixi Assets can return the same source to another fight. Keep the
  // coloured copy local to this stage, with the original frame coordinates.
  fighterTexture(tex, sheet) {
    const { id, frames } = this.heroArt;
    if (!hasFighterPalette(id)) return tex;
    // The turn and step sheets are shared, one horizontal strip per fighter.
    const shared = sheet === 'turn' || sheet === 'step';
    const y = shared ? frames.find(f => f.sheet === sheet)?.y : 0;
    if (y == null) return tex;
    const height = shared ? CELL : tex.height;
    try {
      const canvas = makeCanvas(tex.width, tex.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(tex.source.resource, 0, 0);
      const pixels = ctx.getImageData(0, y, tex.width, height);
      gradeFighterPixels(id, pixels.data);
      ctx.putImageData(pixels, 0, y);
      const texture = Texture.from(canvas, true);
      texture.source.scaleMode = 'nearest';
      this.fighterAtlases.push(texture);
      return texture;
    } catch {
      // Restricted canvas readback should not prevent playing a turn.
      return tex;
    }
  }

  whiteTexture(tex) {
    const src = tex.source.resource;
    const c = makeCanvas(tex.width, tex.height);
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    const t = Texture.from(c);
    t.source.scaleMode = 'nearest';
    return t;
  }

  vignetteTexture(color = 0x000000) {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    const r = (color >> 16) & 255, gg = (color >> 8) & 255, b = color & 255;
    const grad = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    grad.addColorStop(0, `rgba(${r},${gg},${b},0)`);
    grad.addColorStop(1, `rgba(${r},${gg},${b},0.85)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    return Texture.from(c);
  }

  /** One frame of pixelfx fog, baked once and scrolled as a tiling sprite (no per-frame cost). */
  makeFog(alpha, speed) {
    const layer = new PixelLayer(W, H);
    const item = layer.spawn(MODULES.fog, { x: 0, y: 0, palette: PAL.fog, seed: speed });
    item.fx.update(speed);
    layer.update(0);
    const sprite = new TilingSprite({ texture: layer.colorTex, width: W, height: H });
    sprite.alpha = alpha;
    sprite.speed = speed;
    return sprite;
  }

  initRain() {
    const atm = this.atmosphere ?? atmosphereFor(this.backdropKey);
    // Respect stage-weather-model rain gating for falling streaks; keep rising soot/ash/sparks.
    this.drops = (this.weather?.rain === false && !atm.rising)
      ? []
      : Array.from({ length: atm.count }, (_, i) => this.newDrop(i, true));
    this.splashes = [];
  }

  newDrop(i, scatter = false) {
    const atm = this.atmosphere ?? atmosphereFor(this.backdropKey);
    return makeParticle(atm, i, scatter, Math.random, W, H);
  }


  attachOrdnance() {
    this.ordnance = new EncounterEffects(this);
    // Explicit Z-order: floor seal under feet, rear shots behind hero,
    // erupting shards above crouching hit poses, front shots & aim guides above fx.
    placeLayer(this.world, this.ordnance.ground, WORLD_LAYER.GROUND_SEAL);
    placeLayer(this.world, this.ordnance.behind, WORLD_LAYER.PROJECTILE_BEHIND);
    placeLayer(this.world, this.ordnance.burstLayer, WORLD_LAYER.GROUND_BURST);
    placeLayer(this.world, this.ordnance.air, WORLD_LAYER.PROJECTILE_FRONT);
    placeLayer(this.world, this.ordnance.guideLayer, WORLD_LAYER.AIM_GUIDE);
  }

  layout() {
    if (!this.app) return;
    const { width, height } = this.app.screen;
    const hand = this.openStage ? parseFloat(getComputedStyle(this.host).paddingBottom) || 0 : 0;
    const desktop = this.openStage && !hand && width > height;
    const { scale, x, y, screen } = battleFrame(width, height, hand, W, H, desktop);
    this.root.scale.set(scale);
    this.root.position.set(x, y);
    this.fitScale = scale;
    this.planAspect = this.openStage ? width / height : 0;
    // Pocket landscape lays out the tray alongside the boss. Large
    // viewports already have that room and need the left cape margin.
    this.planInset = this.openStage && this.encounterAssets && width > height && width < 820
      ? 22 * clamp((2.13 - width / height) / .34) * clamp((820 - width) / 120) : 0;
    // The tall phone stage can extend past the viewport. Measure the actual
    // crop once on resize. Never refit to a breathing pose during a drag.
    // The opening archer also needs portrait framing. Its built-in art has
    // no encounter bundle, and the wide far lane otherwise loses both edges.
    this.portraitWidth = this.openStage && width < height
      ? Math.min(width, this.host.parentElement?.clientWidth || width) / scale : 0;
    this.depth?.layout(this.openStage ? screen : { x: 0, y: 0, w: W, h: H });
    this.actionStage?.layout(this.openStage ? screen : stageBox);
    if (this.hero && (this.camera.mode === 'plan' || (this.camera.mode === 'action' && this.portraitWidth))) {
      const target = this.cameraTarget(this.camera.mode);
      if (this.camera.from) this.camera.to = target;
      else this.camera.cur = target;
    }
    if (this.openStage) {
      // The backdrop may continue under the hand. Flash, hurt and planning
      // light must reach the very same screen edge without moving the HUD.
      for (const layer of [this.planWash, this.flashRect, this.dim, this.hurtVignette, this.parryVignette, this.vignette]) {
        layer.position.set(screen.x, screen.y);
        layer.scale.set(screen.w / W, screen.h / H);
      }
      for (const layer of [this.fogBack, this.fogFront]) {
        layer.tilePosition.x += layer.x + SIDE;
        layer.x = -SIDE;
        layer.width = W + SIDE * 2;
      }
      this.bgFlash.position.set(-SIDE, -H);
      this.bgFlash.scale.set(1 + SIDE * 2 / W, 3);
      // Keep the centre of the radial burst on the combat plane as the
      // sky and lower hand margins grow independently of one another.
      const half = Math.max(H / 2 - screen.y, screen.y + screen.h - H / 2);
      for (const layer of [this.impactFx.colorSprite, this.impactFx.lightSprite]) {
        layer.position.set(screen.x, H / 2 - half);
        layer.scale.set(screen.w / 320, half / 90);
      }
      this.accentBounds = screen;
      this.strikeBack.position.set(screen.x, screen.y);
      this.strikeFront.position.set(screen.x, screen.y);
    }
  }

  placeActors(distance, snap = false) {
    const p = this.positions(distance);
    this.distance = distance;
    if (snap) {
      this.hero.x = p.hero; this.hero.y = HERO_Y; this.hero.scale = 1;
      this.archer.x = p.archer; this.archer.y = p.ay; this.archer.scale = p.as;
    }
  }

  positions(distance) {
    const p = POS[distance];
    if (!this.encounterAssets) return p;
    // Normalise the drawn figure, not its transparent 160 px carrier. Preserve
    // creature proportions and the existing close-range socket geometry.
    const compact = clamp((90 - this.enemyArt.idleHeight) * 0.0045, 0, 0.18);
    if (distance === 'far') return { ...p, archer: 345, as: p.as + 0.09 + compact * 0.64 };
    const clearance = (this.enemyArt.clearance ?? 0) * ART_SCALE;
    return { ...p, archer: p.archer + clearance * (distance === 'close' ? 0.63 : 0.2),
      as: distance === 'mid' ? p.as + 0.04 + compact * 0.36 : p.as };
  }

  cameraTarget(mode, distance = this.distance) {
    const p = this.positions(distance);
    let z, fx, fy;
    if (mode === 'plan') {
      // the hero sits left of the card tray and as high as the floor allows, so every zone stays reachable
      z = this.encounterAssets ? 1.16 - .003 * (this.planInset ?? 0) : 1.3;
      // Leave room for the command column alongside a wide boss.
      fx = planFocus(p, this.planAspect, this.planInset);
      fy = this.encounterAssets ? 153 : 166;
      if (this.planAspect > 1) {
        // The opening archer stands wider than later encounters. On
        // tablets the raised weapon also needs room below the header.
        const narrow = clamp((1.75 - this.planAspect) / .25);
        if (!this.encounterAssets) {
          const close = distance === 'close', mid = distance === 'mid';
          z -= (close ? .13 : mid ? .035 : 0) + narrow * (close ? .05 : mid ? .15 : .24);
          fy -= (close ? 14 : mid ? 5 : 0) + narrow * (close ? 5 : mid ? 14 : 24);
        } else if (distance !== 'far') {
          z -= distance === 'close' ? .065 : .035;
          fy -= distance === 'close' ? 9 : 5;
        }
      }
    } else {
      z = { far: 1.04, mid: 1.09, close: 1.17 }[distance];
      fx = (p.hero + p.archer) / 2 + (this.camBias ?? 0); fy = { far: 138, mid: 146, close: 154 }[distance];
    }
    if (this.portraitWidth && mode === 'action') {
      // Centre the visible lane including the polearm and the enemy's back.
      const left = p.hero - (this.heroArt.id === 'liv' ? 71 : 64);
      const right = p.archer + Math.max(54, ((this.enemyArt.idleBounds?.[2] ?? 136) - PIVOT[0]) * ART_SCALE * p.as + 6);
      z = Math.max(1, Math.min(distance === 'close' ? 1.55 : 1.40, this.portraitWidth / (right - left)));
      fx = (left + right) / 2;
      fy = 145;
    }
    if (this.portraitWidth && mode === 'plan') {
      const reach = (this.enemyArt.idleBounds?.[2] ?? 136) - PIVOT[0];
      const left = p.hero - 76;
      const right = p.archer + Math.max(42, reach * ART_SCALE * p.as) + 8;
      z = Math.max(1, Math.min(distance === 'close' ? 1.47 : 1.38, this.portraitWidth / (right - left)));
      fx = (left + right) / 2;
      fy = 150;
    }
    if (this.shot) return this.shotTarget(mode, distance, p);
    const hw = W / (2 * z), hh = H / (2 * z);
    return { z, x: clamp(fx, hw, W - hw), y: clamp(fy, hh, H - hh) };
  }

  /** The same scene, closer for the plan and further for the exchange. x and y stay in lane units. */
  shotTarget(mode, distance, p) {
    const shot = this.shotNow(), k = ART_SCALE * p.as;
    const [front, , back] = this.enemyArt.idleBounds ?? [PIVOT[0] - 30, 0, PIVOT[0] + 30];
    const left = p.hero - 72, right = p.archer + growPush(front - PIVOT[0], k, shot.grow) + (back - PIVOT[0]) * k * shot.grow + 8;
    const fit = (this.portraitWidth || W) / ((right - left) * shot.size);
    const z = mode === 'plan' ? clamp(fit, 1, this.portraitWidth ? 1.38 : shot.plan) : actionZoom(distance);
    return { z, x: (left + right) / 2 + (mode === 'plan' ? 0 : this.camBias ?? 0), y: mode === 'plan' ? 160 : 140 };
  }

  setCamera(mode, dur, t = this.sceneT) {
    this.camera = { mode, from: { ...this.camera.cur }, to: this.cameraTarget(mode), t0: t, dur, cur: this.camera.cur };
  }

  // ---- planning view -----------------------------------------------------------------------------------

  /** Battle state for the planning view (positions, poses, the threat overlay). */
  showState(state, { snap = true, fresh = false } = {}) {
    if (fresh) this.life?.clearSpills();
    this.state = state;
    this.refreshBodyPreview();
    this.enemyPhase = state.enemy.phase ?? 1;
    this.placeActors(state.distance, snap);
    if (snap) {
      this.camera.cur = this.cameraTarget('plan');
      this.camera.mode = 'plan';
      if (state.phase === 'plan') this.resetHolds();
      const keep = { keep: true };
      const win = this.hero.pose === 'hero-raise' ? 'hero-raise' : 'hero-victory';
      this.hero.setPose(state.phase === 'won' ? win : state.phase === 'lost' ? 'hero-down' : 'hero-idle-a', this.actorT, keep);
      this.archer.setPose(state.phase === 'plan' && this.ruleStance(state) || this.enemyPose(state.phase === 'won' ? 'archer-down' : 'archer-idle'), this.actorT, keep);
    }
    this.hurtVignette.alpha = state.player.hp / state.player.maxHp < 0.3 ? 0.35 : 0;
  }

  /** 틈이 난 턴은 무기를 거두는 자세로 서 있다: 글을 안 읽어도 지금 때릴 때임이 보인다 */
  ruleStance(state) {
    if (state.intent?.gimmick?.tone !== 'open' || !this.encounterAssets) return null;
    return this.enemyPhase === 2 ? 'recover2' : 'recover';
  }

  setPlan(analysis, hover = null) {
    if (this.plan !== analysis) {
      this.plan = analysis;
      // Undefined holds the last committed stance during a drag. Null clears
      // it. Moving the target sockets mid-gesture would change the drop.
      if (analysis?.stance !== undefined && this.state?.phase === 'plan' && !this.script && !this.reducedMotion) {
        const pose = planPose(this.heroArt.liveDefense?.[analysis.stance]) ?? 'hero-idle-a';
        if (this.hero.pose !== pose) this.hero.setPose(pose, this.actorT, { keep: true });
      }
      this.refreshBodyPreview();
    }
    this.hover = hover;
  }

  refreshBodyPreview() {
    if (!this.state) return;
    this.bodyPreview = bodyMarks(this.state, this.plan);
    this.flightPreview = previewFlights(this.state.intent, this.plan);
  }

  drawAimPaths(g, zones, px) {
    // Paint the next exposed path last so crossings keep a single legible direction.
    const primary = this.flightPreview.find(f => f.zone === this.plan?.changedZone)
      ?? this.flightPreview.find(f => !f.answered) ?? this.flightPreview[0];
    const layers = this.flightPreview.filter(f => f !== primary);
    if (primary) layers.push(primary);
    for (const flight of layers) {
      const { zone, fromZone, socket, travel, profile, red, answered } = flight;
      const start = fromZone != null ? zones[fromZone]
        : socket ? this.archer.world(...socket, this.actorT) : this.archerPoint('release');
      const end = zones[zone];
      const distance = Math.hypot(end.x - start.x, end.y - start.y);
      // Use the available gap for close-range dashes. The body sights keep
      // their full touch size even when the release is already over an arm.
      const unit = Math.min(px === 2 ? 1.44 : 1, Math.max(.7, distance / 57));
      const count = Math.max(5, Math.ceil(distance / (8 * unit)));
      const color = answered ? C.cover : red ? C.red : C.cream;
      const active = flight === primary;
      const { strength, inkAlpha, glowAlpha } = aimPathVisual({ active, answered, red });
      const pointAt = travel ? (u) => pathAt(start, end, u, travel) : (u) => arrowPathAt(start, end, u, profile);
      if (active && socket && fromZone == null && !zones.some(z => Math.hypot(z.x - start.x, z.y - start.y) < 13 * px)) {
        const x = Math.round(start.x), y = Math.round(start.y);
        g.rect(x - 3 * unit, y - 3 * unit, 6 * unit, 6 * unit).fill(C.ink);
        g.rect(x - 2 * unit, y - 2 * unit, 4 * unit, 4 * unit).fill(color);
        g.rect(x - unit, y - unit, 2 * unit, 2 * unit).fill(0xfff8dc);
      }
      // Leave the release socket and the target's brackets clear. Dashes show a forecast, while solid projectiles fly.
      for (let j = 1; j < count - 1; j++) {
        const a = pointAt(j / count);
        const b = pointAt((j + 0.45) / count);
        if (!aimDashClear(a, zones, px)) continue;
        if (!this.sunset && glowAlpha > 0) g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color, width: px + 6, alpha: glowAlpha });
        g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: C.ink, width: px + 2, alpha: inkAlpha });
        g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color, width: px, alpha: strength });
      }
      if (active && distance > 3 * px) {
        // Eased flight time is not distance. Stop at the first body marker and
        // move the arrowhead only through the open air in front of the release.
        const ratio = this.reducedMotion ? .54 : .36 + .36 * ((this.realT * 1.16) % 1);
        const tip = firstArrow(pointAt, zones, unit, ratio);
        if (!tip) continue;
        const dx = tip.dx * unit, dy = tip.dy * unit;
        const colorTip = answered ? C.link : red ? C.red : C.cream;
        for (const [ink, width] of [[C.ink, 5], [colorTip, 2.5]]) {
          g.moveTo(tip.x - dx * 6 - dy * 3.5, tip.y - dy * 6 + dx * 3.5)
            .lineTo(tip.x, tip.y).lineTo(tip.x - dx * 6 + dy * 3.5, tip.y - dy * 6 - dx * 3.5)
            .stroke({ color: ink, width: width * unit });
        }
      }
    }
  }

  /** Zone sockets of the hero's planning pose in world space. */
  heroZones(pose = this.hero.pose) {
    const k = this.hero.k;
    return this.heroSockets(pose).map((z) => ({ ...this.hero.world(z.x, z.y, this.actorT), rx: z.rx * k, ry: z.ry * k }));
  }

  /** Cell-space sockets: of the drawn frame for the current pose, else of the frame another pose settles on. */
  heroSockets(pose = this.hero.pose) {
    const cur = this.hero.cur;
    return pose === this.hero.pose && cur ? this.heroArt.socketsAt(cur.row, cur.i) : this.heroArt.socketsFor(pose);
  }

  /** Client pixels per world pixel (one layout read). */
  clientScale() {
    const r = this.app.canvas.getBoundingClientRect();
    return this.world.scale.x * this.root.scale.x * (r.width / this.app.screen.width);
  }

  /** Hide the planning marks (a result card covers the stage). */
  setMarksHidden(hidden) {
    this.marksHidden = hidden;
  }

  /** Client pixel → world point through root and camera. */
  toWorld(clientX, clientY) {
    const r = this.app.canvas.getBoundingClientRect();
    const sx = (clientX - r.left) * (this.app.screen.width / r.width);
    const sy = (clientY - r.top) * (this.app.screen.height / r.height);
    const lx = (sx - this.root.position.x) / this.root.scale.x;
    const ly = (sy - this.root.position.y) / this.root.scale.y;
    const w = this.world;
    return { x: (lx - w.position.x) / w.scale.x, y: (ly - w.position.y) / w.scale.y };
  }

  /** World point → client pixel (for DOM labels). */
  toClient(p) {
    const r = this.app.canvas.getBoundingClientRect();
    const w = this.world;
    const lx = p.x * w.scale.x + w.position.x, ly = p.y * w.scale.y + w.position.y;
    const sx = lx * this.root.scale.x + this.root.position.x, sy = ly * this.root.scale.y + this.root.position.y;
    return { x: r.left + sx * (r.width / this.app.screen.width), y: r.top + sy * (r.height / this.app.screen.height) };
  }

  /** The body zone under a client point, generous enough for a thumb; null when off the body. */
  zoneAt(clientX, clientY, slack = 2.1) {
    if (!this.app) return null;
    const p = this.toWorld(clientX, clientY);
    // A hanging label can be outside its body ellipse or over a different
    // limb. Its painted ink, including the rim, belongs to its own target.
    for (const label of this.orderTargets ?? []) {
      if (p.x >= label.left && p.x <= label.right && p.y >= label.top && p.y <= label.bottom) return label.zone;
    }
    let best = null, bestD = Infinity;
    this.heroZones().forEach((z, i) => {
      const d = Math.hypot((p.x - z.x) / (z.rx * slack), (p.y - z.y) / (z.ry * slack));
      if (d < 1 && d < bestD) { best = i; bestD = d; }
    });
    return best;
  }

  drawOverlay(t) {
    const g = this.overlay;
    g.clear();
    this.orderTargets = [];
    const planning = this.camera.mode === 'plan' && !this.script && this.state?.phase === 'plan' && !this.marksHidden;
    const action = Boolean(this.script) && !this.marksHidden;
    if (!planning && !action && !this.debugSockets) return;
    const zones = this.heroZones();
    const pulse = this.reducedMotion ? .5 : 0.5 + 0.5 * Math.sin(t * 6);
    if (planning) {
      // small screens get two-pixel strokes and digits so the numbers stay ~10 screen px tall, and smaller sights so
      // neighbouring zones do not run into each other
      const dense = this.bodyPreview.filter((zone) => zone.shots.length).length >= 7;
      // Nine adjacent numbered targets need space around the face and wrists on a tablet.
      const scale = this.clientScale();
      const compact = dense && scale < 1.45;
      const px = dense || scale >= 1.8 ? 1 : 2;
      const [lo, hi] = compact ? [3, 4] : dense ? [4, 5] : px === 1 ? [4, 6] : [3, 4];
      const step = pulse > 0.5 ? px : 0; // the next unanswered shot's brackets breathe one pixel, in steps like the art
      const marks = this.bodyPreview;
      this.drawAimPaths(g, zones, px);
      if (liveShots(this.state.intent, this.plan).some(s => s.ground)) {
        // The spell is anchored under the planted feet, not at a body socket.
        // Keep the forward rim above the shadow so it is visible on dark stone.
        const x = this.hero.x, y = this.hero.y + 1;
        const rx = 33 * this.hero.k, ry = 5 * this.hero.k;
        const edge = this.plan?.evade ? C.cover : C.threat;
        const phase = this.reducedMotion ? 0 : pulse;
        for (const [color, width] of [[C.ink, 3], [edge, 1.25]]) {
          for (let i = 0; i < 16; i++) {
            const a = Math.PI * i / 16, b = a + Math.PI * .73 / 16;
            g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry)
              .lineTo(x + Math.cos(b) * rx, y + Math.sin(b) * ry)
              .stroke({ color, width, alpha: .8 + phase * .2 });
          }
          for (const side of [-1, 1]) {
            const mark = x + side * (rx + 3 + 3 * phase);
            g.moveTo(mark + side * 4, y - 3).lineTo(mark, y).lineTo(mark + side * 4, y + 3).stroke({ color, width });
          }
        }
      }
      // Two tags in the same row used to mask the weapon hand.
      // A short leader on either side keeps the socket and digit separate.
      const splitChest = this.encounterAssets && !dense && marks[4].shots.length === 1 &&
        marks[5].shots.length === 1 && !marks[3].shots.length;
      const next = Math.min(...marks.filter((m) => !m.answered).flatMap((m) => m.shots));
      const hoverCells = this.hover ? new Set(coverCells({ shape: this.hover.shape, extraZone: this.hover.extra }, this.hover.zone)) : new Set();
      const plates = []; // drawn last, so a neighbour's brackets never cover a number
      const boxes = []; // each sight's half size, where a CONNECT link leaves it
      // when a zone is first answered its frame clamps shut from a little wider, with a white first frame
      const lockedAt = this.lockedAt ?? (this.lockedAt = new Map());
      zones.forEach((z, i) => {
        const cx = Math.round(z.x), cy = Math.round(z.y);
        // a compact sight on the aim point (about 30 screen px across on a big screen), not the whole zone: big leg
        // zones would spread the corners too far apart to read as one mark
        const size = (r) => Math.min(hi * px, Math.max(lo * px, Math.round(r * 0.7)));
        // A head socket frames the eyes. Its gem sits on the crown, never
        // on the face. The input ellipse remains on the painted head.
        const crown = i === 1 && !dense;
        const hw = crown ? 12 : size(z.rx), hh = crown ? 11 : size(z.ry);
        boxes[i] = [hw, hh];
        const arm = (Math.min(hw, hh) >= 5 * px ? 3 : 2) * px;
        const { shots, red, card, precise, answered, maybe, mitigated } = marks[i];
        const tag = shots.length > 0;
        const cardColor = precise ? C.precise : mitigated ? C.threat : C.cover;
        if (answered && !lockedAt.has(i)) lockedAt.set(i, t);
        if (!answered) lockedAt.delete(i);
        const age = answered && !this.reducedMotion ? t - lockedAt.get(i) : 1;
        const shut = age < 0.15 ? Math.round((1 - age / 0.15) * 3) * px : 0;
        const lockColor = age < 0.05 ? C.hover : cardColor;
        const box = (out) => [cx - hw - out, cy - hh - out, cx + hw + out, cy + hh + out];
        const out = answered ? shut : shots.includes(next) ? step : 0;
        const aimColor = red ? C.red : C.threat;
        if (this.plan?.benefits?.has(i) || this.plan?.changedZone === i) {
          const active = this.plan.changedZone === i;
          const ink = active ? 0xffec9c : 0x8aead8;
          if (active) brackets(g, ...box(3 * px), arm + px, px, ink, 1);
          else g.poly([cx - 3 * px, cy + hh + px, cx, cy + hh + 4 * px,
            cx + 3 * px, cy + hh + px]).fill({ color: ink });
        }
        // A covered limb keeps the painted silhouette. Two notches close
        // the edge; only the threatened or selected socket gets a full frame.
        if (crown) {
          const r = hw + out, rise = hh + out;
          const color = answered ? lockColor : tag ? aimColor : C.cream;
          const k = tag ? 1.5 : 1;
          if (card && !answered) crownCover(g, cx, cy, r, cardColor);
          for (const sign of [-1, 1]) {
            const x = cx + sign * r;
            for (const [ink, width] of [[C.ink, k + 2], [color, k]]) {
              g.moveTo(x - sign * 3, cy - rise * .52).lineTo(x, cy - rise * .25)
                .lineTo(x, cy + rise * .25).lineTo(x - sign * 3, cy + rise * .52)
                .stroke({ color: ink, width, alpha: tag || card ? 1 : .78 });
            }
          }
        } else if (splitChest && (i === 4 || i === 5) && answered) {
          const radius = px === 1 ? 4 : 5;
          for (const [ink, width] of [[C.ink, 3.5], [lockColor, 1.7]]) {
            g.moveTo(cx, cy - radius).lineTo(cx + radius, cy).lineTo(cx, cy + radius)
              .lineTo(cx - radius, cy).lineTo(cx, cy - radius).stroke({ color: ink, width });
          }
        } else if (marks[i].candidate) {
          // All three corners carry the same weight visually. No number
          // or path singles out a target before the archer lets go.
          if (answered) brackets(g, ...box(out), arm + px, px, lockColor, 1);
          else brackets(g, ...box(step), arm + px, px, C.threat, 1);
        } else if (answered && !tag && !dense && !hoverCells.has(i)) {
          const r = scale >= 1.7 ? 3 : 4;
          for (const [ink, width] of [[C.ink, 3.5], [lockColor, 1.6]]) {
            g.moveTo(cx, cy - r).lineTo(cx + r, cy).lineTo(cx, cy + r)
              .lineTo(cx - r, cy).lineTo(cx, cy - r).stroke({ color: ink, width });
          }
        } else if (answered && (dense || !tag || i === 1)) {
          brackets(g, ...box(out), arm + px, px, lockColor, 1);
          g.rect(cx - px, cy + hh - px, 2 * px, px).fill({ color: lockColor });
        } else if (answered) frame(g, ...box(out), px, lockColor, tag ? 1 : 0.65);
        else if (tag) brackets(g, ...box(out), arm, px, aimColor, 1);
        else {
          // Keep all nine placement sockets visible, including unthreatened ones.
          const ink = maybe > 0 ? C.threat : 0xd1e7eb;
          if (maybe || this.hover || i === 1) {
            brackets(g, ...box(0), Math.min(arm, 3), 1, ink, maybe > 0 ? .76 + .24 * maybe : .82);
          } else if (!card) {
            // The small hollow sockets follow the painted limbs, never the HUD grid.
            const r = scale > 1.65 ? 3 : 4;
            for (const [color, width] of [[C.ink, 3.5], [ink, 1.35]]) {
              g.moveTo(cx, cy - r).lineTo(cx + r, cy).lineTo(cx, cy + r)
                .lineTo(cx - r, cy).lineTo(cx, cy - r).stroke({ color, width, alpha: color === ink ? .68 : .86 });
            }
          }
          if (!card && i !== 1 && (maybe || this.hover)) {
            g.poly([cx, cy - 3.5, cx + 3.5, cy, cx, cy + 3.5, cx - 3.5, cy]).fill({ color: C.ink, alpha: .94 });
            g.poly([cx, cy - 2, cx + 2, cy, cx, cy + 2, cx - 2, cy]).fill({ color: ink, alpha: .9 });
          }
        }
        if (card && !answered && !crown) { // keep the outer threat marker visible around the card
          const inset = Math.min(hw, hh) >= 5 * px ? 2 * px : px;
          frame(g, cx - hw + inset, cy - hh + inset, cx + hw - inset, cy + hh - inset, px, cardColor, 0.6);
        }
        if (precise || (red && !answered && this.encounterAssets)) {
          const d = splitChest && answered && (i === 4 || i === 5) ? GLYPH.dot : px === 1 ? GLYPH.diamond : GLYPH.diamondSmall;
          const gemY = crown && tag && shots.length <= 2 ? cy + hh - 2 : i === 1 ? cy - hh - out : cy;
          glyph(g, d, cx - (d[0].length * px) / 2, gemY - (d.length * px) / 2, px, precise ? C.precise : C.cream);
        }
        if (tag) {
          const color = answered ? lockColor : aimColor;
          const size = compact || px === 2 ? 1.5 : 1;
          if (splitChest && (i === 4 || i === 5)) {
            const dir = i === 4 ? -1 : 1;
            const start = cx + dir * (answered ? 6 : hw + out);
            // Use the same endpoints throughout hover, lock and pulse.
            const end = i === 4 ? Math.min(zones[3].x - 14, cx - 28) : cx + 24;
            const lineY = cy + (i === 4 ? 10 : 5);
            for (const [ink, width] of [[C.ink, 3], [color, 1]]) {
              g.moveTo(start, cy + 1).lineTo(start + dir * 6, lineY)
                .lineTo(end, lineY).stroke({ color: ink, width });
            }
            plates.push([end + (dir > 0 ? 1 : -4 * size), lineY + 2.5 * size, shots, size, color, i]);
          } else if (crown && shots.length <= 2) {
            // Hang the order above the brow, never through the eyes.
            const y = cy - hh - out - 3;
            plates.push([cx - (6 * shots.length - 3) * size / 2, y, shots, size, color, i]);
          } else plates.push(placeOrder(zones, plates, i, hw + out, hh + out, shots, size, color));
        }
        if (hoverCells.has(i)) brackets(g, ...box(px), arm, px, C.hover, 0.5 + pulse * 0.5);
      });
      for (const [a, b] of this.plan?.links ?? []) dotted(g, zones[a], zones[b], boxes[a], boxes[b], px, C.link, dense ? .7 : 1, this.reducedMotion ? null : (t * 1.65) % 1);
      // the card in hand or under the finger: its cells (white brackets above) joined into one piece
      if (this.hover) for (const [a, b] of footprintSpokes(this.hover.shape, this.hover.zone)) dotted(g, zones[a], zones[b], boxes[a], boxes[b], px, C.hover, 0.55 + 0.35 * pulse);
      for (const [x, y, shots, size, color, zone] of plates) {
        const bounds = plate(g, x, y, shots, size, color);
        if (zone != null) this.orderTargets.push({ ...bounds, zone });
      }
    }
    if (action && !planning) {
      const [current, next] = incomingTargets(this.script.cues, this.cueIndex);
      // Keep the target sockets visible. During a return, the next shot's
      // large number would otherwise land on the face or the raised blade.
      const returning = this.heroArt?.counters?.[this.hero.pose];
      if (current && !returning && zones[current.zone]) {
        const { x, y } = zones[current.zone];
        const cx = Math.round(x), cy = Math.round(y);
        const color = current.red ? C.red : C.threat;
        const r = this.reducedMotion || pulse < .5 ? 7 : 8;
        brackets(g, cx - r, cy - r, cx + r, cy + r, 3, 1, color, 1);
        // Place numbers outside the silhouette, keeping the face and the
        // nine sockets clear. A repeated target shares a single plate.
        const same = next?.zone === current.zone;
        // Check the actual drawing before contact too. A raised sickle can
        // already occupy the lane where the first number would be printed.
        const live = this.intercepts?.get(current.order - 1)?.pose ?? this.heroArt.liveDefense?.[current.zone];
        const caught = this.bodyContact?.receive;
        const move = caught?.contact === this.hero.pose ? caught : live;
        const edgeGuard = move?.contact === this.hero.pose && move.guard;
        const tip = live?.guard && this.heroArt.bladeTips?.[this.hero.pose]?.[0];
        const a = edgeGuard ? this.hero.painted(...edgeGuard.a) : tip && zones[5];
        const b = edgeGuard ? this.hero.painted(...edgeGuard.b) : tip && this.hero.painted(...tip);
        const tag = (shot, group, ink, currentTag) => {
          const { x, y } = zones[shot.zone];
          // Keep the centre plates upstream of the body, away from the
          // incoming head. Offset the exposed shoulder/arm/shin tags vertically.
          const left = shot.zone % 3 !== 2;
          const row = zones.slice(shot.zone - shot.zone % 3, shot.zone - shot.zone % 3 + 3);
          const edge = (left ? Math.min : Math.max)(...row.map(z => z.x));
          const end = Math.round(edge) + (left ? -10 : 10);
          const cy = Math.round(y);
          const labelX = end + (left ? 2 - group.length * 9 : 2);
          const width = group.length * 9 + 1.5;
          const lane = left ? cy : cy + (shot.zone === 2 ? -17 : 17);
          const labelY = guardLabelY(labelX - 3, lane, width, a, b, currentTag);
          g.moveTo(Math.round(x) + (left ? -6 : 6), cy).lineTo(end, labelY).stroke({ width: 1, color: ink, alpha: .7 });
          plate(g, labelX, labelY + 4, group, 1.5, ink);
          return { x: labelX - 3, y: labelY, width };
        };
        if (next || current.order > 1) {
          const active = tag(current, same ? [current.order, next.order] : [current.order], color);
          if (next && !same && zones[next.zone]) tag(next, [next.order], 0xa7b5c7, active);
        }
      }
      // Draw the nine studs last, even during the anticipation cue.
      zones.forEach(({ x, y }, i) => {
        const cx = Math.round(x), cy = Math.round(y);
        const mark = this.bodyPreview?.[i]; // also retain the nine anchors in motion
        const color = mark?.precise ? C.precise : mark?.card ? C.cover : C.cream;
        if (i === 1) {
          // Keep a visible stud on every frame, above the hairline.
          // A shot has its own perimeter. Never paint through the eyes.
          g.poly([cx, cy - 15, cx + 3, cy - 12, cx, cy - 9, cx - 3, cy - 12]).fill({ color: C.ink, alpha: .9 });
          g.poly([cx, cy - 14, cx + 2, cy - 12, cx, cy - 10, cx - 2, cy - 12]).fill({ color, alpha: .96 });
          if (current?.zone === i && mark?.card) crownCover(g, cx, cy, 8, mark.mitigated ? C.threat : color);
        } else {
          g.poly([cx, cy - 3, cx + 3, cy, cx, cy + 3, cx - 3, cy]).fill({ color: C.ink, alpha: 0.9 });
          g.poly([cx, cy - 2, cx + 2, cy, cx, cy + 2, cx - 2, cy]).fill({ color, alpha: 0.91 });
        }
        if (this.bodyContact?.zone === i && t - this.bodyContact.at < 0.16) {
          const edge = this.bodyContact.kind === 'hit' ? C.red : color;
          brackets(g, cx - 5, cy - 5, cx + 5, cy + 5, 2, 1, edge, 1);
        }
      });
    }
    if (this.debugSockets) {
      zones.forEach((z) => g.ellipse(z.x, z.y, z.rx, z.ry).stroke({ color: 0xff00ff, width: 0.5, alpha: 0.8 }));
    }
  }

  // ---- playback ----------------------------------------------------------------------------------------

  /** Play a compiled turn. Resolves when the last cue has run (or after skip()). */
  /** 동작 잇기 자료를 뒤에서 읽는다. 못 읽으면 지금까지의 그림으로 싸운다. */
  async loadFlow() {
    const kit = await loadFlow(this.heroArt);
    if (!kit || this.destroyed) return;
    const tex = await Assets.load(kit.url), gl = this.app.renderer?.gl;
    if (this.destroyed) return;
    if (gl?.getParameter && gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(tex.width, tex.height)) return; // 큰 그림을 못 읽는 오래된 기기는 예전 동작으로 싸운다
    tex.source.scaleMode = 'nearest';
    const white = this.whiteTexture(tex);
    this.whiteAtlases.push(white);
    this.hero.layers.flow = [this.fighterTexture(tex, 'flow'), white];
    this.hero.addFrames(kit.frames);
    this.hero.flowKit = kit;
    this.filmArt = kit.art;
    if (!this.script) this.wearFilm();
  }

  /** 암전 연출의 원본 영상. 전투가 먼저 뜨고, 도착하기 전에는 오려 낸 동작을 쓴다. */
  async loadBlackout() {
    const film = DARK_FILMS[this.heroArt.id];
    if (!film) return;
    const [tex, glare] = await Promise.all([Assets.load(film.url), Assets.load(film.glare)]);
    if (!this.destroyed) this.blackout = new Blackout(this, film, tex, glare);
  }

  /** 따로 받은 동작 영상을 얹는다. 턴이 도는 중에는 바꾸지 않는다. */
  wearFilm() {
    if (!this.filmArt) return;
    this.heroArt = this.hero.art = this.hero.clock.art = this.filmArt;
    this.filmArt = null;
  }

  play(source, { speed = 1, replaySeed, paced = true } = {}) {
    const script = paced && !this.reducedMotion ? bodyFirst(source) : source;
    // Rewind the visual random stream only for this exchange. A second
    // viewing must not accumulate decals or alter the next hit's effects.
    if (replaySeed != null) {
      this.seedAfterReplay = this.seed;
      this.seed = replaySeed;
      this.life?.beginReplay();
    }
    // the scene clock restarts at 0: carry running clips over so idle loops keep their phase
    for (const a of [this.hero, this.archer]) a.clock.rebase(-this.actorT);
    this.script = script;
    this.turnClock = paced ? turnClock(script) : null;
    this.cueIndex = 0;
    this.queuedAudio = new WeakSet();
    this.sceneT = 0;
    this.actorT = 0;
    this.clearTransient();
    if (this.battleLight && !this.reducedMotion) {
      this.phrases = battlePhrases(script.cues, this.heroArt.id, false);
      this.guardWindows = guardWindows(script.cues, this.heroArt.liveDefense);
      this.strides = masteryStrides(script.cues, this.heroArt.posesByName);
    }
    if (!this.reducedMotion && this.plan && !this.marksHidden) {
      // Preview data is already public. Never look ahead at the sampled hit.
      const zone = this.plan.changedZone ?? this.flightPreview?.[0]?.zone;
      if (Number.isInteger(zone)) this.lock = { zone, start: this.realT };
    }
    const kit = !this.reducedMotion && this.hero.flowKit;
    this.hero.flow = kit ? new PoseFlow({ ...this.heroArt, flowKeys: kit.flowKeys, flowPivots: kit.flowPivots }, kit.graph,
      heroPoses(script, c => heroPose(this, c)), script.duration - frozenBefore(script, script.duration), this.hero.shown) : null;
    this.speed = speed;
    return new Promise((resolve) => { this.resolvePlay = resolve; });
  }

  /** 이 장면 시각까지 남은 실제 초 (지나갔으면 음수). */
  until(t) {
    if (!this.script || !this.turnClock) return null;
    return (this.turnClock.time(t) - this.turnClock.time(this.sceneT)) / this.speed;
  }

  /** 재생 도중에 남은 각본을 바꾼다 (타이밍 패링). 지금까지 보여 준 것은 두고, 늦게 누른 화살(from)만 다시 튼다. */
  retarget(source, from = null) {
    if (!this.script) return false;
    // 갈아 끼우는 각본도 play와 똑같이 늦춘다. 안 그러면 앞 화살의 아직 안 나온 숫자와 번쩍임이 사라진다
    const script = this.turnClock && !this.reducedMotion ? bodyFirst(source) : source;
    const now = this.sceneT, before = this.script.cues.findLast(c => c.type === 'pose' && c.actor === 'hero' && c.t <= now);
    this.sound?.stopCombat?.();
    this.queuedAudio = new WeakSet();
    this.script = script;
    this.turnClock = turnClock(script);
    const next = script.cues.findIndex(c => c.t > now);
    this.cueIndex = next < 0 ? script.cues.length : next;
    this.actorT = now - frozenBefore(script, now);
    // 쏠 때 정해 둔 받는 자세도 새 결과의 것으로 바꾼다
    for (const c of script.cues) {
      const incoming = c.type === 'contact' && c.film && this.intercepts?.get(c.shot);
      if (!incoming || c.t <= now && c.t !== from) continue;
      incoming.pose = { ...incoming.pose, ...c.film };
      this.received?.set(c.zone, incoming.pose);
    }
    if (this.battleLight && !this.reducedMotion) {
      this.phrases = battlePhrases(script.cues, this.heroArt.id, false);
      this.guardWindows = guardWindows(script.cues, this.heroArt.liveDefense);
      this.strides = masteryStrides(script.cues, this.heroArt.posesByName);
    }
    const poses = () => heroPoses(script, c => heroPose(this, c));
    const passed = script.cues.filter(c => c.t <= now), pose = passed.findLast(c => c.type === 'pose' && c.actor === 'hero');
    const swung = pose && pose.pose !== before?.pose;
    if (swung && pose.fit != null && pose.pose.endsWith('-wind')) { // 누른 순간부터 닿을 때까지 휘두른다
      const at = script.cues.find(c => c.t > now && c.type === 'pose' && c.actor === 'hero')?.t ?? now + .1;
      pose.t = now;
      pose.fit = Math.max(.04, at - now);
    }
    if (this.hero.flow) {
      this.hero.flow.end = script.duration - frozenBefore(script, script.duration);
      this.hero.flow.revise(poses(), this.actorT);
    }
    for (const c of passed) if (from != null && c.t >= from && c !== pose && ['contact', 'fx', 'flash', 'shake', 'sfx', 'number', 'hp', 'label'].includes(c.type)) this.runCue(c, false);
    if (swung) this.runCue(pose, false);
    return true;
  }

  setSpeed(speed) { this.speed = speed; }

  /** 컷신이 도는 동안 무대만 멈춘다. 소리는 계속 난다. */
  hold(value) {
    const held = Boolean(value && this.script);
    if (held === !!this.held) return;
    this.held = held;
    this.app?.canvas?.dispatchEvent(new CustomEvent('melee-hold', { detail: held }));
  }

  setPaused(value) {
    this.paused = Boolean(value && this.script);
    if (this.paused) {
      this.sound?.stopCombat?.();
      this.queuedAudio = new WeakSet();
    }
    this.sound?.setPaused?.(this.paused);
  }

  /** Jump to the end: apply every remaining state cue silently and settle. */
  skip() {
    if (!this.script) return;
    this.sound?.stopCombat?.();
    const cues = this.script.cues;
    for (; this.cueIndex < cues.length; this.cueIndex++) this.runCue(cues[this.cueIndex], true);
    // settle every clip on its last frame (a skipped fall ends fallen, not standing)
    this.actorT = this.sceneT;
    this.hero.flow = null;
    for (const a of [this.hero, this.archer]) a.show(a.clock.settle(this.actorT));
    this.finishScript();
  }

  /** Per-turn presentation state that must never leak into the next turn. */
  clearTransient() {
    this.blackout?.reset();
    this.phrase = this.phrases = null;
    this.guardWindows = null;
    this.strides = this.hero.stride = null;
    this.actionStage?.reset();
    this.battleLight?.reset();
    this.field?.reset();
    this.stone?.reset();
    this.lastStrike = null;
    this.lastInjury = null;
    this.accent = this.edgeFlash = null;
    this.strikeBack?.clear();
    this.strikeFront?.clear();
    for (const s of this.outline ?? []) s.visible = false;
    this.lock = null;
    this.releaseRing?.clear();
    this.snap = null;
    this.zoomPunch = null;
    this.shakes.length = 0;
    this.flashes.length = 0;
    this.parryPulse = null;
    this.hurtPulse = null;
    this.hitstopActive = false;
    if (this.steelCues) this.steelCues.length = 0;
    this.releaseStep = null;
    this.supportFoot = null;
    this.cutPass = null;
    this.hero.cutTravel = null;
    this.hero.bladeTrace = null;
    this.hero.plant = null;
    this.move = null;
    this.camBias = 0;
    this.lastBladeContact = null;
    this.echoContact = null;
    this.intercepts = new Map();
    this.received = new Map(); // 존 → 실제로 화살을 받는 막기
    this.gatherAt = null;
    this.contactView = null;
    this.ghostUntil = 0; this.ghostShade = null; this.ghostAcc = 0; this.ghostCount = 0;
    this.ordnance?.clear();
    for (const a of [this.hero, this.archer]) {
      a.tweens = [];
      a.fall = null;
      a.injury = null;
      if (a.wound) a.wound.sprite.visible = false;
      a.squash = null;
      a.flash = null;
      a.white.alpha = 0;
    }
  }

  resetHolds() {
    this.hero.hold = { dx: 0, dy: 0 }; this.archer.hold = { dx: 0, dy: 0 };
  }

  finishScript() {
    this.hold(false);
    if (this.seedAfterReplay != null) {
      this.life?.endReplay();
      this.seed = this.seedAfterReplay;
      this.seedAfterReplay = null;
    }
    this.fx.stopAll();
    this.fxBack.stopAll();
    this.screenFx.stopAll();
    this.impactFx.stopAll();
    this.bodyContact = null;
    for (const l of [this.ghostLayer, this.ghostBack, this.shadeLayer]) l.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.ghosts = [];
    this.clearTransient();
    // a battle that just ended keeps its last picture (the hero may stand past the fallen archer)
    const ended = this.script?.cues.some((c) => c.type === 'result');
    if (!ended) this.resetHolds();
    this.placeActors(this.distance, true);
    this.dimTarget = 0;
    // off-script the actor clock is the scene clock again: shift clips by the hit-stop time so none jump
    const jump = this.sceneT - this.actorT;
    for (const a of [this.hero, this.archer]) a.clock.rebase(jump);
    this.actorT = this.sceneT;
    this.hero.flow = null;
    this.wearFilm();
    const done = this.resolvePlay;
    this.script = null;
    this.turnClock = null;
    this.resolvePlay = null;
    restorePlanResolution(this);
    done?.();
  }

  tick(realDt) {
    if (this.paused || this.held || this.destroyed || !this.root) return;
    this.realT += realDt;
    let dt = realDt;
    if (this.script) {
      const clock = this.turnClock;
      const k = clock ? this.speed : this.speed * slowAt(this.script, this.sceneT);
      dt = clock ? clock.advance(this.sceneT, realDt * k) - this.sceneT : realDt * k;
      const cues = this.script.cues;
      if (!this.reducedMotion) dt = visiblePoseStep(cues, this.cueIndex, this.sceneT, dt);
      const next = this.sceneT + dt;
      queueStrikes(this, next, k, realDt);
      while (this.cueIndex < cues.length && cues[this.cueIndex].t <= next && !this.held) this.runCue(cues[this.cueIndex++], false);
      this.sceneT = this.held ? Math.min(next, cues[this.cueIndex]?.t ?? next) : next;
      if (this.sceneT >= this.script.duration && this.cueIndex >= cues.length) this.finishScript();
    } else {
      this.sceneT += dt;
    }
    this.phrase = readPhrase(this.phrases, this.sceneT);
    const frozen = this.script ? frozenAt(this.script, this.sceneT) : false;
    this.hitstopActive = frozen;
    this.actorT = this.script ? this.sceneT - frozenBefore(this.script, this.sceneT) : this.sceneT;
    const fxDt = frozen ? 0 : dt;

    for (const a of [this.hero, this.archer]) {
      if (a.fall?.down != null && !a.fall.landed && this.actorT >= a.fall.down + (a === this.hero ? .135 : .16)) this.landFall(a);
    }

    // actors
    this.updateMoves(this.actorT);
    this.sizeEnemy();
    const stride = this.strides?.find(s => this.sceneT >= s.begin && this.sceneT < s.end);
    this.hero.stride = null;
    if (stride && this.heroArt.posesByName[this.hero.pose]?.kind === stride.kind) {
      // A tactical dash may still be running. Its landing is the base of
      // the step, never an extra movement on top of a solved contact.
      if (stride.reach == null) {
        const advance = this.script.cues.find(c => c.type === 'dash' && c.t >= stride.begin && c.t < stride.at && c.who !== 'archer');
        const gap = advance ? this.positions(advance.to).archer - this.positions(advance.to).hero
          : this.archerPoint('chest').x - this.hero.x;
        stride.reach = strideReach(stride.hit, this.hero.k, PIVOT[0], gap);
        stride.space = Math.max(0, this.hero.x - 74);
      }
      this.hero.stride = readStride(stride, this.sceneT, stride.space, stride.reach);
    }
    if (this.cutPass) {
      const c = this.cutPass, before = this.hero.cutTravel;
      this.hero.cutTravel = c.chain
        ? chainOffset(c, this.actorT - c.start, this.hero, this.heroArt.posesByName, c.target, PIVOT[0])
        : cutOffset(c, this.actorT - c.start, this.hero, this.heroArt.posesByName[c.impact], c.target, PIVOT[0]);
      if (c.chain && this.hero.cutTravel) c.move = this.hero.cutTravel.step.move;
      if (this.hero.cutTravel && this.battleLight && !c.chain) {
        this.hero.cutTravel.dx -= loadDistance(c, this.actorT - c.start, this.distance);
      }
      if (!this.hero.cutTravel) {
        if (c.stay && before) { this.hero.hold.dx += before.dx; this.hero.hold.dy += before.dy; } // 처치하면 벤 자리에 남는다
        this.cutPass = null;
      }
    }
    this.hero.apply(this.actorT);
    this.archer.apply(this.actorT);
    this.trackSteel();
    this.trackResponse();
    this.trackFoot();
    this.drawShadows();
    this.updateGhosts(fxDt);

    // effects hold during hit-stop; the camera keeps shaking
    const remaining = this.gatherAt - this.sceneT;
    const veil = this.gatherAt != null && remaining > 0 ? .27 + .73 * clamp(remaining / .16) : 1;
    this.fx.lightSprite.alpha = this.fxBack.lightSprite.alpha = veil;
    this.ghostLayer.alpha = veil;
    this.fxBack.update(fxDt, dt);
    this.fx.update(fxDt, dt);
    this.screenFx.update(fxDt);
    this.updateRule(frozen ? 0 : realDt);
    // an impact frame plays out inside the hit-stop it belongs to
    this.impactFx.update(realDt * this.speed);
    this.updateAmbient(frozen ? 0 : dt, realDt);
    this.battleLight?.render(this.phrase, this);
    this.actionStage?.update(realDt);
    this.updateCamera(realDt);
    this.field?.render(this, realDt);
    this.stone?.render(this, realDt);
    this.blackout?.update(this.actorT);
    this.updateScreen(realDt);
    this.drawOverlay(this.realT);
    this.ordnance?.draw(this.actorT);
  }

  updateMoves(t) {
    const m = this.move;
    if (!m) return;
    const u = ease.inOutCubic(clamp((t - m.t0) / m.dur));
    if (m.hero) { this.hero.x = lerp(m.hero[0], m.hero[1], u); this.hero.hold.dx = lerp(m.heroHold, 0, u); }
    if (m.archer) {
      this.archer.x = lerp(m.archer[0], m.archer[1], u);
      this.archer.y = lerp(m.ay[0], m.ay[1], u) - Math.sin(u * Math.PI) * (m.hop ?? 0);
      this.archer.scale = lerp(m.as[0], m.as[1], u);
      this.archer.hold.dx = lerp(m.archerHold, 0, u);
    }
    if (u >= 1) {
      if (this.camera.mode === 'action') this.camera.cur = this.cameraTarget('action', m.to);
      if (!this.reducedMotion) this.floorLight(m.hero ? this.hero : this.archer, .64);
      this.move = null;
    }
  }

  trackSteel() {
    const h = this.hero;
    const mark = !this.reducedMotion && h.plant && this.heroArt.posesByName?.[h.pose];
    const last = h.bladeTrace;
    if (!mark) h.bladeTrace = null;
    else {
      const tips = mark.edges.map(([x, y]) => h.painted(x, y));
      const changed = last && last.pose !== h.pose;
      // Ines crosses hands during the wind-up. Register the flash on the
      // forward knife while keeping both strokes attached to their own hand.
      const second = this.heroArt.id === 'sera' || (this.heroArt.id === 'ines' && tips[1].x > tips[0].x);
      const hiddenEdge = tips.length > 1 && (mark.hiddenEdge === 0 || mark.hiddenEdge === 1) ? mark.hiddenEdge : undefined;
      const primary = hiddenEdge == null ? Number(second) : 1 - hiddenEdge;
      const pose = h.pose;
      const kind = (mark.cut && this.cutPass?.move) || mark.kind || /^hero-mastery-(.+)-\d+$/.exec(pose)?.[1];
      // Retain the previous distinct drawing across held frames. A stationary
      // hit stop must not erase the incoming tangent or restart the stroke.
      const previous = changed ? last.tips.map((tip, i) => last.hiddenEdge === i ? null : tip) : last?.previous;
      h.bladeTrace = { pose, tips, primary, phase: mark.phase, paths: [], previous, hiddenEdge };
      if (changed && !mark.arc) {
        tips.forEach((p, i) => {
          // Do not draw a diagonal through a torso when a concealed knife
          // reappears. It needs two consecutive visible endpoints to leave a trail.
          if (hiddenEdge === i) return;
          const q = previous[i];
          if (!q || Math.hypot(q.x - p.x, q.y - p.y) < 5) return;
          const strike = mark.phase === 'strike';
          const fighter = this.heroArt.id;
          // Only bring the leading hand forward once clear of the torso. The
          // shield rim and the off-hand retain their depth behind the actor.
          const winding = mark.phase === 'load' && h.view && Math.min(q.x, p.x) > h.view.x + 22 * h.k;
          const risingHook = kind === 'hookReap-crush' && mark.phase === 'recover' && q.y - p.y > 21;
          // The planted leg passes in front on the outward half of a spin.
          // A low stroke may cross the boots, never the face or the torso.
          const crossing = !!h.stride && (mark.phase === 'turn' || mark.phase === 'transfer') &&
            Math.abs(q.x - p.x) > 65 * h.k;
          const shin = crossing && p.x > q.x && Math.min(p.y, q.y) > h.plant.y - 33 * h.k;
          const front = (strike || winding || risingHook || shin) && fighter !== 'sera' && i === primary;
          const layer = front ? this.fx : this.fxBack;
          const prior = last.previous?.[i];
          const stroke = { ...p, dx: q.x - p.x, dy: q.y - p.y, edge: i, crossing, shin,
            incoming: prior && { x: prior.x - q.x, y: prior.y - q.y },
            fighter, kind, phase: mark.phase, release: (mark.settle || pose.startsWith('hero-mastery-')) && mark.phase === 'recover', floor: h.plant.y, k: h.k, leading: i === primary };
          h.bladeTrace.paths.push({ from: q, to: p, edge: i });
          const follow = (o, age) => {
            o.first ??= age;
            // A dash moves the drawing while it is held. Follow its live tip,
            // leaving the previous endpoint in world space until this cel ends.
            const live = h.bladeTrace;
            if (live?.pose !== pose) {
              o.lifted ??= age;
              return;
            }
            const tip = live.tips[i];
            o.x = tip.x; o.y = tip.y;
            o.dx = q.x - tip.x; o.dy = q.y - tip.y;
          };
          // A sweep starting behind the back crosses the body in projection.
          // Clip both layers on the same line so the cheek and shoulder stay clear.
          const cheek = front && !shin && this.heroSockets(pose)[1];
          const seam = cheek ? h.painted(cheek.x, cheek.y).x + 16 * h.k : null;
          if (seam != null && q.x < seam && p.x > seam) {
            this.fxBack.spawn(bladeRibbon, { ...stroke, splitX: seam, front: false }, { follow });
            this.fx.spawn(bladeRibbon, { ...stroke, splitX: seam, front: true }, { follow });
          } else layer.spawn(bladeRibbon, stroke, { follow });
        });
      }
    }
    for (const c of this.steelCues ?? []) this.spawnFx(c, this.actorT);
    if (this.steelCues) this.steelCues.length = 0;
  }

  // The regular heavy counter is a multi-cel clip, unlike a mastery whose
  // drawings have separate pose names. Sample it after the actor has moved.
  trackResponse() {
    const h = this.hero;
    const executing = h.pose?.startsWith('hero-finisher-');
    const reply = h.cur?.row === 'riposte';
    const striking = reply || h.pose === 'hero-heavy-counter' || executing;
    const cells = reply ? this.heroArt.reply : h.cur?.row === 'strike' ? this.heroArt.strikes
      : h.cur?.row === 'response' ? this.heroArt.responseCells : null;
    const cell = !this.reducedMotion && striking && cells?.[h.cur?.i];
    if (!cell || (reply && h.cur.i === 4)) { this.responseTrace = null; return; }
    const tips = cell.edges.map(point => h.painted(...point));
    const last = this.responseTrace;
    const i = h.cur.i;
    this.responseTrace = { i, tips, executing, reply, hiddenEdge: cell.hiddenEdge };
    if (!last || last.executing !== executing || last.reply !== reply || last.i + 1 !== i) return;
    const fighter = this.heroArt.id;
    const impact = reply ? i === 2 : executing ? h.pose === 'hero-finisher-cut' : i === 22 || i === 1;
    const kind = { hero: 'ironPoint-rip', liv: 'hookReap-crush', karna: 'emberHew-crush', sera: 'shieldRush-tempo', ines: 'crossRiposte-retreat' }[fighter];
    // The knight strikes with the sword. Her shield hand only braces.
    const count = fighter === 'ines' ? 2 : 1;
    const foot = h.painted(...cell.sole);
    for (let edge = 0; edge < count; edge++) {
      if (last.hiddenEdge === edge || cell.hiddenEdge === edge) continue;
      const p = tips[edge], q = last.tips[edge];
      const stroke = {
        ...p, dx: q.x - p.x, dy: q.y - p.y, edge, fighter, kind,
        phase: impact ? 'strike' : reply && i === 1 ? 'load' : 'recover', floor: foot.y, k: h.k, leading: !edge,
      };
      const follow = (o, age) => {
        const live = this.responseTrace;
        if (live?.i !== i) { o.lifted ??= age; return; }
        const point = live.tips[edge];
        Object.assign(o, point, { dx: q.x - point.x, dy: q.y - point.y });
      };
      // A long cross-body sweep comes from behind the head and only passes
      // in front once it clears the cheek. Do not tint the face on impact.
      if (impact && !edge) {
        const splitX = h.painted(...cell.sockets[1]).x + 18 * h.k;
        this.fxBack.spawn(bladeRibbon, { ...stroke, splitX, front: false }, { follow });
        this.fx.spawn(bladeRibbon, { ...stroke, splitX, front: true }, { follow });
      } else {
        this.fxBack.spawn(bladeRibbon, stroke, { follow });
      }
    }
  }

  trackFoot() {
    const h = this.hero, foot = h.plant, old = this.supportFoot;
    this.supportFoot = foot;
    const release = this.releaseStep;
    this.releaseStep = null;
    if (this.reducedMotion) return;
    const fighter = this.heroArt.id;
    if (release) {
      this.fxBack.spawn(footTurn, { x: foot?.x ?? h.x, y: foot?.y ?? h.y - 2, fighter,
        mode: release.mode, charged: !!release.card || release.linked });
    }
    if (!old || !foot || old.pose === foot.pose || foot.phase !== 'transfer') return;
    const change = foot.target - old.target;
    if (Math.abs(change) < 3 * h.k) return;
    // A new support point makes one small mark on the floor. Once planted,
    // it stays there even if the actor dashes or a later pose changes feet.
    this.fxBack.spawn(supportStep, { x: foot.x, y: foot.y, fighter, k: h.k, change });
  }

  // One small dithered falloff per battle. The pools move with the
  // combatants' lanes, behind their feet and below the inked shadows.
  makePools(backdrop) {
    const canvas = makeCanvas(144, 96);
    const g = canvas.getContext('2d');
    const light = g.createImageData(144, 96);
    const dither = [0, .5, .75, .25];
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 144; x++) {
        const d = Math.hypot((x - 72) / 72, (y - 48) / 48);
        const v = Math.max(0, 1 - d * d) ** 2;
        const band = Math.floor(v * 12 + dither[(x & 1) + 2 * (y & 1)]) / 12;
        const i = (x + y * 144) * 4;
        light.data[i] = light.data[i + 1] = light.data[i + 2] = 255;
        light.data[i + 3] = Math.round(255 * band);
      }
    }
    g.putImageData(light, 0, 0);
    this.poolMap = Texture.from(canvas);
    this.poolMap.source.scaleMode = 'nearest';
    const road = this.road;
    const tone = road?.left ?? ({ ash: 0xff9150, high: 0xffb975, grave: 0xaad8ed, kiln: 0xff782e, gate: 0xffb87b, camp: 0xffb068 })[backdrop] ?? 0x86c5ee;
    // A broken rake of light through the architecture, followed by the
    // same stripes reflected in wet cobbles. Bake once, behind the art.
    const prism = makeCanvas(144, 176);
    const ctx = prism.getContext('2d');
    for (let row = 0; row < 176; row++) {
      const floor = row >= 134;
      const depth = row / 134;
      const fade = floor ? Math.max(0, (176 - row) / 42) ** 2 : Math.sin(Math.PI * depth * .79) ** 2;
      const offset = Math.floor(60 * (1 - depth)) + (floor ? Math.round(12 * Math.sin(row * 97)) : 0);
      if (floor && (row * 37) % 11 < 6) continue;
      for (const [x, w, a] of [[7, 2, .33], [12, 15, .4], [27, 38, .67], [67, 4, .52], [78, 7, .37]]) {
        ctx.fillStyle = 'white';
        ctx.globalAlpha = fade * a * (floor ? 1 : .57);
        ctx.fillRect(offset + x, row, w, 1);
      }
    }
    this.prismMap = Texture.from(prism);
    this.prismMap.source.scaleMode = 'nearest';
    const add = (width, height, texture = this.poolMap) => {
      const s = new Sprite(texture);
      s.anchor.set(.5);
      s.blendMode = 'add';
      s.tint = tone;
      s.width = width;
      s.height = height;
      placeLayer(this.world, s, WORLD_LAYER.POOLS);
      return s;
    };
    this.pools = [this.hero, this.archer].map(actor => {
      const hero = actor === this.hero;
      const halo = add(184, 184);
      const shaft = add(172, 211, this.prismMap);
      const cool = tone === 0x86c5ee || tone === 0xaad8ed;
      if (!hero) {
        shaft.scale.x *= -1;
        halo.tint = road?.right ?? (cool ? 0xf7c57f : 0x85ceff);
      }
      shaft.tint = halo.tint;
      const surface = add(156, 21);
      const glint = add(106, 4);
      surface.tint = glint.tint = halo.tint;
      return { actor, halo, surface, glint, shaft, lightMix: road ? 0.74 : 1, shaftAlpha: road ? 0.07 : 0.43 };
    });
  }

  updatePools() {
    const lift = .36 + .64 * (this.planMix ?? 0);
    for (const { actor, halo, surface, glint, shaft, lightMix, shaftAlpha } of this.pools) {
      const hero = actor === this.hero;
      const x = actor.view.x + (hero ? 8 : -8);
      const y = cutFloor(actor);
      halo.position.set(x, y - 72);
      shaft.position.set(x + (hero ? 30 : -30), y - 55);
      shaft.alpha = shaftAlpha * (this.planMix ?? 0);
      if (actor.rim) {
        const rim = silhouetteRim(this.backdropKey, this.planMix ?? 0);
        actor.rim.alpha = rim.alpha;
        if (actor.art.rim == null) actor.rim.tint = rim.tint;
      }
      surface.position.set(x, y - 2);
      glint.position.set(x, y - 3);
      halo.alpha = lift * lightMix * (hero ? .41 : .44);
      surface.alpha = lift * .31;
      glint.alpha = lift * .24;
    }
  }

  drawShadows() {
    if (this.pools) this.updatePools();
    const g = this.shadows;
    const color = this.floorShade ?? shadows.gate;
    g.clear();
    for (const a of [this.hero, this.archer]) {
      const o = a.offset(this.actorT);
      const x = a.plant ? a.view.x : a.x + o.dx;
      const lamp = this.ambient?.lights ? lampOnBody(this.ambient.lights, x, a.y - 40, this.realT ?? 0) : { side: 0, amount: 0 };
      const bias = Math.round(-(lamp.side || 0) * Math.min(1, lamp.amount || 0) * 4);
      const lift = a.cutTravel?.lift ?? a.stride?.lift ?? 0;
      if (a.plant && !(lift > 2)) {
        const { x: sole, y } = a.plant;
        const sw = Math.round(24 * a.k);
        g.rect(Math.round(sole - sw / 2) + bias, Math.round(y), sw, 3)
          .rect(Math.round(sole - sw / 2) + 3 + bias, Math.round(y - 1), Math.max(4, sw - 6), 5)
          .fill({ color, alpha: .82 });
      }
      if (a === this.archer && this.encounterAssets) {
        const shade = contactShade(a.art.idleBounds?.[3]);
        const width = Math.round(clamp(a.art.idleWidth * 0.58, 31, 69) * a.k * shade.spread);
        const left = Math.round(x - width / 2) + bias, floor = Math.round(a.y);
        g.rect(left + 4, floor - 3, width - 8, 8).rect(left, floor, width, 3).fill({ color, alpha: shade.soft });
        if (shade.core) g.rect(left + 7, floor - 1, width - 14, 4).fill({ color, alpha: shade.core });
      } else {
        const width = Math.max(12, Math.round((56 - .68 * lift) * a.k));
        const left = Math.round(x - width / 2) + bias;
        const floor = Math.round(cutFloor(a));
        const alpha = Math.max(.12, .54 - .013 * lift);
        g.rect(left + 4, floor - 2, Math.max(4, width - 8), 7)
          .rect(left, floor, width, 3)
          .fill({ color, alpha });
        if (!a.plant) {
          const cw = Math.max(8, Math.round(36 * a.k));
          g.rect(Math.round(x - cw / 2) + bias, Math.round(a.y - 1), cw, 3).fill({ color, alpha: .72 });
        }
      }
    }
  }

  updateGhosts(dt) {
    const h = this.hero;
    if (this.ghostUntil && this.sceneT < this.ghostUntil && this.ghostCount > 0 && dt > 0) {
      this.ghostAcc = (this.ghostAcc ?? 0) + dt;
      if (this.ghostAcc >= 0.065) {
        this.ghostCount--;
        this.ghostAcc = 0;
        const shade = this.ghostShade;
        const s = new Sprite(shade ? h.white.texture : h.sprite.texture);
        s.anchor.copyFrom(h.sprite.anchor);
        s.position.copyFrom(h.view.position);
        if (shade && !this.ghostTrail) s.position.x += (14 + 15 * this.ghostCount) * Math.sign(h.view.scale.x || 1); // 온 길을 따라 하나씩 벌려 세운다
        s.scale.copyFrom(h.sprite.scale);
        s.rotation = h.sprite.rotation;
        s.skew.copyFrom(h.sprite.skew);
        const color = this.ghostTone ?? (this.phrase && this.battleLight?.pal.edge);
        s.tint = shade || color || 0x8dc4c0;
        if (color && !shade) s.blendMode = 'add';
        s.alpha = 0.24;
        this.ghostLayer.addChild(s);
        const life = shade ? .5 : this.ghostTone ? .34 : color ? .225 : .17;
        this.ghosts.push({ s, life, max: life, peak: shade ? .62 : color ? .42 : .24 });
      }
    }
    for (const { s, run } of this.ghosts) {
      if (!run) continue;
      run.age += dt; // 달려가 닿는 데 0.2초, 그대로 뚫고 지나가며 사라진다
      const u = clamp(run.age / .2);
      s.position.x = lerp(run.from, run.to, u * u) + (run.past - run.to) * clamp((run.age - .2) / .3);
      s.visible = run.age >= 0;
      if (run.stab && run.age >= .13) { // 닿기 직전에 칼을 내지른다
        run.stab();
        run.stab = null;
      }
    }
    for (const g of this.ghosts) { g.life -= dt; g.s.alpha = Math.max(0, Math.min(1, g.life / g.max)) * g.peak; }
    const dead = this.ghosts.filter((g) => g.life <= 0);
    for (const g of dead) g.s.destroy({ children: true });
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
  }

  /** 붉은 그림자: 분신 셋이 주인공 자리에서 뛰어나와 찌르며 적을 지나간다. 칼빛이 없는 자세를 써야 사람으로 읽힌다. */
  sendShades() {
    const h = this.hero, to = this.archerPoint('chest').x;
    const drawing = (pose, at) => {
      const clip = h.art.known?.(pose) ? h.art.clip(pose) : null, key = clip ? `${clip.row}:${clip.frames[Math.min(at, clip.frames.length - 1)].i}` : h.drawnKey;
      return { flat: h.whites.get(key) ?? h.white.texture, lit: h.textures.get(key) ?? h.sprite.texture, anchor: h.anchors.size ? h.anchorOf(key) : [h.sprite.anchor.x, h.sprite.anchor.y] };
    };
    const run = drawing('hero-reel-woundCut-wind', 6), stab = drawing('hero-reel-woundCut-cut', 1);
    for (let i = 0; i < 3; i++) {
      const s = new Container();
      s.position.copyFrom(h.view.position);
      s.scale.copyFrom(h.sprite.scale);
      s.alpha = 0;
      // 붉은 바탕 위에 갑옷의 밝은 곳만 얹는다. 한 색으로 칠하면 덩어리로 보인다
      const flat = new Sprite(run.flat), lit = new Sprite(run.lit);
      flat.tint = [0xb3142f, 0x8a1028, 0x620c22][i];
      lit.tint = 0xff4a58;
      lit.blendMode = 'add';
      lit.alpha = .6;
      const wear = d => { flat.texture = d.flat; lit.texture = d.lit; for (const p of [flat, lit]) p.anchor.set(...d.anchor); };
      wear(run);
      s.addChild(flat, lit);
      this.shadeLayer.addChild(s);
      // 먼저 나온 분신이 가장 멀리 간다. 적을 뚫고 나가 셋이 줄지어 선다
      this.ghosts.push({ s, life: .78, max: .3, peak: 1, run: { age: -i * .1, from: h.view.x - 20, to: to - 50, past: to + 128 - i * 42, stab: () => wear(stab) } });
    }
  }

  /** Afterimages laid along a straight dash, oldest (start) fading first. */
  streak(fromX, toX, y, n = 3, layer = this.ghostLayer) {
    const h = this.hero;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const poses = ['hero-finisher-ready', 'hero-finisher-cut', 'hero-finisher-after'];
      const clip = this.heroArt.clip(poses[layer === this.ghostBack ? n - 1 - i : i]);
      const key = clip.row + ':' + clip.frames[0].i;
      const s = new Sprite(h.textures.get(key));
      s.anchor.set(...h.anchorOf(key));
      s.position.set(Math.round(lerp(fromX, toX, u)), Math.round(y));
      s.scale.copyFrom(h.sprite.scale);
      s.tint = i === n - 1 ? 0xe6fff2 : 0x89c6cb;
      s.blendMode = 'add';
      layer.addChild(s);
      const life = 0.12 + 0.14 * u;
      this.ghosts.push({ s, life, max: life, peak: 0.22 + 0.2 * u });
    }
  }

  updateAmbient(dt, realDt) {
    // arena weather moves at scene speed: slow-motion slows it, a hit-stop freezes it in the air
    const atm = this.atmosphere ?? atmosphereFor(this.backdropKey);
    const g = this.rain;
    g.clear();
    const lit = [];
    for (const tier of [0, 1, 2]) {
      for (let i = 0; i < this.drops.length; i++) {
        const d = this.drops[i];
        if (d.tier !== tier) continue;
        if (atm.rising) {
          d.y -= d.v * dt;
          d.x += (d.v * atm.slant + Math.sin(this.realT * 1.8 + d.phase) * 7) * dt;
          if (d.y < -12 || d.x < -36 || d.x > W + 36) {
            this.drops[i] = this.newDrop(i);
            continue;
          }
        } else {
          d.y += d.v * dt;
          d.x += d.v * atm.slant * dt;
          if (d.y > d.ground) {
            if (atm.splashes && d.ground > 200) this.splashes.push({ x: d.x, y: d.ground, life: 0.12 });
            this.drops[i] = this.newDrop(i);
            continue;
          }
        }
        // a particle passing through a lamp's glow catches its colour
        const lamp = this.ambient?.lights.find((l) => Math.abs(d.x - l.x) < l.r * 1.3 && Math.abs(d.y - l.y) < l.r * 1.6);
        if (lamp) { lit.push([d, lamp]); continue; }
        const px = Math.round(d.x), py = Math.round(d.y);
        if (atm.rising) g.rect(px, py, d.len, d.len);
        else g.moveTo(px, py).lineTo(Math.round(px - d.len * atm.slant), Math.round(py - d.len));
      }
      if (atm.rising) g.fill({ color: atm.color, alpha: atm.alpha[tier] });
      else g.stroke({ color: atm.color, width: 1, alpha: atm.alpha[tier] });
    }
    for (const [d, lamp] of lit) {
      const px = Math.round(d.x), py = Math.round(d.y);
      if (atm.rising) g.rect(px, py, Math.max(1, d.len), Math.max(1, d.len)).fill({ color: lamp.color, alpha: 0.8 });
      else g.moveTo(px, py).lineTo(Math.round(px - d.len * atm.slant), Math.round(py - d.len)).stroke({ color: lamp.color, width: 1, alpha: 0.75 });
    }
    if (atm.splashes) {
      for (const s of this.splashes) { s.life -= dt; g.rect(Math.round(s.x) - 1, Math.round(s.y), 1, 1).rect(Math.round(s.x) + 1, Math.round(s.y) - 1, 1, 1); }
      g.fill({ color: 0xbfe0ea, alpha: 0.5 });
      this.splashes = this.splashes.filter((s) => s.life > 0);
    }

    // flame embers rise from each painted fire in the ambient light (ambient-model.js)

    this.fogBack.tilePosition.x -= this.fogBack.speed * realDt;
    this.fogFront.tilePosition.x -= this.fogFront.speed * realDt;

    // distant lightning: rare sky flash, thunder later (stormy skies only)
    if (this.weather?.thunder !== false) this.thunderIn = (this.thunderIn ?? 6 + Math.random() * 8) - realDt;
    if (this.thunderIn <= 0) {
      this.thunderIn = 9 + Math.random() * 12;
      this.bgFlashT = 0.35;
      this.sound?.play('thunder', { delay: 0.6 + Math.random() * 0.8 });
    }
    if (this.bgFlashT > 0) {
      this.bgFlashT -= realDt;
      const u = this.bgFlashT / 0.35;
      this.bgFlash.alpha = (u > 0.7 || (u > 0.3 && u < 0.45) ? 0.18 : 0.04) * (this.reducedMotion ? 0.4 : 1);
    } else this.bgFlash.alpha = 0;
    this.ambient?.update(this.realT, this.bgFlash.alpha);
  }

  shotNow() { return shotFor(this.shot, !!this.portraitWidth); }

  /** One body ratio for the whole battle, re-read only because a phone can turn. */
  sizeEnemy() {
    if (!this.shot || !this.archer) return;
    const { grow } = this.shotNow();
    this.archer.grow = grow;
    this.archer.push = growPush((this.enemyArt.idleBounds?.[0] ?? PIVOT[0]) - PIVOT[0], this.archer.scale * ART_SCALE, grow);
  }

  updateCamera(realDt) {
    const cam = this.camera;
    if (cam.from && cam.to) {
      const u = ease.inOutCubic(clamp((this.sceneT - cam.t0) / Math.max(0.001, cam.dur)));
      cam.cur = { z: lerp(cam.from.z, cam.to.z, u), x: lerp(cam.from.x, cam.to.x, u), y: lerp(cam.from.y, cam.to.y, u) };
      if (u >= 1) { cam.from = null; }
    }
    let lead = 0;
    if (this.move && cam.mode === 'action') {
      const tgt = this.cameraTarget('action', this.move.to);
      const phase = clamp((this.actorT - this.move.t0) / this.move.dur);
      const u = ease.inOutCubic(phase);
      // Lead the step in actor time. Hold through impact and settle on the landing.
      if (this.move.hero && !this.reducedMotion) {
        const [start, end] = this.move.hero;
        const travel = clamp((end - start) * .1 / this.move.dur, -9, 9);
        lead = travel * Math.sin(Math.PI * phase) ** 2;
      }
      const from = this.move.view;
      cam.cur = { z: lerp(from.z, tgt.z, u), x: lerp(from.x, tgt.x, u), y: lerp(from.y, tgt.y, u) };
    }
    let { z, x, y } = cam.cur;
    let punch = 1;
    if (this.zoomPunch && !this.reducedMotion) {
      const now = this.zoomPunch.scene ? this.sceneT : this.realT;
      const u = clamp((now - this.zoomPunch.t0) / this.zoomPunch.dur);
      const end = this.zoomPunch.contact ? .36 : .15;
      const gain = u < .15 ? u / .15 : 1 - ease.inOutCubic(clamp((u - end) / (1 - end)));
      punch = 1 + (this.zoomPunch.k - 1) * gain;
      if (u >= 1) this.zoomPunch = null;
    }
    // a snap leans the view toward the contact and out-zooms the punch of the same beat rather than stacking on it
    const snap = this.snapNow();
    if (snap) ({ x, y } = snapFocus({ x, y }, snap.p, snap.s));
    z *= Math.max(punch, snapZoom(snap?.s ?? 0));
    const { sx, sy } = composeShake(this.shakes, this.realT, { hitFeel: this.hitFeel, reducedMotion: this.reducedMotion });
    this.shakes = this.shakes.filter((s) => this.realT < s.t0 + s.dur);
    x += lead;
    let rear = 68;
    if (this.guardWindows?.length && !snap && !this.phrase &&
      !this.cutPass && !this.reducedMotion && cam.mode === 'action') {
      const now = this.sceneT;
      const brace = this.guardWindows.find(b => now > b.first - .33 && now < b.last + .34);
      if (brace) {
        const wind = ease.inOutCubic(clamp(1 + (now - brace.first) / .33));
        const weight = wind * (1 - ease.inOutCubic(clamp((now - brace.last - .09) / .25)));
        if (this.portraitWidth) {
          // The low stance pushes the rear boot beyond the idle silhouette.
          // Reserve the whole back half of the cel for the entire volley.
          rear = lerp(rear, PIVOT[0] * this.hero.k + 8, weight);
        } else {
          z *= 1 + .095 * weight;
          x -= 14 * weight;
          y = lerp(y, 150, weight);
        }
      }
    }
    if (this.contactView && !this.reducedMotion && cam.mode === 'action') {
      const { at, wind, low } = this.contactView;
      const age = this.sceneT - at;
      // Lead into the thrust before the stop, keep its framing while both
      // bodies are frozen and unwind on the same clock as the painted exit.
      const weight = ease.inOutCubic(clamp(1 + age / wind)) * (1 - ease.inOutCubic(clamp((age - .14) / .34)));
      x += 12 * weight;
      y += (low ? 9 : 3) * weight;
      if (age >= .48) this.contactView = null;
    }
    if (this.cutPass && this.hero.cutTravel && cam.mode === 'action') {
      const { weight } = this.hero.cutTravel;
      const { power, target, linked, start, land } = this.cutPass;
      const focus = (this.hero.view.x + target.x) / 2;
      // The overhead cleave needs room before impact. Keep its framing
      // through hit-stop, then follow the downswing or the linked return.
      const release = ease.inOutCubic(clamp((this.actorT - start - land) / .122));
      const lift = lerp(this.cutPass.move === 'cleave' ? 1 : 0, linked ? 1 : 0, release);
      const overhead = clamp(HERO_Y - target.feetY + 4, 6, 19);
      const gain = 1 + (.13 + .045 * power - .074 * lift) * weight;
      x = lerp(x, focus, .82 * weight);
      y = lerp(y, HERO_Y - 76 - overhead * lift, .75 * weight);
      z *= gain;
    }
    if (this.phrase && cam.mode === 'action' && !snap && !this.reducedMotion) {
      const motion = followPhrase(this.phrase, this.heroArt.id === 'liv');
      z = Math.max(1, z * motion.zoom);
      x += motion.pan;
      y += motion.pitch;
    }
    if (this.hero.stride && cam.mode === 'action' && !snap) {
      const { dx, coil, push, lift } = this.hero.stride;
      x += dx * .32;
      y += coil * 7 - push * 5 - lift * .4;
      z = Math.max(1, z * (1 - .073 * coil - .05 * push));
    }
    if (this.cutPass?.chain && this.cutPass.steps.at(-1).slam && cam.mode === 'action' && !this.portraitWidth) {
      const room = slamFrame(this.actorT - this.cutPass.start - this.cutPass.land);
      z = lerp(z, Math.min(z, 1.12), room);
      y = lerp(y, Math.min(y, HERO_Y - 102), room);
    }
    const shot = this.shot && this.shotNow();
    const field = (this.portraitWidth || W) / (shot?.size ?? 1);
    const cutting = this.camBias > 0;
    const reach = cutting ? (CELL - PIVOT[0]) * this.hero.k : 0;
    if (cutting) x = cutFocus(x, this.hero.view.x, reach, field, z);
    if ((snap || (this.portraitWidth && cam.mode === 'action')) && this.archer && this.enemyArt?.boundsAt) {
      const cur = this.archer.cur;
      // The wide shot shrinks the solved view afterwards, so more of the plane fits.
      const room = this.shot ? this.shotNow().size : 1;
      const [left, top, right] = this.enemyArt.boundsAt(cur?.row ?? 'idle', cur?.i ?? 0);
      const ax = this.archer.view.x, ay = this.archer.view.y, k = this.archer.k;
      // The crossing cut lives in the held drawing offset, not the
      // pre-cut lane. Keep the forward blade in the visible viewport.
      const hx = this.portraitWidth ? this.hero.view.x : this.hero.x;
      ({ x, y, z } = frameContact({ x, y, z }, this.portraitWidth ? 1 : snap.s, {
        left: Math.min(hx - rear, ax + (left - PIVOT[0]) * k - 8),
        right: Math.max(hx + (cutting && this.portraitWidth ? reach + 10 : 54), ax + (right - PIVOT[0]) * k + 14),
        top: Math.min(HERO_Y - 159, ay + (top - PIVOT[1]) * k - 10),
        bottom: Math.max(HERO_Y, ay) + 10,
      }, field, H / room));
    }
    if (shot) ({ z, x, y } = sceneCamera({ z, x, y }, shot, this.portraitWidth || W));
    else {
      const hw = field / (2 * z), hh = H / (2 * z);
      x = clamp(x, hw, W - hw); y = clamp(y, hh, H - hh);
    }
    // The combat plane alone steps back on the action stage. The scenery keeps
    // the solved camera, so its painted floor and horizon never leave the frame.
    const plane = { z, x: W / 2 - x * z, y: H / 2 - y * z };
    const view = shot ? wideView(plane, shot) : this.actionStage?.frame(plane) ?? plane;
    this.world.scale.set(view.z);
    this.world.position.set(Math.round(view.x + sx), Math.round(view.y + sy));
    const rest = (this.parallax || this.depth) ? this.cameraTarget('plan') : null;
    const restCam = shot && rest ? sceneCamera(rest, shot, this.portraitWidth || W) : rest;
    const depthShift = parallaxDepthShift({ z, x, y }, restCam, this.reducedMotion);
    if (this.parallax) {
      this.parallax.update(this.realT, realDt, { z, x, y }, sx, sy);
      this.parallax.atmos.alpha = Math.min(1, 0.86 * depthShift.atmosAlphaScale);
      if (this.hero && this.archer) this.parallax.occlude([this.hero.sprite.getBounds(), this.archer.sprite.getBounds()], realDt);
    }
    if (this.sunset && this.parallax) this.parallax.far.y += this.sunset.offset * z;
    this.gateLayers?.update(this, { x, y, z }, sx, sy);
    if (this.depth && this.hero && this.archer) {
      this.depth.update(this.realT, { z: z + depthShift.frontDepthPush * 0.08, x, y }, restCam, sx, sy);
      this.depth.occlude([this.hero.sprite.getBounds(), this.archer.sprite.getBounds()], realDt);
    }
    this.life?.update(this.realT, realDt);
    this.wind?.update(this.realT);
  }

  /** The camera snap on screen now: amount s and the point it leans toward, or null. */
  snapNow() {
    const sn = this.snap;
    if (!sn) return null;
    const t = this.realT - sn.t0;
    if (snapDone(t, sn.hold)) { this.snap = null; return null; }
    const { s, u } = snapCurve(t, sn.hold, sn.from);
    const p = sn.p0 ? { x: lerp(sn.p0.x, sn.p.x, u), y: lerp(sn.p0.y, sn.p.y, u) } : sn.p;
    return { s, p };
  }

  updateScreen(realDt) {
    if (this.accent) {
      const { kind, p, t0 } = this.accent;
      const x = this.world.position.x + p.x * this.world.scale.x;
      const y = this.world.position.y + p.y * this.world.scale.y;
      const frame = this.accentBounds ?? { x: 0, y: 0, w: W, h: H };
      if (!drawAccent(this.strikeBack, this.strikeFront, kind, x - frame.x, y - frame.y, this.realT - t0, frame.w, frame.h)) this.accent = null;
    }
    if (this.edgeFlash) {
      const { ink, t0 } = this.edgeFlash;
      if (!showOutline(this.outline, this.archer, ink, this.realT - t0)) this.edgeFlash = null;
    }
    if (this.planWash) {
      const planning = !!this.plan && !this.marksHidden && this.camera.mode === 'plan' && this.state?.phase === 'plan';
      const light = planLight(this.planMix, planning, realDt, this.reducedMotion);
      if (light !== this.planMix) {
        this.planMix = light;
        this.parallax.far.tint = backdropTint(this.sunset ? .23 * light : light);
        this.planWash.alpha = (this.sunset ? .025 : .145) * light;
      }
      if (this.lock) {
        const age = this.realT - this.lock.start;
        this.releaseRing.clear();
        if (age >= .15 || this.reducedMotion) this.lock = null;
        else drawLock(this.releaseRing, this.zonePoint(this.lock.zone), age);
      }
    }
    const flash = composeFlash(this.flashes, this.realT, this.reducedMotion);
    this.flashes = this.flashes.filter((f) => this.realT < f.t0 + f.dur);
    // Over a darkened court the same flash reads as grey fog. The trails carry the hit there.
    this.flashRect.alpha = flash.alpha * (1 - .72 * (this.actionStage?.mix ?? 0));
    this.flashRect.tint = flash.color;
    this.dim.alpha += (this.dimTarget - this.dim.alpha) * Math.min(1, realDt * 10);
    if (this.dimUntil && this.sceneT > this.dimUntil) { this.dimTarget = 0; this.dimUntil = 0; }
    const hpRatio = this.state?.player?.maxHp ? this.state.player.hp / this.state.player.maxHp : 1;
    const vig = vignetteOverlay({
      hpRatio,
      hitstop: !!this.hitstopActive,
      parryPulse: this.parryPulse,
      hurtPulse: this.hurtPulse,
      now: this.realT,
      dt: realDt,
      baseRest: this.valueMassOn ? 0.28 : (this.atmosphere?.vignetteAlpha ?? 0.7),
      prev: { base: this.vignette.alpha, hurt: this.hurtVignette.alpha },
      reducedMotion: this.reducedMotion,
    });
    this.vignette.alpha = vig.base;
    this.hurtVignette.alpha = vig.hurt;
    if (this.parryVignette) {
      this.parryVignette.alpha = vig.parry.alpha;
      this.parryVignette.tint = vig.parry.color;
    }
    if (this.parryPulse && !vig.parry.active) this.parryPulse = null;
    if (this.hurtPulse && this.realT - this.hurtPulse.t0 >= 0.26) this.hurtPulse = null;
  }

  // ---- cues --------------------------------------------------------------------------------------------

  actor(name) { return name === 'archer' ? this.archer : this.hero; }

  zonePoint(zone, pose = this.hero.pose) {
    const s = this.heroSockets(pose)[zone];
    return this.hero.world(s.x, s.y, this.actorT);
  }

  wardPoint(zone, at = this.actorT, pose = this.hero.pose) {
    const hit = this.bodyContact;
    if (hit?.point && hit.zone === zone && (pose === hit.pose || pose === hit.receive?.contact)
        && this.hero.pose === (hit.receive?.contact ?? hit.pose)) return hit.point;
    const mark = this.heroArt.contactMarks?.[pose];
    return this.hero.world(...(mark ?? this.heroArt.wards[zone].contact), at);
  }

  wardRear(zone) {
    return this.heroArt.wards[zone].rear ?? zone % 3 === 0;
  }

  archerPoint(which = 'chest') {
    const cur = this.archer.cur ?? { row: 'idle', i: 0 };
    const p = this.enemyArt.pointsAt(cur.row, cur.i)[which];
    const w = this.archer.world(p.x, p.y, this.actorT);
    return { ...w, feetY: this.archer.y };
  }

  /** 몬스터 기믹의 지금 상태를 그린다. 이번 턴의 공격이 끝날 때까지 이번 턴의 상태를 보인다. */
  updateRule(dt) {
    if (!this.rule) return;
    const { state } = this, g = state?.intent?.gimmick;
    const live = g && state.encounter && state.phase === 'plan' && !this.archer.fall; // 관문의 사수는 소품이 없다
    const veil = this.blackout?.cover.visible ? this.blackout.cover.alpha : 0; // 암전 영상 위에 소품만 떠 있지 않게 함께 거둔다
    this.rule.alpha = (this.script ? .72 : 1) * (1 - veil);
    if (!live) { this.rule.update(dt, null); return; }
    const idle = this.enemyArt.boundsAt?.(this.enemyPhase === 2 ? 'phase2Idle' : 'idle', 0) ?? [0, 0, 70, 90], k = this.archer.k;
    const e = { x: Math.round(this.archer.x), y: Math.round(this.archer.y), w: Math.min(120, (idle[2] - idle[0]) * k), h: Math.min(130, (idle[3] - idle[1]) * k) };
    const spots = g.marks.map(zone => { const p = this.zonePoint(zone); return { x: Math.round(p.x), y: Math.round(p.y) }; });
    this.rule.update(dt, { ...g, id: state.encounter.id, armor: state.intent.armor, phase: this.enemyPhase, e, spots,
      hero: { x: Math.round(this.hero.x), y: Math.round(this.hero.y), h: 96 * this.hero.k }, key: [state.turn, e.x, Math.round(this.hero.x)].join() }, this.reducedMotion);
  }

  /** 피해 숫자의 바닥. 웅크리거나 무릎을 꿇어도 서 있을 때의 머리 위라 맞는 자세를 가리지 않는다. */
  overhead() {
    const idle = this.enemyArt.boundsAt?.('idle', 0);
    const top = this.archer.y - (idle ? idle[3] - idle[1] : 100) * this.archer.k;
    const ceiling = (LABEL_TOP - 6 - this.world.position.y) / this.world.scale.y;
    return { x: this.archer.laneX + 10, y: Math.max(ceiling, top - 3) };
  }

  // 입은 피해도 붉은 섬광 속에 묻히지 않게 내 머리 위에 띄운다
  heroOverhead() {
    const head = this.heroHead();
    return { x: head.x, y: Math.min(head.y - 14, this.hero.y - 88 * this.hero.k) };
  }

  // During a close riposte the weapon crosses the enemy at its own
  // height. Only a returned projectile still aims for the chest socket.
  counterPoint(at) {
    const drawings = this.heroArt.counters?.[this.hero.pose] ??
      (this.hero.pose === 'hero-counter' ? this.heroArt.reply : null);
    if (this.distance === 'close' && drawings) {
      return this.hero.world(...drawings[2].edges[0], at);
    }
    return this.archerPoint('chest');
  }

  /** Above the enemy's head (the overhead intent), from its first idle frame so the anchor does not bob. */
  enemyHead() {
    const p = this.enemyArt.pointsAt('idle', 0).head;
    return this.archer.world(p.x, p.y - 6, this.actorT);
  }

  enemySpan() {
    const bounds = this.enemyArt.idleBounds;
    if (!bounds) return null;
    const [left, top, right] = bounds;
    return [left, right].map((x) => this.archer.world(x, top, this.actorT));
  }

  /** Above the hero's head (labels), from the drawn frame's head socket. */
  heroHead() {
    const s = this.heroSockets()[1];
    return this.hero.world(s.x, s.y - s.ry - 8, this.actorT);
  }

  anchor(at, zone) {
    if (at === 'mastery') {
      const head = this.heroHead();
      return { x: head.x - 22, y: head.y - 12 };
    }
    if (at === 'archer') return this.archerPoint('head');
    if (at === 'archerFeet') return { x: this.archer.laneX, y: this.archer.y - 18 * this.archer.k };
    if (at === 'center') return { x: (this.hero.x + this.archer.laneX) / 2, y: 120 };
    if (zone != null) return this.zonePoint(zone, this.hero.pose);
    return this.heroHead();
  }

  runCue(c, silent) {
    const t = c.t;
    const at = this.script ? t - frozenBefore(this.script, t) : t; // actor clock
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    // state cues run on skip too (silent): they decide where everyone ends up. Everything else is show.
    if (!silent && this.actionStage) this.actionStage.cue(c, this.blowPoints(c, at));
    if (!STATE_CUES.has(c.type)) { if (!silent) this.runShow(c, t, at); return; }
    switch (c.type) {
      case 'pose': {
        const target = this.actor(c.actor);
        if (target === this.hero) this.hero.flow?.arrive(c);
        const reel = c.actor === 'hero' && !silent && reelPose(this.heroArt, c);
        if (c.beat === 'keep' && target.pose?.startsWith(`hero-reel-${c.reel}-`)) return; // 이어 그린 동작이 이어지는 중
        if (reel) {
          target.setPose(reel, at, { hold: c.hold });
          if (c.fit != null) target.retime(c.fit);
          if (c.lead != null) {
            // 접촉 그림이 제때 오도록 남은 시간에 맞는 장면부터 시작하고, 뛰는 동안 적 앞으로 옮겨 간다
            target.clock.t0 = at + c.lead - this.heroArt.clip(reel).total;
            target.show(target.clock.tick(at));
          }
          if (c.reel?.startsWith('finisher') && c.lead != null) {
            target.tweens = target.tweens.filter(tw => tw.shape !== 'leap');
            target.tweens.push({ shape: 'leap', t0: at, dur: c.lead, dx: this.reelLanding(c.reach) - target.x - target.hold.dx });
          }
          return;
        }
        if (target.fall && !silent) {
          if (c.pose !== 'hero-down' && c.pose !== 'archer-down') return;
          target.fall.down = at;
        }
        const pose = c.actor === 'archer' ? this.enemyPose(c.pose) : heroPose(this, c, null);
        target.setPose(pose, at, { hold: c.hold, recoilSpan: c.recoilSpan, instant: silent || this.reducedMotion });
        return;
      }
      case 'enemyPhase':
        this.enemyPhase = c.value;
        return;
      case 'hp': case 'phase': case 'result':
        this.onCue(c);
        return;
      case 'camera':
        if (silent) { this.camera.mode = c.mode; this.camera.from = null; this.camera.cur = this.cameraTarget(c.mode); return; }
        this.setCamera(c.mode, c.dur, t);
        return;
      case 'dash': {
        const p = this.positions(c.to);
        const who = c.who ?? 'hero';
        if (silent || c.to === this.distance && who !== 'both') {
          if (!silent && c.to === this.distance) {
            // chase at close: both move but the gap holds
            this.hero.tweens.push({ t0: at, dur: c.dur + 0.2, dx: 18, shape: 'bounce' });
            this.archer.tweens.push({ t0: at, dur: c.dur + 0.2, dx: 26, dy: -10, shape: 'bounce' });
          }
          this.distance = c.to;
          if (silent) this.placeActors(c.to, true);
          return;
        }
        this.camera.from = null;
        this.move = {
          view: { ...this.camera.cur },
          t0: at, dur: c.dur, to: c.to,
          hero: who === 'hero' || who === 'both' ? [this.hero.x, p.hero] : null, heroHold: this.hero.hold.dx,
          archer: who === 'archer' || who === 'both' ? [this.archer.x, p.archer] : null, archerHold: this.archer.hold.dx,
          ay: [this.archer.y, p.ay], as: [this.archer.scale, p.as], hop: who === 'archer' ? 12 : 0,
        };
        if (who === 'hero') this.move.archer = null;
        this.distance = c.to;
        return;
      }
      case 'teleport': {
        // a flash step: the hero lands past the archer (or back home); a streak of afterimages shows the way
        const h = this.hero;
        const fromX = h.x + h.offset(at).dx;
        const home = c.to === 'home';
        const landed = !home && !!this.heroArt.reelUrl;
        if (landed) h.tweens = h.tweens.filter(tw => tw.shape !== 'leap');
        const toX = home ? POS[c.distance ?? this.distance].hero
          : landed ? this.reelLanding(c.reach) : cutLanding(this.archer.laneX + 84 * this.archer.k, (CELL - PIVOT[0]) * h.k, this.shot ? shotWidth(this.shotNow(), !!this.portraitWidth) : W);
        if (home) { h.x = toX; h.hold.dx = 0; } else h.hold.dx = toX - h.x;
        if (silent) return;
        // the way home runs behind the archer, so the streak never washes over them
        if (!this.reducedMotion && !landed) this.streak(fromX, toX, h.y, 3, home ? this.ghostBack : this.ghostLayer);
        // the camera leans after the hero past the archer, and back once they return
        this.camBias = home ? 0 : 0.25 * (toX - POS[this.distance].hero);
        if (this.camera.mode === 'action') this.setCamera('action', 0.22, t);
        return;
      }
      default:
    }
  }

  /** 이어 그린 베기는 이동 거리를 제 접촉 그림의 칼끝으로 푼다. */
  reelCut(move) {
    const impact = `hero-reel-${move}-cut`;
    return this.heroArt.reelUrl && this.heroArt.posesByName[impact] ? { impact, spin: move === 'cleave' } : null;
  }

  /** 내려찍는 칼끝이 적의 몸 가운데에 닿는 자리. 뒤로는 가지 않는다. */
  reelLanding(reach = this.heroArt.reelReach) {
    const h = this.hero;
    return Math.max(h.x, this.archerPoint('chest').x - reach * h.k);
  }

  /** Where the action stage hangs its large trails: read-only, before the cue moves anyone. */
  blowPoints(c, at) {
    if (!['contact', 'arrow', 'ordnance', 'outline', 'dash'].includes(c.type)) return {};
    return {
      ward: c.zone == null ? null : this.wardPoint(c.zone, at),
      enemy: this.archerPoint('chest'), bow: this.archerPoint('bow'),
      hero: c.type === 'dash' ? { x: this.hero.x, y: HERO_Y - 42 } : this.zonePoint(c.zone ?? 4),
    };
  }

  /** Presentation-only cues (sound, shake, flashes, effects, labels): skipped by skip(). */
  runShow(c, t, at) {
    switch (c.type) {
      case 'sfx':
        if (!this.queuedAudio?.has(c)) this.sound?.play(c.id, strikeOptions(this.heroArt.id, c));
        return;
      case 'shake':
        // a blow that shakes the frame leaves its mark on the floor under whoever took it
        if (this.seedAfterReplay == null && c.amp >= 2.4) { const who = c.dir > 0 ? this.archer : this.hero; this.life?.mark(who.laneX + (c.dir > 0 ? -6 : 6), who.y, c.amp); }
        // the floor mark keeps the blow's full weight; only the frame shake is tiered by the trial
        this.shakes.push({ t0: this.realT, amp: this.hitFeel ? tierShake(c.amp, !!c.big) : c.amp, dur: c.dur / Math.max(1, this.speed * 0.8), dir: c.dir, seed: this.seed % 100 });
        return;
      case 'accent': {
        if (this.reducedMotion || !this.hitFeel) return;
        const p = c.kind === 'precise' ? this.wardPoint(c.zone, at) : this.archerPoint('chest');
        this.accent = { kind: c.kind, p, t0: this.realT };
        return;
      }
      case 'outline': {
        if (!this.hitFeel || this.reducedMotion) return;
        const point = this.counterPoint(at);
        this.field?.cue(c, point);
        this.stone?.cue(c, point);
        this.edgeFlash = { t0: this.realT, ink: strikeInk(c.kind, this.heroArt.id) };
        if ((c.kind === 'counter' || c.kind === 'heavy') && !this.cutPass && !this.phrase) {
          this.fxBack.spawn(strikeThrough, {
            ...point, hook: this.heroArt.id === 'liv', heavy: c.kind === 'heavy',
            tight: this.distance === 'close',
          }, { elapsed: () => this.sceneT - t });
        }
        return;
      }
      case 'bloom': {
        if (!this.hitFeel) return;
        const p = c.at === 'blade' ? this.wardPoint(c.zone, at) : this.archerPoint('chest');
        const hand = c.at === 'blade' && this.distance === 'close' && !this.reducedMotion;
        this.fx.spawn(impactBloom, { x: p.x, y: p.y, tone: c.tone, dim: this.reducedMotion ? 0.4 : 1 },
          hand ? { duringStop: true, speed: 5.5 } : undefined);
        return;
      }
      case 'blackout':
        this.onCue(c);
        if (this.script) this.blackout?.start(t + c.wind - frozenBefore(this.script, t + c.wind), c.wind);
        return;
      case 'zoom':
        this.zoomPunch = { t0: c.scene ? t : this.realT, k: c.k, dur: c.dur, scene: c.scene, contact: c.contact };
        return;
      case 'snap': {
        if (!this.cameraSnap || this.reducedMotion) return;
        // a snap landing on one still on screen starts where that one is, so the view never drops back between them
        const prev = this.snapNow();
        const p = c.at === 'blade' ? this.wardPoint(c.zone, at) : this.archerPoint('chest');
        // Keep the precise catch and its immediate return in one shot.
        // A fresh attack, a reflection or a new contact breaks that link.
        const reply = this.turnClock && c.at === 'blade' && this.distance === 'close' &&
          this.script.cues.find(q => q.t > t && q.t < t + .32 &&
            ['exchangeCut', 'contact', 'arrow', 'ordnance'].includes(q.type));
        const end = reply?.type === 'exchangeCut' && reply.precise ? reply.t + reply.hold : t + c.hold;
        const hold = this.turnClock ? this.turnClock.time(end) - this.turnClock.time(t) : c.hold;
        this.snap = { t0: this.realT, hold: hold / Math.max(1, this.speed), p, from: prev?.s ?? 0, p0: prev?.p ?? null };
        return;
      }
      case 'flash':
        this.flashes.push({ t0: this.realT, color: c.color, alpha: this.reducedMotion ? c.alpha * 0.4 : c.alpha, dur: c.dur });
        return;
      case 'dim':
        this.dimTarget = c.alpha; this.dimUntil = t + c.dur;
        return;
      case 'whiteout': {
        // Leave the hurt drawing visible through the contact, even on a red shot.
        const tint = c.actor === 'archer' ? .62 : c.color === 0xff5a4a ? .48 : 1;
        this.actor(c.actor).flash = { t0: at, dur: c.dur, color: c.color, alpha: (c.alpha ?? 1) * (this.hitFeel && !this.reducedMotion ? tint : 1) };
        return;
      }
      case 'knock': {
        const target = this.actor(c.actor);
        const enemy = c.actor === 'archer' && this.state?.encounter && !this.reducedMotion;
        const boss = enemy && this.state.encounter.tier === 'boss';
        const armor = enemy && /방패|갑옷|봉인병|껍질/.test(this.state.enemy.name);
        const weight = boss ? .42 : armor ? .64 : 1;
        target.tweens.push({ t0: at, dur: c.dur, dx: c.dx * weight, dy: (c.dy ?? 0) * weight, shape: c.shape ?? 'bounce' });
        if (enemy) {
          const span = Math.min(.29, c.dur);
          target.tweens.push({ t0: at, dur: span, shape: 'lean', rot: boss ? .013 : armor ? -.038 : .064,
            dip: boss ? .025 : armor ? .073 : .012, dy: armor || boss ? 0 : -3 });
          if (armor || boss) target.tweens.push({ t0: at + span * .32, dur: span * .68, shape: 'lean',
            rot: armor ? .06 : -.03, dx: 2 });
          if (c.dx >= 8) this.floorLight(target, boss ? 1.38 : armor ? 1 : .75);
        }
        return;
      }
      case 'lean': {
        const m = this.reducedMotion ? 0.5 : 1;
        this.actor(c.actor).tweens.push({ t0: at, dur: c.dur, rot: c.rot * m, dip: (c.dip ?? 0) * m, shape: 'lean' });
        return;
      }
      case 'wardWeight': {
        const motion = this.reducedMotion ? 0.45 : 1;
        const [step, twist, knee] = exchangeStyle(this.heroArt.id).brace;
        this.hero.tweens.push({ t0: at, dur: c.dur, dx: c.dx * step * motion,
          rot: c.rot * twist * motion, dip: c.dip * knee * motion, shape: 'lean' });
        return;
      }
      case 'lunge': {
        // The authored shift of support already carries the body through contact.
        if (!this.reducedMotion && c.actor === 'hero' && this.heroArt.posesByName
          && this.hero.pose?.startsWith('hero-mastery-')) return;
        const [reach, tip, bend] = c.tight && !c.drawn ? exchangeStyle(this.heroArt.id).motion : [1, 0, 0];
        const motion = c.tight && this.reducedMotion ? 0.68 : 1;
        this.actor(c.actor).tweens.push({ t0: at, dur: c.dur + (c.tight ? 0 : 0.3),
          dx: c.dx * reach * motion, rot: tip * motion, dip: bend * motion, shape: 'lunge' });
        return;
      }
      case 'squash':
        this.actor(c.actor).squash = { t0: at, k: c.k, dur: c.dur };
        return;
      case 'cutPass':
        if (!this.reducedMotion) this.cutPass = { ...c, ...(!c.chain && this.reelCut(c.move)), start: at, target: this.archerPoint('chest') };
        return;
      case 'shades':
        this.sendShades();
        return;
      case 'afterimage':
        this.ghostCount = c.count;
        this.ghostTone = c.tone ? { hero: 0xff3350, liv: 0xffb840 }[this.heroArt.id] : null;
        this.ghostTrail = c.shade === 'run'; // 달려온 길에는 지나간 자리 그대로 남는다
        this.ghostShade = this.ghostTrail ? 0xc08a34 : c.shade ? { hero: 0x9c1730, liv: 0x1d6f66 }[this.heroArt.id] : null; // 물러난 자리에 남는 그림자
        this.ghostAcc = c.shade ? 1 : 0;
        this.ghostUntil = t + 0.42;
        return;
      case 'impactFrame':
        if (c.dur > 0) this.impactFx.spawn(MODULES.impactFrame, { x: 160, y: 90, palette: ['#070919', '#ffe8bd'], lines: 42, seed: this.seed % 997 }, { speed: 0.3 / c.dur });
        return;
      case 'cinema':
        this.hold(true);
        this.onCue(c);
        return;
      case 'cutReceiptEnd':
      case 'finisherCutIn':
        this.onCue(c);
        return;
      case 'bowFocus':
        if (!this.reducedMotion) {
          if (this.hitFeel) this.field?.cue(c, this.archerPoint('bow'));
          this.fx.spawn(bowFocus, { ...this.archerPoint('bow'), red: c.red, profile: c.profile }, {
            elapsed: () => this.actorT - at, follow: o => Object.assign(o, this.archerPoint('bow')),
          });
        }
        return;
      case 'arrow':
        this.launchArrow(c, at);
        return;
      case 'ordnance':
        this.ordnance?.launch(c, at);
        return;
      case 'ground':
        this.ordnance?.mark(c, at);
        return;
      case 'groundBurst':
        this.ordnance?.burst(c, at);
        if (this.seedAfterReplay == null && this.hero) {
          this.life?.mark(this.hero.x, this.hero.y, (this.atmosphere?.burstDecalAmp ?? 3.0));
        }
        return;
      case 'aimGuide':
      case 'fixture':
        this.ordnance?.prepare(c, at);
        return;
      case 'bladeTurn': {
        const [x, y] = this.heroArt.wards[c.zone].contact;
        const distance = ([u, v]) => (u - x) ** 2 + (v - y) ** 2;
        const origin = this.heroArt.contactMarks?.[c.from] ?? this.heroArt.bladeTips?.[c.from]
          ?.reduce((a, b) => distance(a) < distance(b) ? a : b);
        if (!origin) return;
        const end = this.intercepts?.get(c.shot)?.point ?? this.wardPoint(c.zone, at, c.to);
        const start = this.hero.world(...origin, at);
        const layer = this.heroArt.responseCells && this.wardRear(c.zone) ? this.fxBack : this.fx;
        layer.spawn(parryAfterglow, { ...end, hook: this.heroArt.id === 'liv', dx: start.x - end.x, dy: start.y - end.y });
        return;
      }
      case 'contact': {
        const incoming = this.intercepts?.get(c.shot);
        if (incoming?.item) incoming.item.until = 0;
        this.bodyContact = { zone: c.zone, kind: c.kind, at: this.realT, pose: c.contactPose,
          point: incoming?.point, receive: incoming?.pose };
        if (c.directArrow && c.contactPose) {
          const point = this.wardPoint(c.zone, at, c.contactPose);
          this.lastBladeContact = { shot: c.shot, point };
          if (c.deflect) {
            const [dx, dy] = WARD_DEFLECT[c.zone];
            const span = .18;
            this.fx.spawn(flightArrow, { ...point, colors: PAL.arrowFletch }, {
              until: span, follow: (o, age) => {
                const u = clamp(age / span);
                o.x = point.x + dx * u;
                o.y = Math.min(H - 4, point.y + dy * u + 5 * u * u);
                o.angle = Math.atan2(dy + 10 * u, dx);
              },
            });
          }
        }
        this.ordnance?.contact(c, at);
        if (c.echo && !this.reducedMotion) {
          const point = incoming?.point ?? this.ordnance?.impacts.get(c.shot) ?? this.wardPoint(c.zone, at, c.contactPose);
          const prev = this.echoContact && this.echoContact.shot === c.echo.previous ? this.echoContact.point : null;
          this.echoContact = { shot:c.shot, point };
          this.fxBack.spawn(echoStroke, { ...point, echo:c.echo,
            ...(prev && { dx:prev.x - point.x, dy:prev.y - point.y }) }, { elapsed: () => this.sceneT - t });
        }
        if (c.kind === 'hit') this.showInjury(c, at);
        if (c.kind === 'parry') this.parryPulse = { t0: this.realT, precise: !!c.precise };
        else if (c.kind === 'hit') this.hurtPulse = { t0: this.realT };
        if (this.hitFeel && !this.reducedMotion) {
          const caught = !c.ground && (c.pierceGuard || c.kind === 'guard' || c.kind === 'parry');
          const point = caught ? incoming?.point ?? this.ordnance?.impacts.get(c.shot) ?? this.wardPoint(c.zone, at) : null;
          this.field?.cue(c, c.pierceGuard ? null : point);
          this.stone?.cue(c, c.pierceGuard ? null : point);
          if (point) {
            if (c.kind === 'parry' && !c.pierceGuard) this.fxBack.spawn(catchSpray, {
              ...point, parry: true, precise: c.precise, tight: this.distance === 'close', rear: true,
            }, { elapsed: () => this.sceneT - t });
            this.fx.spawn(catchSpray, {
              ...point, parry: c.kind === 'parry' && !c.pierceGuard, precise: c.precise && !c.pierceGuard, low: c.zone >= 6,
              tight: this.distance === 'close',
            }, { elapsed: () => this.sceneT - t });
          }
        }
        this.onCue(c);
        return;
      }
      case 'wardSweep': {
        if (this.reducedMotion) return;
        const trace = (zone) => {
          const shield = c.beat && this.heroArt.data.shieldFaces?.[zone];
          if (shield) {
            // Follow Sera's shield face. Her dagger tips do not describe this block.
            const [x, y] = shield;
            const lean = (zone % 3 - 1) * 5;
            return { grip: this.hero.world(x - lean, y + 12, at), tip: this.hero.world(x + 8 + lean, y - 14, at) };
          }
          const { grip, tip } = this.hero.art.wards[zone];
          return { grip: this.hero.world(...grip, at), tip: this.hero.world(...tip, at) };
        };
        const layer = c.beat && this.wardRear(c.to) ? this.fxBack : this.fx;
        layer.spawn(wardRibbon, { from: trace(c.from), to: trace(c.to), dur: c.dur, palette: this.hero.art.data.wardPalette,
          beat: c.beat, twin: !!c.beat && this.heroArt.id === 'ines' });
        return;
      }
      case 'releaseTell': {
        if (this.reducedMotion || !c.socket) return;
        if (this.hitFeel) this.field?.cue(c, this.archer.world(...c.socket, this.actorT));
        const id = this.state?.enemy?.id ?? '';
        const target = flightTarget(this, c);
        const follow = o => {
          const start = this.archer.world(...c.socket, this.actorT);
          const end = target(this.actorT);
          const first = pathAt(start, end, .08, c.travel);
          o.x = start.x; o.y = start.y;
          // 'angle' rotates the entire PixelFX layer. Rotate just the leading ray.
          o.bearing = Math.atan2(first.y - start.y, first.x - start.x);
        };
        const tell = { bell: id.startsWith('BELL'), kiln: id.startsWith('KILN'), fire: /^(ASH|KILN)/.test(id),
          ground: !!c.ground, red: c.red, span: c.span };
        follow(tell);
        this.fx.spawn(releaseTell, tell, { follow });
        return;
      }
      case 'gather': {
        if (this.reducedMotion) return;
        if (c.strength === 3) {
          this.gatherAt = t + c.wind;
          if (c.attack && (c.kind === 'hookReap' || c.kind === 'scarfBreak')) {
            this.contactView = { at: this.gatherAt, wind: c.wind, low: c.kind === 'hookReap' && c.mode === 'crush' };
          }
          this.sound?.focus?.();
        }
        const hand = this.heroSockets()[5];
        const point = this.hero.painted(hand.x, hand.y);
        this.fxBack.spawn(gather, { ...point, ...c, fighter: this.heroArt.id }, { follow: o => {
          const grip = this.heroSockets()[5];
          Object.assign(o, this.hero.painted(grip.x, grip.y));
        } });
        if (c.attack && c.strength >= 2) {
          this.ghostCount = c.strength === 3 ? 2 : 1;
          this.ghostAcc = .03;
          this.ghostUntil = t + c.wind;
        }
        return;
      }
      case 'techniqueLight': {
        if (this.reducedMotion) return;
        const twin = c.kind === 'crossRiposte';
        const mark = twin ? this.heroArt.bladeTips?.[this.hero.pose]?.[0] : this.heroArt.doctrineContacts?.[this.hero.pose];
        const edge = mark ? this.hero.world(...mark, at) : twin ? this.archerPoint('chest') : null;
        if (!edge && c.attack) return;
        this.releaseLight(c.attack, c.kind, c.mode, edge, c.strength);
        return;
      }
      case 'cardContact': {
        if (this.reducedMotion) return;
        const point = this.wardPoint(c.zone, at, c.pose ?? this.hero.pose);
        const layer = this.wardRear(c.zone) ? this.fxBack : this.fx;
        layer.spawn(cardCatch, { ...point, move: c });
        const move = this.heroArt.liveDefense?.[c.zone];
        if (!c.parry && move?.guard && c.pose === move.contact) {
          const receive = this.intercepts?.get(c.shot)?.pose ?? move;
          const { a, b } = receive.guard;
          // Cues run before the actor has applied this frame's transforms.
          // Resolve both ends on the actual cel, including the rear hook.
          // A rear catch still reflects on the visible face of the metal.
          // Keep the wider sweep behind the actor, the narrow glint above it.
          this.fx.spawn(guardGlint, { ...point, low: c.zone >= 6, linked: c.linked, hook: c.fighter === 'liv' },
            { duringStop: true, follow: o => {
              if (this.hero.pose !== receive.contact) { o.released = true; return; }
              const pivot = this.wardPoint(c.zone, this.actorT, c.pose);
              const left = this.hero.painted(...a), right = this.hero.painted(...b);
              o.x = pivot.x; o.y = pivot.y;
              o.ax = left.x - o.x; o.ay = left.y - o.y;
              o.bx = right.x - o.x; o.by = right.y - o.y;
            } });
        }
        if (c.flow) layer.spawn(wardPulse, { ...point, move: c }, { duringStop: true });
        return;
      }
      case 'cardEdge': {
        const mark = this.heroArt.doctrineContacts?.[c.pose];
        if (!mark || this.reducedMotion) return;
        const move = {
          ironPoint: 'pitchBlackPierce', scarfBreak: 'redWedge', emberHew: 'hearthShatter', haftBrace: 'unbreakableBrace',
          shieldRush: 'ironGate', shieldHold: 'ossuarySeal', hookReap: 'thornfieldSweep', hookBind: 'axisKnot',
        }[c.kind];
        this.fx.spawn(masterySweep, { ...this.hero.world(...mark, at), move, k: this.hero.k * (c.payoff ? .93 : c.heavy ? .75 : .52) });
        return;
      }
      case 'cardRelease': {
        if (this.reducedMotion) return;
        this.releaseStep = c;
        return;
      }
      case 'wardClash': {
        if (this.reducedMotion) return;
        const p = this.wardPoint(c.zone, at);
        this.fx.spawn(wardClash, { ...p, intensity: c.intensity, precise: c.precise, parry: c.parry, linked: c.linked, rhythm: c.rhythm },
          { elapsed: () => this.sceneT - t });
        return;
      }
      case 'draftContact': {
        if (this.reducedMotion) return;
        const p = this.wardPoint(c.zone, at, c.pose);
        this.fx.spawn(draftContact, { ...p, fighter: this.heroArt.id });
        return;
      }
      case 'exchangeCut': {
        if (this.reducedMotion || c.drawn) return;
        const p = c.reflected ? this.archerPoint('chest') : this.counterPoint(at);
        this.fx.spawn(c.reflected ? reflectedEdge : exchangeEdge, { x: p.x, y: p.y, fighter: this.heroArt.id, style: exchangeStyle(this.heroArt.id),
          intensity: c.intensity, heavy: c.heavy, last: c.last, rising: c.zone >= 6,
          swing: this.heroArt.counters?.[this.hero.pose] && c.swing, precise: c.precise },
          { elapsed: () => this.sceneT - t });
        return;
      }
      case 'fx':
        if (this.heroArt.posesByName && !this.reducedMotion &&
            (c.fx === 'cutContact' || c.fx === 'chainHit' || c.fx === 'chainCrack' || c.fx === 'pierceRings' || c.fx === 'moonBeam' || MASTERY_FX_CUES.has(c.fx) || c.fx === 'forgeContact' || c.fx === 'returnEdge' ||
              (c.at === 'heroFeet' && (c.fx === 'landDust' || c.fx === 'shieldFooting')))) {
          // Do not anchor a wind-up to an attack frame that is not visible yet.
          this.steelCues.push(c);
        } else this.spawnFx(c, at);
        return;
      case 'number': {
        if (c.actor === 'archer') this.showInjury(c, at);
        const p = c.actor === 'archer' ? this.archerPoint('head') : this.zonePoint(c.zone ?? 1, this.hero.pose);
        // A head shot sends debris left through the old number anchor.
        const side = this.hitFeel && !this.reducedMotion && this.lastInjury?.hero === c.t ? 17 : -16;
        const offset = c.tone === 'finisher' ? 0 : c.actor === 'archer' ? (this.contactView ? 32 : 18) : side;
        const y = this.contactView && c.actor === 'archer' ? Math.max(108, p.y - 6) : p.y - 6;
        const place = c.tone === 'finisher' ? { x: p.x + offset, y } : c.actor === 'archer' ? this.overhead() : this.heroOverhead();
        spawnNumber(this.fx, { x: place.x + (c.offsetX ?? 0), y: place.y }, c.value, c.tone, this.seed % 997,
          { weight: c.weight, material: impactMaterial(this.state?.enemy?.id), still: this.reducedMotion });
        return;
      }
      case 'label': {
        // 베기 이름은 발밑에 둔다. 머리 위에는 치켜든 칼과 얼굴이 있다
        const p = c.cut ? { x: (this.hero.laneX + this.archer.laneX) / 2, y: this.hero.y + 24 } : this.anchor(c.at, c.zone);
        // A large boss carries its head up to the volley strip. Its words stay below it.
        if (c.at === 'archer' && this.archer.grow > 1) p.y = Math.max(p.y, (LABEL_TOP - this.world.position.y) / this.world.scale.y);
        this.onCue({ ...c, client: this.toClient(p) });
        return;
      }
      case 'haptic':
        if (!this.reducedMotion) navigator.vibrate?.(c.ms);
        return;
      default:
    }
  }

  showInjury(c, at) {
    if (!this.hitFeel || this.reducedMotion) return;
    const hit = injury(c, this.state?.enemy?.id);
    if (!hit) return;
    const player = c.type === 'contact';
    const actor = player ? this.hero : this.archer;
    const side = player ? 'hero' : 'archer';
    this.lastInjury ??= {};
    const rapid = !hit.lethal && !hit.finisher && c.t - this.lastInjury[side] < .3;
    this.lastInjury[side] = c.t;
    const { force, solid, graze, finisher } = hit;
    let point, slope;
    if (player) {
      // A broken ward takes the projectile at the blade. Any damage,
      // including the killing blow, must still originate on the body.
      if (c.ground) {
        point = { x: actor.x, y: actor.y - 7 };
        slope = 0;
      } else if (c.pierceGuard) {
        point = this.zonePoint(c.zone);
        slope = 0;
      } else {
        const arm = this.ordnance?.arms.find(a => !a.cue.back && a.cue.shot === c.shot);
        point = arm?.impact ?? flightTarget(this, c)(at);
        const near = arm ? materialPath(arm, point)(.88) : this.archerPoint('chest');
        slope = clamp((point.y - near.y) / Math.max(1, Math.abs(point.x - near.x)), -.72, .72);
      }
    } else {
      point = this.counterPoint(at);
      slope = finisher ? -.54 : this.distance === 'close' ? -.33 : -.08;
    }
    this.fx.spawn(impactDebris, {
      ...hit, ...point, slope, rapid, ground: !!c.ground,
      floor: Math.max(2, actor.y - point.y - 1), seed: this.seed % 997,
    }, { elapsed: () => this.sceneT - c.t });
    if (hit.deep && !rapid) actor.injury = { ...hit, at, zone: c.zone ?? 4, seed: this.seed % 997 };
    if (hit.lethal) {
      // The last return of a volley can arrive during the shooter's
      // recovery. Hold a hurt cel through the gap before the fall.
      if (!player && !/^(hurt|archer-(hit|sway|fold|stumble|buckle|knockback))$/.test(actor.pose)) {
        actor.setPose(this.enemyPose('archer-hit'), at);
      }
      actor.fall = { ...hit, at };
      actor.poseEnd = Math.min(actor.poseEnd, actor.clock.t0 + Math.max(0, actor.clock.clip.total - .001));
    }
    if (!graze && !rapid) {
      const distance = c.ground ? 0 : hit.dir * (solid ? 34 : 23 + force * 10);
      this.life?.spill(point.x + distance, actor.y, hit, (c.ground ? .15 : .32) / this.speed);
    }

    // Catch the body's weight a beat AFTER the first recoil. The support
    // leg compresses on actor time, so hit-stop holds the contact drawing.
    if (!graze && !finisher && !rapid) {
      const mass = !player && this.state?.encounter?.tier === 'boss' ? .45 : 1;
      const low = player && (c.ground || c.zone >= 6);
      const weight = Math.min(1, force) * mass;
      actor.tweens.push({ shape: 'lean', t0: at + .045, dur: .19, peak: .36,
        rot: (player ? c.zone < 3 ? -.053 : .069 : -.062) * weight,
        dip: (low ? .12 : .074) * weight });
    }
    if (!graze) this.sound?.play(solid ? 'fracture' : 'wound', {
      fighter: this.heroArt.id, force: rapid ? force * .42 : force, deep: hit.deep && !rapid,
    });
  }

  landFall(actor) {
    const hit = actor.fall;
    hit.landed = true;
    const x = actor.x, y = actor.y;
    const collapse = { ...hit, collapse: true };
    this.fx.spawn(impactDebris, { ...collapse, x, y: y - 3, floor: 3, slope: 0, seed: this.seed % 997 });
    this.life?.spill(x, y, collapse, 0);
    this.sound?.play('collapse', { fighter: this.heroArt.id, solid: hit.solid });
  }

  // A straight thrust's accent is authored along +X. Register it on the
  // actual forehand -> tip axis; the preceding cel can have a very
  // different height, so the travel vector is not a suitable blade axis.
  thrustAngle(tip) {
    if (!tip) return 0;
    const axis = this.heroArt?.posesByName?.[this.hero.pose]?.grip;
    const grip = this.heroSockets()[5];
    const hand = axis ? this.hero.painted(...axis) : this.hero.painted(grip.x, grip.y);
    return Math.atan2(tip.y - hand.y, tip.x - hand.x);
  }

  floorLight(actor, weight) {
    const id = this.state?.enemy?.id ?? '';
    const surface = /^TIDE/.test(id) ? 'water' : /^(ASH|KILN)/.test(id) ? 'ember' : 'stone';
    this.fxBack.spawn(groundResponse, { x: actor.view.x, y: cutFloor(actor) - 1,
      fighter: this.heroArt.id, weight, surface }, { duringStop: true });
  }

  releaseLight(attack, move, mode, edge, strength, cut) {
    if (strength === 3) this.floorLight(this.hero, 1);
    const h = this.hero;
    const floor = h.plant ?? { x: h.x, y: h.y };
    const anchor = attack ? edge : floor;
    const layer = attack ? this.fx : this.fxBack;
    if (attack && strength === 3) {
      const theta = this.thrustAngle(edge);
      this.lastStrike = { x: edge.x, y: edge.y, move, theta, fighter: this.heroArt.id };
      const slope = Math.max(-.45, Math.min(.08, theta));
      const linkedCut = this.cutPass?.linked && h.pose === this.cutPass.impact;
      if (move === 'redWedge' || move === 'thornfieldSweep' ||
        (linkedCut && (!cut || cut.move === 'heroLunge' || cut.move === 'livSweep'))) {
        const wakeLayer = this.heroArt.id === 'liv' ? this.fx : this.fxBack;
        wakeLayer.spawn(risingWake, { ...edge, fighter: this.heroArt.id, scale: h.k, lift: 0, reach: 0 },
          { duringStop: true, follow: (o) => {
            const blade = h.bladeTrace;
            if (blade?.phase !== 'recover') return;
            if (linkedCut ? !blade.pose.startsWith('hero-cut-') : !/^hero-(mastery|return)-/.test(blade.pose)) return;
            const live = blade.tips[blade.primary];
            o.lift = Math.max(o.lift, edge.y - live.y);
            o.reach = Math.max(o.reach, edge.x - live.x);
          } });
      }
      this.fx.spawn(fracture, { ...edge, fighter: this.heroArt.id, move, scale: h.k,
        height: Math.max(0, floor.y - edge.y), theta: this.thrustAngle(edge) }, { duringStop: true });
      this.fxBack.spawn(pressureWave, { ...edge, move, fighter: this.heroArt.id,
        height: floor.y - edge.y, slope }, { duringStop: true });
      // Use the exact enemy drawing under the blade as the recoil silhouette.
      const enemy = this.archer;
      const s = new Sprite(enemy.white.texture);
      s.anchor.copyFrom(enemy.sprite.anchor);
      s.position.copyFrom(enemy.view.position);
      s.scale.copyFrom(enemy.sprite.scale);
      s.rotation = enemy.sprite.rotation;
      s.skew.copyFrom(enemy.sprite.skew);
      s.tint = ({ hero: 0xff4951, liv: 0xffc65a, ines: 0xff68c5, karna: 0xff9427 })[this.heroArt.id] ?? 0xffdc9b;
      s.blendMode = 'add';
      this.ghostBack.addChild(s);
      this.ghosts.push({ s, life: .205, max: .205, peak: .42 });
    }
    layer.spawn(releaseLight, { x: anchor.x, y: anchor.y, fighter: this.heroArt.id, move, cut,
      mode, strength, attack, height: Math.max(0, floor.y - anchor.y), scale: h.k,
      theta: attack ? this.thrustAngle(edge) : 0 }, { duringStop: true });
  }

  spawnFx(c, at) {
    if (c.drawn && c.fx !== 'cutContact') return; // 자취가 그림에 있다
    const seed = this.seed % 9973;
    if (c.fx === 'brokenFlight') {
      const p = this.wardPoint(c.zone, at);
      this.fx.spawn(brokenFlight, { ...p, low:c.zone >= 6, hook:this.heroArt.id === 'liv', cut:c.cut });
      return;
    }
    if (c.fx === 'whirlRing') {
      const p = this.zonePoint(4);
      this.fx.spawn(whirlRing, { ...p, fighter: this.heroArt.id, dur: c.dur, low: c.low }, { elapsed: () => this.sceneT - c.t });
      return;
    }
    if (c.fx === 'chainCharge' || c.fx === 'chainFloor') {
      const charge = c.fx === 'chainCharge';
      const follow = o => {
        const feet = this.hero.plant ?? this.hero;
        Object.assign(o, charge ? this.zonePoint(4) : { x: feet.x, y: feet.y - 2 });
      };
      const at = {};
      follow(at);
      this.fxBack.spawn(charge ? chainCharge : chainFloor, { ...at, fighter: this.heroArt.id, dur: c.dur }, { follow, elapsed: () => this.sceneT - c.t });
      return;
    }
    if (c.fx === 'dashStreaks' || c.fx === 'skidSparks') {
      const body = () => this.hero.x + this.hero.offset(this.actorT).dx;
      if (c.fx === 'dashStreaks') this.fxBack.spawn(dashStreaks, { x: body(), y: this.hero.y - 58, dur: c.dur }, { follow: o => Object.assign(o, { x: body(), y: this.hero.y - 58 }), elapsed: () => this.sceneT - c.t });
      else this.fx.spawn(skidSparks, { x: body() + 44 * this.hero.k, y: this.hero.y - 2 });
      return;
    }
    if (c.fx === 'moonRise') {
      const at = { x: this.hero.laneX + this.hero.hold.dx - 4 * this.hero.k, y: this.hero.y - 92 * this.hero.k };
      this.fxBack.spawn(moonRise, { ...at, k: this.hero.k, dur: c.dur }, { duringStop: true });
      return;
    }
    if (c.fx === 'plungeRing' || c.fx === 'raiseMotes') {
      const x = this.hero.laneX + this.hero.hold.dx, y = this.hero.y - 1;
      // 꽂은 칼은 발 중심보다 앞에 있다
      if (c.fx === 'plungeRing') this.fxBack.spawn(plungeRing, { x: x + (this.heroArt.plungeAt ?? 22) * this.hero.k, y, fighter: this.heroArt.id }, { duringStop: true });
      else this.fx.spawn(raiseMotes, { x, y });
      return;
    }
    if (c.fx === 'moonBeam') {
      const { tips, primary } = this.hero.bladeTrace ?? {}, tip = tips?.[primary] ?? this.zonePoint(4), chest = this.archerPoint('chest');
      this.fx.spawn(moonBeam, { x: tip.x, y: tip.y, len: Math.max(24, chest.x - tip.x), drop: chest.y - tip.y }, { duringStop: true });
      return;
    }
    if (c.fx === 'pierceCharge' || c.fx === 'pierceRings') {
      const chest = this.archerPoint('chest');
      const tip = () => { const { tips, primary } = this.hero.bladeTrace ?? {}; return tips?.[primary] ?? this.zonePoint(4); };
      if (c.fx === 'pierceCharge') {
        const follow = o => Object.assign(o, tip()), start = {};
        follow(start);
        this.fx.spawn(pierceCharge, { ...start, fighter: this.heroArt.id, dur: c.dur }, { follow, elapsed: () => this.sceneT - c.t });
      } else this.fx.spawn(pierceRings, { x: clamp(tip().x, chest.x - 16, chest.x + 6), y: tip().y, fighter: this.heroArt.id }, { duringStop: true });
      return;
    }
    if (c.fx === 'chainHit' || c.fx === 'chainCrack') {
      const trace = this.hero.bladeTrace;
      const chest = this.archerPoint('chest');
      const tip = trace?.tips[trace.primary] ?? chest;
      const x = clamp(tip.x, chest.x - 14, chest.x + 14);
      const floor = this.hero.plant?.y ?? this.hero.y;
      if (c.fx === 'chainCrack') this.fxBack.spawn(chainCrack, { x, y: floor, fighter: this.heroArt.id });
      else this.fx.spawn(chainHit, { x, y: Math.min(tip.y, floor - 6), fighter: this.heroArt.id, index: c.index, last: c.last, slam: c.slam }, { duringStop: true });
      return;
    }
    if (c.fx === 'cutContact') {
      const trace = this.hero.bladeTrace;
      const tip = trace?.tips[trace.primary];
      if (tip && trace.phase === 'strike') {
        const liv = this.heroArt.id === 'liv';
        if (!c.drawn) this.releaseLight(true, liv ? 'hookReap' : 'scarfBreak', liv ? 'crush' : 'breach', tip, c.power, this.cutPass);
        if (c.power < 3) this.floorLight(this.hero, .36 + .18 * c.power);
      }
      return;
    }
    if (c.fx === 'turnArc') {
      if (this.heroArt.posesByName) return; // The rendered pose supplies both endpoints.
      const edges = this.heroArt.turnEdges;
      edges[c.index].forEach((tip, i) => {
        const old = this.hero.world(...edges[c.index - 1][i], at);
        const end = this.hero.world(...tip, at);
        this.fxBack.spawn(turnArc, { ...end, dx: old.x - end.x, dy: old.y - end.y, fighter: this.heroArt.id, edge: i });
      });
      return;
    }
    const authored = MASTERY_FX_CUES.get(c.fx);
    if (authored) {
      const track = this.hero.bladeTrace;
      const lead = c.fx.endsWith('Lead');
      const tip = track?.tips[track.primary];
      const point = c.foot ? this.heroArt.posesByName?.[c.pose]?.sole ?? c.foot : this.heroArt.doctrineContacts?.[c.pose];
      if (!point) return;
      const anchor = !c.foot && tip ? tip : this.hero.world(...point, at);
      const move = lead ? c.fx.slice(0, -4) : c.fx;
      const plant = this.hero.plant;
      if (c.flourish && !lead) this.releaseLight(c.flourish === 'strike', move, c.mode, anchor, 3);
      if (c.chain && !lead && !this.reducedMotion) {
        const source = c.flourish === 'support' ? (tip ?? anchor) : anchor;
        this.fxBack.spawn(chainWake, { ...source, fighter: this.heroArt.id, chain: c.chain, mode: c.mode,
          ground: this.hero.y - source.y, scale: this.hero.k });
      }
      if (tip && c.flourish === 'support' && !lead && !this.reducedMotion) {
        this.fx.spawn(braceLight, { ...tip, fighter: this.heroArt.id, scale: this.hero.k, mode: c.mode },
          { duringStop: true, follow: (o, age) => {
            const live = this.hero.bladeTrace;
            const contact = live?.primary === track.primary && live.hiddenEdge !== live.primary
              ? live.tips[live.primary] : null;
            if (contact && live.pose === track.pose) {
              Object.assign(o, contact);
            } else {
              // A shield can carry the last glint into its lift. On a
              // wide swing the ribbon takes over at the very first frame.
              if (!contact || Math.hypot(contact.x - o.x, contact.y - o.y) > 22 * this.hero.k) {
                o.detached = true;
                return;
              }
              Object.assign(o, contact);
              o.lifted ??= age;
            }
          } });
      }
      if (tip && plant && (strideWake.direction[move] || move === 'axisKnot')) {
        const k = this.hero.k;
        if (strideWake.direction[move]) {
          this.fxBack.spawn(strideWake, { x: plant.x, y: plant.y, move, k, lead });
        }
        // The live ribbon already tracks the wind-up. No airborne hit on a
        // step. The low accent stays behind the face and follows the edge.
        if (!lead) this.fxBack.spawn(masterySweep, { ...tip, move, k, utility: true });
        return;
      }
      // Stationary guards retain their own painted silhouettes. Avoid a
      // second impact burst over the guard and the fighter's face.
      if (tip && ['unbreakableBrace', 'ashBraceOrbit', 'ossuarySeal', 'whiteGapBulwark', 'footprintVeil'].includes(move)) {
        this.fxBack.spawn(authored, { ...tip, light: .27 }, { follow: o => {
          const live = this.hero.bladeTrace;
          if (live?.pose === track.pose) Object.assign(o, live.tips[live.primary]);
        } });
        return;
      }
      const pointFx = c.fx.startsWith('redWedge') || c.fx.startsWith('pitchBlackPierce');
      const angle = pointFx ? this.thrustAngle(tip) : 0;
      // Extend the painted impact along this technique's actual line of action.
      // Only the revolving accent passes behind the caster. The contact stays in front.
      if (masterySweep.paths[c.fx]) {
        const traced = !c.foot && track?.paths.some(path => path.edge === track.primary);
        const previous = track?.previous?.[track.primary];
        const direction = previous && tip ? Math.atan2(tip.y - previous.y, tip.x - previous.x) : 0;
        this.fx.spawn(masterySweep, { ...anchor, move: c.fx, k: this.hero.k, traced, angle, direction: direction - angle });
      }
      const layer = c.foot || c.fx.startsWith('spinningEdge') ? this.fxBack : this.fx;
      if (!c.fx.startsWith('redWedge')) {
        const follow = (o) => {
          const live = this.hero.bladeTrace;
          const visible = live?.tips[live.primary];
          if (visible) {
            o.x = visible.x; o.y = visible.y;
            if (pointFx) o.angle = this.thrustAngle(visible);
          }
        };
        layer.spawn(authored, { ...anchor, angle }, lead && !c.foot ? { follow } : {});
      }
      return;
    }
    if (c.fx === 'reapTrail') {
      if (this.heroArt.posesByName) return;
      const local = c.poses.map((pose) => this.heroArt.doctrineContacts?.[pose]);
      if (local.every(Boolean)) {
        const points = (t) => local.map((point) => this.hero.world(...point, t));
        this.fxBack.spawn(reapTrail, { pts: points(at), via: c.via, dur: c.dur },
          { until: c.dur + 0.075, follow: (o) => { o.pts = points(this.actorT); } });
      }
      return;
    }
    if (c.fx === 'sealCharge') {
      const origin = this.wardPoint(c.zone, at);
      this.fx.spawn(sealCharge, { ...origin, dur: c.dur }, { until: c.dur, follow: (o) => {
        const face = this.heroArt.doctrineContacts?.[this.hero.pose] ?? this.heroArt.data.shieldFaces?.[c.zone];
        if (face) Object.assign(o, this.hero.world(...face, this.actorT));
      } });
      return;
    }
    if (c.at === 'technique') {
      const point = this.heroArt.doctrineContacts?.[c.pose ?? this.hero.pose];
      if (!point) return;
      const trace = this.hero.bladeTrace;
      const p = trace && c.fx === 'forgeContact' ? trace.tips[trace.primary] : this.hero.world(...point, at);
      if (c.fx === 'doctrineEdge') this.fx.spawn(doctrineEdge, { x: p.x, y: p.y, kind: c.kind });
      else if (c.fx === 'returnEdge') this.fx.spawn(returnEdge, p);
      else if (c.fx === 'forgeContact') this.fx.spawn(forgeContact, { x: p.x, y: p.y, mode: c.mode });
      else spawnRecipe(this.fx, c.fx, p, { seed, direction: c.direction, anchored: c.anchored });
      return;
    }
    if (c.fx === 'redCharge') {
      const bow = this.archerPoint('bow');
      if (c.at === 'bow') {
        if (!this.reducedMotion) {
          this.fx.spawn(heavyDraw, { ...bow, tight: this.distance === 'close' }, {
            until: c.dur, elapsed: () => this.actorT - at, follow: o => Object.assign(o, this.archerPoint('bow')),
          });
        }
        return;
      }
      this.fx.spawn(MODULES.chargeUp, { x: bow.x + 6, y: bow.y + 38, palette: PAL.redCrit, sparks: ['#ffffff', '#ffd2a0', '#ff7a4a', '#d0402e'], charge: 1.2, seed, light: 1 }, { speed: 2.7 / Math.max(0.3, c.dur) / 2, until: c.dur + 0.15 });
      return;
    }
    let p;
    if (c.at === 'shield') {
      const point = this.heroArt.data.shieldFaces?.[c.zone];
      p = point ? this.hero.world(...point, at) : this.wardPoint(c.zone, at);
    } else if (c.at === 'dagger') {
      const tip = this.heroArt.bladeTips?.[this.hero.pose]?.[c.hand];
      p = tip ? this.hero.world(...tip, at) : this.archerPoint('chest');
    } else if (c.at === 'blade') p = this.wardPoint(c.zone, at);
    else if (c.zone != null) p = this.zonePoint(c.zone, this.hero.pose);
    else if (c.at === 'archer') p = c.fx === 'counterHit' || c.fx === 'counterCrit' || c.fx === 'counterSlash'
      ? this.counterPoint(at) : this.archerPoint('chest');
    else if (c.at === 'heroFeet') p = this.hero.plant?.phase === 'strike' ? this.hero.plant : { x: this.hero.x, y: this.hero.y };
    else if (c.at === 'archerFeet') p = { x: this.archer.laneX, y: this.archer.y };
    else p = this.zonePoint(4);
    if (c.at === 'blade' && this.heroArt.liveDefense && ['parry', 'parryPrecise', 'guard', 'guardHeavy'].includes(c.fx)) {
      this.fx.spawn(bladeContactSpark, { ...p, parry: c.fx.startsWith('parry'), accent: c.fx === 'parryPrecise' || c.fx === 'guardHeavy' },
        { elapsed: () => this.sceneT - c.t });
      return;
    }
    const ground = c.fx === 'dashDust' || c.fx === 'landDust' || c.fx === 'guardSkid' || c.fx === 'shieldFooting' || c.fx === 'shadowSkid' || c.fx === 'shadowOpening';
    if (c.finish && this.lastStrike?.move === c.finish && !this.reducedMotion) {
      this.fx.spawn(fallingEmbers, { ...this.lastStrike, floor: this.archer.y - this.lastStrike.y },
        { duringStop: true });
      spawnRecipe(this.fxBack, 'defeatDust', { ...p, feetY: this.archer.y }, { seed });
      return;
    }
    spawnRecipe(ground ? this.fxBack : this.fx, c.fx, p, { seed, scale: this.archer.scale * this.archer.grow, heavy: !!c.heavy, direction: c.direction,
      anchored: c.at === 'dagger' });
  }

  launchArrow(c, at) {
    const back = !!c.back;
    const aim = flightTarget(this, c);
    const caught = this.lastBladeContact?.shot === c.shot ? this.lastBladeContact.point : null;
    const from = back ? caught ?? this.wardPoint(c.zone, at, c.contactPose) : this.archerPoint('release');
    const profile = back ? 'rush' : c.profile;
    const pal = back ? (c.heavy ? PAL.arrowGold : PAL.arrowTeal) : c.red ? PAL.arrowRed : PAL.arrowFletch;
    const curve = (start, target, u) => returnPath(arrowPathAt(start, target, u, profile), u, c.echo);
    const incoming = interceptShot(this, c, from, at, curve);
    if (incoming) {
      this.received?.set(c.zone, incoming.pose);
      this.hero.flow?.revise(heroPoses(this.script, cue => heroPose(this, cue)), this.actorT);
    }
    let target = incoming?.aim ?? aim(this.actorT);
    const path = u => curve(from, target, u * (incoming?.stop ?? 1));
    const dur = c.dur;
    const layer = !incoming && c.kind !== 'hit' && this.wardRear(c.zone) ? this.fxBack : this.fx;
    const tight = this.distance === 'close';
    const style = { red: c.red, heavy: c.heavy, profile, back, tight };
    if (!back && !this.reducedMotion) {
      const lead = path(.05);
      this.fx.spawn(launchFlare, { ...style, x: from.x, y: from.y,
        angle: Math.atan2(lead.y - from.y, lead.x - from.x) }, { elapsed: () => this.actorT - at });
    }
    const item = layer.spawn(flightArrow, { ...style, x: from.x, y: from.y, colors: pal, showWake: !this.reducedMotion, hostile: !back }, {
      // Intercepted arrows retire on the actual contact cue.
      until: incoming ? dur + .1 : dur, elapsed: () => this.actorT - at,
      follow: o => {
        const u = clamp((this.actorT - at) / dur);
        if (!incoming) target = aim(this.actorT);
        const a = path(u), b = path(u + 0.02);
        o.x = a.x; o.y = a.y;
        o.angle = Math.atan2(b.y - a.y, b.x - a.x);
        if (o.showWake) {
          o.progress = u;
          o.wake = traceFlight(path, u, a, o.angle, c.red && !back);
        }
      },
    });
    if (incoming) incoming.item = item;
  }

  armContextLoss() {
    clearTimeout(this.contextLossTimer);
    this.contextLossTimer = setTimeout(() => {
      if (this.destroyed) return;
      if (typeof document !== 'undefined' && document.hidden) { this.armContextLoss(); return; }
      this.contextLossTimer = null;
      this.onCue({ type: 'contextLost' });
    }, CONTEXT_RESTORE_GRACE_MS);
  }

  destroy() {
    this.destroyed = true;
    clearTimeout(this.contextLossTimer);
    this.resolvePlay?.();
    if (this.app) {
      this.rule?.destroy(); this.fx?.destroy(); this.fxBack?.destroy(); this.screenFx?.destroy(); this.impactFx?.destroy();
      this.app.destroy(true, { children: true, texture: false });
      this.app = null;
    }
    this.actionStage?.destroy();
    this.actionStage = null;
    this.gateLayers?.destroy();
    this.gateLayers = null;
    this.wind?.destroy();
    this.wind = null;
    this.stone?.destroy();
    this.stone = null;
    this.field?.destroy();
    this.field = null;
    this.battleLight?.destroy();
    this.battleLight = null;
    this.ambient?.destroy();
    this.life?.destroy();
    this.life = null;
    this.poolMap?.destroy(true);
    this.prismMap?.destroy(true);
    this.prismMap = this.poolMap = this.pools = null;
    this.borderMap?.destroy(true);
    this.borderMap = null;
    this.valueMass?.destroy();
    this.valueMass = null;
    this.depth?.destroy();
    this.depth = null;
    this.parallax?.destroy();
    this.parallax = null;
    this.hero?.wound?.tex.destroy(true);
    this.archer?.wound?.tex.destroy(true);
    for (const texture of this.whiteAtlases ?? []) texture.destroy(true);
    for (const texture of this.fighterAtlases ?? []) texture.destroy(true);
    this.fighterAtlases = null;
    this.unloadEnemyTexture();
  }
}
