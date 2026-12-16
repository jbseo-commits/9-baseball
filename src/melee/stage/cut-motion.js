// A cut spends all selected cards at one contact. Each number is a drawing
// on the fighter's registered sheet, with its own foot, edge and nine sockets.
// Single card: [load, contact, release]. Keep the original contact poses.
const cuts = {
  hero: {
    quick: [[16, 28, 20], 22, [23, 7, 0, 10]],
    low: [[19, 36, 28, 20], 22, [47, 31, 44, 32]],
    drive: [[15, 16, 28, 20], 22, [6, 5, 0, 15]],
    heavy: [[17, 34, 40, 41, 43], 6, [22, 21, 27, 44]],
  },
  liv: {
    quick: [[16, 17, 45], 6, [7, 2, 0, 32]],
    low: [[8, 11, 36, 20], 21, [19, 47, 10, 16]],
    drive: [[18, 35, 45, 20], 22, [7, 6, 5, 32]],
    heavy: [[17, 34, 40, 41, 43], 22, [6, 47, 19, 8, 10]],
  },
};

// The opening card sets the footwork. A short cut first turns low on the
// back foot. Opening with a drive rolls the shoulder over the planted knee.
// The finishing card carries the edge out of contact, then recovers balance.
const phrases = {
  hero: {
    quick: [[38, 45, 34, 17, 28, 20], [23, 7, 6, 5, 31, 32, 8]],
    low: [[46, 39, 19, 36, 28, 20], [47, 21, 26, 27, 44, 32, 8]],
    drive: [[34, 35, 45, 17, 28, 20], [23, 43, 25, 40, 34, 33, 8]],
    heavy: [[35, 34, 40, 41, 25, 43], [22, 21, 26, 27, 44, 32, 8]],
  },
  liv: {
    quick: [[38, 44, 34, 35, 17, 20], [19, 36, 46, 44, 35, 33, 32]],
    low: [[46, 39, 11, 9, 36, 20], [19, 47, 6, 7, 2, 0, 32]],
    drive: [[34, 40, 41, 17, 45, 20], [23, 43, 40, 34, 35, 33, 32]],
    heavy: [[35, 34, 40, 41, 24, 43], [6, 47, 19, 36, 46, 35, 32]],
  },
};

// A back view takes up the lateral change before turning to face left.
// Going straight from the right lunge to cell 37 moves the head 45–49px.
const gather = {
  hero: { upper: [10, 16, 36], low: [44, 32, 36], step: [44, 32, 36] },
  liv: { upper: [10, 8, 36], low: [8, 11, 36], step: [8, 9, 36] },
};
export const cutPose = (slot, phase) => 'hero-cut-' + phase + '-' + slot;

export function cutGather(id, contact, first) {
  const slots = gather[id][contact.kind === 'evade' ? 'step' : contact.zone >= 6 ? 'low' : 'upper'];
  const path = first === cutPose(38, 'load') ? slots : slots.slice(0, id === 'hero' && first === cutPose(15, 'load') ? 1 : 2);
  return path.map(slot => cutPose(slot, 'load')).filter(name => name !== first);
}

export function cutDrawings(id) {
  if (!cuts[id]) return [];
  const phases = { load: new Set(), strike: new Set(), recover: new Set([31, 32]) };
  for (const path of Object.values(gather[id])) path.forEach(slot => phases.load.add(slot));
  for (const [load, hit, exit] of Object.values(cuts[id])) {
    load.forEach(i => phases.load.add(i));
    phases.strike.add(hit);
    exit.forEach(i => phases.recover.add(i));
  }
  for (const [load, exit] of Object.values(phrases[id])) {
    load.forEach(i => phases.load.add(i));
    exit.forEach(i => phases.recover.add(i));
  }
  return Object.entries(phases).flatMap(([phase, slots]) =>
    Array.from(slots, slot => ({ phase, slot, name: cutPose(slot, phase) })));
}

function intent(kind) {
  if (kind === 'quickCut') return 'quick';
  if (kind === 'livSweep' || kind === 'woundCut') return 'low';
  if (['cleave', 'heroOath', 'livHarvest'].includes(kind)) return 'heavy';
  return 'drive';
}

export function cutScore(id, event, reduced) {
  if (!cuts[id]) return null;
  const { kinds = [], enemyDamage } = event;
  const order = kinds.map(intent);
  const overhead = order.includes('heavy');
  const heavy = event.heavy ?? overhead;
  const style = overhead ? 'heavy' : order.includes('low') ? 'low' : heavy ? 'heavy' : order.includes('drive') ? 'drive' : 'quick';
  const [enter, hit, out] = cuts[id][style];
  const chain = kinds.length > 1;
  const power = heavy || enemyDamage >= 16 ? 3 : chain || style !== 'quick' || enemyDamage >= 8 ? 2 : 1;
  const linked = chain && !reduced && enemyDamage > 0;
  const stop = enemyDamage <= 0 ? 0 : reduced ? 32 : linked ? 72 : [0, 64, 79, 102][power];
  const poses = [];
  let time = 0;
  function draw(i, phase, span) {
    poses.push({ pose: cutPose(i, phase), at: time / 1000 });
    time += span;
  }

  if (reduced) {
    const still = id === 'hero' ? { quick: 16, low: 16, drive: 15, heavy: 40 }
      : { quick: 16, low: 8, drive: 17, heavy: 40 };
    draw(still[style], 'load', 104);
  } else if (chain) {
    const opening = phrases[id][order[0]][0];
    // Route a rising swing through the back shoulder before lifting the
    // hands. Splicing a low crouch straight to the crown skips that turn.
    const rise = { quick: opening, low: [46, 35, 40], drive: [34, 35, 40], heavy: opening }[order[0]];
    const start = style === 'heavy' ? [...rise.slice(0, 3), ...phrases[id].heavy[0].slice(3)] : opening;
    // Preserve the paid wind-up to the millisecond. Settle into the turn,
    // linger over the loaded leg, accelerate through the final two drawings.
    const span = { quick: 403, low: 464, drive: 464, heavy: 525 }[style];
    const weights = heavy ? [17, 16, 20, 22, 14, 11] : [19, 17, 18, 18, 15, 13];
    let pct = 0;
    start.forEach((slot, i) => {
      pct += weights[i];
      draw(slot, 'load', Math.round(span * pct / 100) - time);
    });
  } else {
    const timing = { quick: [94, 71, 55], low: [82, 81, 64, 54], drive: [92, 76, 62, 51], heavy: [70, 66, 79, 72, 55] }[style];
    enter.forEach((slot, i) => draw(slot, 'load', timing[i]));
  }
  const hitAt = time;
  const impact = cutPose(hit, 'strike');
  draw(hit, 'strike', stop + (reduced ? 106 : linked ? 32 : 54 + 8 * power));
  if (linked) {
    // Keep the same total release. A readable first follow-through, a quick
    // change of support, then a longer hold on the recovered silhouette.
    const exit = phrases[id][order.at(-1)][1];
    const timing = id === 'hero' ? [67, 50, 50, 50, 50, 60, 99]
      : hit === 21 ? [85, 57, 51, 53, 56, 67, 106] : [53, 50, 50, 50, 50, 50, 74];
    exit.forEach((slot, i) => draw(slot, 'recover', timing[i]));
  } else {
    const exit = reduced ? [id === 'hero' ? 32 : 31] : out;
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
  // Load once through the rear knee. Let both the step and the blade
  // reach zero velocity together, without a second shove in the last 24ms.
  const pull = smooth(unit(elapsed / cut.wind)) * (1 - smooth(approach));
  const lift = unit(Math.abs(dx) / 120) * (6 * Math.sin(Math.PI * approach) ** 2 + 12 * Math.sin(Math.PI * back) ** 2);
  return { dx: dx * weight - 6 * pull, dy: dy * weight - lift, weight, lift };
}
