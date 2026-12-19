// 자아 시험판 (가안 2026-12-19, 작가 "긴박감이 부족, 자아가 있는 형태로" → 판단 위임): behind `?ego=` only.
// Each plan turn runs a short clock. The player commands; when the clock runs out the fighter acts on her own:
// a valid plan the player has started is carried out as it stands, otherwise she guards by her own instinct
// (the existing greedy bot). No engine rule, card, damage or save changes: the same commit() path runs.

/** Seconds per turn when the flag is on without a usable number (`?ego=1`). */
export const EGO_DEFAULT = 8;
/** The last seconds of the clock read as urgent (bar colour, pulse). */
export const EGO_URGENT = 3;

/** Seconds per plan turn from the page's query: 0 when off; `?ego=12` sets 12 (3..30), anything else the default. */
export function egoSeconds(search = '') {
  const value = new URLSearchParams(search).get('ego');
  if (value == null || value === '0') return 0;
  const n = Number(value);
  return Number.isFinite(n) && n >= 3 && n <= 30 ? n : EGO_DEFAULT;
}

/** Whether the player has started a plan this turn (any card, move, finisher, evade or follow-up). */
export function planStarted(plan) {
  return !!(plan && (plan.covers?.length || plan.mods?.length || plan.move || plan.finisher || plan.evade || plan.followup || plan.mastery));
}

/**
 * What happens when the clock runs out: the player's own valid plan, or the fighter's instinct.
 * `own` is true when she chose for herself.
 */
export function egoChoice(battle, plan, valid, instinct) {
  if (planStarted(plan) && valid) return { plan, own: false };
  return { plan: instinct(battle), own: true };
}

/** Clock after `dt` seconds; a paused clock (drag in hand, hidden tab) does not run. */
export function egoTick(left, dt, paused) {
  if (paused || !(dt > 0)) return left;
  return Math.max(0, left - dt);
}
