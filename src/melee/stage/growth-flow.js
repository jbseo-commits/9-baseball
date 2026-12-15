import { hasEarnedFullNine } from './approved-nine-cinematic.js';

// The resolver has already chosen every ward and spent card. This module never
// rolls a contact or previews a capstone. A broken link starts a fresh phrase.
export function scoreGrowth(motions, tech, beats, events) {
  for (const [shot, move] of motions) {
    if (shot.pierceGuard || !['guard', 'parry'].includes(shot.kind)) continue;
    const beat = beats.get(shot);
    const support = tech?.support && move.cards.includes(tech.support);
    const form = !!tech?.form && tech.form === move.shape;
    const trained = move.trained || support || form;
    const chain = move.linked || move.payoff || (tech?.relay && move.from != null && trained);
    const strength = chain ? 2 : trained || move.modifiers.length ? 1 : 0;
    move.flow = {
      strength, variant: form ? tech.variant : null,
      order: beat?.count ?? 1, last: !beat?.more, complete: !!beat?.allZones && hasEarnedFullNine(events),
    };
  }
}

// Wind-up and release play around the existing strike and its invariant HP cue.
// Gentle time dilation belongs only to resolved, damaging signatures.
export function scoreTechnique(cue, slows, start, strike, e, tech) {
  const mastery = !!e.mastery;
  const trained = tech?.signature === e.kind;
  const strength = mastery ? 3 : trained && tech.relay ? 2 : e.plus || trained ? 1 : 0;
  if (!strength) return;
  const attack = e.enemyDamage > 0;
  const data = { strength, attack, kind: e.kind, mode: e.mastery?.mode, variant: trained ? tech.variant : null };
  const heavy = e.kind === 'emberHew';
  const twin = e.kind === 'crossRiposte';
  const hook = e.kind === 'hookReap';
  const wind = heavy ? .20 : twin ? .115 : hook ? .17 : .15;
  const release = heavy ? .145 : twin ? .065 : hook ? .11 : .085;
  if (strike - start > .035) cue(Math.max(start, strike - wind), 'gather', { ...data, wind: Math.min(wind, strike - start) });
  if (!mastery) cue(strike, 'techniqueLight', data);
  if (!attack) return;
  if (mastery) {
    cue(strike - .105, 'dim', { alpha: heavy ? .2 : .165, dur: .27 });
    cue(strike - .038, 'zoom', { k: heavy ? 1.082 : hook ? 1.061 : twin ? 1.047 : 1.064,
      dur: heavy ? .48 : twin ? .32 : .414, scene: true, contact: true });
    // Hold the drawing without moving a single authored cue, HP tick or recovery.
    slows.push({ t: Math.round(strike * 1000) / 1000, d: heavy ? .172 : twin ? .098 : .135,
      k: heavy ? .75 : twin ? .87 : hook ? .73 : .7 });
    cue(strike + release, 'shake', { amp: heavy ? 4.2 : hook ? 2.7 : 2, dur: heavy ? .22 : .14, dir: 1 });
    cue(strike + release, 'haptic', { ms: heavy ? 42 : 22 });
    cue(strike, 'lean', { actor: 'archer', rot: heavy ? -.072 : .065, dip: heavy ? .103 : .04, dur: .32 });
  }
}
