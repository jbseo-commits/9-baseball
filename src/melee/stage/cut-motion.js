// One resolved strike can spend more than one card. The extra drawing is
// a turn of the body before contact, never an extra hit or a second HP cue.
// Indices address the registered four-column battle sheets.
const cuts = {
  hero: {
    quick: [[16, 28, 20], 22, [23, 7, 31, 32]],
    low: [[16, 36, 28, 20], 22, [23, 43, 31, 32]],
    drive: [[15, 9, 28, 20], 22, [6, 5, 31, 32]],
    heavy: [[40, 41, 24, 25, 42], 6, [21, 26, 27, 32]],
  },
  liv: {
    quick: [[16, 17, 20], 6, [47, 19, 32, 31]],
    low: [[8, 9, 36, 20], 21, [19, 47, 6, 31]],
    drive: [[17, 18, 45, 20], 22, [7, 6, 5, 31]],
    heavy: [[40, 41, 24, 25, 42], 22, [47, 21, 19, 32, 31]],
  },
};
const pivot = [37, 38, 39];
// Already crouched after a low blow, the swordsman brings the point
// back under the hip. Liv gathers the far hook with her trailing hand.
// These cells stop just before the pivot, never in a striking pose.
const gather = {
  hero: { upper: [10, 16, 36], low: [44, 32, 36], step: [44, 32, 36] },
  liv: { upper: [10, 16, 20], low: [8, 16, 20], step: [8, 9, 20] },
};

export function cutGather(id, contact, first) {
  const slots = gather[id][contact.kind === 'evade' ? 'step' : contact.zone >= 6 ? 'low' : 'upper'];
  // A single card goes straight into its own load without the reverse turn.
  const path = first === cutPose(pivot[0], 'load') ? slots : slots.slice(0, 2);
  return path.map(slot => cutPose(slot, 'load')).filter(name => name !== first);
}
// A linked strike carries the same impulse through the far shoulder.
// Keep the front knee loaded through the lift, change feet in the turn,
// then give the last four drawings to the step back into the lane.
const followThrough = {
  hero: [23, 43, 25, 34, 35, 33, 8, 4],
  liv: [47, 22, 23, 43, 40, 34, 35, 33, 32],
};
export const cutPose = (slot, phase) => 'hero-cut-' + phase + '-' + slot;

export function cutDrawings(id) {
  if (!cuts[id]) return [];
  const phases = { load: new Set(pivot), strike: new Set(), recover: new Set(followThrough[id]) };
  for (const path of Object.values(gather[id])) path.forEach(slot => phases.load.add(slot));
  for (const [load, hit, exit] of Object.values(cuts[id])) {
    load.forEach(i => phases.load.add(i));
    phases.strike.add(hit);
    exit.forEach(i => phases.recover.add(i));
  }
  return Object.entries(phases).flatMap(([phase, slots]) =>
    Array.from(slots, slot => ({ phase, slot, name: cutPose(slot, phase) })));
}

export function cutScore(id, event, reduced) {
  if (!cuts[id]) return null;
  const { kinds = [], enemyDamage } = event;
  const overhead = kinds.some(k => ['cleave', 'heroOath', 'livHarvest'].includes(k));
  // A heavy low sweep keeps its own arc. Weight controls the hold and
  // acceleration, the card controls which shoulder and foot lead.
  const heavy = event.heavy ?? overhead;
  const low = kinds.some(k => ['livSweep', 'woundCut'].includes(k));
  const style = overhead ? 'heavy' : low ? 'low' : heavy ? 'heavy' : kinds.some(k => k !== 'quickCut') ? 'drive' : 'quick';
  const [enter, hit, out] = cuts[id][style];
  const chain = kinds.length > 1;
  const coil = chain ? [...pivot, ...enter] : enter;
  const poses = [];
  let time = 0;
  function draw(i, phase, span) {
    poses.push({ pose: cutPose(i, phase), at: time / 1000 });
    time += span;
  }
  const power = heavy || enemyDamage >= 16 ? 3 : chain || style !== 'quick' || enemyDamage >= 8 ? 2 : 1;
  const linked = chain && !reduced && enemyDamage > 0;
  const stop = enemyDamage <= 0 ? 0 : reduced ? 32 : linked ? 72 : [0, 64, 79, 102][power];
  const start = reduced ? [enter[0]] : coil;
  start.forEach((slot, i) => draw(slot, 'load', !i ? 104 : i === start.length - 1 ? 55 : 61));
  const hitAt = time;
  const impact = cutPose(hit, 'strike');
  draw(hit, 'strike', stop + (reduced ? 106 : linked ? 32 : 54 + 8 * power));
  if (linked) {
    const sequence = followThrough[id];
    const first = id === 'liv' && hit !== 21 ? 2 : 0;
    for (let i = first; i < sequence.length; i++) {
      const left = sequence.length - i;
      draw(sequence[i], 'recover', left === 1 ? 80 : left <= 4 ? 50 : 49);
    }
  } else {
    const exit = reduced ? [out.at(-1)] : out;
    exit.forEach((slot, i) => draw(slot, 'recover', i === 0 ? 78 : i === exit.length - 1 ? 100 : 65));
  }
  // Scene time schedules poses. Body travel is on the actor clock, which
  // loses exactly the contact hold and therefore cannot drift in hit-stop.
  const travel = {
    impact, power, linked, wind: (hitAt - (heavy ? 185 : 151)) / 1000,
    land: hitAt / 1000, leave: (time - stop - 230) / 1000,
    end: (time - stop) / 1000, miss: enemyDamage <= 0,
  };
  return { poses, travel, power, hit: hitAt / 1000, hold: stop / 1000, end: time / 1000 };
}

const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

// Solve the tip from the planted boot rather than travelling a fixed fraction
// of the screen. The tactical lane, including any pending step, never changes.
export function cutOffset(cut, elapsed, root, mark, target, pivot) {
  if (elapsed >= cut.end || elapsed < 0) return null;
  const reach = ((mark.track - pivot) + (mark.edges[0][0] - mark.sole[0]) * (mark.paintScale ?? 1)) * root.k;
  const dx = Math.max(-12, target.x - root.x - reach - (cut.miss ? 32 : 2));
  // Only bias a high line of attack. A deliberate low hook must keep the
  // boot on the target's lane rather than fly up to its chest.
  const floor = Math.max(-18, Math.min(3, target.feetY - root.y));
  const edgeHeight = (mark.sole[1] - mark.edges[0][1]) * root.k;
  const dy = edgeHeight > 79 && Number.isFinite(target.y)
    ? Math.max(floor, Math.min(0, target.y - root.y + 1 + edgeHeight)) : floor;
  const approach = unit((elapsed - cut.wind) / (cut.land - cut.wind));
  const back = unit((elapsed - cut.leave) / (cut.end - cut.leave));
  const weight = smooth(approach) - smooth(back);
  const pull = Math.sin(Math.PI * unit(elapsed / cut.wind));
  const lift = unit(Math.abs(dx) / 120) * (6 * Math.sin(Math.PI * approach) + 12 * Math.sin(Math.PI * back));
  const load = Math.sin(.5 * Math.PI * approach) ** 2 * unit((cut.land - elapsed) / .024);
  return { dx: dx * weight - 6 * pull - 12 * load, dy: dy * weight - lift, weight, lift };
}
