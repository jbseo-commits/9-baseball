// Enemy registry: the tutorial archer (content.js, unchanged) plus GPT's ranged roster (roster-data.js) turned
// into fighting data. EVERY number here is a provisional value (가안) chosen for the 3-act preview run; none is an
// author-confirmed balance value. What comes from the roster art is identity, not tuning: each enemy aims at its
// own signature zone(s) with its own travel, and a boss changes attack after its art's phase change.

import { ARCHER, PATTERNS, RETREAT_PATTERNS } from './content.js';
import { ROSTER_ENEMIES, ROSTER_FAMILIES } from './roster-data.js';
import { ZONES } from './zones.js';

export { ROSTER_FAMILIES };

// Tier stats (가안). Counters match the archer's so a parry feels the same everywhere; what changes is how hard
// they hit, how many shots a volley carries and how long they last.
export const TIERS = Object.freeze({
  normal: {
    hp: 54, shots: 2, redEvery: 0,
    shotDamage: { far: 4, mid: 7, close: 11 }, redDamage: { far: 8, mid: 12, close: 18 },
  },
  elite: {
    hp: 84, shots: 3, redEvery: 3,
    shotDamage: { far: 5, mid: 8, close: 12 }, redDamage: { far: 9, mid: 13, close: 19 },
  },
  boss: {
    hp: 128, shots: 3, redEvery: 3, phaseAt: 0.5,
    shotDamage: { far: 5, mid: 8, close: 13 }, redDamage: { far: 10, mid: 14, close: 21 },
  },
});

/** Act scaling (가안): later acts last longer and hit a little harder. */
export const ACT_SCALE = Object.freeze([{ hp: 1, dmg: 0 }, { hp: 1.1, dmg: 1 }, { hp: 1.2, dmg: 1 }]);

const COMMON = {
  counter: ARCHER.counter,
  redCounter: ARCHER.redCounter,
  finisherDamage: ARCHER.finisherDamage,
  aimGrace: ARCHER.aimGrace,
  aimMax: ARCHER.aimMax,
  aimDamage: ARCHER.aimDamage,
};

// How a roster travel reads as one of the timeline's flight profiles (timing only; the stage draws the travel).
const PROFILE = {
  arc: 'drop', kite: 'drop', bell: 'drop', ring: 'drop', cross: 'drop',
  slide: 'sweep', cone: 'sweep', return: 'sweep', reel: 'sweep',
};
const profileOf = (travel) => PROFILE[travel] ?? 'rush';

const row = (z) => Math.floor(z / 3);
const col = (z) => z % 3;
const at = (r, c) => (r >= 0 && r < 3 && c >= 0 && c < 3 ? r * 3 + c : null);

/**
 * Where a shot aimed at `z` can land at a distance: the aimed zone plus neighbours, wide at range and tight up
 * close. Weights sum to 1. Doc §5.1's per-volley candidate counts (far 7–9, mid 5, close 3) were written for the
 * archer's volleys; a roster enemy aims at its drawn signature zone, so its volleys are exempt and narrower.
 */
export function spread(z, distance) {
  const r = row(z), c = col(z);
  let around;
  if (distance === 'far') around = [at(r - 1, c), at(r + 1, c), at(r, c - 1), at(r, c + 1)];
  else if (distance === 'mid') around = c === 1 ? [at(r, 0), at(r, 2)] : [at(r, 1), at(r + (r === 2 ? -1 : 1), c)];
  else around = [r === 1 ? (c === 1 ? at(2, 1) : at(1, 1)) : at(1, c)];
  around = [...new Set(around.filter((x) => x != null && x !== z))];
  const centre = { far: 0.5, mid: 0.6, close: 0.75 }[distance]; // the drawn tell names this zone: it stays the likeliest
  const w = { [z]: around.length ? centre : 1 };
  for (const x of around) w[x] = (1 - centre) / around.length;
  return w;
}

const mirror = (z) => at(row(z), 2 - col(z));
const vertical = (z) => at(row(z) === 2 ? 1 : row(z) + 1, col(z));

/** Volleys of one phase, per distance, from its attack styles' signature zones. */
function buildPatterns(name, styles, shots) {
  // the aimed zones of one volley, cycling the styles (a boss's phase-1 pair alternates) and their zones
  const seq = [];
  for (let i = 0; seq.length < shots * 2 && i < 12; i++) {
    const s = styles[i % styles.length];
    for (const z of s.zones) seq.push({ z, style: s.index });
  }
  const focus = seq.slice(0, shots);
  const single = styles.length === 1 && styles[0].zones.length === 1;
  const z0 = focus[0].z;
  const names = (aims) => [...new Set(aims.map((x) => ZONES[x.z].name))].join(' · ');
  const variants = [{ id: 'focus', label: single ? `${ZONES[z0].name} 노림` : names(focus), aims: focus }];
  if (single) {
    const m = mirror(z0), v = vertical(z0);
    if (m != null && m !== z0) variants.push({ id: 'sweep', label: `${ZONES[z0].name} → ${ZONES[m].name}`, aims: focus.map((a, i) => (i === 1 ? { ...a, z: m } : a)) });
    if (v != null && v !== z0) variants.push({ id: 'drop', label: `${ZONES[z0].name} → ${ZONES[v].name}`, aims: focus.map((a, i) => (i === shots - 1 ? { ...a, z: v } : a)) });
  } else {
    const alt = seq.slice(1, shots + 1);
    variants.push({ id: 'turn', label: names(alt), aims: alt });
  }
  const travel = (style) => styles.find((s) => s.index === style).travel;
  const make = (d) => variants.map((v) => ({
    id: `${name}-${v.id}-${d}`, label: v.label,
    shots: v.aims.map((a) => ({ weights: weightsOf(spread(a.z, d)), profile: profileOf(travel(a.style)), style: a.style, aim: a.z })),
  }));
  const retreat = [{
    id: `${name}-retreat`, label: '후퇴사격',
    shots: focus.slice(0, 2).map((a, i) => {
      const z = i ? (mirror(a.z) ?? a.z) : a.z;
      return { weights: weightsOf(spread(z, 'mid')), profile: 'rush', style: a.style, aim: z };
    }),
  }];
  return { patterns: { far: make('far'), mid: make('mid'), close: make('close') }, retreat };
}

const weightsOf = (w) => Object.fromEntries(Object.entries(w).map(([z, p]) => [String(z), p]));

/** The archer as a registry entry: its own hand-made volleys and numbers, untouched. */
export const ARCHER_DEF = Object.freeze({
  ...ARCHER, tier: 'tutorial', family: null, act: 0, shots: null, phaseAt: 0,
  patterns: PATTERNS, retreat: RETREAT_PATTERNS, phase2: null, tutorialOpener: true, styles: [],
});

/** A roster enemy's fighting data for an act (0-based). */
export function rosterDef(entry, act = 0) {
  const tier = TIERS[entry.tier] ?? TIERS.normal;
  const scale = ACT_SCALE[Math.max(0, Math.min(ACT_SCALE.length - 1, act))];
  const add = (table) => Object.fromEntries(Object.entries(table).map(([d, v]) => [d, v + scale.dmg]));
  const styles = entry.styles.map((s, index) => ({ ...s, index }));
  const p1 = styles.filter((s) => s.phase === 1);
  const p2 = styles.filter((s) => s.phase === 2);
  const one = buildPatterns(entry.id, p1.length ? p1 : styles, tier.shots);
  const two = entry.tier === 'boss' && p2.length ? buildPatterns(`${entry.id}-p2`, p2, tier.shots) : null;
  return Object.freeze({
    ...COMMON,
    id: entry.id, name: entry.name, tier: entry.tier, family: entry.family, act,
    hp: Math.round(tier.hp * scale.hp), shots: tier.shots, redEvery: tier.redEvery,
    shotDamage: add(tier.shotDamage), redDamage: add(tier.redDamage),
    phaseAt: two ? tier.phaseAt : 0,
    patterns: one.patterns, retreat: one.retreat, phase2: two, tutorialOpener: false, styles,
    tell: entry.tell, counterplay: entry.counterplay,
  });
}

export const ROSTER_BY_ID = Object.freeze(Object.fromEntries(ROSTER_ENEMIES.map((e) => [e.id, e])));

const cache = new Map();
/** Fighting data of an enemy id in an act; the archer ignores the act. */
export function enemyDef(id, act = 0) {
  if (!id || id === ARCHER.id) return ARCHER_DEF;
  const key = `${id}@${act}`;
  if (!cache.has(key)) {
    const entry = ROSTER_BY_ID[id];
    if (!entry) throw new Error(`unknown enemy ${id}`);
    cache.set(key, rosterDef(entry, act));
  }
  return cache.get(key);
}

/** The fighting data of a battle's enemy. An expedition encounter (state.encounter) fights on the archer's numbers. */
export const defOf = (state) => (state.encounter ? ARCHER_DEF : enemyDef(state.enemy.id, state.enemy.act ?? 0));

/** The patterns an enemy uses now (a boss past its phase change uses its second set). */
export function patternsFor(def, phase = 1) {
  return phase === 2 && def.phase2 ? def.phase2 : { patterns: def.patterns, retreat: def.retreat };
}
