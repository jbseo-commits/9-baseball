// Reuse planted drawings between a hurt pose and the next idle. The idle
// clock keeps running underneath, so neither a hit-stop nor a clock rebase
// adds time to the turn. A new attack always takes priority.
export function beginRecoilReturn(actor, name, time, opts) {
  const { clock, art } = actor;
  if (!actor.alive || opts?.keep || clock.pose !== 'hurt' || clock.cur?.row !== 'hurt'
      || (name !== 'idle' && name !== 'phase2Idle') || time < clock.t0 || !art?.boundsAt) return null;

  const end = art.boundsAt(name, 0);
  const start = art.boundsAt('hurt', clock.cur.i);
  const frames = [];
  let top = start[1];
  function step(row, i, duration) {
    const bounds = art.boundsAt(row, i);
    // Reject airborne poses and never sink farther into a crouch on the way up.
    if (Math.abs(bounds[3] - end[3]) > 1 || Math.abs(bounds[1] - end[1]) > Math.abs(top - end[1]) + 1) return;
    top = bounds[1];
    frames.push({ row, i, until: (frames.at(-1)?.until ?? 0) + duration });
  }

  // Release the deeper flinch back onto the support leg.
  if (clock.cur.i > 0) step('hurt', 0, .048);
  // A collapsed phase-one boss can be over 50 source pixels shorter than
  // its standing pose. Walk its own lowering sequence back up. In phase
  // two the lowered stance is intentional and must never stand up again.
  if (name === 'idle' && top - end[1] >= 22) {
    const turning = art.clip('transition');
    for (let i = (turning?.ends.length ?? 0) - 1; i >= 0 && frames.length < 4; i--) {
      const y = art.boundsAt('transition', i)[1];
      if (y < top && y > end[1]) step('transition', i, .052);
    }
  }
  const recover = art.clip(name === 'idle' ? 'recover' : 'recover2');
  if (recover?.ends.length && frames.length < 3) step(recover.row, recover.ends.length - 1, .060);
  return frames.length ? { name, frames } : null;
}

export function sampleRecoilReturn(actor, time) {
  const { returnStep, clock } = actor;
  if (!returnStep) return false;
  const elapsed = time - clock.t0;
  const frame = actor.alive && clock.pose === returnStep.name && elapsed >= 0
    && returnStep.frames.find(f => elapsed < f.until);
  if (!frame) {
    actor.returnStep = null;
    return false;
  }
  // Keep pointsAt() and the sprite, rim and flash on one and the same cel.
  // The next regular clock.tick() sees the changed row and restores idle.
  if (clock.cur?.row !== frame.row || clock.cur.i !== frame.i) {
    clock.cur = { row: frame.row, i: frame.i };
    actor.show(frame.row + ':' + frame.i);
  }
  return true;
}
