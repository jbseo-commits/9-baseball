// A capstone owns the space between the turn of the planted foot and
// the next action. Distance in the resolver stays on its original lane.
// Per move: space taken on the pivot, duration of the rush, height of the
// crossing step, follow-through beyond contact and height of the return.
const moves = {
  'scarfBreak-breach': [62, .149, 8, 28, 14],
  'scarfBreak-tempo': [39, .127, 6, 13, 6],
  'ironPoint-rip': [54, .141, 5, 24, 9],
  'ironPoint-crush': [36, .176, 15, 16, 4],
  'hookReap-crush': [60, .163, 4, 38, 9],
  'hookReap-rip': [43, .126, 8, 19, 7],
};
const unit = n => Math.min(1, Math.max(0, n));
const curve = n => unit(n) ** 2 * (3 - 2 * unit(n));
const arc = n => 4 * unit(n) * (1 - unit(n));

// Work from the resolved poses, including any earlier release of a guard.
// Never change a shot or a damage cue. A charge is cancelled if a different
// action takes the interval, even if the name of the next card is identical.
export function masteryStrides(cues, poses) {
  const steps = [];
  let entry;
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (cue.type === 'pose' && cue.actor === 'hero') {
      const mark = poses[cue.pose];
      if (mark?.kind !== entry?.kind) entry = null;
      if (mark?.phase === 'turn' && !entry) entry = { kind: mark.kind, t: cue.t };
    }
    if (cue.type !== 'fx' || !cue.flourish) continue;
    const hit = poses[cue.pose];
    const kind = hit?.kind;
    if (cue.flourish !== 'strike' && kind !== 'scarfBreak-tempo') continue;
    if (!Object.hasOwn(moves, kind) || kind !== entry?.kind) continue;
    let end = cue.t, release;
    for (let j = i + 1; j < cues.length; j++) {
      const next = cues[j];
      if (next.type === 'camera' && next.mode === 'plan') { end = next.t; break; }
      if (next.type === 'dash' && next.who !== 'archer') { end = next.t; break; }
      if (next.type !== 'pose' || next.actor !== 'hero') continue;
      const mark = poses[next.pose];
      end = next.t;
      if (mark?.kind !== kind || mark.phase !== 'recover') break;
      release ??= next.t;
    }
    if (release && end > release + .1 && cue.t - entry.t > .22) {
      steps.push({ kind, begin: entry.t, at: cue.t, release, end, hit });
    }
    entry = null;
  }
  return steps;
}

// Only the gap left after a real lane advance needs to be crossed. Solve
// against the original facing and body centre, before the enemy recoils.
export function strideReach(mark, scale, pivot, gap) {
  // Bloodless Step raises the sword behind the shoulder to change guard.
  // Its distance comes entirely from the actual lane advance.
  if (mark.kind === 'scarfBreak-tempo') return 0;
  const reach = (mark.track - pivot + (mark.edges[0][0] - mark.sole[0]) * (mark.paintScale ?? 1)) * scale;
  // The low hook catches the leading rim of the shield. Carry the final
  // 14 pixels through the sweep after the stop, not into the wind-up.
  const inset = mark.kind === 'hookReap-crush' ? 26 : 12;
  return Math.max(0, Math.min(160, gap - reach - inset));
}

export function readStride(step, time, space, reach) {
  const { kind, begin, at, release, end } = step;
  if (time < begin || time >= end) return null;
  const [back, run, up, through, lift] = moves[kind];
  // The rear foot moves on the turn. The last part of the crouch is
  // stationary, then a short bounding step carries the body into the hit.
  const takeoff = at - run;
  const pivot = unit((time - begin) / ((takeoff - begin) * .84));
  const rush = unit((time - takeoff) / run);
  const coil = curve(pivot) * (1 - curve(rush));
  const load = Math.min(back, Math.max(0, space));
  const exit = unit((time - release) / (end - release));
  // A grounded hook drags forward for longer than the swordsman's thrust.
  const turn = kind.startsWith('hook') ? .45 : .34;
  const push = curve(exit / turn);
  const backstep = unit((exit - turn) / (1 - turn));
  const settle = 1 - curve(backstep);
  const carry = (reach * curve(rush) + through * push) * settle;
  // Keep the loaded drawing clear of the opponent's silhouette. The last
  // planted step lands on the same update as the strike drawing, even
  // when the previous frame is just one millisecond before the hit.
  const reserve = kind === 'hookReap-crush' ? 31 : kind === 'scarfBreak-breach' ? 29 : 0;
  const plant = time < at ? Math.min(reserve, .6 * (reach + load)) * curve(rush) : 0;
  const dx = carry - load * coil - plant;
  const height = arc(rush) * (up + reach * .04) + lift * arc(backstep);
  return { dx, dy: -height, lift: height, coil, push: push * settle, rush, backstep };
}
