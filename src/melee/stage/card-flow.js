import { TECH_CARDS } from '../engine/tech-cards.js';
import { doctrinePose } from './technique-motion.js';
import { wardPose, wardRoute } from '../art/wards.js';
import { catches } from './defense-flow.js';

// Resolve the contributing cards at the rolled zone. An extra cell on a precise
// card is ordinary coverage. Overlapping cards contribute to one catch, never two.
export function cardMotion(events, defense, beats) {
  const moves = new Map();
  if (!defense?.fighter) return moves;
  const releases = events.filter(e => e.type === 'concept' && e.step === 'release');
  let last = null;
  for (const shot of events) {
    if (shot.type === 'gimmickSurge') continue;
    const spent = shot.type === 'shot' ? releases.filter(e => e.shot === shot.index) : [];
    const [payoff] = spent;
    const contributes = kind => spent.some(e => e.kind === kind);
    if ((!catches(shot) && !(shot.pierceGuard && payoff)) || shot.finisher) {
      last = null;
      continue;
    }
    const covers = defense.cards.filter(c => c.cells.includes(shot.zone)
      && (shot.precise || !c.precise || c.center !== shot.zone));
    const beat = beats.get(shot);
    const card = covers.find(c => contributes(c.kind))
      ?? covers.find(c => payoff && c.shape !== 'point')
      ?? covers.find(c => shot.precise && c.precise && c.center === shot.zone)
      ?? covers.find(c => c.center === shot.zone)
      ?? covers.find(c => c.shape === beat?.shape) ?? covers[0];
    if (!card) { last = null; continue; }
    const mods = (defense.modifiers ?? []).filter(m => contributes(m.kind)
      || (shot.kind === 'parry' && (m.counter || (shot.precise && m.precision))));
    const trained = covers.some(c => c.trained || TECH_CARDS[c.kind]) || mods.some(m => m.trained || TECH_CARDS[m.kind]);
    const linked = !!beat?.linked;
    const from = last?.zone;
    const row = Math.floor(shot.zone / 3);
    const change = from == null ? 0 : row - Math.floor(from / 3);
    const direction = Math.sign(shot.zone % 3 - (from ?? card.center) % 3) || (last?.direction === 1 ? -1 : 1);
    const order = card.order ?? defense.cards.indexOf(card);
    const first = defense.cards.find(c => c.order === 0) ?? defense.cards[0];
    const origin = from ?? first.center;
    const reversing = last ? order < last.order : order > 0;
    const pivot = reversing || Math.abs(origin % 3 - shot.zone % 3) > 1;
    const transfer = pivot ? 1 : row === 2 ? 0 : row === 0 ? 2
      : origin >= 6 ? 0 : origin < 3 ? 2 : card.shape === 'row' ? 1 : direction > 0 ? 2 : 0;
    const motion = {
      order, transfer, ordered: card.order != null,
      fighter: defense.fighter, from, zone: shot.zone, shot: shot.index,
      shape: card.shape, cards: covers.map(c => c.kind), modifiers: mods.map(m => m.kind),
      trained, linked, direction, change, parry: shot.kind === 'parry', precise: shot.precise,
      payoffs: spent.map(e => e.id), payoff: payoff?.id, heavy: !!shot.heavy, quick: beat?.rhythm === 'quick',
    };
    moves.set(shot, motion);
    last = shot.pierceGuard ? null : motion;
  }
  return moves;
}

// Share a middle guard across long diagonals. Adjacent rows use the weapon's
// ordinary preparation. A repeated contact reloads against the same edge.
export function prepareLink(cue, start, contact, move, motion) {
  if (motion?.from == null || contact - start < .046) return move.prepare;
  const { from, zone, shape, linked, direction, change } = motion;
  const path = wardRoute(from, zone);
  const span = contact - start;
  if (zone !== from) {
    cue(start, 'wardSweep', { from, to: zone, dur: span, beat: { linked, shape, intensity: linked ? 2 : 1 } });
  }
  cue(start, 'wardWeight', { dur: span, dx: direction * (shape === 'row' ? 3 : 1),
    dip: change > 0 ? .047 : .018, rot: .021 * direction });
  // Reload with a different painted weight transfer between rapid catches.
  // The actual contact is still the exact same ward, never a neighbouring hit.
  if (from === zone && motion.flow?.strength && move.handoff && span < .098) {
    return motion.flow.last ? move.prepare : move.handoff[1];
  }
  if (path.length > 1 && span >= .072) return wardPose(path[0]);
  if (from === zone || (linked && shape === 'row')) return wardPose(from);
  return move.prepare;
}

// A style is earned by the cards which actually intercepted the shot. A
// reserved move on a missed zone cannot turn a wound into a counter.
export function actionStyle(move) {
  if (!move) return 'draw';
  if (move.precise || move.payoff) return 'finish';
  if (move.heavy || move.modifiers.length) return 'drive';
  if (move.linked || move.change || move.shape === 'row') return 'flow';
  return 'draw';
}

// Borrow time between adjacent cels, never across the authored strike. The
// support foot, intermediate rotation drawings and final HP beat stay intact.
export function entryTiming(entry, move) {
  if (!move || entry?.length !== 7 || !move.ordered) return entry;
  const style = actionStyle(move);
  const weights = {
    draw: [1, 0, 1, -1, -1, 0, 0],
    finish: [-1, -1, 0, -1, 0, 1, 2],
    drive: [0, -1, 2, 0, -1, -1, 1],
    flow: [-1, 1, 0, 1, 0, -1, 0],
  }[style];
  const foot = move.transfer === 0 ? 2 : move.transfer === 1 ? 3 : 5;
  weights[foot] += 1;
  weights[move.direction < 0 ? 4 : 1] -= 1;
  const step = Math.min(.009, ...entry.map(({ seconds }, i) =>
    weights[i] < 0 ? Math.max(0, seconds - .034) / -weights[i] : Infinity));
  return entry.map((frame, i) => ({ ...frame, seconds: frame.seconds + step * weights[i] }));
}

const replies = {
  hero: ['ironPoint', 1, 3, 2],
  karna: ['emberHew', 1, 2, 3],
  sera: ['shieldRush', 1, 2, 3],
  liv: ['hookReap', 1, 2, 3],
};

const openers = {
  hero: ['scarfBreak', 1, 2, 3],
  karna: ['haftBrace', 1, 2, 3],
  sera: ['shieldHold', 1, 2, 3],
  liv: ['hookBind', 1, 2, 3],
};

// Adorn resolved contacts and give strong close counters a load, contact and
// recovery on the original damage clock. Do not replace an authored twin-blade exchange.
export function scoreCards(cues, motions, cue, followup, liveDefense) {
  if (!motions.size) return;
  const ordered = [...cues].sort((a, b) => a.t - b.t);
  const contacts = ordered.filter(c => c.type === 'contact');
  const poses = ordered.filter(c => c.type === 'pose' && c.actor === 'hero');
  for (const [shot, move] of motions) {
    const contact = contacts.find(c => c.shot === move.shot);
    if (!contact) continue;
    const next = contacts.find(c => c.t > contact.t);
    const gap = (next?.t ?? Infinity) - contact.t;
    cue(contact.t, 'cardContact', { ...move, pose: contact.contactPose });
    if (move.payoff) {
      cue(contact.t, 'zoom', { k: 1.045, dur: .28 });
      cue(contact.t, 'fx', { fx: 'guardSkid', at: 'heroFeet', heavy: true });
    }
    if (move.from != null && !move.quick && !shot.pierceGuard) {
      const dur = Math.min(.13, gap * .38);
      if (dur >= .035) cue(contact.t, 'wardWeight', { dx: move.direction * (move.linked ? 2.2 : 1),
        dur, rot: move.direction * .016, dip: move.shape === 'cross' ? .035 : .018 });
    }
    const reply = replies[move.fighter];
    if (!reply || !move.parry || !(move.payoff || move.heavy || move.modifiers.length || move.trained || move.linked || move.flow?.strength)) continue;
    const counter = poses.find(c => c.t >= contact.t && (!next || c.t < next.t)
      && (c.pose === 'hero-counter' || c.pose === 'hero-heavy-counter'));
    if (!counter || counter.film) continue; // 받은 영상의 강반격은 처음부터 끝까지 한 동작이다
    // A standalone 강반격 has its own three drawings. Keep the doctrine
    // transition for paid concepts, other modifiers and queued signatures.
    if (counter.pose === 'hero-heavy-counter' && liveDefense?.[shot.zone]?.independentHeavy
      && !followup && !move.payoff && move.modifiers.every(kind => kind === 'heavy')) continue;
    const stop = poses.find(c => c.t > counter.t)?.t ?? Infinity;
    const strike = ordered.find(c => c.t > counter.t && c.t < stop && (c.type === 'exchangeCut'
      || (c.type === 'fx' && (c.fx === 'counterSlash' || c.fx === 'heavyCounterSlash'))));
    if (!strike || strike.t + .09 >= stop) continue;
    // Avoid doing the same swing twice on a paid counter into a signature.
    const style = actionStyle(move);
    const switchHand = style === 'flow' && (move.transfer === 1 || move.direction < 0);
    const open = !next && followup ? followup === reply[0] : switchHand;
    const [kind, load, active, recover] = open ? openers[move.fighter] : reply;
    const wind = strike.t - counter.t;
    if (wind >= .108 && (style === 'drive' || style === 'finish')) {
      cue(counter.t, 'wardWeight', { dur: wind, dx: -move.direction * 3,
        rot: -.028 * move.direction, dip: style === 'drive' ? .068 : .038 });
      cue(counter.t + wind * .38, 'pose', { actor: 'hero', pose: doctrinePose(kind, load) });
    }
    counter.pose = doctrinePose(kind, wind >= .108 && (style === 'drive' || style === 'finish') ? 0 : load);
    if (kind === 'ironPoint' && strike.t - counter.t >= .08) {
      cue((strike.t + counter.t) / 2, 'pose', { actor: 'hero', pose: doctrinePose(kind, 2) });
    }
    const pose = doctrinePose(kind, active);
    cue(strike.t, 'pose', { actor: 'hero', pose });
    cue(strike.t, 'cardEdge', { pose, kind, fighter: move.fighter, heavy: move.heavy, payoff: move.payoff });
    const recovery = Math.min(strike.t + .15, stop - .045);
    cue(recovery, 'pose', { actor: 'hero', pose: doctrinePose(kind, recover) });
    // When the enemy has a long recoil, bring the weapon down and transfer
    // weight into the next technique instead of holding a raised arm in place.
    const pause = stop - recovery;
    if (!next && followup && pause > .4 && pause < 1.2) {
      cue(recovery + pause * .21, 'wardWeight', { dx: -3, rot: -.026, dip: .047, dur: pause * .65 });
      cue(recovery + pause * .43, 'pose', { actor: 'hero', pose: doctrinePose(kind, 0) });
      cue(recovery + pause * .76, 'wardWeight', { dx: 2, rot: .014, dip: .026, dur: pause * .29 });
    }
  }
}

// Recover from each spent deck engine with a distinct grounded phrase. These
// are guard, draw and step poses, not extra strikes. The resolver owns all HP.
const releases = {
  'red-oath': ['scarfBreak', [0, 1, 2, 3], .07],
  'iron-point': ['ironPoint', [2, 1, 0], .075],
  'ember-hew': ['emberHew', [3, 0], .13],
  'haft-brace': ['haftBrace', [1, 2, 3, 2, 1], .082],
  'ossuary-wall': ['shieldHold', [1, 2, 1], .115],
  'shield-march': ['shieldRush', [0, 1, 2, 3], .082],
  'veil-knives': ['shadowStep', [0, 1, 2, 3], .06],
  'shadow-trail': ['shadowStep', [3, 2, 1, 0, 1], .055],
  'thorn-reap': ['hookReap', [2, 3, 1], .089],
  'hinge-hook': ['hookBind', [1, 2, 3, 1], .079],
};

export function releaseCards(cue, t, events, cues, exchangeMoves) {
  const spent = events.filter(e => e.type === 'concept' && e.step === 'release' && releases[e.id]);
  if (!spent.length || events.some(e => e.type === 'end' || e.type === 'enemyPhase' || e.finisher)) return t;
  // The signature already supplies the full body acting. Its contact gets the
  // payoff accent instead of replaying a second, unrelated recovery.
  if (events.some(e => e.type === 'followup')) return t;
  // A ranged enemy can spend another 420 ms recovering after the player's
  // counter. Flow directly through that return to guard, without a ready flash.
  const rest = cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t <= t + .001)
    .sort((a, b) => a.t - b.t).at(-1);
  const contact = Math.max(...cues.filter(c => c.type === 'contact').map(c => c.t));
  const overlap = rest?.pose === 'hero-ready' && rest.t > contact && t - rest.t < .6;
  let cursor = overlap ? rest.t : t;
  for (const card of spent) {
    const [kind, frames, step] = releases[card.id];
    const knives = card.id === 'veil-knives' && exchangeMoves?.['riposte-cross'];
    const poses = knives ? [knives[3], knives[4], knives[5]] : frames.map(index => doctrinePose(kind, index));
    for (const [i, pose] of poses.entries()) {
      if (overlap && !i && cursor === rest.t) rest.pose = pose;
      else cue(cursor + i * step, 'pose', { actor: 'hero', pose });
      if (i === 1) cue(cursor + step, 'cardRelease', { pose, school: card.id, card: card.kind });
    }
    cursor += poses.length * step;
  }
  cue(cursor, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return Math.max(t, cursor);
}
