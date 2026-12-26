import { BOSS_MOVES } from './boss-moves.js';
import { ELITE_GIMMICKS } from './elite-gimmicks.js';
import { ENCOUNTER_MOVES } from './encounter-moves.js';
import { createCursor, seedFrom } from './rng.js';
import { RULES, planRule, ruleOf } from './rules/index.js';

const tierHp = { normal: 28, elite: 64, boss: 110 };
const groundTravel = new Set(['cross', 'ridge', 'ring', 'stamp']);
const pressureEnemies = new Set(['BELL-E02', 'GLASS-E02', 'KITE-E02', 'NAIL-E02', 'ROOT-E02', 'TIDE-E01']);
const ASH_SHADE = { name: '재등 그늘', zones: [3, 5, 8, 4, 8, 3], beats: [0, 0.19, 0.39, 0.66, 0.85, 1.08] };
const travelLabel = {
  arc: '포물선 탄', bead: '흔들리는 불씨', beam: '굴절 사격', bell: '종설 사격', cone: '파편 사격',
  cross: '교차 장판', glass: '유리 파편', kite: '하강 추침', reel: '회수 궤도', return: '되돌이 탄',
  ridge: '균열 장판', ring: '고리 장판', skip: '도탄', slide: '미끄럼 탄', stamp: '낙인 장판', straight: '직사',
};

export function createEncounter(enemy, manifest, displayShots = {}) {
  const boss = enemy.tier === 'boss';
  const patterns = manifest.patterns.map((pattern, index) => {
    const seconds = (clip) => manifest.animations[clip].reduce((sum, frame) => sum + frame.ms, 0) / 1000;
    let elapsed = 0;
    const releases = [];
    for (const frame of manifest.animations[pattern.release]) {
      if (frame.release) releases.push({ at: elapsed / 1000, point: frame.release });
      elapsed += frame.ms;
    }
    if (!releases.length) throw new Error(`${enemy.id}/${pattern.release} has no release socket`);
    return {
      ...pattern, index, label: travelLabel[pattern.travel], ground: groundTravel.has(pattern.travel), releases,
      displayShot: displayShots[pattern.release],
      phase: pattern.phase ?? (boss && index > 0 ? 2 : 1),
      tellSeconds: seconds(pattern.tell), releaseSeconds: seconds(pattern.release), recoverSeconds: seconds(pattern.recovery),
    };
  });
  const moves = BOSS_MOVES[enemy.id]?.moves ?? ENCOUNTER_MOVES[enemy.id];
  return {
    id: enemy.id, name: enemy.name, tier: enemy.tier, hp: tierHp[enemy.tier], patterns,
    moves: moves?.map(([name, ...beats]) => ({ name, beats })) ?? [{ name: patterns[0].label, beats: [{ kind: 'native' }] }],
    specials: BOSS_MOVES[enemy.id]?.specials ?? [],
    signature: ELITE_GIMMICKS[enemy.id],
    transitionSeconds: (manifest.animations.transition ?? []).reduce((sum, frame) => sum + frame.ms, 0) / 1000,
    retreat: (manifest.combat?.setback ?? 0) > 0,
    pressure: pressureEnemies.has(enemy.id),
  };
}

function drawMove(moves, bag, rng, reserved, phaseOpening, answer) {
  const remaining = bag?.remaining.length ? bag.remaining : moves.map((_, i) => i);
  const available = remaining.filter((id) => id !== reserved && id !== bag?.last);
  const choices = available.length ? available : remaining;
  const read = choices.length > 1 && answer ? choices.find(i => moves[i].rule === answer) : undefined;
  const id = phaseOpening ?? read ?? choices[rng.int(choices.length)];
  return { adapted: read != null && phaseOpening == null, move: moves[id], bag: { last: id, remaining: remaining.filter((other) => other !== id) } };
}

function attackFor(beat, patterns, index) {
  const ground = beat.kind === 'ground';
  const native = beat.kind === 'native';
  const template = native
    ? patterns[beat.source ?? 0] ?? patterns[0]
    : patterns.find((pattern) => pattern.ground === ground && pattern.releases.length === 1 && !pattern.secondContactMs)
      ?? patterns[0];
  if (native) return { ...template, index };

  // A synthetic shot may use a second drawing in this phase without inheriting
  // its flight, damage rules or projectile. Fall back to this form's own pose.
  const pose = patterns[beat.poseSource] ?? template;
  const nextRelease = pose.releases[1]?.at;
  return {
    ...template, index, ground, zones: beat.zones,
    tell: pose.tell, release: pose.release, recovery: pose.recovery,
    tellSeconds: pose.tellSeconds, releaseSeconds: pose.releaseSeconds, recoverSeconds: pose.recoverSeconds,
    travel: ground ? (template.ground ? template.travel : 'stamp') : beat.kind === 'arc' ? 'arc' : 'straight',
    flightMs: ground ? template.flightMs : Math.max(320, template.flightMs),
    releases: [pose.releases[0]],
    releaseHold: nextRelease == null ? undefined : nextRelease - 0.003,
    secondContactMs: undefined, reattachMs: undefined,
    displayShot: {
      kind: template.displayShot?.kind ?? template.shot ?? 'shard',
      ink: template.displayShot?.ink ?? template.ink,
      ...(ground && template.displayShot?.floorCarrier ? { floorCarrier: true } : {}),
    },
  };
}

function ashShadePattern(patterns) {
  const pattern = attackFor({ kind: 'arc', zones: ASH_SHADE.zones }, patterns, 0);
  const [socket] = pattern.releases;
  // Both tell2 cels play, with a shorter hold on the second before the first repeat.
  return { ...pattern, tellSeconds: 0.74, replayRelease: true,
    releases: ASH_SHADE.beats.map((beat) => ({ ...socket, at: socket.at + beat })) };
}

/** Turns left before an expedition's non-boss enemy rages (0 = raging this turn), or null when it never does. */
export function rageCountdown(state) {
  const start = state.pilot?.rage;
  if (!start || !state.encounter || state.encounter.tier === 'boss') return null;
  return Math.max(0, start - state.turn);
}

const rageActive = (state) => rageCountdown(state) === 0;

// One earned exchange per elite or boss. Keep tells, ground hazards, returning
// weapons, piercing shots and special rules intact. A single authored release
// can repeat at that socket. At least two lanes must trade places.
function crossfire(shots, pressure, tier) {
  const count = tier === 'elite' ? (pressure === 1 ? 5 : 7) : (pressure === 1 ? 6 : 9);
  const pool = shots.filter(s => !s.ground && s.red == null && !s.visual.returning
    && s.visual.pattern.releases.length === 1 && !s.visual.pattern.secondContactMs && !s.visual.pattern.reattachMs);
  const needed = count - shots.length;
  if (needed <= 0 || needed > pool.length * 3 || new Set(pool.map(s => s.zone)).size < 2) return null;
  const order = [...pool];
  // Turn back across the first line. Hold the breath before the last pair.
  for (let i = 0; i < needed; i++) order.push(pool[i % pool.length]);
  const template = pool[0].visual.pattern;
  const [socket] = template.releases;
  let at = socket.at;
  const releases = order.map((_, i) => {
    if (i) at += i === order.length - 2 ? .32 : i % 3 === 1 ? .225 : .17;
    return { ...socket, at };
  });
  const pattern = { ...template, index:-1, releases, zones:order.map(s => s.zone), replayRelease:true,
    tellSeconds:Math.min(template.tellSeconds, .7) };
  const burst = order.map((s, i) => {
    const split = { count:order.filter(o => o === s).length, part:order.slice(0, i).filter(o => o === s).length };
    return { ...s, profile:pattern.travel, split, visual:{ pattern, socket:releases[i], first:i === 0 } };
  });
  return shots.flatMap(s => s === pool[0] ? burst : pool.includes(s) ? [] : [s]);
}

// ---- 몬스터 고유 기믹 (rules/) ------------------------------------------------------------------

const list = (value, i) => Array.isArray(value) ? value[i] ?? 0 : value ?? 0;

/** 박자 하나를 화살로. 연사와 되돌이도 그 적이 가진 자세와 탄을 그대로 쓴다. */
function ruleShots(beat, patterns, index) {
  if (beat.kind === 'burst' || beat.kind === 'back') {
    const [first] = beat.zones, base = attackFor({ kind: 'straight', zones: [first] }, patterns, index), [socket] = base.releases;
    if (beat.kind === 'back') {
      const pattern = { ...base, zones: beat.zones, releaseHold: undefined, secondContactMs: base.flightMs + 260, reattachMs: base.flightMs + 420 };
      return beat.zones.map((zone, i) => ({ zone, red: null, power: list(beat.power, i), visual: { pattern, socket, returning: i > 0, first: !i } }));
    }
    let at = socket.at;
    const releases = beat.zones.map((_, i) => ({ ...socket, at: at += i ? list(beat.gaps, i) || .2 : 0 }));
    const pattern = { ...base, zones: beat.zones, releases, replayRelease: true, tellSeconds: Math.min(base.tellSeconds, .7) };
    return beat.zones.map((zone, i) => ({ zone, red: beat.red === i ? zone : null, power: list(beat.power, i),
      ...(beat.split ? { split: { count: beat.zones.length, part: i } } : {}), visual: { pattern, socket: releases[i], first: !i } }));
  }
  const pattern = attackFor(beat, patterns, index), power = list(beat.power, 0);
  const shots = pattern.releases.map((socket, i) => ({ socket, zone: pattern.zones[i] ?? pattern.zones[0] }));
  if (pattern.secondContactMs) shots.push({ returning: true, zone: pattern.zones[1], socket: pattern.releases[0] });
  return shots.map(({ socket, returning, zone }, i) => ({ zone, red: beat.kind === 'pierce' ? zone : null, power, visual: { pattern, socket, returning, first: !i } }));
}

const single = shot => !shot.ground && !shot.visual.returning && shot.visual.pattern.releases.length === 1 && !shot.visual.pattern.secondContactMs;

function ruleIntent(state) {
  const { encounter, enemy, distance, turn } = state, previous = state.intent?.draws, pressure = state.pilot?.pressure ?? 0;
  const patterns = encounter.patterns.filter(pattern => pattern.phase === enemy.phase);
  const rng = createCursor(seedFrom(`${state.seed}:${encounter.id}:move:${turn}`));
  let plan = planRule(state);
  // 고른 첫 수(전용기 도전, 보스의 첫 합)는 그대로 지킨다. 기믹은 그다음부터다
  const pair = encounter.pairMove && (turn === 1 || (distance === 'close' && !previous?.closePair)) && !enemy.techStagger ? encounter.pairMove : null;
  const chosen = pair ?? (turn === 1 && encounter.openingMove != null ? encounter.moves[encounter.openingMove] : null);
  if (chosen) plan = { move: chosen.name, beats: chosen.beats, note: plan.note, fixed: true };
  const rule = RULES[encounter.id], tone = plan.tone ?? 'steady', calm = tone === 'open' || plan.fixed;
  // 재등 행렬장의 긴 그늘: 원정의 두 번째 자세에서 한 번
  const shade = encounter.id === 'ASH-B01' && pressure === 2 && enemy.phase === 2 && !plan.break && tone !== 'open' && !enemy.techStagger && !previous?.ashShadeShown;
  const beats = shade ? [] : plan.beats;
  let shots = beats.flatMap((beat, i) => ruleShots(beat, patterns, i)).map(({ zone, red, power, split, visual }) => ({
    weights: { [zone]: 1 }, zone, profile: visual.pattern.travel, red, ground: visual.pattern.ground,
    ...(power ? { power } : {}), ...(split ? { split } : {}), visual,
  }));
  if (shade) {
    const pattern = ashShadePattern(patterns);
    shots = pattern.releases.map((socket, i) => ({ weights: { [pattern.zones[i]]: 1 }, zone: pattern.zones[i], profile: pattern.travel, red: null, ground: false, visual: { pattern, socket, first: !i } }));
  }
  // 막의 압박과 격앙은 그대로 얹는다. 틈이 난 턴과, 발 수가 곧 문제인 턴에는 얹지 않는다
  const extra = (more = {}) => {
    const source = shots.find(single), free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(z => !shots.some(shot => shot.zone === z));
    if (!source || !free.length) return;
    const zone = free[rng.int(free.length)], { power, split, ...rest } = source;
    shots.push({ ...rest, weights: { [zone]: 1 }, zone, red: null, ...more, visual: { ...source.visual } });
  };
  const rage = rageActive(state) && !enemy.techStagger && !shade && !calm && !plan.break;
  if (!calm && !shade && !plan.break && pressure >= 1) extra();
  if (rage) extra({ rage: true });
  const every = pressure >= 2 ? 1 : pressure >= 1 ? 2 : 3;
  if (!calm && !plan.break && (encounter.pressure || encounter.tier === 'boss' || pressure >= 1) && turn % every === 0 && shots.every(shot => shot.red == null)) {
    const strong = shots.findLast(single);
    if (strong) strong.red = strong.zone;
  }
  let special = plan.break ? { rule: plan.break, name: plan.move, tier: encounter.tier, text: rule.name } : null;
  const gimmick = { name: rule.name, text: rule.text, note: plan.note, tone, fx: plan.fx, ...(plan.gauge ? { gauge: plan.gauge } : {}), marks: plan.marks ?? [] };
  const draws = { ...previous, ...(pair && distance === 'close' ? { closePair: true } : {}), ...(shade ? { ashShadeShown: true } : {}) };
  let armor = plan.armor ?? 1;
  if (enemy.techStagger) {
    const [shot] = shots, { pattern } = shot.visual, nextRelease = pattern.releases[1]?.at;
    shots = [{ ...shot, visual: { ...shot.visual, pattern: { ...pattern, releases: [pattern.releases[0]], secondContactMs: undefined, reattachMs: undefined,
      releaseHold: nextRelease == null ? pattern.releaseHold : nextRelease - 0.003 } } }];
    special = null;
    armor = Math.max(1, armor);
  }
  const volley = !enemy.techStagger && state.pilot?.exchange && pressure >= 1 && !draws.crossed && !calm && !special && !shade && turn > 2
    && ['elite', 'boss'].includes(encounter.tier) && crossfire(shots, pressure, encounter.tier);
  if (volley) { draws.crossed = true; shots = volley; }
  return {
    patternId: `${encounter.id}:${pair ? 'pair' : enemy.techStagger ? 'stagger' : 'rule'}:${plan.move}`,
    ...(plan.adapted ? { adapted: true } : {}),
    label: enemy.techStagger ? '휘청임 · 단발' : shade ? ASH_SHADE.name : volley ? `${plan.move} · ${volley.length}연격` : plan.move,
    special, draws, gimmick, ...(armor !== 1 ? { armor } : {}), ...(rage ? { rage: true } : {}),
    distance, aim: enemy.aim, enemyPhase: enemy.phase, shots,
    retreat: distance === 'close' && !enemy.techStagger && (plan.retreat || (encounter.retreat && state.closeTurns % 2 === 1)),
  };
}

export function encounterIntent(state) {
  if (ruleOf(state)) return ruleIntent(state);
  const { encounter, enemy, distance, turn } = state;
  const rng = createCursor(seedFrom(`${state.seed}:${encounter.id}:move:${turn}`));
  const previous = state.intent?.draws;
  const gap = turn - (previous?.lastSpecialTurn ?? 0);
  const phaseDebut = enemy.phase === 2 && previous?.lastSpecialPhase !== 2;
  const bossSpecial = !enemy.techStagger && encounter.specials.length > 0 && gap >= 2
    && (turn === 2 || phaseDebut || gap >= 3 || rng.next() < 0.45);
  const [signatureIndex, signatureRule] = encounter.signature ?? [];
  const signature = !enemy.techStagger && signatureIndex != null && gap >= 2 && previous?.normal?.last !== signatureIndex
    && (turn === 2 || gap >= 4 || (gap >= 3 && rng.next() < 0.55));
  const special = bossSpecial || signature;
  const track = bossSpecial ? 'special' : 'normal';
  const pressure = state.pilot?.pressure ?? 0;
  // Give an expedition one chance to face the long form, after the boss's special or stagger has resolved.
  const shadeIndex = encounter.id === 'ASH-B01' && pressure === 2 && enemy.phase === 2
    && !special && !enemy.techStagger && !previous?.ashShadeShown
    ? encounter.moves.findIndex(({ name }) => name === ASH_SHADE.name) : -1;
  const ashShade = shadeIndex >= 0;
  const opening = !special && (turn === 1 || (encounter.pairMove && distance === 'close'
    && !previous?.closePair && !enemy.techStagger)) ? encounter.openingMove : undefined;
  const selected = signature
    ? { move: encounter.moves[signatureIndex], bag: {
        last: signatureIndex, remaining: (previous?.normal?.remaining ?? encounter.moves.map((_, i) => i)).filter((i) => i !== signatureIndex),
      } }
    : drawMove(bossSpecial ? encounter.specials : encounter.moves, previous?.[track], rng, signatureIndex,
      ashShade ? shadeIndex : opening, bossSpecial ? enemy.answer : undefined);
  const { bag } = selected;
  const pair = opening != null && encounter.pairMove;
  const move = pair || selected.move;
  const draws = { ...previous, [track]: bag, ...(special ? { lastSpecialTurn: turn, lastSpecialPhase: enemy.phase } : {}),
    ...(pair && distance === 'close' ? { closePair: true } : {}),
    ...(ashShade ? { ashShadeShown: true } : {}) };

  const patterns = encounter.patterns.filter((pattern) => pattern.phase === enemy.phase);
  const attacks = ashShade ? [{ pattern: ashShadePattern(patterns), red: false }]
    : move.beats.map((beat, index) => ({ pattern: attackFor(beat, patterns, index), red: beat.kind === 'pierce' }));
  const shots = attacks.flatMap(({ pattern, red }) => {
    const volley = pattern.releases.map((socket, index) => ({ socket, zone: pattern.zones[index] ?? pattern.zones[0] }));
    if (pattern.secondContactMs) volley.push({ returning: true, zone: pattern.zones[1], socket: pattern.releases[0] });
    return volley.map(({ socket, returning, zone }, index) => ({
      weights: { [zone]: 1 }, zone, profile: pattern.travel, red: red ? zone : null, ground: pattern.ground,
      visual: { pattern, socket, returning, first: index === 0 },
    }));
  });
  if (signature) {
    const source = shots.findLast((shot) => !shot.ground);
    const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((zone) => !shots.some((shot) => shot.zone === zone));
    const zone = free[rng.int(free.length)];
    const pattern = { ...source.visual.pattern, index: move.beats.length, zones: [zone] };
    shots.push({ ...source, zone, red: zone, weights: { [zone]: 1 }, visual: { ...source.visual, pattern } });
  }
  // 막 압박 (가안, expedition decks only): in act 2 every enemy turns a shot piercing on every 2nd turn; in act 3 on
  // every turn, and on every 3rd turn two shots on different zones, so the one precise catch cannot answer both
  // 3발 연사: from act 2 on every turn a single-release attack is loosed once more at another zone
  if (!special && !ashShade && pressure >= 1) {
    const source = shots.find((shot) => !shot.ground && !shot.visual.returning && shot.visual.pattern.releases.length === 1 && !shot.visual.pattern.secondContactMs);
    const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((z) => !shots.some((shot) => shot.zone === z));
    if (source && free.length) {
      const zone = free[rng.int(free.length)];
      shots.push({ ...source, weights: { [zone]: 1 }, zone, red: null, visual: { ...source.visual } });
    }
  }
  // 격앙 (가안 2026-12-16): an expedition's non-boss enemy adds one more shot from the rage turn on, at a zone no other
  // shot names, so the hand that covered every shot early has to give one up the longer the fight runs.
  const rage = rageActive(state);
  if (rage && !special && !ashShade && !enemy.techStagger) {
    const source = shots.find((shot) => !shot.ground && !shot.visual.returning && shot.visual.pattern.releases.length === 1 && !shot.visual.pattern.secondContactMs);
    const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((z) => !shots.some((shot) => shot.zone === z));
    // a volley drawn only as one multi-release animation takes no extra arrow (a piercing shot would pay a red counter)
    if (source && free.length) {
      const zone = free[rng.int(free.length)];
      shots.push({ ...source, weights: { [zone]: 1 }, zone, red: null, rage: true, visual: { ...source.visual } });
    }
  }
  const every = pressure >= 2 ? 1 : pressure >= 1 ? 2 : 3;
  if (!special && (encounter.pressure || encounter.tier === 'boss' || pressure >= 1) && turn % every === 0 && shots.every((shot) => shot.red == null)) {
    const strong = shots.findLast((shot) => !shot.ground && !shot.visual.returning);
    if (strong) strong.red = strong.zone;
    const second = pressure >= 2 && turn % 3 === 0 && shots.find((shot) => !shot.ground && !shot.visual.returning && shot.zone !== strong?.zone);
    if (second) second.red = second.zone;
  }
  if (enemy.techStagger) {
    const [shot] = shots;
    const pattern = shot.visual.pattern;
    const nextRelease = pattern.releases[1]?.at;
    return {
      patternId: `${encounter.id}:stagger:${bag.last + 1}`, label: '휘청임 · 단발', special: null, draws,
      distance, aim: enemy.aim, enemyPhase: enemy.phase, retreat: false,
      shots: [{ ...shot, visual: { ...shot.visual, pattern: {
        ...pattern, releases: [pattern.releases[0]], secondContactMs: undefined, reattachMs: undefined,
        releaseHold: nextRelease == null ? pattern.releaseHold : nextRelease - 0.003,
      } } }],
    };
  }
  const volley = state.pilot?.exchange && pressure >= 1 && !draws.crossed && !special && !ashShade
    && ['elite', 'boss'].includes(encounter.tier) && crossfire(shots, pressure, encounter.tier);
  if (volley) draws.crossed = true;
  return {
    patternId: `${encounter.id}:${pair ? 'pair' : signature ? 'signature' : track}:${bag.last + 1}`,
    ...(selected.adapted ? { adapted: true } : {}),
    label: volley ? move.name + ' · ' + volley.length + '연격' : move.name, special: special ? { rule: signature ? signatureRule : move.rule, name: move.name, tier: encounter.tier } : null, draws,
    ...(rage ? { rage: true } : {}),
    distance, aim: enemy.aim, enemyPhase: enemy.phase, shots:volley || shots,
    retreat: encounter.retreat && distance === 'close' && state.closeTurns % 2 === 1,
  };
}
