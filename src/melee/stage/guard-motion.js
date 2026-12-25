// Row-major: card preview, exposed during flight, turn, last lift,
// recoil and recovery, then the two ends of the catching edge. The
// projection of the incoming shot is measured against this segment.
const guards = {
  hero: [
    [24, 4, 5, 31, 7, 2, [98, 83], [124, 60]],
    [1, 4, 5, 6, 2, 1, [99, 65], [122, 52]],
    [3, 17, 4, 5, 15, 7, [99, 91], [127, 62]],
    [17, 9, 19, 21, 5, 4, [92, 104], [123, 93]],
    [5, 16, 10, 4, 6, 0, [95, 93], [128, 93]],
    [6, 25, 24, 2, 7, 0, [107, 76], [119, 76]],
    [8, 4, 16, 19, 11, 16, [90, 103], [127, 131]],
    [9, 9, 19, 17, 5, 10, [92, 104], [126, 91]],
    [11, 15, 0, 10, 27, 19, [115, 111], [132, 128]],
  ],
  liv: [
    [24, 32, 4, 10, 2, 1, [90, 78], [117, 49]],
    [1, 15, 4, 5, 1, 24, [87, 56], [116, 41]],
    [2, 18, 32, 47, 0, 15, [91, 77], [116, 65]],
    [5, 45, 18, 16, 5, 16, [80, 90], [108, 73]],
    [4, 0, 16, 15, 4, 5, [84, 84], [114, 71]],
    [6, 32, 16, 7, 5, 10, [97, 76], [117, 75]],
    [9, 0, 10, 19, 36, 8, [71, 107], [105, 123]],
    [11, 10, 8, 18, 8, 10, [75, 91], [116, 91]],
    [8, 0, 4, 32, 9, 16, [93, 103], [127, 115]],
  ],
};

// At point-blank range the full pivot would put the face through the
// incoming shaft. Keep the head back until the hands have passed it.
const closeEntries = {
  hero: { 3: { turn: 8, load: 5 } },
  liv: { 1: { turn: 5, load: 24 }, 3: { open: 10, turn: 18, load: 16 } },
};

// Register only the artwork used here. Using a separate pose family keeps
// the attack clock, parry returns, and the approved nine-catch art intact.
export function guardPoses(id, register) {
  const rows = guards[id];
  if (!rows) return null;
  const names = new Map();
  function name(slot) {
    if (!names.has(slot)) {
      const pose = 'hero-guard-set-' + slot;
      register(pose, slot);
      names.set(slot, pose);
    }
    return names.get(slot);
  }
  function closeEntry(zone) {
    const entry = closeEntries[id]?.[zone];
    if (!entry) return;
    return { open: entry.open == null ? undefined : name(entry.open), turn: name(entry.turn), load: name(entry.load) };
  }
  return rows.map(([stance, open, turn, load, press, exit, a, b], zone) => ({
    stance: name(stance), open: name(open),
    close: closeEntry(zone),
    turn: name(turn), load: name(load), press: name(press), exit: name(exit), a, b,
  }));
}

export const planPose = move => move?.guard?.stance ?? move?.prepare;

// The next order can sit on the blade during a chest catch. Move only
// the label, keeping its leader anchored to the incoming body zone.
export function guardLabelY(x, y, width, a, b, current) {
  // The 13.5px order plates need a little air between their ink rims.
  const close = current && x < current.x + current.width + 2 && x + width + 2 > current.x;
  const clear = py => !close || Math.abs(py - current.y) >= 16;
  if (!a || !b || x + width < Math.min(a.x, b.x) - 5 || x > Math.max(a.x, b.x) + 5) {
    return clear(y) ? y : current.y + (y < current.y ? -16 : 16);
  }
  const at = px => a.x === b.x ? a.y :
    a.y + (b.y - a.y) * Math.max(0, Math.min(1, (px - a.x) / (b.x - a.x)));
  const l = a.x === b.x ? a.y : at(x - 5);
  const r = a.x === b.x ? b.y : at(x + width + 5);
  const top = Math.floor(Math.min(l, r) - 14), bottom = Math.ceil(Math.max(l, r) + 14);
  const preferred = y <= top || y >= bottom ? y : y - top < bottom - y ? top : bottom;
  if (clear(preferred)) return preferred;
  const above = Math.min(current.y - 16, top), below = Math.max(current.y + 16, bottom);
  return Math.abs(y - above) < Math.abs(below - y) ? above : below;
}

// Fit the weight shift into time already owned by this projectile. During
// rapid fire, sacrifice the turn before sacrificing the receiving pose.
export function braceGuard(cue, start, contact, move, motion, distance) {
  const { guard, handoff } = move;
  const span = contact - start;
  const row = Math.floor(motion.zone / 3);
  const side = motion.zone % 3 - 1;
  const pivot = motion.from != null && motion.ordered && motion.transfer === 1;
  const entry = distance === 'close' && guard.close;
  const turn = entry ? entry.turn : pivot && handoff ? handoff[1] : guard.turn;
  // At least one 60 Hz frame for the turn and two for the last lift.
  const two = span >= .056 - 1e-6;
  if (two) cue(start, 'pose', { actor: 'hero', pose: turn });
  const load = two ? contact - Math.min(motion.linked ? .052 : .044, span - .019) : start;
  cue(load, 'pose', { actor: 'hero', pose: entry ? entry.load : guard.load });
  // Press out on a sweep, sink the knee for a low catch. The tween is
  // back at neutral on the exact frame the arrow reaches its painted mark.
  const sweep = motion.shape === 'row';
  cue(load, 'wardWeight', {
    dx: side * (sweep ? 5 : 3), rot: side * (row === 2 ? .036 : .022),
    dip: [.012, .03, .055][row], dur: contact - load,
  });
}

// A volley gets one move in and out, not a zoom on each arrow. Any
// unblocked hit, counter or gap between volleys breaks the shot.
export function guardWindows(cues, defense) {
  const windows = [];
  let current;
  for (const c of cues) {
    if (c.type !== 'contact') continue;
    const move = defense?.[c.zone];
    if (c.kind !== 'guard' || !move?.guard || (!c.film && c.contactPose !== move.contact) || c.ground || c.pierceGuard) {
      current = null;
    } else if (current && c.t - current.last <= 1) {
      current.last = c.t;
    } else {
      current = { first: c.t, last: c.t };
      windows.push(current);
    }
  }
  return windows;
}
