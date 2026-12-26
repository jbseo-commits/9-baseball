// Registered sheet slots. A solo and a linked cut share the same contact
// drawing. In a chain the first card starts the turn, a third card lets
// the middle one change the transfer, and the last settles the feet.
// The strongest cut supplies the single contact the resolver paid for.
function move(rank, load, hit, out, open, transfer, exit, foot) {
  return { rank, load, hit, out, open, transfer, exit, foot };
}

// Keep the last two preparations behind the contact edge so the feet
// can approach smoothly right up to the strike, even next to a large foe.
// Footwork: rearward load, rise into contact, lift out, forward carry.
// Keep the two launch combinations' original turns and lifted releases.
const cuts = {
  hero: {
    quickCut: move(0, [16, 4, 45], 6, [7, 0, 15, 16],
      [38, 45, 34], [17, 28, 20], [23, 7, 6, 5, 31, 32, 8], [4, 3, 5, 2]),
    woundCut: move(3, [16, 44, 36, 30], 9, [19, 32, 10, 15],
      [46, 39, 19], [10, 28, 20], [47, 21, 26, 27, 44, 32, 8], [13, 1, 4, 9]),
    edgeBurst: move(2, [4, 17, 34, 35], 47, [31, 32, 16, 0],
      [4, 33, 35], [17, 45, 34], [31, 18, 34, 33, 45, 28, 16], [16, 9, 9, 6]),
    cleave: move(5, [0, 2, 1, 24, 25], 26, [27, 44, 16, 5],
      [15, 2, 1], [15, 25, 24], [21, 44, 39, 19, 31, 16, 8], [14, 19, 4, 5]),
    heroLunge: move(1, [16, 28, 45, 20], 22, [47, 31, 5, 0],
      [34, 35, 45], [17, 28, 20], [23, 43, 25, 40, 34, 33, 8], [6, 6, 12, 0]),
    heroMoon: move(4.5, [8, 28, 45, 20], 46, [47, 31, 5, 0],
      [38, 28, 45], [17, 28, 20], [23, 3, 25, 40, 34, 33, 8], [5, 0, 0, 0]),
    heroRelease: move(4, [8, 28, 36, 20], 21, [19, 47, 5, 15],
      [8, 28, 45], [38, 45, 20], [19, 47, 22, 7, 0, 15, 16], [21, 2, 15, 11]),
    heroOath: move(6, [32, 44, 19, 20, 45], 7, [23, 3, 43, 2],
      [10, 44, 46], [19, 20, 45], [23, 3, 43, 42, 25, 2, 15], [24, 4, 18, 14]),
  },
  liv: {
    quickCut: move(0, [16, 17, 45], 6, [7, 2, 0, 32],
      [38, 44, 34], [35, 17, 20], [19, 36, 46, 44, 35, 33, 32], [5, 3, 6, 4]),
    woundCut: move(3, [10, 8, 17, 20], 11, [9, 8, 10, 16],
      [10, 8, 39], [47, 17, 20], [19, 8, 10, 34, 33, 32, 16], [11, 1, 3, 6]),
    edgeBurst: move(1, [18, 34, 45, 17], 22, [7, 2, 4, 15],
      [18, 33, 35], [35, 45, 17], [10, 23, 43, 40, 34, 35, 33], [17, 12, 11, 7]),
    cleave: move(5, [0, 2, 24, 17, 42], 26, [27, 36, 8, 10, 16],
      [0, 2, 1], [10, 17, 42], [19, 36, 39, 44, 8, 10, 32], [14, 18, 4, 6]),
    livSweep: move(4, [8, 19, 17, 20], 21, [19, 47, 10, 16],
      [46, 39, 19], [35, 17, 20], [19, 47, 6, 7, 2, 0, 32], [6, 6, 12, 0]),
    livReap: move(2, [4, 45, 17, 20], 30, [9, 8, 5, 4],
      [16, 47, 19], [8, 17, 20], [19, 5, 18, 33, 34, 35, 32], [7, 2, 6, -14]),
    livStorm: move(5.5, [8, 19, 21, 17, 45], 46, [23, 3, 43, 2, 4],
      [2, 44, 46], [19, 17, 45], [23, 3, 41, 40, 2, 0, 16], [21, 5, 18, 10]),
    livHarvest: move(6, [8, 19, 21, 17, 45], 7, [23, 3, 43, 2, 4],
      [29, 44, 46], [19, 17, 45], [23, 3, 41, 42, 2, 0, 16], [23, 4, 18, 12]),
  },
};

// A single transfer in a three-card turn. No extra pause, damage or
// sound. These cels clear the last opening and the final two load cels.
const bridge = {
  hero: { quickCut: 5, woundCut: 32, edgeBurst: 33, cleave: 15, heroLunge: 16, heroMoon: 4, heroRelease: 8, heroOath: 31 },
  liv: { quickCut: 10, woundCut: 8, edgeBurst: 31, cleave: 2, livSweep: 38, livReap: 26, livHarvest: 44, livStorm: 4 },
};

// A back view takes up the lateral change before turning to face left.
// Going straight from the right lunge to cell 37 moves the head 45–49px.
const gather = {
  hero: { upper: [10, 16, 36], low: [44, 32, 36], step: [44, 32, 36] },
  liv: { upper: [10, 8, 36], low: [8, 11, 36], step: [8, 9, 36] },
};
/** 달빛 관통은 다가가지 않는다. 반걸음만 딛고 빛이 나머지 거리를 간다. */
export const holdGround = (move, dx) => move === 'heroMoon' ? Math.min(dx, 14) : dx;
export const cutPose = (slot, phase) => 'hero-cut-' + phase + '-' + slot;

export function cutGather(id, contact, first) {
  const slots = gather[id][contact.kind === 'evade' ? 'step' : contact.zone >= 6 ? 'low' : 'upper'];
  const path = first === cutPose(38, 'load') ? slots : slots.slice(0, id === 'hero' && first === cutPose(15, 'load') ? 1 : 2);
  return path.map(slot => cutPose(slot, 'load')).filter(name => name !== first);
}

export function cutDrawings(id) {
  if (!cuts[id]) return [];
  const phases = { load: new Set([40]), strike: new Set(), recover: new Set([31, 32]) };
  for (const path of Object.values(gather[id])) path.forEach(slot => phases.load.add(slot));
  for (const { load, hit, out, open, transfer, exit } of Object.values(cuts[id])) {
    [...load, ...open, ...transfer].forEach(i => phases.load.add(i));
    phases.strike.add(hit);
    [...out, ...exit].forEach(i => phases.recover.add(i));
  }
  for (const slot of Object.values(bridge[id])) phases.load.add(slot);
  return Object.entries(phases).flatMap(([phase, slots]) =>
    Array.from(slots, slot => ({ phase, slot, name: cutPose(slot, phase) })));
}

function intent(kind) {
  if (kind === 'quickCut') return 'quick';
  if (kind === 'livSweep' || kind === 'woundCut') return 'low';
  if (['cleave', 'heroOath', 'livHarvest', 'livStorm'].includes(kind)) return 'heavy';
  return 'drive';
}

const SPIN_WIND = .33; // 이어 그린 준비 동작에 필요한 시간(초)
export const REEL_CUTS = Object.freeze({
  hero: ['cleave', 'quickCut', 'heroLunge', 'edgeBurst', 'woundCut', 'heroRelease', 'heroOath', 'heroMoon'],
  liv: ['cleave', 'quickCut', 'livSweep', 'edgeBurst', 'woundCut', 'livReap', 'livHarvest', 'livStorm'],
});

export function cutScore(id, event, reduced) {
  if (!cuts[id]) return null;
  const { kinds = [], enemyDamage } = event;
  const book = cuts[id];
  const fallback = id === 'hero' ? 'heroLunge' : 'edgeBurst';
  const recipe = kinds.length ? kinds.map(k => Object.hasOwn(book, k) ? k : fallback) : [fallback];
  const order = recipe.map(intent);
  const overhead = order.includes('heavy');
  const heavy = event.heavy ?? overhead;
  const style = overhead ? 'heavy' : order.includes('low') ? 'low' : heavy ? 'heavy' : order.includes('drive') ? 'drive' : 'quick';
  // A heavy low hook keeps the low timing. Missing cards in legacy
  // replays use the fallback drawing and its corresponding duration.
  const lead = recipe.reduce((a, b) => book[a].rank >= book[b].rank ? a : b);
  const { load: enter, hit, out, transfer } = book[lead];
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
    const open = book[recipe[0]].open;
    const handoff = recipe.length === 3 ? bridge[id][recipe[1]]
      : open[2] === transfer[0] ? bridge[id][lead] : transfer[0];
    const start = [...open, handoff, transfer[1], transfer[2]];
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
    const exit = book[recipe.at(-1)].exit;
    const timing = id === 'hero' ? [67, 50, 50, 50, 50, 60, 99]
      : style === 'low' ? [85, 57, 51, 53, 56, 67, 106] : [53, 50, 50, 50, 50, 50, 74];
    exit.forEach((slot, i) => draw(slot, 'recover', timing[i]));
  } else {
    const exit = reduced ? [id === 'hero' ? 32 : 31] : out;
    exit.forEach((slot, i) => draw(slot, 'recover', i === 0 ? 78 : i === exit.length - 1 ? 100 : 65));
  }
  // 영상에서 옮긴 동작이 있는 카드는 이어 그린 그림으로 (가안, art/reel.js). 시각은 위에서 정한 그대로이고,
  // 연계에서는 앞 카드의 여는 자세 뒤부터 이어진다. 그 동작이 없는 화면은 pose를 그대로 그린다.
  if (REEL_CUTS[id].includes(lead) && !reduced) {
    const from = poses.findLastIndex(p => p.at <= hitAt / 1000 - SPIN_WIND);
    const contact = poses.findIndex(p => p.pose === impact);
    poses.forEach((p, i) => {
      if (i < Math.max(0, from)) return;
      p.reel = lead;
      p.beat = i === Math.max(0, from) ? 'wind' : i === contact ? 'cut' : 'keep';
      if (p.beat === 'wind') p.lead = hitAt / 1000 - p.at;
    });
  }
  // Scene time schedules poses. Body travel is on the actor clock, which
  // loses exactly the contact hold and therefore cannot drift in hit-stop.
  const travel = {
    impact, power, linked, fighter: id, move: lead, count: kinds.length, wind: (hitAt - (heavy ? 185 : 151)) / 1000,
    land: hitAt / 1000, leave: (time - stop - 230) / 1000,
    end: (time - stop) / 1000, miss: enemyDamage <= 0,
  };
  return { poses, travel, power, hit: hitAt / 1000, hold: stop / 1000, end: time / 1000 };
}

const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

// The lane changes in depth during a lunge. Remove only the airborne
// part of the offset so the shadow and the flare stay on the same floor.
export function cutFloor(actor) {
  const step = actor.plant && actor.cutTravel;
  return step ? actor.y + step.dy + step.lift : actor.y;
}

// Solve the tip from the planted boot rather than travelling a fixed fraction
// of the screen. The tactical lane, including any pending step, never changes.
export function cutOffset(cut, elapsed, root, mark, target, pivot) {
  if (elapsed >= cut.end || elapsed < 0) return null;
  const reach = ((mark.track - pivot) + (mark.edges[0][0] - mark.sole[0]) * (mark.paintScale ?? 1)) * root.k;
  const dx = holdGround(cut.move, Math.max(-12, target.x - root.x - reach - (cut.miss ? 32 : 2)));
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
  const [load, jump, spring, carry] = cuts[cut.fighter]?.[cut.move]?.foot ?? [6, 6, 12, 0];
  const lift = unit(Math.abs(dx) / 120) * (jump * Math.sin(Math.PI * approach) ** 2 + spring * Math.sin(Math.PI * back) ** 2);
  // Weight passes the front boot only after the frozen contact. A reaping
  // hook instead pulls back towards the hip. Restore the lane on release.
  const follow = cut.miss ? 0 : smooth(unit((elapsed - cut.land) / .16)) * (1 - smooth(back));
  return { dx: dx * weight - load * pull + carry * follow, dy: dy * weight - lift, weight, lift };
}
