// Public planning information only. Even if the most likely socket is
// guarded, every possible hit (and every floor attack) must be accounted for.
export function fieldPlan(plan) {
  if (!plan?.valid) return { safe: false, links: 0, step: 0 };
  const shots = plan.shots.slice(0, plan.liveCount ?? (plan.interrupt ? 1 : plan.shots.length));
  return {
    safe: shots.length > 0 && shots.every(s => (s.ground ? s.evade : s.guard) >= 1 - 1e-8),
    links: Math.min(2, plan.connect || 0),
    step: plan.move ? plan.moveChance || 0 : 0,
  };
}

// Bring the pair together in the centre as the gap closes. The sight
// sockets, enemy label, and drop tests all use this same camera.
export function planFocus(p, aspect, inset = 0) {
  const old = p.hero + 110 + inset;
  if (!aspect || inset || aspect < 1.5) return old;
  const strength = Math.min(1, (aspect - 1.5) / .25);
  const centre = (p.hero + p.archer) / 2;
  // The opening archer stands furthest right and carries a quiver.
  const focus = centre > old + 15 ? centre - 10 : Math.min(old, centre + 9);
  return old + (focus - old) * strength;
}

// No extra timeline events or sampled outcomes. A second catch continues
// the first wave, a miss breaks it, and a return spends the current force.
export function fieldBeat(cue, chain = 0) {
  if (cue.type === 'outline') {
    const big = cue.kind !== 'counter';
    return { kind: 'return', chain, power: big ? 1.18 : .78 + .1 * chain, span: big ? .48 : .37 };
  }
  if (cue.type === 'contact') {
    if (cue.kind === 'parry' && !cue.pierceGuard && !cue.ground) {
      const next = Math.min(3, chain + 1);
      return { kind: 'parry', chain: next, power: cue.precise ? 1 : .56 + .1 * next, span: .32 };
    }
    if (cue.kind === 'guard' && !cue.pierceGuard && !cue.ground) {
      return { kind: 'guard', chain: 0, power: .55, span: .26 };
    }
    return null;
  }
  return { kind: 'draw', chain, power: cue.red ? .63 : .43, span: .28 };
}

// Screen extent in combat pixels including any extra sky and side margins.
export function fieldBounds(screen, world) {
  const z = world.scale.x;
  return {
    x: (screen.x - world.position.x) / z, y: (screen.y - world.position.y) / z,
    w: screen.w / z, h: screen.h / z,
  };
}
