// Row-major. Each entry turns the shoulders, sets the weapon, absorbs
// pressure, then recovers balance. Contact itself is the registered ward.
// The final pair are points on its metal, relative to the unscaled 160px cel.
const guards = {
  hero: [
    [2, 25, 42, 2, [34, 27], [69, 36]],
    [0, 2, 24, 25, [88, 44], [128, 44]],
    [0, 7, 2, 15, [99, 50], [127, 20]],
    [35, 17, 34, 45, [45, 90], [78, 94]],
    [0, 15, 6, 0, [95, 93], [130, 93]],
    [15, 5, 7, 0, [108, 77], [140, 77]],
    [17, 28, 20, 16, [23, 133], [54, 114]],
    [16, 19, 31, 10, [96, 125], [138, 125]],
    [10, 21, 27, 19, [100, 130], [132, 140]],
  ],
  liv: [
    [2, 25, 1, 0, [29, 55], [58, 45]],
    [0, 2, 25, 24, [61, 43], [92, 43]],
    [0, 3, 7, 15, [103, 44], [124, 36]],
    [32, 18, 17, 16, [25, 91], [53, 91]],
    [10, 16, 5, 15, [73, 95], [107, 74]],
    [15, 7, 5, 10, [116, 75], [147, 72]],
    [16, 8, 11, 10, [30, 124], [55, 125]],
    [8, 9, 36, 8, [66, 130], [98, 131]],
    [10, 19, 9, 16, [93, 118], [118, 129]],
  ],
};

// Register only the artwork used here. Using a separate pose family keeps
// the attack clock, parry returns, and the approved nine-catch art intact.
export function guardPoses(id, moves, register) {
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
  return rows.map(([turn, load, press, exit, a, b], zone) => ({
    // The swordsman's left waist contact shares its tile with idle.
    // Show the hilt turned out on that side while the card is selected.
    stance: id === 'hero' && zone === 3 ? name(17) : moves[zone].contact,
    turn: name(turn), load: name(load), press: name(press), exit: name(exit), a, b,
  }));
}

export const planPose = move => move?.guard?.stance ?? move?.prepare;

// The next order can sit on the blade during a chest catch. Move only
// the label, keeping its leader anchored to the incoming body zone.
export function guardLabelY(x, y, width, a, b) {
  if (x + width < Math.min(a.x, b.x) - 5 || x > Math.max(a.x, b.x) + 5) return y;
  const at = px => a.x === b.x ? a.y :
    a.y + (b.y - a.y) * Math.max(0, Math.min(1, (px - a.x) / (b.x - a.x)));
  const l = a.x === b.x ? a.y : at(x - 5);
  const r = a.x === b.x ? b.y : at(x + width + 5);
  const top = Math.floor(Math.min(l, r) - 14), bottom = Math.ceil(Math.max(l, r) + 14);
  if (y <= top || y >= bottom) return y;
  return y - top < bottom - y ? top : bottom;
}

// Fit the weight shift into time already owned by this projectile. During
// rapid fire, sacrifice the turn before sacrificing the receiving pose.
export function braceGuard(cue, start, contact, move, motion) {
  const { guard, handoff } = move;
  const span = contact - start;
  const row = Math.floor(motion.zone / 3);
  const side = motion.zone % 3 - 1;
  const pivot = motion.from != null && motion.ordered && motion.transfer === 1;
  const turn = pivot && handoff ? handoff[1] : guard.turn;
  const two = span >= .11;
  if (two) cue(start, 'pose', { actor: 'hero', pose: turn });
  const load = two ? start + span * (motion.linked ? .42 : .49) : start;
  cue(load, 'pose', { actor: 'hero', pose: guard.load });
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
    if (c.kind !== 'guard' || !move?.guard || c.contactPose !== move.contact || c.ground || c.pierceGuard) {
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
