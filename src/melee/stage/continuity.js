import { wardPose } from '../art/wards.js';
import { cutGather } from './cut-motion.js';

// Spend the recovery already paid for by the last shot. A direct cut
// pins its support foot, so let the knockback travel home first.
export function joinCut(cues, cue, freezes, fighter) {
  const pass = cues.find(c => c.type === 'cutPass');
  if (!pass) return;
  const contact = cues.findLast(c => c.type === 'contact' && c.t < pass.t);
  if (!contact || contact.finisher) return;
  const evade = contact.kind === 'evade';
  const poses = cues.filter(c => c.type === 'pose' && c.actor === 'hero'
    && (c.t >= contact.t || (evade && c.pose === 'hero-step-back' && c.t >= contact.t - .161))
    && c.t < pass.t).sort((a, b) => a.t - b.t);
  const rest = poses.pop();
  const last = poses.at(-1);
  if (rest?.pose !== 'hero-ready' || !last) return;
  const first = cues.find(c => c.t === pass.t && c.pose?.startsWith('hero-cut-load-'));
  if (!first) return;
  let start = rest.t;
  // Motion clips can contain a copy of the idle cel before the explicit
  // ready cue. Keep the actual step or raised weapon through that tail.
  if (last.pose === 'hero-counter') last.hold = .18;
  if (evade) {
    if (last.pose === 'hero-step-back') last.hold = fighter === 'liv' ? .1 : .33;
    // A sidestep still has horizontal travel after the danger passes.
    // Use an unpinned low guard to finish the step before planting again.
    rest.pose = 'hero-guard-low';
    const step = cues.find(c => c.type === 'knock' && c.actor === 'hero' && Math.abs(c.t - contact.t + .16) < .002);
    start = Math.max(rest.t + .115, step ? step.t + step.dur : rest.t);
  } else if (last.pose.startsWith('hero-hit-')) {
    // Both hurt clips fall back to idle on their own. Let Liv show her
    // second drawing (100 ms), then hold until the weight is back on foot.
    last.hold = .15;
    const recoil = cues.find(c => c.type === 'knock' && c.actor === 'hero' && c.t === last.t);
    const stop = freezes.find(f => f.t === last.t)?.d ?? 0;
    start = last.t + stop + Math.max(.16, (recoil?.dur ?? 0) * .88);
  } else if (contact.kind === 'parry' && !contact.pierceGuard) {
    // A returning arrow can arrive after the ward. Keep the full catch,
    // counter and hit-stop before moving the leading hand away.
    const hit = cues.findLast(c => c.type === 'hp' && c.t >= contact.t && c.t < rest.t);
    const stop = hit && freezes.find(f => f.t === hit.t);
    if (stop) start = Math.min(rest.t, Math.max(last.t + .1, hit.t + stop.d + .16));
  }
  if (!evade) cues.splice(cues.indexOf(rest), 1);
  const path = cutGather(fighter, contact, first.pose);
  const span = Math.min(pass.t - start, path.length * (evade ? .17 : .105));
  const count = Math.min(path.length, Math.floor(span / .055));
  if (count < 1) return;
  path.slice(-count).forEach((pose, i) => {
    cue(pass.t - span * (count - i) / count, 'pose', { actor: 'hero', pose });
  });
}

// Fit the release into the existing recovery window. Do not advance a strike,
// move a contact, or interrupt the counter, even if the next strike is fatal.
export function joinDefense(cues, start, defense, liveDefense) {
  const beat = [...cues].reverse().find(c => c.type === 'contact');
  if (!beat) return;
  const zone = beat.zone;
  const caught = beat.kind === 'parry' || beat.kind === 'guard';
  const motion = caught && defense?.shot === beat.shot ? defense : null;
  const ward = liveDefense?.[zone];
  const release = beat.kind === 'guard' && motion && ward?.guard ? ward.guard.exit : ward?.recover;
  const preceding = cues.filter(c => c.actor === 'hero' && c.type === 'pose'
    && c.t >= beat.t && c.t <= start + .001).sort((a, b) => a.t - b.t);
  const last = preceding.at(-1);
  const side = motion?.direction ?? (zone % 3 === 0 ? -1 : 1);
  const height = Math.floor((zone ?? 4) / 3);
  const into = motion?.linked || motion?.modifiers?.length || motion?.trained;
  // Change the loaded side of a linked technique. The artist's first pivot,
  // boot registrations and edge anchors still follow this bridge intact.
  const pivot = height * 3 + (side < 0 ? 0 : 2);
  const prep = liveDefense?.[into ? pivot : zone]?.prepare;
  const take = caught ? release : liveDefense?.[height * 3 + 1]?.prepare;
  if (!take) return;
  if (last?.pose === 'hero-ready') last.pose = take;
  const free = start - Math.max(last?.t ?? 0, beat.t);
  if (free < .145) return;
  const frame = caught && prep && (into || motion?.change) ? prep : take;
  const dur = Math.min(free - .055, into ? .135 : .097);
  const at = Math.round((start - dur) * 1000) / 1000;
  // A cancelled volley can leave a long wait before the rotation. Shift
  // weight once, then settle back on the actual side that defended.
  if (free > .36) {
    const pose = liveDefense?.[zone]?.handoff?.[2 - height] ?? take;
    if (pose) cues.push({ t: Math.round((start - .307) * 1000) / 1000, type: 'pose', actor: 'hero', pose });
  }
  if (free > .36 || frame !== last?.pose) cues.push({ t: at, type: 'pose', actor: 'hero', pose: frame });
  cues.push({ t: at, type: 'wardWeight', dur, dx: -side * (into ? 4 : 2),
    rot: -side * .025, dip: [.025, .047, .065][height] ?? .04 });
}

// Use only the open space between two resolved catches. No added hit,
// sweep or counter. The authored entry of the next shot owns its last frames.
export function recoverBetweenShots(cues, cue, liveDefense) {
  if (!liveDefense) return;
  const order = [...cues].sort((a, b) => a.t - b.t);
  const contacts = order.filter(c => c.type === 'contact');
  const poses = order.filter(c => c.actor === 'hero' && c.type === 'pose');
  for (let i = 1; i < contacts.length; i++) {
    const prev = contacts[i - 1], next = contacts[i];
    if (!['guard', 'parry'].includes(prev.kind) || prev.finisher || prev.ground) continue;
    const from = liveDefense[prev.zone], to = liveDefense[next.zone];
    if (!from?.handoff || !to || !next.contactPose || next.ground) continue;
    // A counter can end well after the catch. Wait until its last drawing,
    // and never extend a movement into the next exchange or a dash.
    const interval = poses.filter(p => p.t >= prev.t && p.t < next.t);
    // A heavy draw leaves enough time to settle a high counter before
    // the knee block. Don't insert a drawing into a quick volley or dash.
    if (next.red && prev.kind === 'parry' && next.directArrow && prev.zone < 3 && next.zone >= 6) {
      const cut = interval.findLastIndex(p => p.pose === 'hero-counter');
      const ward = interval[cut + 1], set = interval[cut + 2];
      if (cut >= 0 && ward?.pose === wardPose(prev.zone) && set &&
          set.t - ward.t >= .52 && set.t - ward.t < .84 &&
          !order.some(c => c.type === 'dash' && c.t >= ward.t && c.t < set.t)) {
        const at = ward.t + (set.t - ward.t) * .44;
        cue(at, 'pose', { actor: 'hero', pose: 'hero-guard-mid', betweenShots: true });
        cue(at, 'wardWeight', { dx: -5, rot: -.03, dip: .053, dur: set.t - at });
        continue;
      }
    }
    const guard = prev.kind === 'guard' && from.guard;
    const exit = interval.findLastIndex(p => p.pose === from.recover || p.pose === from.contact || p.pose === guard?.press);
    if (exit < 0) continue;
    const last = interval[exit], entry = interval[exit + 1];
    if (!entry || entry.t < next.t - .25) continue;
    if (order.some(c => c.type === 'dash' && c.who !== 'archer' && c.t >= last.t && c.t < entry.t)) continue;
    const span = entry.t - last.t;
    if (last.pose === guard?.press && span >= .16 && span < .84) {
      if (from.defenseSlots[guard.exit] !== from.defenseSlots[entry.pose]) {
        cue(last.t + Math.min(.135, span / 2), 'pose', { actor: 'hero', pose: guard.exit, betweenShots: true });
      }
      continue;
    }
    if (span < .84) continue;
    const side = prev.zone % 3 === 0 ? -1 : 1;
    const height = Math.floor(next.zone / 3);
    // Unwind the planted foot, bring both hands back to centre, then
    // anticipate high or low. Do not replay the next handoff or flash idle.
    // Regional braces at the brow and knee reuse their release tile.
    // The inside step has its own drawing, distinct from both and mid guard.
    const step = guard?.exit ?? (from.regional ? liveDefense[3]?.prepare : from.prepare);
    const reclaim = last.pose === from.contact ? from.recover : step;
    const load = height === 2 ? from.handoff[0] : from.handoff[2];
    const centre = 'hero-guard-mid';
    const choices = span < 1.38 ? [reclaim, centre] : [reclaim, centre, load === entry.pose ? to.prepare : load];
    // A middle parry can already recover to centre. Allocate time only
    // after de-duplicating, or a skipped drawing leaves a double hold.
    const drawing = name => from.defenseSlots?.[name] ?? name;
    const seen = new Set([drawing(last.pose), drawing(entry.pose)]);
    const changes = [];
    for (const name of choices) {
      if (!name || seen.has(drawing(name))) continue;
      seen.add(drawing(name));
      changes.push(name);
    }
    for (const [index, frame] of changes.entries()) {
      const at = last.t + span * (index + 1) / (changes.length + 1);
      cue(at, 'pose', { actor: 'hero', pose: frame, betweenShots: true });
      cue(at, 'wardWeight', { dx: (index ? 2 : -3) * side, rot: (index ? .012 : -.023) * side,
        dip: index === 0 ? .042 : .022, dur: Math.min(.36, span / (changes.length + 1) - .025) });
    }
  }
}

export function holdVictory(cues) {
  const down = cues.find(c => c.pose === 'archer-down');
  if (!down) return;
  const last = cues.filter(c => c.actor === 'hero' && c.type === 'pose' && c.t <= down.t)
    .sort((a, b) => a.t - b.t);
  while (last.length > 1 && last.at(-1).pose === 'hero-ready') {
    cues.splice(cues.indexOf(last.pop()), 1);
  }
}
