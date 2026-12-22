// Four learned ways of sending steel back. We decorate only resolved contacts
// and their existing returns, never a forecast, extra hit or a second HP cue.
const schools = { scarfBreak:'hero', ironPoint:'hero', hookReap:'liv', hookBind:'liv' };

export function scoreEchoSteps(cues, cue, motions, tech, beats, events) {
  if (!tech?.support || !Object.hasOwn(schools, tech.signature)) return;
  const fighter = schools[tech.signature];
  let depth = 0, previous;
  for (const shot of events) {
    if (shot.type === 'gimmickSurge') continue;
    const move = motions.get(shot);
    const beat = beats.get(shot);
    if (!move?.flow || move.fighter !== fighter || shot.ground || shot.playerDamage || !beat) {
      depth = 0;
      continue;
    }
    const trained = move.trained || move.cards.includes(tech.support) || move.modifiers.includes(tech.support)
      || tech.form === move.shape || move.payoff;
    // A support has to contribute to a catch. Learning a relay also allows
    // the trained grip to be carried along the rest of a real sequence.
    if (!trained && !tech.relay) { depth = 0; continue; }
    const contact = cues.find(c => c.type === 'contact' && c.shot === shot.index);
    if (!contact) { depth = 0; continue; }
    depth++;
    const crown = !!tech.capstone && depth >= 5;
    const last = !beat.more;
    const echo = { school: tech.signature, depth, last, crown, braced: tech.variant === 'guard',
      side: shot.zone >= 6 ? -1 : shot.zone < 3 ? 1 : depth % 2 ? -1 : 1 };
    contact.echo = echo;
    if (depth > 1) echo.previous = previous;
    previous = shot.index;
    const back = cues.find(c => c.back && c.shot === shot.index && (c.type === 'arrow' || c.type === 'ordnance'));
    if (back && shot.kind === 'parry' && shot.enemyDamage > 0) back.echo = echo;
    if (depth < 3 || !tech.relay) continue;
    if (beat.rhythm === 'plant' || last) cue(contact.t, 'afterimage', { actor:'hero', count:crown ? 3 : 1 });
    if (!last || !back?.echo) continue;
    // A final deflection frees the front foot. Don't fight a dash, an
    // existing step, a new projectile, or move a prepared contact socket.
    if (cues.some(c => c.t >= contact.t - .05 && c.t < back.t + .34 &&
      (['dash','lunge','cutPass'].includes(c.type) || (!c.back && ['arrow','ordnance'].includes(c.type))))) continue;
    const hook = fighter === 'liv';
    cue(back.t, 'lunge', { actor:'hero', tight:true, drawn:true, dx:hook ? 9 : echo.braced ? 12 : 18, dur:.30 });
    cue(back.t, 'lean', { actor:'hero', rot:hook ? -.051 : .035, dip:hook ? .055 : .025, dur:.24 });
    cue(back.t, 'fx', { fx:'dashDust', at:'heroFeet' });
  }
}

// Both original endpoints are exact, including the moving target. The
// rebound separates from the incoming shot even at the middle of a volley.
export function returnPath(point, u, echo) {
  if (!echo || !(u > 0 && u < 1)) return point;
  const wave = Math.sin(Math.PI * u);
  const arc = wave * (echo.braced ? .82 : 1) * (8 + Math.min(5, echo.depth) * 2.8);
  switch (echo.school) {
    case 'scarfBreak': return { x:point.x, y:point.y + echo.side * arc * (1.4 - .8 * u) };
    case 'ironPoint': return { x:point.x + 5 * wave, y:point.y - arc * .31 };
    case 'hookReap': return { x:point.x - wave * 14, y:point.y - arc * 1.35 };
    case 'hookBind': return { x:point.x - wave * 9, y:point.y + arc * (1 - 2 * u) * 2.25 };
    default: return point;
  }
}
