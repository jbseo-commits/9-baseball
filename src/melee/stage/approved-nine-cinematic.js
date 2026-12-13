import { defenseBeats } from './defense-flow.js';

// Author-approved 4x4 full-scene atlas; unlike an illustration mockup it is
// played by the same stage timeline that owns nine resolved engine contacts.
export const APPROVED_NINE_FRAME_COUNT = 16;
export const APPROVED_NINE_FRAME_SECONDS = 0.11;
const round = (v) => Math.max(0, Math.round(v * 1000) / 1000);

export function hasEarnedFullNine(events) {
  const volley = events.find((e) => e.type === 'volley');
  const shots = events.filter((e) => e.type === 'shot');
  if (!volley?.defense || shots.length !== 9) return false;
  if (new Set(shots.map((shot) => shot.zone)).size !== 9 || shots.some((shot) => shot.playerDamage > 0)) return false;
  if (events.some((e) => ['cancel', 'interrupt', 'enemyPhase'].includes(e.type))) return false;
  const beats = defenseBeats(events, volley.defense);
  return beats.get(shots[8])?.allZones === true;
}

/**
 * A completed deck exchanges ordinary recovery pauses for an authored single
 * continuous nine-beat movement. The underlying engine already resolved every
 * card, body part, hit and damage; this only re-times visual/audio cues.
 *
 * Nine resolved impacts are mapped onto nine contiguous approved keyframes.
 * Arrow launch, flight and collision cues are mapped by the same monotonic
 * piecewise-linear clock, preserving their order and physical endpoint.
 * Non-perfect exchanges never use this clock.
 */
function earnedClock(script, contacts) {
  const original = [0, ...contacts.map((c) => c.t), script.duration];
  const desired = [0, ...contacts.map((_, i) => round((i + 2) * APPROVED_NINE_FRAME_SECONDS)),
    round((APPROVED_NINE_FRAME_COUNT + 1) * APPROVED_NINE_FRAME_SECONDS)];
  if (original.some((t, i) => i > 0 && t <= original[i - 1])) return null;
  const warp = (value) => {
    let i = 0;
    while (i < original.length - 2 && value > original[i + 1]) i++;
    const t0 = original[i], t1 = original[i + 1];
    const u = Math.max(0, Math.min(1, (value - t0) / (t1 - t0)));
    return desired[i] + (desired[i + 1] - desired[i]) * u;
  };
  const cues = script.cues.map((cue) => {
    const out = { ...cue, t: round(warp(cue.t)) };
    if (typeof cue.dur === 'number' && cue.dur > 0) {
      out.dur = Math.max(0.003, round(warp(cue.t + cue.dur) - warp(cue.t)));
    }
    if (typeof cue.hold === 'number' && cue.hold > 0) {
      out.hold = Math.max(0.003, round(warp(cue.t + cue.hold) - warp(cue.t)));
    }
    return out;
  });
  const freezes = script.freezes.map(({ t, d }) => ({ t: round(warp(t)),
    d: Math.max(0.003, round(warp(t + d) - warp(t))) }));
  const slows = script.slows.map(({ t, d, ...rest }) => ({ t: round(warp(t)),
    d: Math.max(0.003, round(warp(t + d) - warp(t))), ...rest }));
  return { ...script, cues, freezes, slows,
    duration: round(warp(script.duration)), clock: 'earned-9-beat-authored' };
}

/** Earned cinematic, never a silent autoplay on a missed shot.
 * The 16 source frames retain the approved 110 ms cadence; 9 resolved contacts
 * land exactly on frames 2..10. The extra five drawings are follow-through.
 */
export function withApprovedNineCinematic(script, events, { reducedMotion = false } = {}) {
  if (reducedMotion || !hasEarnedFullNine(events)) return script;
  const contacts = script.cues.filter((cue) => cue.type === 'contact');
  const launches = script.cues.filter((cue) =>
    (cue.type === 'arrow' || cue.type === 'ordnance') && !cue.back);
  if (contacts.length !== 9 || launches.length < 9) return script;
  const compressed = earnedClock(script, contacts);
  if (!compressed) return script;
  const actual = compressed.cues.filter((cue) => cue.type === 'contact');
  const added = [...Array(APPROVED_NINE_FRAME_COUNT).keys()].map((frame) => ({
    t: round(frame * APPROVED_NINE_FRAME_SECONDS),
    type: 'approvedNine', frame,
    order: frame >= 11 ? 9 : Math.max(0, frame - 1),
    zone: frame >= 2 && frame <= 10 ? actual[frame - 2].zone : null,
  }));
  added.push({t: round(APPROVED_NINE_FRAME_COUNT * APPROVED_NINE_FRAME_SECONDS),
    type:'approvedNine',frame:null,order:9,zone:null});
  const cues = [...compressed.cues, ...added].sort((a,b)=>a.t-b.t);
  return { ...compressed, cues, duration:Math.max(compressed.duration,
      round((APPROVED_NINE_FRAME_COUNT+1)*APPROVED_NINE_FRAME_SECONDS)) };
}
