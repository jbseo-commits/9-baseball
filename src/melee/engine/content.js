import { touchText } from './touch-text.js';
import { CONCEPT_CARDS } from './deck-concepts.js';
import { DRAFT_CARDS, FIGHTER_DRAFT_CARDS } from './draft-cards.js';
import { DEPTH_CARDS, upgradeDepth } from './depth-cards.js';
import { TECH_CARDS } from './tech-cards.js';
import { ZONES } from './zones.js';

const ZONE_NAMES = ZONES.map((zone) => zone.name);

// Data for the first battle: the ruined-gate archer. EVERY number here is a provisional value (가안)
// from MELEE_REBIRTH_COMBAT_PLAN_v0.1 §4–§6 or a preview-only tuning choice. Nothing in this file is an
// author-confirmed balance value. Confirmed rules live in battle.js as logic (guard 0 damage, parry-only
// enemy damage, CONNECT raises parry chance, red attack revealed and answered by a precise parry).

export const PROVISIONAL = true;

export const TUNING = Object.freeze({
  energy: 3,
  handSize: 3,
  maxCovers: 3,
  baseParry: 0.35, // non-precise covered zone (doc §4.3)
  connectBonus: 0.15, // per CONNECT link (author-confirmed role, provisional amount)
  parryCap: 1,
  staggerParry: 0.15,
  piercingGuardFactor: 0.5,
  starterPrecise: 2,
  playerHp: 100,
  // The finisher interrupts the volley on the first successful parry at close range; the remaining
  // shots of that volley are cancelled. Doc §5.4 leaves the event position open: this is a preview choice.
  finisherCancelsVolley: true,
});

// Deck expeditions (세라·이네스): what makes a run tense and what it grows. Every value is a Claude 가안 for the author
// to confirm (2026-12-06 작가 피드백: "성장동기와 보상이 부족하고 카드가 넉넉해 위기감이 덜하다").
export const RUN_TUNING = Object.freeze({
  restHeal: 30, // 숨 고르기의 휴식: 막 보스 앞에서만 열리므로 한 번에 크게 (the fight's damage is otherwise carried)
  tradeHeal: 10, // 첫 야영에서 카드를 맞바꾸면 받는 작은 회복 (휴식과 분리)
  fatigue: 3, // 지침: each time the draw pile runs out and the discard is reshuffled, 3, 6, 9 ... damage
  pressureDamage: 1, // each act after the first: a landed hit does +2
  pressureHp: 0.10, // each act after the first: enemies have +15% HP
  minDeck: 8, // 덜어내기 stops here
  // 긴박감 (가안 2026-12-16, 작가 피드백 "전투에 긴박감이 부족"): bots ended an act-1 patrol in a median of 1 turn and
  // covered nearly every shot. A patrol now outlasts one 일섬, and from the rage turn on every non-boss enemy looses one
  // more shot each turn at a zone no other shot names, so a long fight asks which zone to give up.
  normalHp: 42, // an expedition's 일반 enemy outlasts one 일섬 (40); the map campaign keeps 28
  // 격앙: from this turn of the fight on, +1 shot every turn, by act. Act 1 has no act pressure, so it rages early;
  // acts 2·3 already add a shot every turn and rage later. Bosses are excluded: they escalate by phase.
  rageTurn: Object.freeze([2, 4, 4]),
  relicFatigue: 0.5, // 두 번째 숨 relic: fatigue × 0.5
  bellEnergy: 1,
  ashplateGuardFactor: 0.25,
  thornLinks: 2,
  thornCounter: 6,
});

export const DISTANCES = Object.freeze(['far', 'mid', 'close']);
export const DISTANCE_LABEL = Object.freeze({ far: '원거리', mid: '중거리', close: '밀착' });

// Card shapes: point = 1 zone, row = 3 zones in a line (doc §6 넓은 가드), cross = centre + 4 (v2 prototype
// 커트 가드). The 21,750-plan check in the doc assumed row guards only; cross is an additional card.
export const CARD_DEFS = Object.freeze({
  ...TECH_CARDS,
  ...CONCEPT_CARDS,
  ...Object.fromEntries(Object.entries({ ...DRAFT_CARDS, ...FIGHTER_DRAFT_CARDS, ...DEPTH_CARDS }).map(([kind, def]) => [kind, Object.freeze({ kind, ...def })])),
  precise: {
    kind: 'precise', name: '정밀 받기', cost: 1, shape: 'point', role: 'cover', precise: true,
    text: '한 부위 패링 확정 · 맞추면 반격 +6 · 턴당 한 장',
  },
  wide: { kind: 'wide', name: '넓은 가드', cost: 2, shape: 'row', role: 'cover', text: '가로 한 줄 3부위 방어' },
  cut: { kind: 'cut', name: '커트 가드', cost: 2, shape: 'cross', role: 'cover', text: '노린 부위와 상하좌우 방어' },
  assist: { kind: 'assist', name: '보조 받기', cost: 1, shape: 'point', role: 'cover', text: '한 부위 방어 · 옆 방어에 이어 놓으면 CONNECT, 맞출 때 반격 상승' },
  stance: { kind: 'stance', name: '자세 잡기', cost: 0, role: 'mod', text: '정밀 패링 반격 +6', preciseBonus: 6 },
  heavy: { kind: 'heavy', name: '강반격', cost: 1, role: 'mod', text: '이번 턴 패링 반격 +8', counterBonus: 8 },
  oathEdge: { kind: 'oathEdge', name: '맹세의 날', cost: 0, role: 'mod', owner: 'hero', preciseBonus: 8,
    text: '정밀 패링 반격 +8' },
  scarfBreak: { kind: 'scarfBreak', name: '붉은 파문', cost: 1, role: 'followup', owner: 'hero', rarity: 'uncommon', damage: 6,
    text: '원·중거리 · 무피격 정밀 패링 → 파고들며 베기 +6 · 다음 턴 첫 한 부위 가드 기력 -1' },
  ironPoint: { kind: 'ironPoint', name: '철야 찌르기', cost: 1, role: 'followup', owner: 'hero', damage: 14,
    text: '밀착 · 정밀 패링 → 장검 찌르기 +14' },
  emberSet: { kind: 'emberSet', name: '불씨 모으기', cost: 1, role: 'mod', owner: 'karna', counterBonus: 10,
    text: '이번 턴 패링 반격 +10' },
  emberHew: { kind: 'emberHew', name: '잿불 내리치기', cost: 1, role: 'followup', owner: 'karna', damage: 18,
    text: '밀착 · 패링 반격 피해를 올리는 강화 카드로 패링 → 도끼 내려찍기 +18' },
  haftBrace: { kind: 'haftBrace', name: '자루 버티기', cost: 1, role: 'followup', owner: 'karna',
    text: '십자에서 패링 → 다음 턴 첫 십자 가드 기력 -1' },
  shieldLine: { kind: 'shieldLine', name: '겹판 가드', cost: 2, shape: 'row', role: 'cover', owner: 'sera',
    parryBonus: 0.15, text: `가로 3부위 · ${touchText('이 줄을', .15)}` },
  shieldRush: { kind: 'shieldRush', name: '방패 돌진', cost: 1, role: 'followup', owner: 'sera',
    text: '원·중거리 · 가로 한 줄 두 부위 방어 → 전진' },
  shieldHold: { kind: 'shieldHold', name: '성벽 유지', cost: 1, role: 'followup', owner: 'sera',
    text: '한 줄에서 패링 또는 두 부위 방어 → 다음 턴 첫 가로 가드 기력 -1' },
  threadGuard: { kind: 'threadGuard', name: '실 잇기', cost: 1, shape: 'point', role: 'cover', owner: 'ines',
    parryBonus: 0.15, needsLink: true, text: `한 부위 · CONNECT가 닿으면 ${touchText('이 부위를', .15)}` },
  crossRiposte: { kind: 'crossRiposte', name: '엇칼 반격', cost: 1, role: 'followup', owner: 'ines', damage: 12,
    text: '밀착 · 이어진 두 부위 방어와 그중 패링 1회 → 쌍단검 반격 +12' },
  shadowStep: { kind: 'shadowStep', name: '잔영 회피', cost: 1, role: 'followup', owner: 'ines',
    text: `장판 회피 → 다음 턴 ${touchText('CONNECT를', .15)}` },
  shaftGuard: { kind: 'shaftGuard', name: '자루 가로막기', cost: 2, shape: 'cross', role: 'cover', owner: 'liv', parryBonus: 0.12,
    text: `십자 5부위 · ${touchText('이 범위를', .12)}` },
  hookReap: { kind: 'hookReap', name: '가시 휩쓸기', cost: 1, role: 'followup', owner: 'liv', damage: 16,
    text: '밀착 · 같은 십자의 두 부위 방어와 그중 패링 1회 → 장병기 휩쓸기 +16' },
  hookBind: { kind: 'hookBind', name: '갈고리 고정', cost: 1, role: 'followup', owner: 'liv',
    text: `십자 중심에서 패링 → 다음 턴 ${touchText('첫 십자 가드를', .2)}` },
  advance: {
    kind: 'advance', name: '돌파', chaseName: '추격', cost: 1, role: 'move', basic: true,
    text: '무피격 · 패링 1회 이상 → 전진', chaseText: '무피격 · 패링 1회 이상 → 추격',
  },
  finisher: {
    kind: 'finisher', name: '일섬', cost: 2, role: 'finisher', basic: true,
    text: '밀착에서 패링하면 그 반격이 결정타 40 피해로 바뀐다. 남은 화살도 끊는다',
  },
  evade: {
    kind: 'evade', name: '장판 회피', cost: 1, role: 'evade', basic: true,
    text: '장판을 피한 뒤 전진', closeText: '장판을 피한 뒤 빈틈 베기',
  },
});

export const START_DECK = Object.freeze(['wide', 'wide', 'cut', 'cut', 'assist', 'assist', 'stance', 'heavy',
  ...Array(TUNING.starterPrecise).fill('precise')]);

/** The expedition's first foe shares the gate archer's body and numbers, but is not the one freed at the postern. */
export const WATCHTOWER_ARCHER = '망루의 사수';

// Damage by distance (doc §5.1 multipliers ×1 / ×1.5 / ×2.5 on a base of 6). The sword barely reaches at
// far range, so a far parry mostly deflects: waiting at range must lose slowly (preview sim: turtle bot).
export const ARCHER = Object.freeze({
  id: 'gate-archer',
  name: '관문의 사수',
  hp: 72,
  approachEvery: 2,
  shotDamage: { far: 6, mid: 9, close: 15 },
  redDamage: { far: 10, mid: 14, close: 22 },
  counter: { far: 4, mid: 11, close: 16 },
  redCounter: { far: 8, mid: 16, close: 22 },
  finisherDamage: 40,
  redEvery: 3, // turn 3, 6, 9 ... carries one red shot
  // 조준: every turn the hero still starts at far range after the grace turns, the archer settles its aim
  // and every arrow that lands hits harder. Closing in breaks it. Preview rule so waiting at range loses.
  aimGrace: 2,
  aimMax: 4,
  aimDamage: 2,
  // ...and a settled archer slips a far parry's counter: every aim step takes this much off it (gate duel only,
  // where every landing is shown, so a perfect guard at range must not wear the archer down).
  aimCounterCut: 1,
});

/**
 * 맞붙은 첫 전투 (가안 2026-12-22, 작가 승인 "붙은 거리에서 3합 이상"): the opening duel starts at close range and its first
 * turns trade four light blows instead of one volley of heavy ones. Every zone set fits one row or one cross guard.
 * 일섬 opens on the second turn, after one full exchange. Only a battle created with `rally` uses any of this.
 */
export const RALLY = Object.freeze({
  turns: 2,
  finisherTurn: 2,
  enemyHp: 90,
  damage: 6,
  counter: 4,
  patterns: Object.freeze([
    Object.freeze([
      { id: 'rally-row', label: '맞붙음 · 네 합', zones: [3, 5, 4, 3] },
      { id: 'rally-row-back', label: '맞붙음 · 네 합', zones: [5, 4, 3, 5] },
    ]),
    Object.freeze([
      { id: 'rally-column', label: '맞붙음 · 네 합', zones: [1, 4, 7, 4] },
      { id: 'rally-elbow', label: '맞붙음 · 네 합', zones: [4, 1, 5, 4] },
    ]),
  ]),
});

/** Damage of an arrow that lands, shared by the resolver, the preview and the bots. */
export function hitDamage(distance, red, aim = 0) {
  return (red ? ARCHER.redDamage : ARCHER.shotDamage)[distance] + aim * ARCHER.aimDamage;
}

// Each shot: zone→weight (sums to 1) + a flight profile. A distance's pattern union obeys doc §5.1:
// far 7–9 candidates, mid 5, close 3 (close sets are not a single row).
const w = (pairs) => Object.fromEntries(pairs.map(([z, p]) => [String(z), p]));

export const PATTERNS = Object.freeze({
  far: [
    {
      id: 'far-sweep', label: '상단 → 몸통 → 하단', tutorial: true,
      shots: [
        { weights: w([[0, 1 / 3], [1, 1 / 3], [2, 1 / 3]]), profile: 'rush' },
        { weights: w([[3, 0.25], [4, 0.5], [5, 0.25]]), profile: 'sweep' },
        { weights: w([[6, 0.4], [7, 0.2], [8, 0.4]]), profile: 'drop' },
      ],
    },
    {
      id: 'far-left', label: '왼쪽 몰이',
      shots: [
        { weights: w([[0, 0.3], [3, 0.4], [6, 0.3]]), profile: 'rush' },
        { weights: w([[1, 0.25], [4, 0.5], [7, 0.25]]), profile: 'sweep' },
        { weights: w([[2, 0.5], [5, 0.5]]), profile: 'rush' },
      ],
    },
    {
      id: 'far-scatter', label: '흩뿌리기',
      shots: [
        { weights: w([[1, 0.2], [3, 0.25], [4, 0.3], [5, 0.25]]), profile: 'sweep' },
        { weights: w([[0, 0.25], [2, 0.25], [6, 0.25], [8, 0.25]]), profile: 'drop' },
      ],
    },
    {
      id: 'far-pierce', label: '양 어깨 → 몸통 관통',
      shots: [
        { weights: w([[0, 0.5], [2, 0.5]]), profile: 'rush' },
        { weights: w([[3, 0.2], [4, 0.6], [5, 0.2]]), profile: 'rush' },
        { weights: w([[6, 0.34], [7, 0.33], [8, 0.33]]), profile: 'drop' },
      ],
    },
  ],
  mid: [
    {
      id: 'mid-cross', label: '십자 압박',
      shots: [
        { weights: w([[1, 0.5], [4, 0.5]]), profile: 'rush' },
        { weights: w([[3, 0.3], [4, 0.4], [5, 0.3]]), profile: 'sweep' },
        { weights: w([[4, 0.4], [7, 0.6]]), profile: 'drop' },
      ],
    },
    {
      id: 'mid-x', label: 'X 사격',
      shots: [
        { weights: w([[0, 0.5], [4, 0.5]]), profile: 'rush' },
        { weights: w([[2, 0.5], [4, 0.5]]), profile: 'sweep' },
        { weights: w([[6, 0.4], [8, 0.6]]), profile: 'drop' },
      ],
    },
    {
      id: 'mid-flank', label: '측면 찌르기',
      shots: [
        { weights: w([[0, 0.35], [3, 0.65]]), profile: 'rush' },
        { weights: w([[5, 0.5], [8, 0.5]]), profile: 'sweep' },
        { weights: w([[3, 0.3], [5, 0.3], [7, 0.4]]), profile: 'drop' },
      ],
    },
  ],
  close: [
    {
      id: 'close-diag', label: '대각 관통',
      shots: [
        { weights: w([[0, 0.5], [4, 0.5]]), profile: 'rush' },
        { weights: w([[4, 0.4], [8, 0.6]]), profile: 'rush' },
        { weights: w([[0, 0.3], [4, 0.4], [8, 0.3]]), profile: 'sweep' },
      ],
    },
    {
      id: 'close-anti', label: '역대각',
      shots: [
        { weights: w([[2, 0.5], [4, 0.5]]), profile: 'rush' },
        { weights: w([[4, 0.4], [6, 0.6]]), profile: 'rush' },
        { weights: w([[2, 0.3], [4, 0.4], [6, 0.3]]), profile: 'sweep' },
      ],
    },
    {
      id: 'close-stagger', label: '엇갈림',
      shots: [
        { weights: w([[1, 0.6], [3, 0.4]]), profile: 'rush' },
        { weights: w([[3, 0.5], [8, 0.5]]), profile: 'rush' },
        { weights: w([[1, 0.3], [3, 0.3], [8, 0.4]]), profile: 'sweep' },
      ],
    },
  ],
});

// Retreat-shot volleys: two shots, then the archer steps back one range (doc §5.3).
export const RETREAT_PATTERNS = Object.freeze([
  {
    id: 'retreat-high', label: '후퇴사격',
    shots: [
      { weights: w([[1, 0.5], [4, 0.5]]), profile: 'rush' },
      { weights: w([[4, 0.4], [6, 0.6]]), profile: 'rush' },
    ],
  },
  {
    id: 'retreat-low', label: '후퇴사격',
    shots: [
      { weights: w([[3, 0.5], [7, 0.5]]), profile: 'rush' },
      { weights: w([[2, 0.6], [7, 0.4]]), profile: 'rush' },
    ],
  },
]);

/**
 * A 단련(upgraded) card, as the run's reward makes it (가안): a cover card's cells parry +15%p, a 강화 card's bonus
 * +4, a 후속기 costs 1 less. Same kind, so its art, shape and rules stay the card's own.
 */
function upgrade(def) {
  const plus = { ...def, name: `${def.name}+`, plus: true };
  if (def.precise) return Object.freeze({ ...plus, cost: 0, text: `${def.text} · 단련: 기력 -1` });
  if (def.depth) return Object.freeze(upgradeDepth(def, plus));
  if (def.role === 'cover') return Object.freeze({ ...plus, plusParry: 0.15, text: `${def.text} · 단련: ${touchText('이 카드 칸을', .15)}` });
  if (def.role === 'mod' && (def.combo || def.concept && !def.preciseBonus && !def.counterBonus)) {
    return def.cost
      ? Object.freeze({ ...plus, cost: def.cost - 1, text: `${def.text} · 단련: 기력 -1` })
      : Object.freeze({ ...plus, preciseBonus: 3, text: `${def.text} · 단련: 정밀 반격 +3` });
  }
  if (def.role === 'mod') {
    const key = def.preciseBonus ? 'preciseBonus' : 'counterBonus';
    const text = def.preciseBonus && def.counterBonus ? `${def.text} · 단련: 정밀 반격 +4` : def.text.replace(/\+(\d+)/, (_, n) => `+${Number(n) + 4}`);
    return Object.freeze({ ...plus, [key]: def[key] + 4, text });
  }
  if (def.role === 'followup') return Object.freeze({ ...plus, cost: Math.max(0, def.cost - 1), text: `${def.text} · 단련: 기력 -1` });
  return Object.freeze(plus);
}
export const UPGRADED_DEFS = Object.freeze(Object.fromEntries(Object.entries(CARD_DEFS)
  .filter(([, def]) => !def.basic).map(([kind, def]) => [kind, upgrade(def)])));

/**
 * A deck entry is a card kind, with a trailing + when it has been 단련(upgraded): 'wide', 'wide+'. A 단련 cover card
 * also carries the body zone its slot roll added, '+' then the zone 0..8: 'wide+7' also guards 복부 (가안).
 */
const PLUS_ENTRY = /\+(\d)?$/;
export const isPlusEntry = (entry) => typeof entry === 'string' && PLUS_ENTRY.test(entry);
export const deckEntryKind = (entry) => (isPlusEntry(entry) ? entry.replace(PLUS_ENTRY, '') : entry);
export const deckEntryExtra = (entry) => {
  const digit = isPlusEntry(entry) ? entry.match(PLUS_ENTRY)[1] : undefined;
  return digit == null ? null : Number(digit);
};
const extraDefs = new Map();
/** The 단련 rules of a cover card whose slot roll added `extra`: one more guarded zone wherever the card is placed. */
export function extraZoneDef(kind, extra) {
  const def = UPGRADED_DEFS[kind];
  if (!def || def.role !== 'cover' || !Number.isInteger(extra) || extra < 0 || extra > 8) return def ?? null;
  const key = `${kind}+${extra}`;
  if (!extraDefs.has(key)) {
    extraDefs.set(key, Object.freeze({ ...def, extraZone: extra, text: `${def.text} · 추가 방어: ${ZONE_NAMES[extra]}` }));
  }
  return extraDefs.get(key);
}
export const deckEntryDef = (entry) => (isPlusEntry(entry)
  ? extraZoneDef(deckEntryKind(entry), deckEntryExtra(entry)) : CARD_DEFS[entry]) ?? null;

/** 숫돌 relic (가안): every parry counter of an expedition deck does +3 (engine, bots and the HUD read this). */
export const relicCounterBonus = (state) => (state.pilot?.relics?.includes('whetstone') ? 3 : 0);

/** Damage of a landed hit in this battle: the shared arrow damage, an expedition's act pressure, the 가죽 덧댐 relic. */
/** power: 그 한 발만 더 세거나 약한 몫 (rules/) */
export function landedDamage(state, red, power = 0) {
  const pilot = state.pilot;
  const extra = pilot ? (pilot.pressure ?? 0) * RUN_TUNING.pressureDamage - (pilot.relics?.includes('padding') ? 1 : 0) : 0;
  const hit = state.intent?.rally && !red ? RALLY.damage : hitDamage(state.distance, red, state.enemy.aim);
  return Math.max(1, hit + extra + power);
}

export function piercingGuardDamage(state, power = 0) {
  const factor = state.pilot?.relics.includes('ashplate') ? RUN_TUNING.ashplateGuardFactor : TUNING.piercingGuardFactor;
  return Math.ceil(landedDamage(state, true, power) * factor);
}

// One attack's integer power is shared over its contacts. Round only after
// adding the attack bonuses. A finisher replaces just the triggering contact.
export function splitPower(power, split) {
  if (!split) return power;
  return Math.floor(power / split.count) + Number(split.part < power % split.count);
}

/** 적이 드러났거나 숨은 턴의 배율 (rules/). 예측과 실제가 같은 값을 쓴다. */
export const armored = (state, damage) => {
  const armor = state.intent?.armor ?? 1;
  return armor === 1 || damage <= 0 ? damage : Math.max(1, Math.round(damage * armor));
};

export function parryDamage(state, { counterBonus, preciseBonus }, { red, precise, finisher, split } = {}) {
  let base = finisher ? ARCHER.finisherDamage : (red ? ARCHER.redCounter : ARCHER.counter)[state.distance];
  if (!finisher && !red && state.intent?.rally) base = RALLY.counter;
  if (!finisher && !state.encounter && state.distance === 'far') base = Math.max(1, base - (state.enemy.aim ?? 0) * ARCHER.aimCounterCut);
  return splitPower(armored(state, base + counterBonus + (precise ? preciseBonus : 0) + relicCounterBonus(state)), finisher ? null : split);
}

const hitChance = (odds) => 1 - (odds.ground ? odds.evade : odds.guard);

/** Expected player HP lost to this shot. A ward is spent on the first hit of the volley. */
export function forecastDamage(state, odds, ward = 0) {
  const hit = odds.mitigated
    ? piercingGuardDamage(state, odds.power) - (odds.techPierce ?? 0) - (odds.conceptPierce ?? 0) - (odds.artPierce ?? 0)
    : splitPower(landedDamage(state, odds.ground || odds.red, odds.power), odds.split);
  return hitChance(odds) * Math.max(0, hit - ward);
}

/** `shield` is a depth card's ward for this turn (가안); it adds to a ward carried over from the last turn. */
export function forecastVolleyDamage(state, shots, shield = 0, finisher = false) {
  let unhit = 1, live = 1;
  let expected = 0;
  const ward = (state.pilot?.techWard ?? 0) + shield;
  for (const odds of shots) {
    expected += forecastDamage(state, odds) * (live - unhit) + forecastDamage(state, odds, ward) * unhit;
    const stopped = finisher && TUNING.finisherCancelsVolley ? odds.parry : 0;
    live *= 1 - stopped;
    unhit *= Math.max(0, 1 - hitChance(odds) - stopped);
  }
  return expected;
}

export function nextFatigueDamage(state) {
  const scale = state.pilot?.relics.includes('second-wind') ? RUN_TUNING.relicFatigue : 1;
  return Math.max(0, Math.min(state.player.hp - 1, Math.round(RUN_TUNING.fatigue * (state.fatigue.count + 1) * scale)));
}
