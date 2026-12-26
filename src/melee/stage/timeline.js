import { scoreEchoSteps } from './echo-steps.js';
import { cutScore } from './cut-motion.js';
import { chainBeats, chainScore, strikeLabel } from './cut-chain.js';
import { braceGuard, planPose } from './guard-motion.js';
import { actionStyle, cardMotion, entryTiming, prepareLink, releaseCards, scoreCards } from './card-flow.js';
import { holdVictory, joinCut, joinDefense, recoverBetweenShots } from './continuity.js';
import { climax } from './climax.js';
import { filmGuards } from './guard-film.js';
import { slipAway } from './guard-slip.js';
import { DOCTRINE_MOTION, doctrinePose, masteryPose } from './technique-motion.js';
import { MASTERY_FX } from './mastery-fx.js';
import { wardPose, wardRoute } from '../art/wards.js';
import { catches, defenseBeats } from './defense-flow.js';
import { scoreGrowth, scoreTechnique } from './growth-flow.js';

// Turn events → a timed show. Pure and deterministic: the stage only plays the cues, so ×1, ×2 and skip end on
// the same state (the engine already applied it). Times are scene seconds; `freeze` windows are hit-stops in
// which actors and effects hold while the camera still shakes; `slow` windows play at a fraction of speed.

export const ROW = ['high', 'high', 'high', 'mid', 'mid', 'mid', 'low', 'low', 'low'];

/** Cues that change where things end up. The stage applies these even on skip; the rest is show only. */
export const STATE_CUES = new Set(['pose', 'hp', 'phase', 'result', 'camera', 'dash', 'teleport', 'enemyPhase']);

// The draw owns the warning. Flight, impact, sound and the returning shot
// share the same shorter clock, even when extra movement is disabled.
const FLIGHT = { far: .164, mid: .136, close: .128 };

function singleFlight(shot, distance) {
  const pattern = shot.visual?.pattern;
  if (!pattern) {
    const base = FLIGHT[distance];
    return round(base * (shot.red ? .8 : 1) * (shot.profile === 'drop' ? 1.15 : 1));
  }
  // Do not move authored sync points on floor hazards, tethers, returning
  // weapons or multiple releases sharing a single animation.
  const duration = pattern.flightMs / 1000;
  if (shot.ground || pattern.ground || pattern.reattachMs || pattern.choreography) return duration;
  // Keep the already-fast 220ms gate shards and faster patterns intact.
  return round(Math.min(duration, Math.max(.22, duration * .6)));
}

// 강반격's cut lands on heavy_counter's strike frame (3): the clip plays frames 1.. at 1.4x, 71 ms a frame.
const HEAVY_STRIKE = 0.15;
const HITSTOP = { hit: 0.06, hitRed: 0.11, guard: 0.07, guardRed: 0.1, parry: 0.12, precise: 0.15, counter: 0.06, finisher: 0.2 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, w) => a + (b - a) * w;

/** How hard a hit on the hero lands, 0..1, from the damage it did: a 6-point graze is not a 30-point arrow. */
export function hitWeight(damage, red = false) {
  const w = clamp01((damage - 6) / 18);
  return red ? Math.max(w, 0.6) : w;
}

/** 무기를 짚고 버틸 만큼 센 타인가. 화면의 큰 타격과 같은 기준이다. */
const bracedHit = e => e.kind === 'hit' && ((e.red && !e.pierceGuard) || hitWeight(e.playerDamage, e.red && !e.pierceGuard) >= .5);

/** The pose the hero shows the instant an arrow lands. The stage aims the arrow at this frame's socket. */
export function contactPose(kind, zone) {
  const row = ROW[zone];
  return kind === 'hit' ? `hero-hit-${row}` : wardPose(zone);
}

/**
 * How the body gives where the arrow lands, on top of the art's per-row pose: the head snaps back, the gut
 * folds over, a leg buckles and tips the body its way. Hits on the side facing the archer shove harder than
 * glancing ones on the far side. `rot` is a lean about the feet (radians, + tips toward the archer), `dip` a knee
 * buckle (fraction of height, squashed toward the planted feet).
 */
export function zoneReact(zone, w, kind = 'hit') {
  const row = Math.floor(zone / 3), col = zone % 3; // col 0 = far side of the body, 2 = the side facing the archer
  const push = [0.8, 1, 1.15][col];
  if (kind === 'guard') {
    // the guard takes it: only a nudge of the row it covers
    return { rot: row === 0 ? -(0.01 + 0.012 * w) : 0, dip: row === 2 ? 0.016 + 0.016 * w : 0, push };
  }
  if (row === 0) return { rot: -(zone === 1 ? 0.035 + 0.05 * w : 0.02 + 0.03 * w), dip: 0, push };
  if (row === 1) return { rot: 0.015 + 0.025 * w, dip: 0.008 + 0.016 * w, push };
  return { rot: [-1, 0, 1][col] * (0.015 + 0.02 * w), dip: 0.024 + 0.032 * w, push };
}

/** How hard a counter lands on the archer, 0..1, from the damage dealt. */
export function counterWeight(damage, precise = false) {
  return clamp01((damage - 4) / 18 + (precise ? 0.15 : 0));
}

/**
 * Tempo: the 2nd and later shots of a run with the same plain result (guard, guard …) play faster and stack
 * their label (막기 ×2). Red shots, hits that hurt and parries are big beats and keep full length.
 */
function tempoFor(prev, e) {
  const plain = !e.red && (e.kind === 'guard' || (e.kind === 'hit' && hitWeight(e.playerDamage) < 0.3));
  const run = plain && prev && prev.kind === e.kind && prev.plain ? prev.run + 1 : 1;
  // Only shorten the repeated nock/draw on clean archer blocks.
  const rapid = !e.visual && e.kind === 'guard';
  const k = run >= 3 ? (rapid ? .46 : .62) : run === 2 ? (rapid ? .59 : .76) : 1;
  return { kind: e.kind, plain, run, k };
}

// Both the legacy ward and the per-zone brace can use the paired-knife
// exchanges. A tight burst has time for the crossing drawing only.
function exchangeBridge(cue, start, duration, drawn) {
  const checkpoints = duration < .145 ? [[.36, drawn[1]]] : [[.16, drawn[0]], [.40, drawn[1]], [.67, drawn[2]]];
  for (const [at, pose] of checkpoints) cue(start + duration * at, 'pose', { actor: 'hero', pose });
  return checkpoints.at(-1)[1];
}

function stageWard(cue, from, to, earliest, contact, beat, exchangeMoves) {
  if (from === to && !beat) return;
  const route = from === to ? [] : wardRoute(from, to);
  const lead = beat
    ? (beat.shape === 'point' ? 0.20 : 0.26) + 0.028 * beat.intensity
    : route.length === 2 ? 0.25 : 0.16;
  const start = Math.max(earliest, contact - lead);
  const window = Math.max(0, contact - start);
  const duration = window / (route.length || 1);
  if (beat && window > 0.025 && (!exchangeMoves?.[`${from}-${to}`] || window < 0.065)) {
    const columns = to % 3 - (from ?? 4) % 3;
    const drop = Math.floor(to / 3) - Math.floor((from ?? 4) / 3);
    cue(start, 'wardWeight', { dur: round(window), dx: columns * (1.4 + 0.7 * beat.intensity),
      rot: 0.022 * columns + 0.016 * drop, dip: (drop >= 0 ? 0.04 : 0.02) + 0.012 * beat.intensity });
  }
  if (from == null) cue(start, 'pose', { actor: 'hero', pose: `hero-guard-${ROW[to]}` });
  route.forEach((zone, index) => {
    const previous = index === 0 ? from : route[index - 1];
    const begin = start + index * duration;
    const drawn = beat && exchangeMoves?.[`${previous}-${zone}`];
    if (drawn && duration >= 0.065) {
      exchangeBridge(cue, begin, duration, drawn);
      // Land the actual ward before contact. Its original weapon socket still catches the projectile.
      cue(begin + duration * 0.91, 'pose', { actor: 'hero', pose: wardPose(zone) });
      return;
    }
    if (previous != null && duration > 0.015) cue(begin, 'wardSweep', { from: previous, to: zone, dur: round(duration), beat });
    cue(begin + duration * 0.55, 'pose', { actor: 'hero', pose: wardPose(zone) });
  });
}

// Each successful shot selects its own drawing. A miss or pierced guard keeps its hit reaction.
function liveCatch(poses, shot) {
  return catches(shot) && !shot.ground && !shot.pierceGuard ? poses?.[shot.zone] : null;
}

function prepareCatch(cue, move, earliest, contact, shot, { reducedMotion, motion, previous, exchange, distance }) {
  const parry = shot.kind === 'parry';
  const guard = !parry && motion && move.guard;
  const bridge = move.regional && exchange?.[`${previous}-${shot.zone}`];
  // The far shot crosses two thirds of its path before the hands move.
  // At close range leave a full frame of the exposed body after release.
  const catchLead = shot.visual ? .118 : distance === 'close' ? .078 : distance === 'mid' ? .062 : .056;
  const lead = guard && !motion.linked && guard.lead?.[distance] || (move.guard ? (parry ? Math.min(.098, catchLead) : catchLead) : bridge ? .22 : move.regional ? (parry ? .12 : .18) : .16);
  const start = Math.min(contact, Math.max(earliest, contact - lead));
  const span = contact - start;
  let prepare = move.prepare;
  if (!reducedMotion && span >= .046) {
    // A drawn crossing already shows both hands. A generic ward sweep
    // underneath it would mark a second, unrelated path through the torso.
    const crossing = bridge && span >= .065;
    const link = crossing ? null : prepareLink(cue, start, contact, move, motion);
    if (move.regional && motion?.from == null) {
      // Load into the incoming shot for a block. A parry draws the hand
      // back first. The stage scales the weight for the fighter's stance.
      const side = shot.zone % 3 - 1;
      cue(start, 'wardWeight', { dur: round(span), dx: parry ? -2 : 1,
        rot: side * (parry ? -.025 : .013), dip: parry ? .018 : .04 });
    }
    if (guard) {
      braceGuard(cue, start, contact, move, motion, distance);
    } else if (crossing) {
      const brace = span >= .102 ? .036 : 0;
      const crossingPose = exchangeBridge(cue, start, span - brace, bridge);
      if (brace) cue(contact - brace, 'pose', { actor: 'hero', pose: move.prepare });
      else prepare = crossingPose;
    } else if (motion?.ordered && move.handoff && span >= .098) {
      // Preserve the existing two-knife crossings above. Share the remaining
      // window with the destination brace, leaving every contact on its beat.
      const shift = move.handoff[motion.transfer];
      cue(start, 'pose', { actor: 'hero', pose: shift });
      cue(start + span * (motion.linked ? .55 : .46), 'pose', { actor: 'hero', pose: move.prepare });
    } else if (move.regional && link !== move.prepare && span >= .092) {
      // Keep the shared middle of a diagonal, then load the actual target.
      cue(start, 'pose', { actor: 'hero', pose: link });
      cue(start + span / 2, 'pose', { actor: 'hero', pose: move.prepare });
    } else {
      if (!move.regional) prepare = link;
      cue(start, 'pose', { actor: 'hero', pose: prepare });
    }
  } else if (move.regional && previous != null) prepare = wardPose(previous);
  cue(contact, 'pose', { actor: 'hero', pose: move.contact, catchShot: shot.index });
  if (parry && !reducedMotion) {
    cue(contact, 'bladeTurn', { from: prepare, to: move.contact, zone: shot.zone, ...(move.guard && { shot: shot.index }) });
  }
}

function sideDeflect(shot, distance) {
  return shot.kind === 'guard' || shot.kind === 'parry' && distance === 'close';
}

function heavyReply(cue, start) {
  cue(start, 'pose', { actor: 'hero', pose: 'hero-heavy-counter' });
  cue(start, 'lunge', { actor: 'hero', dx: 30, dur: 0.26 });
  cue(start, 'sfx', { id: 'slash' });
  cue(start, 'label', { text: '강반격!', tone: 'gold', at: 'archer' });
  const strike = start + HEAVY_STRIKE;
  cue(strike, 'fx', { fx: 'heavyCounterSlash', at: 'archer' });
  cue(strike, 'zoom', { k: 1.04, dur: 0.24 });
  return strike;
}

function exchangeClash(cue, t, shot, beat) {
  if (!beat?.intensity && !beat?.rhythm) return;
  const intensity = beat.rhythm === 'quick' ? 1 : beat.intensity;
  cue(t, 'wardClash', {
    zone: shot.zone, precise: shot.precise, parry: shot.kind === 'parry', intensity, linked: beat.linked, rhythm: beat.rhythm,
  });
  if (beat.rhythm === 'close') cue(t, 'label', { text: beat.allZones ? '9존 연속 방어' : `연속 방어 ×${beat.count}`, tone: 'teal', at: 'hero', zone: shot.zone });
}

function groupedBrace(cue, t, zone, beat, next) {
  if (!beat?.rhythm) return;
  const accent = beat.rhythm !== 'quick';
  const dur = Math.min(next - t - 0.01, accent ? 0.18 : 0.09);
  if (dur < 0.025) return;
  const col = zone % 3 - 1;
  cue(t, 'wardWeight', { dur: round(dur), dx: 0, rot: col * (accent ? 0.032 : 0.015),
    dip: accent ? 0.08 : 0.031 });
  if (accent) cue(t, 'fx', { fx: 'guardSkid', at: 'heroFeet', heavy: beat.rhythm === 'close' });
}

export function compileTurn(events, { reducedMotion = false, finisherCutIn = true, defenseFlow = true, exchangeMoves, whirl, cutChain, liveDefense, doctrineArt = false, masteryMotion, cutFighter, drawnParry = false, tech, overlap = false, bellCut = false, plunge = false, sprint = false, grandWin = false, cinema = false, drawnCuts = [], filmTechniques = [], slip = false, guardFilms, finisherFilm, spin, empower, leapThrust = false, darkFilm = null, lead = 0 } = {}) {
  // 손으로 맞춘 패링은 모두 화려하게, 안 누르고 막은 것은 담백하게 그린다. 규칙이 보는 정밀(precise)은 event에 그대로 남는다
  events = events.map(e => e.showy == null ? e : { ...e, precise: e.showy, exact: e.precise });
  const cues = [];
  const freezes = [];
  const slows = [];
  const cue = (t, type, data = {}) => cues.push({ t: round(t), type, ...data });
  const freeze = (t, d) => { if (d > 0) freezes.push({ t: round(t), d: round(d) }); return d; };
  // `big` marks the three big beats (강반격, 정밀 패링, 일섬); the stage's hit-feel trial keeps only those at full shake.
  // 강반격 and 정밀 패링 also send a `snap` cue at contact (camera snap trial; 일섬 keeps its own zoom).
  const shake = (t, amp, dur, dir = 0, big = false) => cue(t, 'shake', { amp: reducedMotion ? amp * 0.3 : amp, dur, dir, ...(big && { big }) });
  // 칼이 지나간 자취가 그림에 이미 있는 베기. 리브의 것은 금빛 조각이 튄다
  const drawnArc = move => (drawnCuts.includes(move) || plunge && move === 'cleave') && (cutChain === 'liv' ? 'gold' : move === 'heroMoon' ? 'moon' : true);
  const finisherView = { reducedMotion, cutIn: finisherCutIn && !reducedMotion, bell: bellCut && !reducedMotion, plunge, cinema: cinema && !reducedMotion, thrust: reducedMotion ? null : finisherFilm };

  const volley = events.find((e) => e.type === 'volley');
  const defensePlan = defenseFlow ? volley?.defense : null;
  const drawnExchange = reducedMotion ? null : exchangeMoves;
  const beats = defenseBeats(events, defensePlan);
  const showCards = doctrineArt && defensePlan && !reducedMotion;
  const motions = showCards ? cardMotion(events, defensePlan, beats) : new Map();
  scoreGrowth(motions, tech, beats, events);
  let approachMove;
  const distance = volley?.distance ?? 'far';
  const burst = showCards && (cutFighter === 'hero' || cutFighter === 'liv')
    ? returnVolley(events, volley, liveDefense) : null;
  const retreat = !!volley?.retreat; // a 후퇴사격 volley: every shot is loosed from a backstep
  let t = 0;
  cue(t, 'phase', { phase: 'action' });
  cue(t, 'camera', { mode: 'action', dur: 0.35 });
  const stance = showCards && defensePlan.cards.find(c => c.order === defensePlan.cards.length - 1);
  cue(t, 'pose', { actor: 'hero', pose: (stance && planPose(liveDefense?.[stance.center])) || 'hero-ready' });
  t += 0.3;
  if (volley?.special) {
    cue(t, 'label', { text: volley.special.name, tone: 'red', at: 'archer' });
    cue(t, 'sfx', { id: 'charge' });
    if (!reducedMotion) cue(t, 'fx', { fx: 'redCharge', dur: 0.35 });
    t += volley.special.tier === 'boss' ? 0.36 : 0.22;
  }

  // 돌려막기 카드 (가안): 카드를 낸 턴은 첫 화살 전에 한 바퀴를 다 돌 시간을 준다. 화살 사이 간격은 그대로다.
  const flourish = showCards && whirl && !!defensePlan.flourish;
  if (flourish) t += FLOURISH_ROOM;
  let heroBusyUntil = t;
  let tempo = null;
  let lastWard = null;
  for (const [index, e] of events.entries()) {
    if (e.type === 'shot') {
      if (burst) {
        if (e !== burst[0]) continue;
        const result = reflectBurst(cue, freeze, shake, Math.max(t, heroBusyUntil), burst,
          distance, beats, liveDefense, motions, drawnExchange);
        t = heroBusyUntil = result.end;
        lastWard = result.ward;
        continue;
      }
      const pattern = e.visual?.pattern;
      if (pattern && (pattern.releases.length > 1 || pattern.secondContactMs)) {
        if (!e.visual.first) continue;
        const group = events.filter((shot) => shot.type === 'shot' && shot.visual?.pattern.index === pattern.index);
        const resolved = volleyBeats(cue, freeze, shake, slows, Math.max(t, heroBusyUntil), group, distance, finisherView, beats, lastWard, drawnExchange, drawnParry, liveDefense, reducedMotion, motions);
        t = heroBusyUntil = resolved.end;
        lastWard = resolved.ward;
        continue;
      }
      const row = ROW[e.zone];
      tempo = tempoFor(tempo, e);
      const k = tempo.k;
      // Archer: nock, draw (red: a heavy draw with a charge), loose. Overlaps the hero's last reaction a little.
      t = Math.max(t, heroBusyUntil - 0.12);
      const tellStart = t;
      const authored = e.visual;
      if (authored) {
        const { pattern, socket } = authored;
        authoredTell(cue, t, pattern, e.red);
        if (e.ground) {
          cue(t, 'ground', { pattern, dur: pattern.tellSeconds + socket.at + pattern.flightMs / 1000 });
          if (showCards) cue(t + pattern.tellSeconds + socket.at - .17, 'releaseTell', {
            socket: socket.point, ground: true, travel: 'slide', span: .17, red: e.red,
          });
        }
        t += pattern.tellSeconds;
        cue(t, 'pose', { actor: 'archer', pose: pattern.release, hold: pattern.releaseHold });
        t += socket.at;
      } else {
      cue(t, 'pose', { actor: 'archer', pose: retreat && !e.red ? 'archer-nock-retreat' : 'archer-nock' });
      cue(t, 'sfx', { id: 'nock' });
      t += 0.14 * k;
      if (e.red) {
        cue(t, 'pose', { actor: 'archer', pose: 'archer-draw-heavy' });
        cue(t, 'fx', { fx: 'redCharge', at: 'bow', dur: 0.62 });
        cue(t, 'sfx', { id: 'charge' });
        cue(t, 'label', { text: '강공격', tone: 'red', at: 'archer' });
        cue(t + 0.3, 'flash', { color: 0xd8342c, alpha: 0.18, dur: 0.3 });
        t += 0.62;
      } else {
        // the aim height telegraphs the row before the arrow flies
        cue(t, 'pose', { actor: 'archer', pose: retreat ? 'archer-draw-retreat' : `archer-draw-${row}` });
        cue(t, 'sfx', { id: 'draw' });
        t += 0.22 * k;
      }
      }
      const release = t;
      if (!authored) cue(release, 'pose', { actor: 'archer', pose: e.red ? 'archer-loose-heavy' : retreat ? 'archer-loose-retreat' : 'archer-loose' });
      cue(release, 'sfx', { id: e.red ? 'looseHeavy' : 'loose' });
      if (e.red) shake(release, 3, 0.15, 1);
      const flight = singleFlight(e, distance);
      const hit = release + flight;
      const impactKind = e.pierceGuard ? 'guard' : e.kind;
      const move = liveCatch(liveDefense, e);
      if (!e.ground || authored?.pattern.displayShot?.floorCarrier) cue(release, authored ? 'ordnance' : 'arrow', {
        shot: e.index, zone: e.zone, profile: e.profile, red: e.red, dur: round(flight), kind: impactKind, visual: authored, ground: e.ground,
        ...(move && { contactPose: move.contact }),
      });

      const beat = beats.get(e);
      const next = events[index + 1];
      const carry = defensePlan ? !!beat?.more
        : catches(e) && !e.finisher && catches(next) && (e.kind === 'guard' || distance !== 'close');
      const holdWard = carry || beat?.followup
        || (showCards && catches(e) && !e.finisher && next?.type === 'followup');
      if (move) prepareCatch(cue, move, Math.max(tellStart, heroBusyUntil), hit, e, {
        reducedMotion, motion: motions.get(e), previous: lastWard, exchange: beat && drawnExchange, distance,
      });
      else if (catches(e) || e.pierceGuard) stageWard(cue, lastWard, e.zone, beat ? Math.max(tellStart, heroBusyUntil) : release, hit, beat, drawnExchange);
      lastWard = holdWard ? e.zone : null;
      if (e.shadow) {
        const duck = Math.max(doctrineArt ? tellStart + 0.12 : release, hit - 0.23);
        const step = Math.max(duck, hit - 0.13);
        cue(duck, 'pose', { actor: 'hero', pose: doctrineArt ? doctrinePose('shadowStep', 0) : wardPose(7) });
        cue(duck, 'lean', { actor: 'hero', rot: -0.08, dip: 0.12, dur: 0.23 });
        cue(step, 'pose', { actor: 'hero', pose: doctrineArt ? doctrinePose('shadowStep', 1) : 'hero-veil-slide' });
        if (doctrineArt) {
          cue(hit, 'pose', { actor: 'hero', pose: doctrinePose('shadowStep', 2) });
          cue(hit + 0.18, 'pose', { actor: 'hero', pose: doctrinePose('shadowStep', 3) });
        }
        cue(step, 'knock', { actor: 'hero', dx: -49, dur: 0.38 });
        if (!reducedMotion) cue(step, 'afterimage', { actor: 'hero', count: 3 });
        cue(step, 'fx', { fx: 'shadowSkid', at: 'heroFeet' });
        cue(step, 'sfx', { id: 'backstep' });
      } else if (e.kind === 'evade') {
        cue(hit - 0.16, 'pose', { actor: 'hero', pose: 'hero-step-back' });
        cue(hit - 0.16, 'knock', { actor: 'hero', dx: -35, dur: flight + 0.38 });
        if (!reducedMotion && cutChain) cue(hit - 0.16, 'afterimage', { actor: 'hero', count: 4, shade: true });
      }
      if (e.kind === 'hit') cue(hit, 'pose', { actor: 'hero', pose: contactPose(impactKind, e.zone), ...(!reducedMotion && impactKind === 'hit' && bracedHit(e) && { brace: true }) });
      cue(hit, 'contact', { shot: e.index, zone: e.zone, kind: e.kind, red: e.red, precise: e.precise, ...(e.exact != null && { exact: e.exact }), finisher: e.finisher, deflect: sideDeflect(e, distance),
        playerDamage: e.playerDamage ?? 0, pierceGuard: !!e.pierceGuard,
        ...(e.playerDamage > 0 && e.playerHp === 0 && { lethal: true }),
        ...(e.ground && { ground: true }),
        ...(move && { contactPose: move.contact }), directArrow: !authored && !e.ground });
      if (e.ground) cue(hit, 'groundBurst', { dur: 0.22 });

      let after = hit;
      if (e.kind === 'evade') {
        cue(hit, 'label', { text: e.shadow ? '잔영 회피' : '장판 회피', tone: 'teal', at: 'hero' });
        after = hit + 0.27;
        if (e.enemyDamage > 0) {
          cue(after, 'pose', { actor: 'hero', pose: 'hero-counter' });
          cue(after, 'lunge', { actor: 'hero', dx: 26, dur: 0.22 });
          cue(after + 0.09, 'fx', { fx: 'counterSlash', at: 'archer' });
          enemyStruck(cue, shake, after + 0.09, e, 'archer-hit');
          after += 0.44 + freeze(after + 0.09, round(lerp(HITSTOP.counter, 0.1, counterWeight(e.enemyDamage, e.precise))));
        }
        heroBusyUntil = after;
        cue(after, 'pose', { actor: 'hero', pose: 'hero-ready' });
      } else if (e.kind === 'hit') {
        const hardRed = e.red && !e.pierceGuard;
        const w = hitWeight(e.playerDamage, hardRed);
        const big = hardRed || w >= 0.5;
        after += freeze(hit, round(hardRed ? lerp(HITSTOP.hitRed, 0.14, w) : lerp(HITSTOP.hit, 0.11, w)));
        const react = zoneReact(e.zone, w);
        if (e.pierceGuard) pierceGuardBeat(cue, hit, e.zone);
        else cue(hit, 'fx', { fx: big ? 'heroHitBig' : 'heroHit', zone: e.zone });
        cue(hit, 'whiteout', { actor: 'hero', color: 0xff5a4a, dur: round(lerp(0.06, 0.12, w)), alpha: round(lerp(0.45, 1, w)) });
        cue(hit, 'flash', { color: 0xc0242a, alpha: round(lerp(0.08, 0.34, w)), dur: round(lerp(0.16, 0.38, w)) });
        cue(hit, 'knock', { actor: 'hero', dx: -Math.round(lerp(9, 24, w) * react.push), dur: round(lerp(0.32, 0.48, w)), shape: 'recoil' });
        cue(hit, 'lean', { actor: 'hero', rot: round(react.rot), dip: round(react.dip), dur: round(lerp(0.24, 0.36, w)) });
        if (w >= 0.5) cue(hit, 'zoom', { k: round(lerp(1.02, 1.05, w)), dur: 0.26 });
        shake(hit, round(lerp(3, 9, w)), round(lerp(0.16, 0.4, w)), -1);
        if (!e.pierceGuard) cue(hit, 'sfx', { id: big ? 'hitBig' : 'hit' });
        cue(hit, 'number', { actor: 'hero', zone: e.zone, value: e.playerDamage, tone: 'hurt', weight: hardRed ? 'strong' : 'light' });
        cue(hit, 'hp', { player: e.playerHp, enemy: e.enemyHp });
        cue(hit, 'haptic', { ms: Math.round(lerp(18, 60, w)) });
        heroBusyUntil = after + (bracedHit(e) && !reducedMotion && !events.slice(index + 1).some(x => x.type === 'shot') ? .36 : round(lerp(0.22, 0.34, w) * k));
        cue(heroBusyUntil, 'pose', { actor: 'hero', pose: 'hero-ready' });
      } else if (e.kind === 'guard') {
        // A clean block pays off too: steel glint, the boots skid back, the camera gives a little.
        const heavy = e.red;
        after += freeze(hit, heavy ? HITSTOP.guardRed : HITSTOP.guard);
        const react = zoneReact(e.zone, heavy ? 1 : 0, 'guard');
        if (!move) cue(hit, 'pose', { actor: 'hero', pose: contactPose('guard', e.zone) });
        cue(hit, 'fx', { fx: heavy ? 'guardHeavy' : 'guard', at: 'blade', zone: e.zone });
        exchangeClash(cue, hit, e, beat);
        cue(hit, 'fx', { fx: 'guardSkid', at: 'heroFeet', heavy });
        cue(hit, 'squash', { actor: 'hero', k: heavy ? 0.1 : 0.06, dur: 0.18 });
        cue(hit, 'knock', { actor: 'hero', dx: heavy ? -11 : -6, dur: heavy ? 0.32 : 0.22 });
        if (react.rot || react.dip) cue(hit, 'lean', { actor: 'hero', rot: round(react.rot), dip: round(react.dip), dur: heavy ? 0.3 : 0.22 });
        if (heavy || !beat || beat.count === 1) cue(hit, 'flash', { color: 0xcdeef4, alpha: heavy ? 0.2 : 0.1, dur: 0.12 });
        if (heavy || (tempo.run === 1 && !beat?.rhythm)) cue(hit, 'zoom', { k: heavy ? 1.04 : 1.02, dur: 0.2 });
        shake(hit, heavy ? 5 : 2.5, heavy ? 0.24 : 0.16, -1);
        cue(hit, 'sfx', { id: heavy ? 'guardHeavy' : 'guard' });
        const guard = motions.has(e) && move?.guard;
        if (!guard && beat?.rhythm !== 'close') cue(hit, 'label', { text: tempo.run > 1 ? `막기 ×${tempo.run}` : heavy ? '강공격 막기!' : '막기', tone: 'steel', at: 'hero', zone: e.zone });
        cue(hit, 'haptic', { ms: heavy ? 35 : 12 });
        heroBusyUntil = after + round((heavy ? 0.3 : 0.24) * k);
        if (move && !reducedMotion) cue(after + 0.075, 'pose', { actor: 'hero', pose: guard ? guard.press : move.recover });
        if (!holdWard) cue(heroBusyUntil, 'pose', { actor: 'hero', pose: 'hero-ready' });
      } else {
        // Parry: the sharpest beat. Freeze, white flash, gold ring, then the counter lands.
        const stop = (beat?.more && !e.red) ? (e.precise ? 0.105 : 0.075) : e.precise ? HITSTOP.precise : HITSTOP.parry;
        after += freeze(hit, stop);
        if (!move) cue(hit, 'pose', { actor: 'hero', pose: contactPose('parry', e.zone) });
        cue(hit, 'fx', { fx: e.precise && (!beat?.more || e.red) ? 'parryPrecise' : 'parry', at: 'blade', zone: e.zone });
        exchangeClash(cue, hit, e, beat);
        if (!beat || e.red || !beat.more) {
          cue(hit, 'flash', { color: 0xffffff, alpha: reducedMotion ? 0.12 : showCards ? (e.precise ? .16 : .09) : 0.42, dur: 0.12 });
          cue(hit, 'zoom', { k: 1.05, dur: 0.3 });
          if (e.precise) {
            cue(hit, 'accent', { kind: 'precise', zone: e.zone });
            cue(hit, 'snap', { at: 'blade', zone: e.zone, hold: stop });
            cue(hit + stop, 'bloom', { at: 'blade', zone: e.zone, tone: 'precise' });
          }
        }
        shake(hit, e.precise ? 5 : 3, 0.2, 1, e.precise);
        cue(hit, 'sfx', { id: e.precise ? 'parryPrecise' : 'parry' });
        if (beat?.rhythm !== 'close') cue(hit, 'label', { text: e.precise ? '정밀 패링!' : '패링!', tone: 'gold', at: 'hero', zone: e.zone });
        cue(hit, 'haptic', { ms: 18 });
        const counterStart = after;

        if (e.finisher) {
          after = finisherBeats(cue, freeze, shake, slows, counterStart, e, finisherView);
        } else if (distance === 'close' && beat) {
          after = exchangeCounter(cue, freeze, shake, counterStart, e, beat, holdWard ? e.zone : null, drawnExchange);
        } else if (distance === 'close' && e.heavy) {
          // 강반격 card: the two-handed cut. A longer wind-up, a deeper step, a cleave instead of a flick.
          const strike = heavyReply(cue, counterStart);
          const stop = freeze(strike, round(lerp(0.09, 0.14, counterWeight(e.enemyDamage, e.precise))));
          after = strike + stop;
          enemyStruck(cue, shake, strike, e, 'archer-hit', { heavy: true, big: true, hold: stop });
          after += 0.4;
        } else if (distance === 'close') {
          // Close: a real sword counter. Lunge, slash, freeze, archer reels.
          cue(counterStart, 'pose', { actor: 'hero', pose: 'hero-counter', ...counterForm(e.zone) });
          cue(counterStart, 'lunge', { actor: 'hero', dx: 26, dur: 0.22 });
          cue(counterStart, 'sfx', { id: 'slash' });
          const strike = counterStart + 0.09;
          cue(strike, 'fx', { fx: 'counterSlash', at: 'archer' });
          after = strike + freeze(strike, round(lerp(0.07, 0.12, counterWeight(e.enemyDamage, e.precise))));
          enemyStruck(cue, shake, strike, e, 'archer-hit', { react: counterReact(e.zone) });
          after += 0.36;
        } else {
          // Range: the sword bats the arrow back along its own line (강반격: harder, faster, gilded).
          // Start the existing row-specific sword follow-through after the ward's contact frame.
          if (move && !reducedMotion) cue(counterStart, 'pose', { actor: 'hero', pose: move.recover });
          else if (drawnParry) cue(counterStart, 'pose', { actor: 'hero', pose: `hero-parry-${row}` });
          const fly = authored ? (e.heavy ? .16 : .2) : (e.heavy ? .112 : .14);
          const reflected = authored && !authored.pattern.reattachMs;
          cue(counterStart, reflected ? 'ordnance' : 'arrow', {
            shot: e.index, zone: e.zone, back: true, red: e.red, heavy: e.heavy, dur: fly, kind: 'return', visual: authored, ...(move && { contactPose: move.contact }),
          });
          cue(counterStart, 'sfx', { id: 'whoosh' });
          if (e.heavy) cue(counterStart, 'label', { text: '강반격!', tone: 'gold', at: 'archer' });
          const strike = counterStart + fly;
          const stop = freeze(strike, round(lerp(e.heavy ? 0.07 : 0.05, e.heavy ? 0.11 : 0.08, counterWeight(e.enemyDamage, e.precise))));
          after = strike + stop;
          // Distance changes the return flight, not whether the shooter feels it.
          enemyStruck(cue, shake, strike, e, e.enemyDamage > 0 ? 'archer-hit' : 'archer-idle', { heavy: e.heavy, big: e.heavy, hold: stop });
          // On the action stage a returned arrow is still landing when the step in begins. Another
          // incoming shot keeps the full gap, so its telegraph is never covered.
          after += overlap && !reducedMotion && events[index + 1] && events[index + 1].type !== 'shot' ? 0.06 : 0.28;
        }
        heroBusyUntil = after;
        if (!holdWard) cue(after, 'pose', { actor: 'hero', pose: 'hero-ready' });
      }
      if (authored && !e.finisher) {
        const { pattern, socket } = authored;
        const recoverAt = Math.max(after, release + (pattern.reattachMs ?? 0) / 1000,
          release + pattern.releaseSeconds - socket.at + (after - hit > 0.3 ? 0.05 : 0));
        cue(recoverAt, 'pose', { actor: 'archer', pose: pattern.recovery });
        // Leave telegraph, release, flight, and reattachment alone. Only overlap the quiet tail.
        const surged = e.index === 0 && events[index + 1]?.type === 'gimmickSurge';
        const overlap = (surged || (beat?.more && !e.red && !defensePlan?.special)) && !pattern.reattachMs
          && !pattern.displayShot?.fixture ? Math.min(0.11, pattern.recoverSeconds * 0.35) : 0;
        after = recoverAt + pattern.recoverSeconds - overlap;
      }
      t = after;
    } else if (e.type === 'followup') {
      let start = Math.max(t, heroBusyUntil);
      const filmFrom = cues.length, filmStart = start;
      if (showCards) joinDefense(cues, start, [...motions.values()].at(-1), liveDefense);
      const variant = e.mastery && masteryMotion?.[`${e.kind}-${e.mastery.mode}`];
      // Part of the real follow-up. Schedule approach, strike and HP cues from the end of the pivot.
      if (variant?.turn) {
        const sequence = entryTiming(variant.entry, [...motions.values()].at(-1)) ?? variant.turn.map((seconds, i) => ({
          pose: 'hero-turn-' + i, seconds, arc: i,
        }));
        for (const [i, { seconds, pose, arc }] of sequence.entries()) {
          // Reduced motion stays planted for the same time, preserving all gameplay beats.
          if (!reducedMotion) {
            if (i === 0 && showCards) {
              const edge = [...motions.values()].at(-1);
              const linked = edge?.linked || events.some(item => item.step === 'release');
              cue(start, 'wardWeight', { dur: sequence[0].seconds + sequence[1].seconds,
                dx: (edge?.direction ?? 1) * (linked ? 4 : 2),
                rot: .024 * (edge?.direction ?? 1), dip: edge?.zone >= 6 ? .025 : .05 });
              cue(start, 'cardRelease', { mode: e.mastery.mode, linked });
            }
            cue(start, 'pose', { actor: 'hero', pose });
            if (arc) cue(start, 'fx', { fx: 'turnArc', index: arc });
            if (!variant.entry && i === 1 && variant.steps) {
              cue(start + seconds - variant.stride, 'pose', { actor: 'hero', pose: 'hero-plant-0' });
            }
            if (!variant.entry && i === 3) {
              for (let j = 1; j < variant.steps; j++) {
                cue(start + seconds - (variant.steps - j) * variant.stride,
                  'pose', { actor: 'hero', pose: 'hero-plant-' + j });
              }
            }
          }
          start += seconds;
        }
      }
      // 파고들며 베는 전용기는 먼저 거리를 좁히고, 닿은 자리에서 벤다
      if ((e.kind === 'scarfBreak' && e.enemyDamage > 0) || e.mastery && (e.kind === 'scarfBreak' || e.kind === 'shieldRush' || (e.kind === 'shadowStep' && e.mastery.mode === 'breach'))) {
        approachMove = events.slice(index + 1).find((event) => event.type === 'move' && ['mastery-advance', 'scarf-break', 'shield-rush'].includes(event.reason));
        const to = approachMove?.to ?? e.advanceTo;
        if (to) {
          const strike = start + (e.mastery ? variant?.strike ?? masteryMotion?.[e.kind]?.strike ?? 0.23 : DOCTRINE_MOTION[e.kind].strike);
          const step = start + 0.035;
          cue(step, 'dash', { to, dur: round(strike - step), who: 'both' });
          cue(step, 'sfx', { id: 'dash' });
        }
      }
      if (!reducedMotion && variant && e.kind === 'shieldHold' && e.mastery?.mode === 'guard') {
        const last = cues.findLast((c) => c.type === 'contact');
        if (last && (last.kind === 'parry' || last.kind === 'guard')) {
          cue(last.t, 'fx', { fx: 'sealCharge', zone: last.zone, dur: round(start + variant.strike - last.t) });
        }
      }
      const techniqueStart = cues.length;
      t = e.mastery
        ? masteryBeats(cue, freeze, shake, start, e, masteryMotion?.[e.kind], variant, reducedMotion, showCards)
        : followupBeats(cue, freeze, shake, start, e, reducedMotion, lastWard, drawnExchange, doctrineArt);
      // Append after the authored pose so ties resolve on the contact drawing.
      // Footwork and shields have a plant but may have no damage event.
      if (showCards) {
        const contact = cues.slice(techniqueStart).find(c => c.type === 'fx' &&
          (c.flourish || (!e.mastery && (c.at === 'technique' ||
            c.fx === 'crossRiposte' || c.fx === 'shieldDrive' || c.fx === 'shadowOpening'))));
        if (contact) {
          const move = [...motions.values()].at(-1);
          if (e.mastery && move) contact.chain = { style: actionStyle(move), direction: move.direction,
            transfer: move.transfer, linked: move.linked, depth: motions.size };
          scoreTechnique(cue, slows, start, contact.t, e, tech);
        }
      }
      if (!reducedMotion && (e.enemyDamage > 0 || e.kind === 'hookBind') && filmTechniques.includes(e.kind)) filmTechnique(cues, filmFrom, filmStart, t, e.kind, cutChain === 'liv' ? 'gold' : true);
      if (e.heal && !e.mastery) {
        cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp });
        cue(t, 'label', { text: `회복 +${e.heal}`, tone: 'teal', at: 'hero' });
      }
      heroBusyUntil = t;
      lastWard = null;
    } else if (e.type === 'interrupt') {
      cue(t, 'label', { text: '연계 차단!', tone: 'gold', at: 'archer' });
      cue(t, 'pose', { actor: 'archer', pose: 'archer-hit' });
      cue(t, 'sfx', { id: 'parry' });
      shake(t, 2.4, 0.17);
      t += 0.36;
    } else if (e.type === 'gimmickSurge') {
      cue(t, 'label', { text: '연계 격발', tone: 'red', at: 'archer' });
    } else if (e.type === 'cancel' && !e.special) {
      cue(t, 'label', { text: '사격 중단', tone: 'steel', at: 'archerFeet' });
      t += 0.25;
    } else if (e.type === 'concept') {
      const first = events.findIndex((event) => event.type === 'concept');
      if (index === first) {
        if (showCards) t = heroBusyUntil = releaseCards(cue, Math.max(t, heroBusyUntil), events, cues, drawnExchange);
        const text = events.filter((event) => event.type === 'concept').map((event) => event.text).join(' · ');
        cue(t, 'label', { text, tone: 'teal', at: 'hero' });
      }
    } else if (e.type === 'draftCombo') {
      const first = events.findIndex((event) => event.type === 'draftCombo');
      if (index === first) {
        const combos = events.filter((event) => event.type === 'draftCombo');
        if (!reducedMotion) {
          for (const { shot } of combos) {
            if (shot == null) continue;
            const contact = cues.find((cue) => cue.type === 'contact' && cue.shot === shot);
            if (!contact) continue;
            const launch = cues.find((cue) => cue.type === 'ordnance' && cue.shot === shot && !cue.back);
            cue(contact.t, 'draftContact', { shot, zone: contact.zone, pose: launch?.contactPose ?? wardPose(contact.zone) });
          }
        }
        const text = combos.length === 1 ? `${e.name} · ${e.text}` : combos.map((event) => event.text).join(' · ');
        cue(t, 'label', { text, tone: 'teal', at: 'hero' });
      }
    } else if (e.type === 'move' && e !== approachMove) {
      t = Math.max(t, heroBusyUntil) + 0.12;
      t = moveBeats(cue, shake, t, e, doctrineArt, sprint);
    } else if (e.type === 'enemyPhase') {
      t = Math.max(t, heroBusyUntil) + 0.08;
      cue(t, 'enemyPhase', { value: 2 });
      cue(t, 'pose', { actor: 'archer', pose: 'transition' });
      cue(t, 'label', { text: '두 번째 태세', tone: 'gold', at: 'archer' });
      cue(t, 'sfx', { id: 'charge' });
      t += e.duration;
    } else if (e.type === 'end') {
      t = Math.max(t, heroBusyUntil) + 0.1;
      const drawn = cutChain && !reducedMotion; // 이어 그린 그림이 있는 인물 (art/reel-hurt.js END)
      if (e.result === 'won') {
        // 잔심: 내려찍은 낮은 자세로 멈춰 있다가, 적이 쓰러지는 동안 일어선다
        const last = drawn ? cues.findLast(c => c.type === 'pose' && c.actor === 'hero') : null;
        if (last?.pose === 'hero-finisher-after') cues.splice(cues.indexOf(last), 1);
        const low = last?.pose === 'hero-finisher-after' || (last?.pose === 'hero-finisher-cut' && last.reel === 'chainSlam');
        const lethalArt = showCards && cues.findLast(c => c.flourish && c.lethal);
        slows.push(lethalArt ? { t: round(t), d: .19, k: .51 } : { t: round(t), d: .18, k: .64 });
        cue(t, 'pose', { actor: 'archer', pose: 'archer-down' });
        cue(t, 'fx', { fx: 'defeat', at: 'archer', ...(lethalArt && { finish: lethalArt.fx }) });
        cue(t, 'sfx', { id: 'victory' });
        // Start settling while the defeated enemy is falling. The opening
        // of the victory clip is the recovery, without a neutral reset.
        cue(t + (drawn ? .3 : lethalArt ? .12 : .5), 'pose', { actor: 'hero', pose: 'hero-victory', ...(low && { low }), ...(grandWin && drawn && { grand: true }) });
        if (grandWin && drawn) {
          cue(t + 1.2, 'fx', { fx: 'raiseMotes' });
          cue(t + 1.2, 'sfx', { id: 'charge' });
        }
      } else {
        slows.push({ t: round(t), d: .18, k: .64 });
        // 맞은 자세에서 싸움 자세로 돌아갔다 쓰러지지 않게, 그 자리에서 바로 휘청인다
        const last = drawn ? cues.findLast(c => c.type === 'pose' && c.actor === 'hero') : null;
        const back = last?.pose === 'hero-ready' ? last : null;
        if (back) cues.splice(cues.indexOf(back), 1);
        cue(back?.t ?? t, 'pose', { actor: 'hero', pose: 'hero-down' });
        cue(t, 'sfx', { id: 'defeat' });
      }
      // 보스를 이기면 칼을 다 들어 올릴 때까지 결과를 미룬다
      const wait = grandWin && drawn && e.result === 'won' ? 2.4 : .9;
      cue(t + wait, 'result', { result: e.result });
      t += wait + .2;
    } else if (e.type === 'pay') {
      // 체력 지불 (가안): the price is shown before the first contact, so the volley reads against the lower bar.
      cue(t, 'label', { text: `체력 −${e.amount}`, tone: 'red', at: 'hero' });
      cue(t, 'number', { actor: 'hero', zone: 4, value: e.amount, tone: 'hurt' });
      cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp });
      t += 0.32;
    } else if (e.type === 'strike') {
      t = Math.max(t, heroBusyUntil) + 0.06;
      const chain = cutChain && !reducedMotion ? chainScore(cutChain, e, { parried: events.some(x => x.type === 'shot' && x.kind === 'parry'), spin }) : null;
      const cut = cutScore(cutFighter, e, reducedMotion);
      if (chain) {
        t = heroBusyUntil = chainBeats(cue, freeze, shake, t, e, chain, { defenseFlow, drawnArc,
          trained: defensePlan?.modifiers?.some(m => m.trained && e.kinds?.includes(m.kind)),
          struck: at => enemyStruck(cue, shake, at, e, 'archer-hit', { slam: chain.steps.at(-1).slam, react: chain.steps.at(-1).react, heavy: true, brace: true, weaponContact: true, pierce: chain.steps.at(-1).pierce, drawnArc: drawnArc(chain.steps.at(-1).move) }),
        });
      } else if (cut) {
        cue(t, 'label', { text: strikeLabel(e), tone: 'gold',
          at: defenseFlow ? 'mastery' : 'hero', ...(defenseFlow && { cut: true }) });
        const strike = t + cut.hit;
        if (!reducedMotion) {
          const trained = defensePlan?.modifiers?.some(m => m.trained && e.kinds?.includes(m.kind));
          cue(t, 'cutPass', { ...cut.travel, trained: !!trained, wounds: e.wounds ?? 0 });
          if (e.heavy) {
            cue(t, 'sfx', { id: 'charge' });
            cue(t + cut.travel.wind, 'fx', { fx: 'dashDust', at: 'heroFeet' });
          }
          cue(t + cut.travel.wind, 'afterimage', { actor: 'hero', count: cut.power === 3 ? 3 : 2, ...(cutChain === 'liv' && { tone: true }) }); // 리브의 잔상은 금빛
        }
        for (const { at, ...frame } of cut.poses) cue(t + at, 'pose', { actor: 'hero', ...frame });
        cue(strike - .091, 'sfx', { id: 'slash' });
        if (e.enemyDamage > 0) {
          freeze(strike, cut.hold);
          if (e.heavy && !reducedMotion) {
            cue(strike, 'fx', { fx: 'landDust', at: 'archerFeet' });
            cue(strike, 'impactFrame', { dur: .06 });
          }
          const pierce = !reducedMotion && cutChain === 'hero' && cut.travel.move === 'woundCut'; // 찌르기에는 베기 궤적을 그리지 않는다
          if (!reducedMotion && !pierce) cue(strike, 'fx', { fx: 'cutContact', power: cut.power, ...(drawnArc(cut.travel.move) && { drawn: true }) });
          if (!reducedMotion && cut.travel.move === 'heroOath' && drawnArc('heroOath')) cue(strike, 'fx', { fx: 'plungeRing' }); // 땅에 꽂은 칼
          if (!reducedMotion && cut.travel.move === 'heroMoon') cue(strike, 'fx', { fx: 'moonBeam' });
          if (pierce) {
            cue(t, 'fx', { fx: 'pierceCharge', dur: cut.hit });
            cue(strike, 'fx', { fx: 'pierceRings' });
          }
          enemyStruck(cue, shake, strike, e, 'archer-hit', {
            heavy: cut.power === 3, brace: !reducedMotion, weaponContact: !reducedMotion, pierce: !reducedMotion && cutChain === 'hero' && cut.travel.move === 'woundCut',
            drawnArc: !reducedMotion && drawnArc(cut.travel.move),
          });
        } else cue(strike, 'hp', { player: e.playerHp, enemy: e.enemyHp });
        if (defenseFlow) cue(t + cut.end, 'cutReceiptEnd');
        cue(t + cut.end, 'pose', { actor: 'hero', pose: 'hero-ready' });
        t = heroBusyUntil = t + cut.end + .04;
      } else {
        t = heroBusyUntil = strikeBeats(cue, freeze, shake, t, e, reducedMotion);
      }
    } else if (e.type === 'shade') {
      t = heroBusyUntil = shadeBeats(cue, shake, Math.max(t, heroBusyUntil) + .04, e, reducedMotion);
    } else if (e.type === 'exhaust') {
      cue(Math.max(t, heroBusyUntil), 'label', { text: `소모 ${e.kinds.length}장`, tone: 'red', at: 'hero' });
    } else if (e.type === 'bind') {
      const text = e.move ? '발이 묶였다' : e.energy ? '기력을 빼앗겼다' : '손패가 봉인됐다';
      cue(Math.max(t, heroBusyUntil), 'label', { text, tone: 'red', at: 'hero' });
      cue(Math.max(t, heroBusyUntil), 'sfx', { id: 'place' });
    } else if (e.type === 'mend') {
      t = Math.max(t, heroBusyUntil) + .08;
      cue(t, 'label', { text: `아문다 +${e.amount}`, tone: 'teal', at: 'archer' });
      cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp });
      t += .2;
    } else if (e.type === 'fatigue') {
      // 지침: the deck ran out and was reshuffled; the hero pays for it before the next plan
      // The HUD keeps the HP cost into the new hand. A deck reset should
      // not sound or move the camera like a fourth, unblocked projectile.
      t = Math.max(t, heroBusyUntil) + .075;
      cue(t, 'number', { actor: 'hero', zone: 4, value: e.damage, tone: 'hurt' });
      cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp, fatigue: e.damage });
      cue(t, 'sfx', { id: 'place' });
      t += .095;
    } else if (e.type === 'turn') {
      // Mastery recovery uses this interval for the return to guard.
      const settle = events.some(action => action.mastery) ? .15 : .06;
      if (showCards && whirl) t = Math.max(t, whirlOut(cues, whirl, events, heroBusyUntil, flourish));
      t = Math.max(t, heroBusyUntil) + settle;
      cue(t, 'camera', { mode: 'plan', dur: 0.45 });
      cue(t, 'pose', { actor: 'hero', pose: 'hero-idle-a' });
      cue(t, 'pose', { actor: 'archer', pose: 'archer-idle' });
      cue(t + 0.2, 'phase', { phase: 'plan' });
      t += 0.45;
    }
  }
  if (!reducedMotion && cutChain === 'liv') for (const c of cues) if (c.type === 'outline') c.gold = true; // 리브의 키 컬러
  if (!reducedMotion && filmTechniques.includes('heavy')) for (const c of cues) if (c.pose === 'hero-heavy-counter') {
    c.film = true;
    for (const x of cues) if (x.t >= c.t && x.t < c.t + .2 && (x.fx === 'heavyCounterSlash' || x.type === 'exchangeCut')) x.drawn = true;
    else if (x.type === 'outline' && x.t >= c.t && x.t < c.t + .2) x.drawnArc = cutChain === 'liv' ? 'gold' : true;
  }
  if (showCards) scoreCards(cues, motions, cue, events.find(e => e.type === 'followup')?.kind, liveDefense);
  if (doctrineArt) holdVictory(cues);
  if (showCards) {
    recoverBetweenShots(cues, cue, liveDefense);
    joinCut(cues, cue, freezes, cutFighter);
    for (const motion of Object.values(masteryMotion ?? {})) {
      if (motion.settle) settleMastery(cues, motion);
    }
    const plant = cues.findLast(c => c.flourish);
    if (plant) {
      const next = cues.find(c => c.type === 'dash' && c.t > plant.t && c.who !== 'archer');
      const i = cues.findIndex(c => c.pose === 'hero-ready' && c.t > plant.t && next && next.t - c.t > 0 && next.t - c.t < .25);
      if (i >= 0) cues.splice(i, 1);
    }
  }
  if (showCards) {
    const contacts = cues.filter(c => c.type === 'contact');
    for (const c of cues.slice()) {
      if (c.type === 'ordnance' && !c.back && !c.visual?.returning && !c.ground && !c.visual?.pattern.ground) {
        const span = .17;
        cue(c.t - span, 'releaseTell', { span, zone: c.zone, kind: c.kind, contactPose: c.contactPose,
          socket: c.visual.socket?.point, travel: c.visual.pattern.travel, red: c.red });
      }
      if (c.type === 'sfx' && ['guard', 'guardHeavy', 'parry', 'parryPrecise'].includes(c.id)) {
        const contact = contacts.find(b => b.t === c.t);
        const move = contact && [...motions.values()].find(m => m.shot === contact.shot);
        if (move?.flow) c.beat = { order: move.flow.order, last: move.flow.last, linked: move.linked };
      }
    }
  }
  // Lower the preview stance before the release. Never take time from
  // another catch, an overlapping volley or a committed counter.
  if (!reducedMotion) {
    const incoming = cues.filter(c => (c.type === 'arrow' || c.type === 'ordnance') && !c.back);
    const contacts = cues.filter(c => c.type === 'contact');
    for (const shot of incoming) {
      if (shot.type === 'arrow') cue(shot.t - .104, 'bowFocus', { profile: shot.profile, red: shot.red });
      const move = liveDefense?.[shot.zone];
      if (!move?.guard || shot.contactPose !== move.contact || shot.ground || shot.visual?.returning) continue;
      // A quick block recovers in time for the next draw. A parry or hit
      // still owns its full follow-through, including during a return volley.
      const recovery = shot.type === 'arrow' && shot.kind === 'guard' ? .24 : .29;
      if (contacts.some(c => c.shot < shot.shot && c.t > shot.t - recovery)) continue;
      const open = Math.max(.001, shot.t - .092);
      const entry = distance === 'close' && shot.kind === 'guard' && move.guard.close;
      const exposed = entry?.open ?? move.guard.open;
      const clearance = shot.type === 'arrow' ? .016 : .04;
      const gap = cues.filter(c => c.t >= open && c.t <= shot.t + clearance &&
        (c.type === 'pose' && c.actor === 'hero' || c.type === 'dash' && c.who !== 'archer'));
      if (!gap.length) cue(open, 'pose', { actor: 'hero', pose: exposed });
      else if (gap.length === 1 && gap[0].betweenShots && gap[0].t < shot.t) {
        // A low lob can launch during recovery. Open on the recovery
        // beat itself instead of inserting another pose a tick later.
        gap[0].pose = exposed;
      }
    }
  }
  if (showCards && whirl) whirlIn(cues, cue, whirl, flourish);
  if (showCards) scoreEchoSteps(cues, cue, motions, tech, beats, events);
  if (!reducedMotion && volley?.shots >= 5 && ['hero','liv'].includes(cutFighter)) {
    const contacts = cues.filter(c => c.type === 'contact');
    const final = contacts.at(-1);
    const cut = volley.shots - contacts.length;
    const earned = contacts.length >= 5 && contacts.slice(-5).every(c => !c.pierceGuard && !c.playerDamage && (c.kind === 'parry' || c.kind === 'guard'));
    if (final && (earned || (cut && final.kind === 'parry'))) {
      cue(final.t, 'fx', { fx:'brokenFlight', at:'blade', zone:final.zone, cut });
    }
  }
  if (leapThrust && !reducedMotion && defenseFlow && distance === 'close' && !events.some(e => e.type === 'followup')) {
    t += climax({ cues, freezes, slows }, { shots: events.filter(e => e.type === 'shot').length, tone: cutChain === 'liv' ? 'gold' : true, dark: darkFilm });
  }
  if (lead) { // 타이밍 패링: 첫 화살이 오기 전에 자세를 읽을 틈을 준다
    for (const c of cues) c.t = round(c.t + lead);
    for (const f of [...freezes, ...slows]) f.t = round(f.t + lead);
    t += lead;
    for (const type of ['phase', 'camera']) { const first = cues.find(c => c.type === type); if (first) first.t = 0; }
    slows.push({ t: 0, d: lead, k: 1 });
    // 막은 줄 모르고 지나간다는 반응(2026-12-26)에 막는 자세를 0.5초쯤 붙들어 둔다
    for (const c of cues) if (c.type === 'contact' && c.kind === 'guard') slows.push({ t: c.t, d: .3, k: .6 });
  }
  // 준비 카드를 낸 턴의 시작: 빛기둥 속에서 무기를 든다 (작가 확정 2026-12-25). 나머지는 통째로 그만큼 뒤로 간다
  if (empower && !reducedMotion) {
    const { span, quick, pose = 'hero-empower' } = empower; // 처음 한 번은 전부, 다음부터 짧게
    for (const c of cues) c.t = round(c.t + span);
    for (const f of [...freezes, ...slows]) f.t = round(f.t + span);
    t += span;
    for (const type of ['phase', 'camera']) { const first = cues.find(c => c.type === type); if (first) first.t = 0; } // 전투 화면으로 먼저 넘어간다
    cue(0, 'pose', { actor: 'hero', pose: quick ? pose + '-quick' : pose });
    cue(0, 'dim', { alpha: .22, dur: span });
    cue(0, 'sfx', { id: 'charge' });
    cue(round(span * .4), 'sfx', { id: 'finisherCharge' });
    cue(round(span * .4), 'zoom', { k: 1.05, dur: .3 });
    slows.push({ t: 0, d: span, k: 1 });
  }
  const duration = round(Math.max(t, ...cues.map((c) => c.t)) + 0.05);
  if (guardFilms && !reducedMotion && defenseFlow) filmGuards(cues, guardFilms);
  if (slip && !reducedMotion) slipAway(cues); // 길이를 정한 뒤에 넣는다. 턴은 늘어나지 않는다
  cues.sort((a, b) => a.t - b.t);
  releaseRecoil(cues);
  return { duration, cues, freezes, slows };
}

const heroMove = c => (c.type === 'pose' && c.actor === 'hero') || c.type === 'contact' ||
  (['dash', 'knock', 'lunge', 'slash'].includes(c.type) && c.who !== 'archer' && c.actor !== 'archer');

const FLOURISH_ROOM = .3;
/** 화려한 막기: 턴마다 한 번, 화살이 떠나기 전 비어 있는 시간에 한 바퀴 돈다. 막는 시각은 옮기지 않는다.
 *  돌려막기 카드를 낸 턴(every)은 시간이 되는 화살마다 돌고, 무기가 그리는 원도 함께 그린다. */
function whirlIn(cues, cue, whirl, every = false) {
  if (every && whirl.film) whirl = whirl.film;
  const caught = cues.filter(c => c.type === 'contact' && !c.ground && ['guard', 'parry'].includes(c.kind) && !c.pierceGuard);
  for (const hit of caught.reverse()) {
    const shot = cues.find(c => (c.type === 'arrow' || c.type === 'ordnance') && !c.back && c.shot === hit.shot);
    if (!shot || shot.visual?.returning) continue;
    // 쏘는 순간에는 준비 자세로 돌아와 있어야 노리는 부위가 보인다
    const open = cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > shot.t - .1 && c.t <= shot.t).at(-1)?.t;
    if (open == null) continue;
    const before = cues.filter(c => heroMove(c) && c.t < open).sort((a, b) => a.t - b.t).at(-1);
    if (before?.type !== 'pose' || cues.some(c => c.type === 'contact' && c.t > before.t && c.t < open)) continue;
    // 앞의 막기 그림이 남아 있으면 그 동작이 끝난 뒤에 돈다. 대기 자세와 턴 첫 자세는 바로 이어 돈다
    if (before.t > 0 && before.pose !== 'hero-ready') continue;
    const turn = whirl.in[hit.zone % whirl.in.length];
    const room = open - before.t;
    const quick = room < turn.span;
    if (room < turn.quickSpan) continue;
    cue(open - (quick ? turn.quickSpan : turn.span), 'pose', { actor: 'hero', pose: quick ? turn.quick : turn.pose, whirl: true });
    cue(open - turn.quickSpan, 'sfx', { id: 'whoosh' });
    if (!every) return;
    if (whirl.drawn) continue; // 원이 그림에 있다
    cue(open - (quick ? turn.quickSpan : turn.span), 'fx', { fx: 'whirlRing', dur: quick ? turn.quickSpan : turn.span, low: hit.zone >= 6 });
  }
}

/** 마지막 화살을 막고 턴이 끝나면 한 바퀴 돌려 무기를 거둔다. 돌려준 값이 다음 계획이 시작될 시각이다. */
function whirlOut(cues, whirl, events, end, always = false) {
  if (always && whirl.film) whirl = whirl.film;
  const last = events.findLast(e => e.type === 'shot');
  if (!(last?.kind === 'guard' || (always && last?.kind === 'parry')) || last.pierceGuard || last.ground) return end;
  const hit = cues.findLast(c => c.type === 'contact')?.t;
  const after = cues.filter(c => heroMove(c) && c.t > hit).sort((a, b) => a.t - b.t);
  // 돌진·베기·피격이 뒤따랐으면 그 동작이 턴의 마무리다
  // 카드를 낸 턴은 패링 반격(lunge)을 끝내고 제자리로 돌아온 다음에도 거둔다
  const ready = after.at(-1);
  if (after.some(c => c.type !== 'pose' && !(always && c.type === 'lunge' && c.t + (c.dur ?? 0) <= ready.t + .001))) return end;
  if (ready?.pose !== 'hero-ready') return end;
  const turn = whirl.out[last.zone % whirl.out.length];
  ready.pose = turn.pose;
  cues.push({ t: ready.t, type: 'sfx', id: 'whoosh' });
  if (always && !whirl.drawn) cues.push({ t: ready.t, type: 'fx', fx: 'whirlRing', dur: turn.span, low: last.zone >= 6 });
  return Math.max(end, round(ready.t + turn.span));
}

// Use the quiet interval before victory or the next planning turn. Never
// replace a dash, hit, guard or a ready that is preparing another action.
export function settleMastery(cues, motion) {
  const lastPose = masteryPose(motion.poseKind, motion.beats.at(-1)[0]);
  const last = cues.findLast(c => c.pose === lastPose);
  if (!last) return;
  const next = cues.filter(c => c.t > last.t && ((c.type === 'pose' && c.actor === 'hero') ||
    (c.type === 'dash' && c.who !== 'archer'))).sort((a, b) => a.t - b.t);
  const ready = next[0]?.pose === 'hero-ready' ? next.shift() : null;
  const end = next[0];
  if (!['hero-victory', 'hero-idle-a'].includes(end?.pose)) return;
  const span = end.t - last.t;
  // A nonlethal low sweep has 290 ms, six intervals of just over
  // 48 ms. visiblePoseStep keeps these legible at double speed.
  if (span < .048 * (motion.settle.length + 1)) return;
  // The contact stop already holds the painted frame. Spend the excess
  // hold on the rising arc. The next card, HP and sound stay on their cues.
  const hit = cues.findLast(c => c.t < last.t && c.type === 'fx' && c.flourish === 'strike' &&
    c.pose === motion.contactPose);
  const rise = hit && cues.find(c => c.type === 'pose' && c.pose === masteryPose(motion.poseKind, 4) &&
    c.t < last.t && c.t > hit.t);
  if (rise) {
    const lift = motion.poseKind === 'hookReap-crush' ? .102 : .112;
    rise.t = round(hit.t + lift);
    last.t = round(hit.t + lift + .067);
  }
  if (ready) cues.splice(cues.indexOf(ready), 1);
  const step = Math.min(.079, (end.t - last.t) / (motion.settle.length + 1));
  motion.settle.forEach((pose, i) => {
    cues.push({ t: round(last.t + step * (i + 1)), type: 'pose', actor: 'hero', pose });
  });
}

function authoredTell(cue, t, pattern, piercing) {
  cue(t, 'pose', { actor: 'archer', pose: pattern.tell });
  cue(t, 'sfx', { id: piercing ? 'charge' : 'draw' });
  if (piercing) cue(t, 'label', { text: '가드 관통', tone: 'red', at: 'archer' });
  if (pattern.displayShot?.guide === 'reflection') {
    cue(t + Math.max(0, pattern.tellSeconds - 0.24), 'aimGuide', { pattern, dur: Math.min(0.24, pattern.tellSeconds) });
  }
  if (pattern.displayShot?.fixture === 'igniter') {
    cue(t, 'fixture', { pattern, dur: pattern.tellSeconds + pattern.recoverSeconds });
  }
}

function pierceGuardBeat(cue, t, zone) {
  cue(t, 'fx', { fx: 'guardHeavy', at: 'blade', zone });
  cue(t, 'sfx', { id: 'guardHeavy' });
  cue(t, 'label', { text: '관통 피해 완화', tone: 'steel', at: 'hero', zone });
}

// Gate archer only. Leave authored enemy sockets, a broken chain, and melee
// counters on their own clocks. Don't fire a shot that the engine cancelled.
function returnVolley(events, volley, liveDefense) {
  if (!volley || volley.retreat || volley.special || !['mid', 'far'].includes(volley.distance)) return null;
  const shots = events.filter(e => e.type === 'shot');
  if (shots.length < 2 || shots.length > 3) return null;
  const first = events.indexOf(shots[0]);
  return shots.every((s, i) => events[first + i] === s && s.kind === 'parry' && s.enemyDamage > 0 &&
    !s.heavy && !s.finisher && !s.visual && liveCatch(liveDefense, s)) ? shots : null;
}

// Telegraph the dangerous shot before the burst. All arrows must leave the
// bow before the first one comes back. Keep both flight clocks running until
// the last return lands, then hold the actors for a single punctuation.
function reflectBurst(cue, freeze, shake, start, shots, distance, beats, liveDefense, motions, exchange) {
  const red = shots.some(s => s.red);
  const flight = FLIGHT[distance];
  const release = start + (red ? .76 : .36);
  cue(start, 'pose', { actor: 'archer', pose: 'archer-nock' });
  cue(start, 'sfx', { id: 'nock' });
  cue(start + .14, 'sfx', { id: red ? 'charge' : 'draw' });
  if (red) {
    cue(start + .14, 'fx', { fx: 'redCharge', at: 'bow', dur: .62 });
    cue(start + .14, 'label', { text: '강공격', tone: 'red', at: 'archer' });
  }
  let end;
  shots.forEach((s, i) => {
    const last = i === shots.length - 1;
    // All three launches precede the first return, even at mid range (.384s).
    const launch = release + [0, .174, .364][i];
    const hit = launch + flight;
    const move = liveDefense[s.zone];
    const beat = beats.get(s);
    const aim = s.red ? 'archer-draw-heavy' : 'archer-draw-' + ROW[s.zone];
    cue(i ? launch - .139 : start + .14, 'pose', { actor: 'archer', pose: !i && red ? 'archer-draw-heavy' : aim });
    cue(launch, 'pose', { actor: 'archer', pose: s.red ? 'archer-loose-heavy' : 'archer-loose' });
    cue(launch, 'sfx', { id: s.red ? 'looseHeavy' : 'loose' });
    const arrow = { shot: s.index, zone: s.zone, red: s.red, contactPose: move.contact };
    cue(launch, 'arrow', { ...arrow, profile: s.profile, kind: 'parry', dur: flight });
    prepareCatch(cue, move, i ? hit - .121 : launch, hit, s, {
      motion: motions.get(s), previous: shots[i - 1]?.zone, exchange, distance,
    });
    cue(hit, 'contact', { ...arrow, directArrow: true, kind: 'parry', precise: s.precise,
      deflect: false, playerDamage: 0, pierceGuard: false, finisher: false });
    cue(hit, 'fx', { at: 'blade', zone: s.zone, fx: s.precise ? 'parryPrecise' : 'parry' });
    cue(hit, 'sfx', { id: s.precise ? 'parryPrecise' : 'parry' });
    cue(hit, 'haptic', { ms: last ? 18 : 9 });
    exchangeClash(cue, hit, s, beat);
    if (s.precise && (last || s.red)) {
      cue(hit, 'accent', { kind: 'precise', zone: s.zone });
      cue(hit, 'bloom', { at: 'blade', zone: s.zone, tone: 'precise' });
    }
    // Let the final catch settle before committing the front foot.
    const back = hit + (last && shots.length === 3 ? .096 : .048);
    const arrives = back + .2;
    cue(back, 'arrow', { ...arrow, back: true, kind: 'return', dur: .2 });
    cue(back, 'pose', { actor: 'hero', pose: move.recover });
    // Once the final arrow has left the guard the front foot is free.
    // Carry its release through contact, then settle before the next cut.
    if (last) {
      cue(back, 'lunge', { actor: 'hero', tight: true, drawn: true, dx: distance === 'far' ? 44 : 32, dur: .425 });
      cue(back, 'fx', { fx: 'dashDust', at: 'heroFeet' });
      cue(back, 'afterimage', { actor: 'hero', count: 2 });
    }
    cue(back, 'sfx', { id: 'whoosh' });
    cue(arrives, 'exchangeCut', { zone: s.zone, intensity: i + 1, last, reflected: true });
    enemyStruck(cue, shake, arrives, s, 'archer-hit', { restrained: !last, returnIndex: i });
    if (last) {
      const hold = freeze(arrives, .082);
      cue(arrives - .045, 'zoom', { k: 1.075, dur: .32, scene: true, contact: true });
      cue(arrives + hold, 'bloom', { at: 'archer', tone: 'precise' });
      end = arrives + hold + .28;
    }
  });
  const tail = shots.at(-1);
  const ward = beats.get(tail)?.followup ? tail.zone : null;
  if (ward == null) cue(end, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return { end, ward };
}

function volleyBeats(cue, freeze, shake, slows, start, shots, distance, finisherView, beats, previousWard, exchangeMoves, drawnParry, liveDefense, reducedMotion, motions) {
  const { pattern, socket } = shots[0].visual;
  authoredTell(cue, start, pattern, shots.some((shot) => shot.red));
  const release = start + pattern.tellSeconds;
  const flight = pattern.flightMs / 1000;
  const missingLaunch = pattern.releases[shots.length]?.at;
  if (!pattern.replayRelease) {
    cue(release, 'pose', { actor: 'archer', pose: pattern.release, hold: missingLaunch == null ? pattern.releaseHold : missingLaunch - 0.003 });
  }
  let lastContact = release;
  let releaseWardAt = release;
  let enemyDamage = 0;
  let finalCounter = null;
  const times = shots.map(({ visual }) => {
    const launch = release + (visual.returning ? socket.at + flight : visual.socket.at);
    const duration = visual.returning ? (pattern.secondContactMs - pattern.flightMs) / 1000 : flight;
    return { launch, duration, contact: launch + duration };
  });
  const reflected = (pattern.choreography || pattern.replayRelease) && distance !== 'close' && !pattern.reattachMs;
  const returnFlight = 0.22;
  const returningDamage = [];
  for (const [index, shot] of shots.entries()) {
    const { visual, zone } = shot;
    const { launch, duration, contact } = times[index];
    lastContact = contact;
    // Each scheduled launch starts on the authored frame that owns its release socket.
    if (pattern.replayRelease) cue(launch, 'pose', { actor: 'archer', pose: pattern.release, hold:pattern.releaseHold });
    const next = times[index + 1]?.contact ?? Infinity;
    const distanceCatch = distance === 'close' ? exchangeMoves?.[`catch-close-${zone}`] : null;
    const ward = liveCatch(liveDefense, shot);
    // A choreographed burst meets Ines' other blade at a different socket.
    // Use that same cel for the projectile, card effect and visible contact.
    const take = pattern.choreography && catches(shot) && !shot.ground && !shot.pierceGuard && !shot.finisher && next - contact >= 0.105
      ? distanceCatch ?? exchangeMoves?.[`catch-${zone}`] : null;
    const move = take && ward ? { ...ward, contact: take[0] } : ward;
    const impactKind = shot.pierceGuard ? 'guard' : shot.kind;
    cue(launch, 'ordnance', { shot: shot.index, visual, zone, kind: impactKind, red: shot.red, dur: duration,
      ...((move || take) && { contactPose: move?.contact ?? take[0] }),
      more: !visual.returning && shots.some((other) => other.visual.returning) });
    cue(launch, 'sfx', { id: shot.red ? 'looseHeavy' : 'loose' });
    const beat = beats.get(shot);
    if (move) prepareCatch(cue, move, Math.max(launch, releaseWardAt), contact, shot, {
      reducedMotion, motion: motions.get(shot), previous: previousWard, exchange: beat && exchangeMoves, distance,
    });
    else if (catches(shot) || shot.pierceGuard) stageWard(cue, previousWard, zone, Math.max(launch, releaseWardAt), lastContact, beat, exchangeMoves);
    previousWard = catches(shot) ? zone : null;
    if (!move) cue(lastContact, 'pose', { actor: 'hero', pose: take?.[0] ?? contactPose(impactKind, zone), ...(!reducedMotion && !take && impactKind === 'hit' && bracedHit(shot) && { brace: true }) });
    cue(lastContact, 'contact', { shot: shot.index, zone, kind: shot.kind, red: shot.red, precise: shot.precise, ...(shot.exact != null && { exact: shot.exact }), finisher: shot.finisher, deflect: sideDeflect(shot, distance),
      playerDamage: shot.playerDamage ?? 0, pierceGuard: !!shot.pierceGuard,
      ...(shot.playerDamage > 0 && shot.playerHp === 0 && { lethal: true }),
      ...(shot.ground && { ground: true }),
      ...(move && { contactPose: move.contact }) });
    if (shot.pierceGuard) pierceGuardBeat(cue, lastContact, zone);
    else if (beat?.rhythm !== 'quick' || shot.precise) cue(lastContact, 'fx', { zone, at: shot.kind === 'hit' ? undefined : 'blade', fx: { parry: shot.precise && (!beat?.more || shot.red) ? 'parryPrecise' : 'parry', guard: 'guard', hit: 'heroHit' }[shot.kind] });
    if (shot.kind === 'parry' && shot.precise && (!beat?.more || shot.red)) {
      cue(lastContact, 'accent', { kind: 'precise', zone });
      // The authored releases share a continuous flight clock. Only the
      // last catch gets a close-up, with no additional stop or delay.
      if (index === shots.length - 1) {
        cue(lastContact, 'snap', { at: 'blade', zone, hold: 0 });
        cue(lastContact, 'bloom', { at: 'blade', zone, tone: 'precise' });
      }
    }
    exchangeClash(cue, lastContact, shot, beat);
    groupedBrace(cue, lastContact, zone, beat, next);
    releaseWardAt = Math.min(next, contact + (move?.regional ? .038 : .006));
    if (take) {
      cue(contact + 0.033, 'pose', { actor: 'hero', pose: take[1] });
      cue(contact + 0.061, 'pose', { actor: 'hero', pose: wardPose(zone) });
      // The return to guard needs a visible hold before a regional brace.
      releaseWardAt = contact + (move?.regional ? .096 : .065);
    } else if (move && !reducedMotion && !shot.finisher && next - contact > 0.105) {
      // Leave a full drawing of recovery before winding into the next shot.
      // On a 170 ms triple release this preserves the paired-knife crossing.
      const hold = move.regional ? (shot.kind === 'guard' ? .064 : .043) : (shot.kind === 'guard' ? .085 : .065);
      const settle = contact + hold;
      const guard = shot.kind === 'guard' && motions.has(shot) && move.guard;
      cue(settle, 'pose', { actor: 'hero', pose: guard ? guard.press : move.recover });
      releaseWardAt = settle + (move.regional || motions.get(shot)?.flow?.strength ? .036 : .021);
    }
    if (!shot.pierceGuard) cue(lastContact, 'sfx', { id: shot.precise && shot.kind === 'parry' ? 'parryPrecise' : shot.kind });
    if (shot.kind === 'hit') {
      if (liveDefense && !shot.pierceGuard) {
        const react = zoneReact(zone, hitWeight(shot.playerDamage, shot.red));
        const dur = Math.min(.16, next - contact);
        cue(contact, 'knock', { actor: 'hero', dx: -7 * react.push, dur, shape: 'recoil' });
        cue(contact, 'lean', { actor: 'hero', rot: react.rot, dip: react.dip, dur });
      }
      cue(lastContact, 'number', { actor: 'hero', zone, value: shot.playerDamage, tone: 'hurt' });
      shake(lastContact, 3, 0.16, -1);
    }
    if (shot.kind === 'parry') {
      if (drawnParry && !move && !take && distance !== 'close' && next - contact > 0.13) {
        cue(contact + 0.02, 'pose', { actor: 'hero', pose: `hero-parry-${ROW[zone]}` });
        releaseWardAt = contact + 0.085;
      }
      if (distance !== 'close' && !pattern.reattachMs) {
        cue(lastContact, 'ordnance', { shot: shot.index, visual, zone, back: true, dur: returnFlight });
        if (reflected) {
          const arrives = contact + returnFlight;
          const health = shots[times.findLastIndex((flight) => flight.contact <= arrives)].playerHp;
          const accent = shot.precise && (!beat?.more || beat.rhythm === 'plant');
          returningDamage.push({ arrives, damage: (shot.enemyHpBefore ?? shot.enemyHp + shot.enemyDamage) - shot.enemyHp });
          cue(arrives, 'fx', { fx: accent ? 'counterCrit' : 'counterHit', at: 'archer' });
          if (shot.enemyDamage > 0 && !reducedMotion) {
            cue(arrives, 'outline', { kind: shot.heavy ? 'heavy' : 'counter' });
            if (shot.heavy && !beat?.more) cue(arrives, 'accent', { kind: 'heavy' });
          }
          if (shot.enemyDamage > 0 && !reducedMotion && motions.has(shot)) {
            // React on the returning projectile's clock without cancelling a live release.
            const last = index === shots.length - 1;
            cue(arrives, 'lean', { actor: 'archer', rot: last ? .068 : .028, dip: last ? .062 : .018, dur: last ? .24 : .115 });
            cue(arrives, 'knock', { actor: 'archer', dx: last ? 9 : 3, dur: last ? .26 : .115, shape: 'recoil' });
            cue(arrives, 'whiteout', { actor: 'archer', color: 0xffe3a5, alpha: last ? .24 : .13, dur: .055 });
            if (last) shake(arrives, 2.5, .135, 1);
          }
          cue(arrives, 'sfx', { id: shot.heavy ? 'heavyCounter' : accent ? 'counterCrit' : 'counter' });
          cue(arrives, 'number', { actor: 'archer', value: shot.enemyDamage, tone: accent ? 'crit' : 'damage', weight: accent ? 'strong' : 'light',
            ...(shot.enemyDamage > 0 && shot.enemyHp === 0 && { lethal: true }) });
          cue(arrives, 'hp', { player: health, enemy: shot.enemyHp });
        }
      }
      enemyDamage += shot.enemyDamage;
      finalCounter = shot;
    }
    // A close counter lands after the volley. Its number can include overkill,
    // so adding it back to the clamped HP would briefly heal a dying enemy.
    const visibleHp = reflected
      ? shot.enemyHp + returningDamage.reduce((sum, hit) => sum + (hit.arrives > contact ? hit.damage : 0), 0)
      : shots[0].enemyHpBefore ?? shot.enemyHp + enemyDamage;
    cue(lastContact, 'hp', { player: shot.playerHp, enemy: visibleHp });
  }
  const retractEnd = pattern.reattachMs == null ? release : release + socket.at + pattern.reattachMs / 1000;
  const recover = Math.max(release + pattern.releaseSeconds, lastContact + 0.11, retractEnd);
  cue(recover, 'pose', { actor: 'archer', pose: pattern.recovery });
  if (finalCounter?.finisher) return { end: finisherBeats(cue, freeze, shake, slows, recover + 0.06, finalCounter, finisherView), ward: null };
  let end = recover + pattern.recoverSeconds;
  const last = shots.at(-1);
  const lastBeat = beats.get(last);
  const ward = lastBeat?.more || lastBeat?.followup ? last.zone : null;
  const continued = finalCounter && shots.slice(shots.indexOf(finalCounter) + 1).every(catches);
  const counterBeat = continued && beats.get(finalCounter);
  const counter = finalCounter && { ...finalCounter, playerHp: last.playerHp, enemyDamage };
  if (counter && reflected) {
    cue(end, 'hp', { player: last.playerHp, enemy: last.enemyHp });
  } else if (counter && distance === 'close' && counterBeat) {
    end = exchangeCounter(cue, freeze, shake, end, counter, { ...counterBeat, more: !!lastBeat?.more }, ward, exchangeMoves);
  } else if (counter) {
    const heavy = distance === 'close' && counter.heavy && liveDefense?.[counter.zone]?.independentHeavy;
    let strike = end;
    if (heavy) {
      // An isolated parry still earned its heavy counter. Start its extra
      // wind-up during enemy recovery, keeping the existing HP/impact clock.
      strike = heavyReply(cue, Math.max(recover, end + .09 - HEAVY_STRIKE));
    } else if (distance === 'close') {
      strike += .09;
      cue(end, 'pose', { actor: 'hero', pose: 'hero-counter', ...counterForm(counter.zone) });
      cue(end, 'lunge', { actor: 'hero', dx: 26, dur: 0.22 });
      cue(strike, 'fx', { fx: 'counterSlash', at: 'archer' });
    }
    enemyStruck(cue, shake, strike, counter, 'archer-hit', { heavy, big: !!heavy, ...(distance === 'close' && !heavy && { react: counterReact(counter.zone) }) });
    end = ward != null && distance === 'close' ? Math.max(strike + 0.32, end + 0.52) : strike + 0.32;
    if (ward != null) cue(end, 'pose', { actor: 'hero', pose: wardPose(ward) });
  }
  if (ward == null) cue(end, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return { end, ward };
}

function exchangeCounter(cue, freeze, shake, start, shot, beat, ward, exchangeMoves) {
  const strike = start + (shot.heavy ? HEAVY_STRIKE : 0.09);
  const travel = beat.more ? (shot.heavy ? 0.27 : 0.23) : (shot.heavy ? 0.41 : 0.34);
  const closing = beat.rhythm === 'close' && !beat.more;
  const drawnWard = beat.more && ward === shot.zone ? ward : closing ? shot.zone : null;
  const frames = drawnWard != null && exchangeMoves?.[`counter-${drawnWard}`];
  // Start straight, then carry the weapon up from a low catch or down
  // from a raised one. The engine's painted exchange and heavy poses win.
  const swing = !frames && !shot.heavy && beat.count > 1
    ? shot.zone >= 6 ? 'rise' : shot.zone < 3 ? 'fall' : beat.count % 2 ? 'fall' : 'rise'
    : null;
  const form = frames || shot.heavy ? null : swing ?? COUNTER_FORM[shot.zone];
  if (frames) {
    cue(start, 'pose', { actor: 'hero', pose: frames[0] });
    cue(start + (strike - start) * 0.54, 'pose', { actor: 'hero', pose: frames[1] });
    cue(strike, 'pose', { actor: 'hero', pose: frames[2] });
  } else {
    cue(start, 'pose', { actor: 'hero', pose: shot.heavy ? 'hero-heavy-counter' : 'hero-counter', swing, ...(form && !swing && { form }) });
  }
  cue(start, 'lunge', { actor: 'hero', dx: frames ? (closing ? 15 : 7) : beat.more ? 16 : 25 + beat.intensity * 2, dur: travel, tight: true, ...(frames ? { drawn: true } : {}) });
  cue(start, 'sfx', { id: 'slash' });
  const accent = shot.precise && beat.rhythm !== 'quick';
  const stop = freeze(strike, beat.more ? (accent ? .088 : .05) : shot.heavy ? .11 : .095);
  cue(strike, 'exchangeCut', { zone: shot.zone, intensity: beat.intensity, heavy: shot.heavy,
    precise: !!accent, swing, last: !beat.more, hold: stop });
  enemyStruck(cue, shake, strike, shot, 'archer-hit', { heavy: shot.heavy, react: COUNTER_REACT[form] ?? 'archer-fold', restrained: beat.more && !accent, big: !!shot.heavy && !beat.more, hold: stop });
  const end = start + travel + stop;
  if (frames) {
    const recover = strike + stop;
    cue(lerp(recover, end, 0.26), 'pose', { actor: 'hero', pose: frames[3] });
    cue(lerp(recover, end, 0.64), 'pose', { actor: 'hero', pose: frames[4] });
  }
  // Re-seat the weapon on the last contacted ward once the step has returned to its planted foot.
  if (ward != null) cue(end, 'pose', { actor: 'hero', pose: wardPose(ward) });
  return end;
}

// 맞고 나서 이미 다음 화살을 당기기 시작했으면 대기 자세로 되돌리지 않는다
function releaseRecoil(cues) {
  let pose;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (c.type !== 'pose' || c.actor !== 'archer') continue;
    if (c.recovers && /^archer-(nock|draw)/.test(pose ?? '')) { cues.splice(i--, 1); continue; }
    delete c.recovers;
    pose = c.pose;
  }
}

const REACT_SPAN = { 'archer-sway': .42, 'archer-fold': .4, 'archer-stumble': .48, 'archer-buckle': .42 };
// 받아치기의 모양은 막은 자리를 따른다: 위는 내려 긋고, 아래는 올려 긋고, 가장자리는 돌며 벤다. 가슴은 곧게 찌른다
const COUNTER_FORM = ['fall', 'fall', 'turn', 'turn', null, 'fall', 'rise', 'rise', 'turn'];
const ROW_REACT = ['archer-sway', 'archer-fold', 'archer-buckle']; // 되돌린 화살이 꽂힌 높이
const COUNTER_REACT = { fall: 'archer-fold', rise: 'archer-sway', turn: 'archer-stumble' };
const counterForm = zone => (COUNTER_FORM[zone] ? { form: COUNTER_FORM[zone] } : {});
const counterReact = zone => COUNTER_REACT[COUNTER_FORM[zone]] ?? 'archer-fold';

function enemyStruck(cue, shake, t, e, pose, { slam = false, react, heavy = false, restrained = false, weaponContact = false, big = false, hold = 0, brace = false, returnIndex, pierce = false, drawnArc = false } = {}) {
  const w = heavy ? Math.max(0.6, counterWeight(e.enemyDamage, e.precise)) : counterWeight(e.enemyDamage, e.precise);
  // 맞는 자세의 단계: 내려찍기는 무릎, 센 타는 휘청, 나머지는 움찔. 쓰러질 때는 무릎에서 다시 서지 않게 휘청에서 넘긴다
  const kneel = slam && e.enemyHp !== 0;
  if (pose === 'archer-hit' && !restrained) pose = kneel ? 'archer-kneel' : heavy || w >= .5 ? react ?? ROW_REACT[Math.floor(e.zone / 3)] ?? 'archer-sway' : pose;
  cue(t, 'pose', { actor: 'archer', pose, ...(brace && !kneel && { recoilSpan: .296 }) });
  if (!weaponContact) cue(t, 'fx', { fx: !restrained && (e.precise || w >= 0.6) ? 'counterCrit' : 'counterHit', at: 'archer' });
  if (e.enemyDamage > 0) cue(t, 'outline', { kind: e.mastery ? 'mastery' : heavy ? 'heavy' : 'counter', ...(pierce && { pierce }), ...(drawnArc && { drawnArc }) });
  cue(t, 'whiteout', { actor: 'archer', color: 0xffffff, dur: round(lerp(0.06, 0.1, w)),
    alpha: round(lerp(0.12, 0.29, w) * (restrained || weaponContact ? 0.55 : 1)) });
  cue(t, 'knock', { actor: 'archer', dx: kneel ? 12 : Math.round(lerp(12, 30, w) * (restrained ? 0.6 : 1)), dur: round(kneel ? .6 : lerp(0.34, 0.5, w)), shape: 'recoil' });
  shake(t, round(lerp(2.5, 6, w)), round(lerp(0.16, 0.26, w)), 1, big);
  if (big) {
    cue(t, 'accent', { kind: 'heavy' });
    cue(t, 'snap', { at: 'archer', hold });
    cue(t + hold, 'bloom', { at: 'archer', tone: 'heavy' });
  }
  cue(t, 'sfx', { id: heavy ? 'heavyCounter' : e.precise ? 'counterCrit' : 'counter',
    ...(e.mastery && { mastery: true }) });
  if (e.enemyDamage > 0) cue(t, 'number', { actor: 'archer', value: e.enemyDamage, weight: slam ? 'slam' : !restrained && (heavy || w >= .5) ? 'strong' : 'light', tone: (e.precise || heavy) && e.enemyDamage >= 12 ? 'crit' : 'deal',
    ...(e.enemyDamage > 0 && e.enemyHp === 0 && { lethal: true }),
    ...(returnIndex != null && { offsetX: 27 * (returnIndex - 1) }) });
  cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp });
  if (!e.visual && !(returnIndex != null && restrained) && e.enemyHp !== 0) {
    // Enemy manifests do not auto-return to idle. The scene clock also
    // counts hit-stop, so the old 300 ms reset cut the recovery short.
    const resetAt = kneel ? .72 : REACT_SPAN[pose] ?? (brace ? .296 + (e.kind === 'hookReap' ? .096 : .105) : .3);
    cue(t + resetAt, 'pose', { actor: 'archer', pose: 'archer-idle', recovers: true });
  }
}

/**
 * 베기 (가안): once the volley is over, the fighter closes and cuts in two weights, timed on the mannequin
 * library's motion references (tools/mannequin-motion-studio/library, rhythm only: no shape, colour or effect is
 * taken from it). Light (strip 003, fast slash): a short guard, a quick step, one flat arc, a follow-through.
 * Heavy (strip 004, overhead cleave: a spent card or a big close-range blow): a long raise, a planted step, the
 * downward arc with dust off the impact and a low recovery. Both use each fighter's own drawn strike cels
 * (finisher ready / cut / after) and the existing cut effects, so the five fighters keep their own silhouettes.
 */
export const STRIKE_BEATS = Object.freeze({
  light: Object.freeze({ raise: 0.1, cut: 0.2, after: 0.14, settle: 0.34, hitstop: 0.05, lunge: 30, fx: 'counterSlash', ghosts: 2 }),
  heavy: Object.freeze({ raise: 0.26, cut: 0.38, after: 0.2, settle: 0.56, hitstop: 0.09, lunge: 36, fx: 'heavyCounterSlash', ghosts: 3 }),
});

function strikeBeats(cue, freeze, shake, t, e, reducedMotion) {
  const heavy = !!e.heavy;
  const beat = heavy ? STRIKE_BEATS.heavy : STRIKE_BEATS.light;
  cue(t, 'label', { text: strikeLabel(e), tone: 'gold', at: 'hero' });
  // anticipation: the blade is drawn back (light) or raised overhead (heavy) and the body sinks into it
  cue(t, 'pose', { actor: 'hero', pose: 'hero-finisher-ready' });
  cue(t, 'lean', { actor: 'hero', rot: heavy ? 0.05 : 0.025, dip: heavy ? 0.11 : 0.06, dur: beat.raise + 0.08 });
  if (heavy) {
    cue(t, 'sfx', { id: 'charge' });
    if (!reducedMotion) cue(t + 0.08, 'zoom', { k: 1.04, dur: 0.5, scene: true });
  }
  // the step: the body travels before the blade does
  const step = t + beat.raise;
  cue(step, 'pose', { actor: 'hero', pose: 'hero-dash' });
  cue(step, 'lunge', { actor: 'hero', dx: beat.lunge, dur: beat.cut - beat.raise + 0.12 });
  cue(step, 'sfx', { id: 'dash' });
  if (heavy) cue(step, 'fx', { fx: 'dashDust', at: 'heroFeet' });
  if (!reducedMotion) cue(step, 'afterimage', { actor: 'hero', count: beat.ghosts });
  // the cut
  const strike = t + beat.cut;
  cue(strike, 'pose', { actor: 'hero', pose: 'hero-finisher-cut' });
  cue(strike, 'sfx', { id: 'slash' });
  if (e.enemyDamage > 0) {
    cue(strike, 'fx', { fx: beat.fx, at: 'archer' });
    if (heavy) {
      cue(strike, 'fx', { fx: 'landDust', at: 'archerFeet' });
      cue(strike, 'impactFrame', { dur: reducedMotion ? 0 : 0.06 });
    }
    freeze(strike, beat.hitstop);
    enemyStruck(cue, shake, strike, e, 'archer-hit', { heavy, weaponContact: true, big: heavy && e.enemyDamage >= 20 });
  } else cue(strike, 'hp', { player: e.playerHp, enemy: e.enemyHp });
  // follow-through, then back to guard
  cue(strike + beat.after, 'pose', { actor: 'hero', pose: 'hero-finisher-after' });
  cue(strike + beat.settle, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return strike + beat.settle + 0.04;
}

export const BELL_CUT = Object.freeze({ hold: .62, split: .88 });

/** 일섬 상징 컷 (가안): 검은 화면의 종 하나, 가로로 한 번, 두 쪽. 그 뒤에 실제 베기가 이어진다. 1.5초. */
function bellBeats(cue, slows, t) {
  const cut = t + BELL_CUT.hold, end = cut + BELL_CUT.split;
  cue(t, 'pose', { actor: 'hero', pose: 'hero-finisher-ready' });
  cue(t, 'finisherCutIn', { phase: 'bell' });
  cue(t, 'sfx', { id: 'finisherCharge' });
  cue(cut, 'finisherCutIn', { phase: 'split' });
  // 녹음된 소리만 쓴다: 칼바람 위에 정밀 패링의 쇳소리가 종 대신 울린다
  cue(cut, 'sfx', { id: 'slash' });
  cue(cut, 'sfx', { id: 'parryPrecise' });
  cue(cut, 'haptic', { ms: 45 });
  cue(end, 'finisherCutIn', { phase: null });
  // 다른 구간이 비었다고 이 정지를 빨리 감지 않게 한다
  slows.push({ t: round(t), d: round(end - t), k: 1 });
  return end;
}

/** Zero-range finisher: dim, slow, one cut through, impact frame, the archer is thrown back to mid range. */
function finisherBeats(cue, freeze, shake, slows, t0, e, { reducedMotion, cutIn, bell, plunge, cinema, thrust }) {
  let t = t0;
  // 일섬으로 끝내는 순간의 컷신. 무대는 이 신호에서 멈췄다가, 영상이 끝나면 베는 순간으로 이어진다
  const film = cinema && e.enemyDamage > 0 && e.enemyHp === 0;
  if (film) {
    cue(t, 'pose', { actor: 'hero', pose: 'hero-finisher-ready' });
    cue(t, 'cinema');
    bell = cutIn = false;
    t += .02;
  }
  // 받은 영상의 일섬: 힘을 모으는 몸이 보여야 하므로 얼굴 컷으로 덮지 않는다
  if (thrust) { cutIn = false; plunge = false; }
  const reel = thrust ? 'finisher-' + thrust.name : 'finisher', whole = thrust?.whole && !bell && !film;
  if (bell) { t = bellBeats(cue, slows, t); cutIn = false; }
  cue(t, 'dim', { alpha: 0.18, dur: whole ? thrust.full + .3 : .72 });
  if (thrust?.moon) cue(t, 'fx', { fx: 'moonRise', dur: (whole ? thrust.full : .5) + .8 });
  if (cutIn) cue(t, 'finisherCutIn', { phase: 'focus' });
  else if (!bell && !film) cue(t, 'label', { text: '일섬', tone: 'finisher', at: 'center' });
  // Align the charge envelope with the slow wind-up. The zoom peaks on the cut.
  const focusRate = reducedMotion ? .8 : thrust ? 1 : .75;
  // The bell already held the breath. Come back to the duel on the edge of the cut, not on a second wind-up.
  const wind = whole ? thrust.full : thrust ? .48 : bell || film ? (plunge ? .3 : .14) : .42; // 땅에 꽂는 일섬은 칼을 머리 위로 든 순간이 보여야 한다
  cue(t, 'pose', { actor: 'hero', pose: 'hero-finisher-ready', reel, lead: wind, ...(thrust && { reach: thrust.reach, ...(!whole && { fit: wind, quick: true }) }) });
  if (!bell && !film) cue(thrust ? t + Math.max(0, wind - .9) : t + .42 - .4 * focusRate, 'sfx', { id: 'finisherCharge' });
  cue(t + wind - .06, 'zoom', { k: 1.12, dur: .40, scene: true });
  slows.push({ t: round(t), d: wind, k: focusRate });
  t += wind;
  if (cutIn) cue(t, 'finisherCutIn', { phase: 'slash' });
  cue(t, 'accent', { kind: thrust ? 'thrust' : 'finisher' });
  if (e.enemyDamage > 0) cue(t, 'outline', { kind: 'finisher' });
  if (!thrust) cue(t, 'fx', { fx: 'finisherCut', at: 'archer' });
  cue(t, 'pose', { actor: 'hero', pose: 'hero-finisher-cut', reel, ...(thrust && { beat: 'cut' }) });
  cue(t, 'teleport', { actor: 'hero', to: 'pastArcher', ...(thrust && { reach: thrust.reach }) });
  if (!reducedMotion) cue(t, 'afterimage', { actor: 'hero', count: 2 });
  cue(t, 'sfx', { id: 'finisher' });
  cue(t, 'impactFrame', { dur: reducedMotion ? 0 : .09 });
  t += freeze(t, HITSTOP.finisher);
  if (cutIn) cue(t, 'finisherCutIn', { phase: null });
  cue(t, 'pose', { actor: 'archer', pose: 'archer-knockback' });
  // lifted and crumpled in place: the hero now stands past the archer, so no throw into them
  cue(t, 'knock', { actor: 'archer', dx: 14, dy: -18, dur: 0.7 });
  cue(t, 'whiteout', { actor: 'archer', color: 0xffffff, dur: 0.12 });
  if (!thrust) cue(t, 'fx', { fx: 'finisherBurst', at: 'archer' });
  else cue(t, 'fx', { fx: 'landDust', at: 'heroFeet' });
  if (plunge && !reducedMotion) {
    cue(t, 'fx', { fx: 'plungeRing' });
    cue(t, 'fx', { fx: 'landDust', at: 'heroFeet' });
  }
  cue(t, 'number', { actor: 'archer', value: e.enemyDamage, tone: 'finisher',
    ...(e.enemyDamage > 0 && e.enemyHp === 0 && { lethal: true }) });
  cue(t, 'hp', { player: e.playerHp, enemy: e.enemyHp });
  shake(t, 11, 0.55, 1, true);
  cue(t, 'haptic', { ms: 90 });
  if (!thrust) cue(t + 0.35, 'pose', { actor: 'hero', pose: 'hero-finisher-after', reel: 'finisher' });
  return t + 0.9;
}

/** 완성기의 몸을 받은 영상으로 바꾼다. 접근, 피해, 소리, 멈춤의 시각은 그대로 두고 자세와 겹치는 궤적만 뺀다. */
function filmTechnique(cues, from, start, end, kind, tone) {
  const now = cues.slice(from); // 피해가 없는 갈고리 고정은 닿는 이펙트의 시각을 쓴다
  const strike = (now.find(c => c.type === 'outline') ?? now.find(c => c.type === 'fx' && c.at === 'technique'))?.t;
  if (strike == null) return;
  for (let i = cues.length - 1; i >= from; i--) {
    const c = cues[i];
    if (c.type === 'pose' && c.actor === 'hero' && c.t < end - .001) cues.splice(i, 1);
    else if (c.type === 'fx' && (/Lead$/.test(c.fx) || ['turnArc', 'reapTrail', 'returnEdge'].includes(c.fx))) cues.splice(i, 1);
    else if (c.type === 'fx' && (c.flourish || c.at === 'technique')) c.drawn = true;
    else if (c.type === 'outline') c.drawnArc = tone;
    else if (c.type === 'dash' && c.who === 'both') c.rush = true;
  }
  cues.push({ t: round(start), type: 'pose', actor: 'hero', pose: 'hero-finisher-ready', reel: kind, beat: 'wind', fit: round(strike - start) },
    { t: strike, type: 'pose', actor: 'hero', pose: 'hero-finisher-cut', reel: kind, beat: 'cut', fit: round(Math.max(.24, end - strike - .1)) });
}

/** 붉은 그림자: 주인공이 제자리에 돌아온 뒤, 분신 셋이 한 박자씩 늦게 같은 적을 꿰뚫고 지나간다. */
function shadeBeats(cue, shake, t, e, reducedMotion) {
  if (reducedMotion) { enemyStruck(cue, shake, t + .1, e, 'archer-hit'); return t + .55; }
  cue(t, 'shades');
  cue(t, 'sfx', { id: 'whoosh' });
  for (const at of [t + .2, t + .3]) {
    cue(at, 'sfx', { id: 'slash' });
    cue(at, 'pose', { actor: 'archer', pose: 'archer-hit' });
    cue(at, 'whiteout', { actor: 'archer', color: 0xff5a62, dur: .06, alpha: .3 });
    cue(at, 'knock', { actor: 'archer', dx: 7, dur: .2, shape: 'recoil' });
  }
  enemyStruck(cue, shake, t + .4, e, 'archer-hit', { heavy: true, brace: true, drawnArc: true });
  return t + .95;
}

function doctrineBeats(cue, freeze, shake, t, e, art, motion) {
  const strike = t + motion.strike;
  for (const [index, time] of motion.frames) {
    const pose = art ? doctrinePose(e.kind, index) : e.enemyDamage ? 'hero-counter' : 'hero-ready';
    cue(t + time, 'pose', { actor: 'hero', pose });
  }
  if (motion.lunge) cue(strike - 0.09, 'lunge', { actor: 'hero', dx: motion.lunge, dur: 0.27 });
  if (art) cue(strike, 'fx', { fx: motion.fx ?? 'doctrineEdge', kind: e.kind, at: 'technique' });
  cue(strike, 'fx', { fx: 'landDust', at: 'heroFeet' });
  cue(strike, 'sfx', { id: e.enemyDamage ? 'slash' : 'guardHeavy' });
  freeze(strike, e.enemyDamage ? 0.067 : 0.045);
  if (e.enemyDamage) enemyStruck(cue, shake, strike, e, 'archer-hit', { heavy: e.kind === 'emberHew', weaponContact: art });
  else shake(strike, 2.5, 0.13);
  const end = Math.max(t + motion.duration, e.enemyDamage ? strike + 0.32 : 0);
  cue(end, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return end;
}

function masteryBeats(cue, freeze, shake, start, e, base, variant, reducedMotion, showCards) {
  const motion = reducedMotion ? base : variant || base;
  // Keep the short four-cel sequence while showing which side of Sera's shield took the impact.
  const heldContact = reducedMotion && e.kind === 'shieldHold' && variant ? variant.contactPose : null;
  const strike = start + (motion?.strike ?? 0.23);
  const poseKind = motion?.poseKind ?? e.kind;
  const mode = e.mastery.mode;
  const impact = mode === 'crush' || mode === 'rip';
  const shield = e.kind === 'shieldHold' || e.kind === 'shieldRush';
  const twin = e.kind === 'crossRiposte' || e.kind === 'shadowStep';
  const evadeStep = e.kind === 'shadowStep' && mode === 'breach';
  const fx = shield ? (e.kind === 'shieldHold' ? 'shieldPlant' : 'shieldDrive')
    : twin ? 'crossRiposte' : 'doctrineEdge';
  cue(start, 'label', { text: e.mastery.name, tone: 'amber', at: 'mastery' });
  if (motion) {
    for (const [index, time] of motion.beats) {
      const pose = heldContact && time === motion.strike ? heldContact : masteryPose(poseKind, index);
      cue(start + time, 'pose', { actor: 'hero', pose });
    }
  } else cue(start, 'pose', { actor: 'hero', pose: e.enemyDamage ? 'hero-counter' : 'hero-ready' });
  if (impact) cue(strike - 0.1, 'lunge', { actor: 'hero', dx: e.kind === 'hookReap' ? 9 : 20, dur: 0.25 });
  if (!reducedMotion && (mode === 'breach' || mode === 'retreat')) {
    cue(strike, 'afterimage', { actor: 'hero', count: 2 });
  }
  if (motion) {
    const authored = !reducedMotion && MASTERY_FX[`${e.kind}-${mode}`];
    const contact = authored ? motion.beats.find(([, time]) => time === motion.strike)?.[0] : undefined;
    if (contact != null) {
      const pose = masteryPose(poseKind, contact);
      const anchor = authored.foot ? { at: 'trailingFoot', foot: authored.foot } : null;
      cue(Math.max(start, strike - authored.lead), 'fx', { fx: `${authored.fx}Lead`, pose, ...anchor });
      cue(strike, 'fx', { fx: authored.fx, at: 'technique', pose, ...anchor,
        ...(showCards ? { flourish: e.enemyDamage > 0 ? 'strike' : 'support', mode,
          ...(e.enemyDamage > 0 && e.enemyHp === 0 && { lethal: true }) } : {}) });
    } else if (evadeStep) cue(strike, 'fx', { fx: 'shadowSkid', at: 'heroFeet' });
    else cue(strike, 'fx', { fx, kind: e.kind, at: 'technique', anchored: twin, direction: -1 });
    if (e.kind === 'emberHew') cue(strike, 'fx', { fx: 'forgeContact', mode, at: 'technique' });
  }
  cue(strike, 'fx', { fx: shield ? 'shieldFooting' : 'landDust', at: 'heroFeet' });
  const shieldSound = e.kind === 'shieldHold' && mode === 'tempo' ? 'guard' : 'guardHeavy';
  const whoosh = showCards && e.enemyDamage ? Math.max(start, strike - .15) : strike;
  if (evadeStep && showCards) cue(strike, 'sfx', { id: 'guard', mastery: true, step: true });
  if (!evadeStep) cue(whoosh, 'sfx', { id: e.enemyDamage ? 'slash' : shieldSound, mastery: true,
    ...(showCards && e.kind === 'shadowStep' && { step: true }) });
  if (e.enemyDamage) enemyStruck(cue, shake, strike, e, 'archer-hit', {
    heavy: impact, weaponContact: Boolean(motion), brace: showCards && !reducedMotion && !!variant?.settle,
  });
  else cue(strike, 'hp', { player: e.playerHp, enemy: e.enemyHp });
  if (e.heal) cue(strike + 0.16, 'label', { text: `회복 +${e.heal}`, tone: 'teal', at: 'hero' });
  if (!reducedMotion && variant && e.kind === 'hookReap' && mode === 'crush') {
    const [[a, load], [b, swing], [c, contact]] = motion.beats.slice(1, 4);
    cue(start + load, 'fx', { fx: 'reapTrail', poses: [a, b, c].map((i) => masteryPose(poseKind, i)),
      via: round(swing - load), dur: round(contact - load) });
  }
  if (!reducedMotion && variant && e.kind === 'crossRiposte' && mode === 'rip') {
    const [index, time] = motion.beats[5];
    cue(start + time, 'fx', { fx: 'returnEdge', at: 'technique', pose: masteryPose(poseKind, index) });
    if (showCards) cue(start + time, 'sfx', { id: 'whoosh' });
    shake(start + time, 1.5, 0.085, 1);
  }
  if (showCards && e.enemyDamage) {
    // Only hold the actors. Contact sparks and the camera keep their own time.
    freeze(strike, e.kind === 'emberHew' ? .117 : twin ? .069 : e.kind === 'hookReap' ? .096 : .105);
  } else if (impact) freeze(strike, .08);
  const end = Math.max(start + (motion?.duration ?? 0.48), e.enemyDamage ? strike + 0.32 : 0);
  cue(end, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return end;
}

function followupBeats(cue, freeze, shake, t, e, reducedMotion, lastWard, exchangeMoves, doctrineArt) {
  if (e.kind === 'shadowStep') {
    cue(t, 'fx', { fx: 'shadowOpening', at: 'heroFeet' });
    return t + 0.14;
  }
  cue(t, 'label', { text: e.name, tone: 'teal', at: 'hero' });
  const motion = DOCTRINE_MOTION[e.kind];
  if (motion && (doctrineArt || e.kind !== 'shieldHold')) return doctrineBeats(cue, freeze, shake, t, e, doctrineArt, motion);
  if (e.kind === 'crossRiposte') {
    const rowChange = Math.floor(e.zone / 3) - Math.floor(e.fromZone / 3);
    const move = rowChange > 0 ? 'riposte-drop' : rowChange < 0 ? 'riposte-rise' : 'riposte-cross';
    const frames = exchangeMoves?.[move];
    cue(t, 'pose', { actor: 'hero', pose: frames?.[0] ?? 'hero-cross-load' });
    if (frames) {
      cue(t + 0.08, 'pose', { actor: 'hero', pose: frames[1] });
      cue(t + 0.185, 'pose', { actor: 'hero', pose: frames[3] });
      cue(t + 0.35, 'pose', { actor: 'hero', pose: frames[5] });
      cue(t + 0.14, 'fx', { fx: 'landDust', at: 'heroFeet' });
    } else {
      cue(t, 'lean', { actor: 'hero', rot: 0.04, dip: 0.085, dur: 0.18 });
    }
    cue(t + 0.08, 'lunge', { actor: 'hero', dx: 35, dur: 0.22 });
    if (!reducedMotion) cue(t + 0.08, 'afterimage', { actor: 'hero', count: 2 });
    cue(t + 0.14, 'pose', { actor: 'hero', pose: frames?.[2] ?? 'hero-cross-edge' });
    const direction = (e.fromZone < e.zone ? -1 : 1) * (frames && !rowChange ? 0.35 : 1);
    const lead = frames ? { at: 'dagger', hand: 1 } : { at: 'archer' };
    const finish = frames ? { at: 'dagger', hand: 0 } : { at: 'archer' };
    cue(t + 0.14, 'fx', { fx: 'daggerLead', ...lead, direction });
    cue(t + 0.14, 'sfx', { id: 'slash' });
    const strike = t + 0.23;
    cue(strike, 'pose', { actor: 'hero', pose: frames?.[4] ?? 'hero-cross-open' });
    cue(strike, 'fx', { fx: 'crossRiposte', ...finish, direction: frames && rowChange ? direction : -direction });
    freeze(strike, 0.055);
    enemyStruck(cue, shake, strike, e, 'archer-hit');
    if (!reducedMotion) cue(strike, 'zoom', { k: e.plus ? 1.08 : 1.05, dur: 0.32 });
    cue(strike + 0.32, 'pose', { actor: 'hero', pose: 'hero-ready' });
    return strike + 0.32;
  }
  const drive = e.kind === 'shieldRush';
  const braceZone = drive ? e.zone : Math.floor(e.zone / 3) * 3 + 1;
  const from = lastWard ?? e.zone;
  if (braceZone !== from) stageWard(cue, from, braceZone, t, t + 0.12);
  const plant = t + (braceZone === from ? 0 : 0.12);
  cue(plant, 'pose', { actor: 'hero', pose: wardPose(braceZone) });
  cue(plant, 'fx', { fx: drive ? 'shieldDrive' : 'shieldPlant', at: 'shield', zone: braceZone });
  cue(plant, 'fx', { fx: 'shieldFooting', at: 'heroFeet' });
  cue(plant, 'lean', { actor: 'hero', rot: drive ? 0.095 : -0.02, dip: 0.08, dur: 0.26 });
  cue(plant, 'sfx', { id: 'guardHeavy' });
  freeze(plant, drive ? 0.045 : 0.065);
  shake(plant, drive ? 2.1 : 3.6, 0.14, -1);
  if (!drive) cue(plant + 0.31, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return plant + (drive ? 0.12 : 0.31);
}

function moveBeats(cue, shake, t, e, doctrineArt = false, sprint = false) {
  switch (e.reason) {
    case 'mastery-advance':
    case 'mastery-retreat': {
      const retreat = e.reason === 'mastery-retreat';
      const step = t + 0.07;
      cue(t, 'pose', { actor: 'hero', pose: retreat ? 'hero-step-back' : 'hero-dash' });
      cue(step, 'dash', { to: e.to, dur: 0.30, who: 'both' });
      if (retreat && doctrineArt) cue(step, 'afterimage', { actor: 'hero', count: 4, shade: true });
      cue(step, 'sfx', { id: 'dash' });
      cue(step + 0.30, 'pose', { actor: 'hero', pose: 'hero-land' });
      cue(step + 0.30, 'fx', { fx: 'landDust', at: 'heroFeet' });
      return step + 0.54;
    }
    case 'scarf-break': {
      cue(t, 'pose', { actor: 'hero', pose: 'hero-dash' });
      cue(t, 'dash', { to: e.to, dur: 0.30 });
      cue(t, 'sfx', { id: 'dash' });
      cue(t + 0.29, 'pose', { actor: 'hero', pose: doctrineArt ? doctrinePose('scarfBreak', 3) : 'hero-land' });
      cue(t + 0.29, 'fx', { fx: 'landDust', at: 'heroFeet' });
      return t + 0.44;
    }
    case 'shield-rush': {
      cue(t, 'pose', { actor: 'hero', pose: doctrineArt ? doctrinePose('shieldRush', 0) : 'hero-shield-drive' });
      cue(t, 'dash', { to: e.to, dur: 0.33 });
      cue(t, 'fx', { fx: 'dashDust', at: 'heroFeet' });
      cue(t, 'sfx', { id: 'dash' });
      if (doctrineArt) cue(t + 0.075, 'pose', { actor: 'hero', pose: doctrinePose('shieldRush', 1) });
      cue(t + 0.14, 'pose', { actor: 'hero', pose: doctrineArt ? doctrinePose('shieldRush', 2) : wardPose(5) });
      cue(t + 0.14, 'fx', { fx: 'shieldDrive', at: doctrineArt ? 'technique' : 'shield', zone: 5 });
      if (doctrineArt) cue(t + 0.31, 'pose', { actor: 'hero', pose: doctrinePose('shieldRush', 3) });
      cue(t + 0.33, 'fx', { fx: 'landDust', at: 'heroFeet' });
      shake(t + 0.33, 4.5, 0.18, 1);
      cue(t + 0.46, 'pose', { actor: 'hero', pose: 'hero-ready' });
      return t + 0.46;
    }
    case 'advance':
    case 'chase': {
      cue(t, 'label', { text: e.reason === 'chase' ? '추격!' : '돌파!', tone: 'teal', at: 'hero' });
      if (e.reason === 'chase') {
        cue(t, 'pose', { actor: 'archer', pose: 'archer-backstep' });
        cue(t, 'sfx', { id: 'backstep' });
      }
      cue(t, 'pose', { actor: 'hero', pose: 'hero-dash' });
      const rush = sprint === 'rush'; // 검은 검사는 붉은 분신이 그림에 있다
      cue(t, 'dash', { to: e.to, dur: 0.38, ...(rush ? { rush } : sprint && { sprint }) });
      if (!rush) cue(t, 'afterimage', { actor: 'hero', count: 4, ...(sprint && { shade: 'run' }) });
      if (sprint && !rush) {
        cue(t + .07, 'fx', { fx: 'dashStreaks', dur: .31 });
        cue(t + .38, 'fx', { fx: 'skidSparks' });
      }
      cue(t, 'fx', { fx: 'dashDust', at: 'heroFeet' });
      cue(t, 'sfx', { id: 'dash' });
      cue(t + 0.38, 'fx', { fx: 'landDust', at: 'heroFeet' });
      shake(t + 0.38, 2, 0.14, 1);
      cue(t + 0.38, 'pose', { actor: 'hero', pose: 'hero-land' });
      cue(t + 0.4, 'pose', { actor: 'archer', pose: 'archer-idle' });
      return t + 0.62;
    }
    case 'advance-failed':
    case 'chase-failed': {
      const action = e.reason === 'chase-failed' ? '추격' : '돌파';
      cue(t, 'label', { text: `${action} 실패 · ${e.blockedByHit ? '피격' : '패링 불발'}`, tone: 'steel', at: 'hero' });
      cue(t, 'pose', { actor: 'hero', pose: 'hero-step-back' });
      cue(t, 'knock', { actor: 'hero', dx: 6, dur: 0.3 });
      if (e.to !== e.from) {
        cue(t + 0.1, 'pose', { actor: 'archer', pose: 'archer-backstep' });
        cue(t + 0.1, 'dash', { to: e.to, dur: 0.4, who: 'archer' });
        cue(t + 0.1, 'sfx', { id: 'backstep' });
        cue(t + 0.5, 'fx', { fx: 'landDust', at: 'archerFeet' });
        cue(t + 0.5, 'pose', { actor: 'archer', pose: 'archer-idle' });
      }
      cue(t + 0.3, 'pose', { actor: 'hero', pose: 'hero-ready' });
      return t + (e.to !== e.from ? 0.7 : 0.45);
    }
    case 'retreat': {
      cue(t, 'label', { text: '사수 후퇴', tone: 'red', at: 'archer' });
      cue(t, 'pose', { actor: 'archer', pose: 'archer-backstep' });
      cue(t, 'dash', { to: e.to, dur: 0.4, who: 'archer' });
      cue(t, 'sfx', { id: 'backstep' });
      cue(t + 0.4, 'fx', { fx: 'landDust', at: 'archerFeet' });
      cue(t + 0.4, 'pose', { actor: 'archer', pose: 'archer-idle' });
      return t + 0.6;
    }
    // 물과 바람에 밀리거나, 갈고리와 썰물에 끌려간다 (engine/rules)
    case 'swept':
    case 'dragged': {
      const away = e.reason === 'swept';
      cue(t, 'label', { text: away ? '밀려났다' : '끌려갔다', tone: 'red', at: 'hero' });
      cue(t, 'pose', { actor: 'hero', pose: 'hero-step-back' });
      cue(t, 'dash', { to: e.to, dur: .36, who: 'both' });
      cue(t, 'sfx', { id: 'whoosh' });
      cue(t + .36, 'fx', { fx: 'landDust', at: 'heroFeet' });
      cue(t + .36, 'pose', { actor: 'hero', pose: 'hero-ready' });
      return t + .54;
    }
    case 'knockback': {
      // The finisher left the hero past the archer: flash back home, then the archer reels back to the new range.
      cue(t, 'teleport', { actor: 'hero', to: 'home', distance: e.to });
      cue(t, 'pose', { actor: 'hero', pose: 'hero-ready' });
      cue(t, 'sfx', { id: 'dash' });
      cue(t, 'fx', { fx: 'landDust', at: 'heroFeet' });
      cue(t + 0.06, 'pose', { actor: 'archer', pose: 'archer-backstep' });
      cue(t + 0.06, 'dash', { to: e.to, dur: 0.36, who: 'archer' });
      cue(t + 0.42, 'fx', { fx: 'landDust', at: 'archerFeet' });
      cue(t + 0.42, 'pose', { actor: 'archer', pose: 'archer-stagger' });
      shake(t + 0.42, 4, 0.2, 1);
      return t + 0.75;
    }
    default:
      return t;
  }
}

const round = (v) => Math.round(v * 1000) / 1000;

/** Is scene time t inside a hit-stop? */
export function frozenAt(script, t) {
  return script.freezes.some((f) => t >= f.t && t < f.t + f.d);
}

/** Hit-stop time already spent before scene time t (overlapping freezes count once). Actors run on t minus this. */
export function frozenBefore(script, t) {
  let total = 0, end = -Infinity;
  for (const f of [...script.freezes].sort((x, y) => x.t - y.t)) {
    const a = Math.max(f.t, end), b = Math.min(f.t + f.d, t);
    if (b > a) total += b - a;
    end = Math.max(end, f.t + f.d);
  }
  return total;
}

/** Scene-time speed factor at t (slow-motion windows). */
export function slowAt(script, t) {
  for (const s of script.slows) if (t >= s.t && t < s.t + s.d) return s.k;
  return 1;
}
