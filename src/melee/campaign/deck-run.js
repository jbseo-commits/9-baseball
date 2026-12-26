import { storagePrefix } from '../storage-scope.js';
import { validTrust } from '../engine/ego.js';
import { CONCEPT_CARDS, DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { DRAFT_CARDS } from '../engine/draft-cards.js';
import { DEPTH_CARDS, cardRarity, depthCardsFor } from '../engine/depth-cards.js';
import { CARD_DEFS, RUN_TUNING, TUNING, deckEntryDef, deckEntryKind, isPlusEntry } from '../engine/content.js';
import { fighterFor } from '../engine/fighters.js';
import { createCursor, seedFrom } from '../engine/rng.js';
import { expeditionBattles, routeSlot, validRegions } from './expedition.js';
import { riverBond } from './bonds.js';
import { hasGuard } from './return-traces.js';
import { restorePromise } from './hearth.js';
import { ENEMIES } from './route.js';
import { conceptDeck, draftRewards, DRAFT_VERSION, usesCardDraft, usesDeckConcept, usesDeckDepth, usesFieldPreparation } from './expedition-draft.js';
import { fieldBriefing } from './field-preparation.js';
import { doctrineFor, doctrinesFor } from './deck-doctrines.js';
import { restoreTree, runTreeOffers, treeBattleProfile, treeCardGrant } from './tech-trees.js';

const VERSION = 2;
const LEGACY_VERSION = 1;
// 덱 상한 (가안 2026-12-16): 14 → 20, so adding a card is a choice about the deck's shape rather than about room.
export const DECK_LIMIT = 20;
const BASE_CARDS = ['wide', 'cut', 'assist', 'stance', 'heavy', 'precise'];
const PILOTS = {
  hero: { support: 'oathEdge', actions: ['scarfBreak', 'ironPoint'], upgrade: 'assist', pivot: ['wide', 'stance'] },
  karna: { support: 'emberSet', actions: ['emberHew', 'haftBrace'], upgrade: 'cut', pivot: ['wide', 'heavy'] },
  sera: { support: 'shieldLine', actions: ['shieldRush', 'shieldHold'], upgrade: 'wide', pivot: ['assist', 'wide'] },
  ines: { support: 'threadGuard', actions: ['crossRiposte', 'shadowStep'], upgrade: 'assist', pivot: ['wide', 'cut'] },
  liv: { support: 'shaftGuard', actions: ['hookReap', 'hookBind'], upgrade: 'cut', pivot: ['wide', 'cut'] },
};

export const hasDeckPilot = (fighter) => Object.hasOwn(PILOTS, fighter);

export const RELIC_GRADES = { normal: '일반 유물', elite: '고급 유물', boss: '보스 유물' };

// Keep the original six IDs in order so already pending legacy offers stay seeded as before.
export const RELICS = Object.freeze({
  knot: { id: 'knot', grade: 'elite', name: '엮은 매듭', text: 'CONNECT 하나마다 맞췄을 때 반격 +1 더' },
  bandage: { id: 'bandage', grade: 'normal', name: '붕대 주머니', text: '전투에서 이길 때마다 체력 +8' },
  flask: { id: 'flask', grade: 'elite', name: '각성 물약', text: '매 전투 첫 턴 기력 +1' },
  padding: { id: 'padding', grade: 'normal', name: '가죽 덧댐', text: '맞은 공격 피해 −1' },
  whetstone: { id: 'whetstone', grade: 'normal', name: '숫돌', text: '패링 반격 피해 +3' },
  'second-wind': { id: 'second-wind', grade: 'elite', name: '두 번째 숨', text: '덱을 다시 섞을 때 받는 피로 피해 절반' },
  'fractured-bell': { id: 'fractured-bell', grade: 'boss', name: '금 간 장송종',
    text: `연계를 끊어 적의 자세를 무너뜨리면 다음 턴 기력 +${RUN_TUNING.bellEnergy}` },
  ashplate: { id: 'ashplate', grade: 'boss', name: '재의 성물갑',
    text: `가드로 관통 공격을 받아내면 해당 피해가 ${RUN_TUNING.ashplateGuardFactor * 100}%로 감소 (올림)` },
  'thorn-knot': { id: 'thorn-knot', grade: 'boss', name: '가시관 매듭',
    text: `CONNECT ${RUN_TUNING.thornLinks}개 이상이면 이번 턴 패링 반격 피해 +${RUN_TUNING.thornCounter}` },
  // 규칙을 바꾸는 유물 (가안 2026-12-16): draft 4 and later, so older saves keep their seeded offers.
  'first-edge': { id: 'first-edge', grade: 'normal', name: '선수의 칼', text: '매 턴 첫 베기 카드 기력 −1', depth: true, needs: 'strike' },
  // Offered only to a deck that can reach 10 with a removal or two (no dead relic).
  'light-pack': { id: 'light-pack', grade: 'elite', name: '가벼운 짐', text: '덱이 10장 이하면 매 턴 손패 +1', depth: true, maxDeck: 11 },
  'ember-keeper': { id: 'ember-keeper', grade: 'elite', name: '불씨 갈무리', text: '소모 카드를 쓴 턴 다음 턴 기력 +1', depth: true, needs: 'exhaust' },
  'deep-grain': { id: 'deep-grain', grade: 'normal', name: '쌓인 결', text: '전투를 축 2로 시작한다', depth: true, needs: 'spend' },
  'rage-reversal': { id: 'rage-reversal', grade: 'boss', name: '격앙 되받기', text: '격앙 화살을 막거나 피하면 다음 턴 기력 +1', depth: true },
});
const RELIC_IDS = Object.keys(RELICS);
// 보상 리듬 (가안 2026-12-14): 유물은 엘리트와 보스만 준다. 엘리트는 일반·엘리트 유물 가운데서 고르고, 보통 전투는 카드만 준다.
const RELIC_STOPS = { elite: ['elite', 'normal'], boss: ['boss'] };
// A rule relic is offered only when the deck already holds a card it works with (가안): no dead picks.
const relicFits = (id, run) => (!RELICS[id].needs || (run.deck ?? []).some((entry) => deckEntryDef(entry)?.[RELICS[id].needs]))
  && (RELICS[id].maxDeck == null || (run.deck ?? []).length <= RELICS[id].maxDeck);
const relicPool = (grade, owned = [], run = {}) => RELIC_IDS.filter((id) => (
  !owned.includes(id) && (!RELICS[id].depth || (usesDeckDepth(run) && relicFits(id, run)))
  && (grade ? (RELIC_STOPS[grade] ?? [grade]).includes(RELICS[id].grade) : RELICS[id].grade !== 'boss')
));

// 메타 해금 (가안): what a fighter's earlier expeditions open for the next one.
export const UNLOCKS = Object.freeze([
  { id: 'startRelic', act: 0, name: '시작 유물', text: '원정을 무작위 일반 유물 하나와 함께 시작' },
  { id: 'startUpgrade', act: 1, name: '단련된 시작 덱', text: '선택한 시작 덱에서 기본 방어 카드 한 장을 단련한 채 시작' },
]);

export function createRun(fighter, seed, meta = null, doctrineId = null) {
  const doctrine = doctrineFor(fighter, doctrineId);
  const previousPilot = fighter === 'sera' || fighter === 'ines';
  const run = { version: VERSION, fighter, seed: seedFrom(seed), index: 0, hp: TUNING.playerHp, pending: false, finished: false,
    deck: doctrine || previousPilot ? [...(doctrine ? conceptDeck(doctrine) : fighterFor(fighter).startDeck)] : null, recipes: [], relics: [], relicPending: false,
    ...(doctrine ? { doctrine: doctrine.id, tree: [], draft: DRAFT_VERSION } : {}) };
  if (!run.deck || !meta) return run;
  const unlocked = unlockedFor(meta);
  if (unlocked.includes('startUpgrade')) {
    const at = run.deck.indexOf(PILOTS[fighter].upgrade);
    if (at >= 0) run.deck[at] = `${run.deck[at]}+`;
  }
  if (unlocked.includes('startRelic')) {
    const pool = relicPool('normal');
    run.relics = [pool[createCursor(seedFrom(`relic:${run.seed}:start`)).int(pool.length)]];
  }
  return run;
}

/**
 * 원정 실패 (가안): with damage carried between fights a fallen hero cannot retry the same fight at the same HP; the
 * expedition ends there (its save is removed; acts already cleared stay unlocked) and a new one starts from the top.
 */
export function failRun(run, index) {
  if (run.finished || run.failed || run.index !== index) return run;
  return { ...run, failed: true, pending: false, relicPending: false, relicGrade: undefined, fieldPrep: undefined };
}

export function runTechniques(run) {
  return (run.deck ?? []).flatMap((entry, index) => {
    const def = deckEntryDef(entry);
    return def?.role === 'followup' && def.owner === run.fighter ? [{ index, def }] : [];
  });
}

export function equippedTechnique(run) {
  if (run.technique === null) return null;
  const techniques = runTechniques(run);
  const signature = doctrineFor(run.fighter, run.doctrine)?.technique;
  return techniques.find(({ index }) => index === run.technique)
    ?? techniques.find(({ def }) => def.kind === signature) ?? techniques[0] ?? null;
}

export function equipRunTechnique(run, index) {
  if (run.pending || run.finished || run.failed || !run.deck) return run;
  if (index !== null && !runTechniques(run).some((technique) => technique.index === index)) return run;
  return { ...run, technique: index };
}

/** Snapshot combat modifiers and the equipped deck index for this fight and its retries. */
export function runBattleMods(run, stop) {
  const technique = equippedTechnique(run);
  const bond = stop.act === 2 ? riverBond(run) : null;
  const tech = treeBattleProfile(run);
  const openingGuard = rememberedGuard(run);
  const openingCards = !openingGuard && runOpeningCards(run, stop);
  const loan = usesFieldPreparation(run) && run.fieldPrep === true && !run.pending && fieldBriefing(stop)?.entry;
  return { pressure: stop.act, ...(run.deck && ['hero', 'liv'].includes(run.fighter) && stop.act > 0 ? { exchange:true } : {}), rage: RUN_TUNING.rageTurn[stop.act] ?? RUN_TUNING.rageTurn.at(-1), relics: run.relics ?? [], ...(technique ? { techniqueIndex: technique.index } : {}),
    ...(bond?.relic ? { vow: bond.name } : {}),
    ...(tech ? { tech } : {}),
    ...(loan ? { loan } : {}),
    ...(run.draft >= 5 && run.index === 0 ? { ensureOpeningCover: true } : {}),
    ...(openingGuard ? { openingGuard } : {}),
    ...(openingCards ? { openingCards } : {}) };
}

function rememberedGuard(run) {
  const kind = run.gatePromise?.opening;
  return run.index === 0 && !run.pending && !run.failed && !run.finished && hasGuard(run, kind) ? kind : null;
}

export function runOpeningCards(run, stop) {
  const remembered = rememberedGuard(run);
  if (remembered) return [remembered];
  const starter = stop.openingCards;
  if (!starter || !usesCardDraft(run)) return starter;
  const concept = usesDeckConcept(run) && DECK_CONCEPTS[run.doctrine];
  const held = new Set(run.deck.map(deckEntryKind));
  if (!concept || !held.has(concept.payoff) || !held.has(concept.lead)) return starter.slice(0, 2);
  // When the gate reward was the payoff, the first patrol introduces that deck's setup.
  const guard = (run.doctrine === 'veil-knives' || run.doctrine === 'ember-hew') && held.has('assist')
    ? 'assist' : starter.find((kind) => held.has(kind));
  return guard ? [concept.lead, guard] : [concept.lead];
}

export function chooseRunTree(run, index, nodeId, replace) {
  if (index !== run.index || !run.deck) return run;
  const node = runTreeOffers(run).find((entry) => entry.id === nodeId);
  if (!node) return run;
  const card = treeCardGrant(run, node);
  if (!card) return advancePastCamp({ ...run, tree: [...run.tree, node.id] });

  const deck = [...run.deck];
  let technique = run.technique;
  if (deck.length >= DECK_LIMIT) {
    if (!Number.isInteger(replace) || deck[replace] == null) return run;
    deck[replace] = card;
    if (technique === replace && CARD_DEFS[card].role !== 'followup') technique = undefined;
  } else deck.push(card);
  return advancePastCamp({ ...run, tree: [...run.tree, node.id], deck, technique });
}

export function relicOptions(run) {
  if (!run.relicPending) return [];
  const random = createCursor(seedFrom(`relic:${run.seed}:${run.index}`));
  const pool = relicPool(run.relicGrade, run.relics, run);
  const picks = [];
  while (pool.length && picks.length < 3) picks.push(pool.splice(random.int(pool.length), 1)[0]);
  return picks.map((id) => RELICS[id]);
}

export function chooseRunRelic(run, index, id) {
  if (runTreeOffers(run).length) return run;
  if (!run.relicPending || run.index !== index || !relicOptions(run).some((relic) => relic.id === id)) return run;
  return advancePastCamp({ ...run, relics: [...run.relics, id], relicPending: false, relicGrade: undefined });
}

export function rewardOptions(run, stop) {
  if (!run.pending || !run.deck) return [];
  const { support, actions, upgrade, pivot } = PILOTS[run.fighter];
  const doctrine = doctrineFor(run.fighter, run.doctrine);
  const learned = treeBattleProfile(run);
  const preferred = doctrine?.technique;
  if (preferred && usesCardDraft(run)) {
    return draftRewards(run, preferred, doctrinesFor(run.fighter).find(({ id }) => id !== doctrine.id), stop.endOfAct ? 'boss' : ENEMIES[stop.enemy]?.tier);
  }
  const signatures = preferred ? [preferred, ...actions.filter((kind) => kind !== preferred)] : actions;
  if (stop.endOfAct) return [...signatures, learned?.support ?? support].map((kind) => ({ kind }));
  if (ENEMIES[stop.enemy]?.tier === 'elite') {
    return [{ kind: learned?.support ?? support, from: upgrade }, { kind: pivot[1], from: pivot[0] }]
      .filter(({ from }) => run.deck.includes(from));
  }
  if (!stop.enemy) return [...signatures, support].map((kind) => ({ kind }));
  // The encounter RNG and rewards each have their own seed, so choosing cards keeps the route intact.
  const random = createCursor(seedFrom(`reward:${run.seed}:${run.index}`));
  const rolled = actions[random.int(actions.length)];
  const missingSignature = preferred && !run.deck.some((entry) => deckEntryKind(entry) === preferred);
  return [missingSignature ? preferred : rolled, learned?.support ?? support, BASE_CARDS[random.int(BASE_CARDS.length)]].map((kind) => ({ kind }));
}

function collectRecipes(recipes, log = []) {
  const entries = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  for (const { plan } of log) {
    if (!plan.followup) continue;
    const id = [plan.followup, ...plan.covers, ...plan.mods].join('/');
    if (!entries.has(id)) entries.set(id, { id, action: plan.followup, covers: plan.covers, mods: plan.mods, name: '' });
  }
  const all = [...entries.values()];
  return [...all.filter((r) => r.name), ...all.filter((r) => !r.name).slice(-12)];
}

export function finishRunStop(run, index, schedule, battle) {
  if (run.finished || run.failed || run.pending || run.index !== index || runTreeOffers(run).length) return run;
  const final = index === schedule.length - 1;
  const stop = schedule[index];
  const grade = ENEMIES[stop.enemy]?.tier;
  const relicPending = !final && !!run.deck && !!RELIC_STOPS[grade] && relicPool(grade, run.relics, run).length > 0;
  // 체력 이월 (가안): a deck run keeps the fight's damage; only an act's end heals fully. The hero's run keeps +30.
  const carried = run.deck ? battle.player.hp + ((run.relics ?? []).includes('bandage') ? 8 : 0) : battle.player.hp + 30;
  return advancePastCamp({
    ...run,
    hp: stop.endOfAct ? TUNING.playerHp : Math.min(TUNING.playerHp, carried),
    relicPending,
    relicGrade: relicPending ? grade : undefined,
    fieldPrep: undefined,
    recipes: run.deck ? collectRecipes(run.recipes, battle.log) : run.recipes,
    finished: final,
    pending: !final && !!run.deck,
    index: !final && !run.deck ? index + 1 : index,
  });
}

const plusable = (entry) => !isPlusEntry(entry) && !CARD_DEFS[entry]?.basic;

/**
 * The 단련 slot roll (가안): a cover card also guards one of the nine body zones, drawn from the run's seed, this
 * checkpoint and the deck slot, so replaying the reward or reloading the page lands on the same zone. Other
 * cards have no roll (null).
 */
export function upgradeRoll(run, at) {
  const kind = run.deck?.[at];
  if (!kind || !plusable(kind) || CARD_DEFS[kind]?.role !== 'cover') return null;
  return createCursor(seedFrom(`${run.seed}:upgrade:${run.index}:${at}:${kind}`)).int(9);
}

/** The deck entry a 단련 makes of `at`: 'wide' → 'wide+7' for a rolled cover card, 'oathEdge' → 'oathEdge+'. */
export function upgradedEntry(run, at) {
  const roll = upgradeRoll(run, at);
  return `${run.deck[at]}+${roll ?? ''}`;
}

/**
 * After a fight the run takes one of: a card (from the offers), 단련 (upgrade one card), 덜어내기 (remove one card) or
 * 숨 고르기 (heal) — growth or safety, never both (가안). A graded relic can precede the deck reward.
 */
/**
 * 보상 리듬 (가안 2026-12-14, 작가 요청 "보상 선택이 너무 후하고 단조롭다"): 매 전투 뒤 카드·단련·덜어내기·휴식을 모두
 * 열던 메뉴를 전투 종류에 따라 나눈다. 보통 전투와 보스는 카드(또는 대여) 하나. 각 막의 야영은 엘리트에 들어가기 전이나
 * 승리한 뒤 보스에게 가는 길 중 한 곳에서만 쓴다. 두 길 모두 같은 엘리트 인덱스와 같은 단련 결과를 쓴다.
 */
export function rewardStopKind(run, stop) {
  const schedule = expeditionBattles(run.seed, run);
  const at = schedule.findIndex((entry) => entry.act === stop?.act && entry.index === stop?.index);
  return at >= 0 && schedule[at + 1]?.endOfAct ? 'camp' : 'card';
}

/** What winning a stop pays, said on the route map before the road is picked (Hades-style door preview). */
export function stopSpoils(schedule, at, enemy = schedule[at]?.enemy, { compact = false } = {}) {
  if (at >= schedule.length - 1) return '원정의 끝 — 첫 종 앞';
  const tier = ENEMIES[enemy]?.tier;
  const parts = [];
  if (RELIC_STOPS[tier] && at < schedule.length - 1) parts.push(tier === 'boss' ? '보스 유물' : '유물');
  const camp = compact ? '숨 고르기' : '숨 고르기 (휴식·단련·덜어내기 중 하나)';
  parts.push(schedule[at + 1]?.endOfAct ? camp : '카드 한 장');
  return parts.join(' + ');
}

/** Fights left before the next camp (숨 고르기), counting the current one; null once no camp is ahead. */
export function fightsUntilCamp(schedule, at, run) {
  for (let j = Math.max(0, at); j < schedule.length - 1; j += 1) if (schedule[j + 1]?.endOfAct && !(run && campUsed(run, j))) return j - at + 1;
  return null;
}

/**
 * 숨 고르기 추천 (가안): low health before the boss points at rest, a healthy body at training, a deck with nothing
 * left to train at thinning. Only a hint — every open option stays one tap away.
 */
export function campAdvice(run, paths = ['rest', 'upgrade', 'remove']) {
  const low = run.hp <= Math.round(TUNING.playerHp * 0.65);
  if (low && paths.includes('rest')) return { path: 'rest', reason: `체력 ${run.hp} — 보스전 전에 회복을 권합니다` };
  if (paths.includes('upgrade')) return { path: 'upgrade', reason: '체력에 여유가 있습니다 — 카드 한 장을 단련해 보스에 맞서세요' };
  if (paths.includes('remove')) return { path: 'remove', reason: '단련할 카드가 없습니다 — 약한 카드를 덜어내세요' };
  return { path: paths[0] ?? null, reason: '' };
}

function campPaths(run) {
  return [
    run.hp < TUNING.playerHp && 'rest',
    run.deck.some(plusable) && 'upgrade',
    run.deck.length > RUN_TUNING.minDeck && 'remove',
  ].filter(Boolean);
}

function campSlot(schedule, index) {
  return ENEMIES[schedule[index]?.enemy]?.tier === 'elite' && schedule[index + 1]?.endOfAct;
}

/** One optional stop per act. Spending it early leaves the elite and its loan intact. */
export function earlyCampPaths(run) {
  if (!run.deck || run.pending || run.finished || run.failed || run.relicPending || run.camps?.[run.index]
      || !Number.isInteger(run.index) || runTreeOffers(run).length) return [];
  return campSlot(expeditionBattles(run.seed, run), run.index) ? campPaths(run) : [];
}

function campHistory(run, when, action) {
  return { ...run.camps, [run.index]: { when, action } };
}

// Both sides of the elite apply the same card and HP rules. Boss rewards can
// also remove a card, without spending this or the next act's camp.
function campChange(run, choice, paths, when) {
  const [action, ...extra] = Object.keys(choice ?? {});
  if (extra.length || !paths.includes(action)) return null;
  const change = when ? { camps: campHistory(run, when, action) } : {};
  if (action === 'rest' && choice.rest === true) {
    return { ...change, hp: Math.min(TUNING.playerHp, run.hp + RUN_TUNING.restHeal) };
  }
  const at = choice[action];
  if (!Number.isInteger(at) || run.deck[at] == null) return null;
  const deck = [...run.deck];
  if (action === 'upgrade' && plusable(deck[at])) {
    deck[at] = upgradedEntry(run, at);
    return { ...change, deck };
  }
  if (action !== 'remove') return null;
  deck.splice(at, 1);
  let technique = run.technique;
  if (technique === at) technique = undefined;
  else if (Number.isInteger(technique) && at < technique) technique -= 1;
  return { ...change, deck, technique };
}

export function chooseEarlyCamp(run, index, choice) {
  if (run.index !== index) return run;
  const change = campChange(run, choice, earlyCampPaths(run), 'early');
  return change ? { ...run, ...change } : run;
}

const nightCamp = schedule => schedule.findIndex((_, i) => campSlot(schedule, i));
export const NIGHT_CAMPS = ['rest', 'upgrade', 'remove'];

/**
 * 2장 모닥불의 밤. 아직 안 다쳤으니 쉬면 1막의 야영을 아껴 두고, 단련과 덜어내기는 그 야영을 미리 쓴다.
 * run.night는 이 원정이 모닥불에서 시작했다는 표시이자, 아직 가지 않은 엘리트의 야영을 미리 쓴 근거다.
 */
export function campAtNight(run, choice) {
  if (run.night || run.index !== 0 || run.pending || !run.deck) return run;
  if (choice?.rest) return { ...run, night: 'rest' };
  const at = nightCamp(expeditionBattles(run.seed, run));
  if (at < 0) return run;
  const change = campChange(run, choice, campPaths(run), null);
  const [action] = Object.keys(choice ?? {});
  return change ? { ...run, ...change, night: action, camps: { ...run.camps, [at]: { when: 'early', action } } } : run;
}

/** 가까운 야영을 이미 썼는가. 지도와 보상 안내가 없는 야영을 약속하지 않게 한다. */
export const campUsed = (run, at) => run.camps?.[at]?.when === 'early';

// An elite can still grant growth and a relic after an early camp. When the
// last decision settles, including on reload, go straight to the boss.
function advancePastCamp(run) {
  if (!run.pending || run.camps?.[run.index]?.when !== 'early' || runTreeOffers(run).length) return run;
  if (run.relicPending && relicOptions(run).length) return run;
  return { ...run, index: run.index + 1, pending: false, relicPending: false, relicGrade: undefined };
}

export function rewardPaths(run, stop) {
  if (!run.pending || !run.deck || run.relicPending || runTreeOffers(run).length || run.camps?.[run.index]?.when === 'early') return [];
  if (rewardStopKind(run, stop) === 'camp') return campPaths(run);
  return [
    rewardOptions(run, stop).length && 'card',
    nextFieldPreparation(run) && 'field',
    // 덜어내기 after a boss (가안 2026-12-16): a deck of up to 20 needs a second way to thin it besides the act's one
    // camp (the elite stop, which always comes right before the boss). The act's card reward or one removal.
    usesDeckDepth(run) && stop?.endOfAct && run.deck.length > RUN_TUNING.minDeck && 'remove',
  ].filter(Boolean);
}

/**
 * 경로 지도 (가안 2026-12-14): after a won fight, before the reward, the player picks the road to the next stop when
 * more than one is open. Picked roads are kept in run.route; a run without one falls back to the seeded schedule.
 */
export function routeOptions(run) {
  if (!run.pending || !run.deck || run.finished || run.failed || run.route?.[run.index + 1] != null) return [];
  const options = routeSlot(expeditionBattles(run.seed, run), run.index + 1);
  return options.length > 1 ? options : [];
}

export function chooseRunRoute(run, index, enemy) {
  if (run.index !== index || !routeOptions(run).includes(enemy)) return run;
  return { ...run, route: { ...run.route, [index + 1]: enemy } };
}

/** Keeps only the picks that are still open roads on the way to (and including) the next stop. */
function validRoute(run, fighter) {
  if (run.route == null || typeof run.route !== 'object' || Array.isArray(run.route)) return undefined;
  const route = {};
  const keys = Object.keys(run.route).map(Number).filter((i) => Number.isInteger(i) && i >= 1 && i <= run.index + 1).sort((a, b) => a - b);
  for (const i of keys) {
    const stops = expeditionBattles(run.seed, { fighter, doctrine: run.doctrine, route, regions: validRegions(run.regions) });
    if (typeof run.route[i] === 'string' && routeSlot(stops, i).includes(run.route[i])) route[i] = run.route[i];
  }
  return Object.keys(route).length ? route : undefined;
}

export function nextFieldPreparation(run) {
  if (!usesFieldPreparation(run) || !run.pending || run.failed || run.finished) return null;
  return fieldBriefing(expeditionBattles(run.seed, run)[run.index + 1]);
}

// The first field camp teaches the player's own synergy. Adding a card is
// still an option, but trading one for this offer also gives a small heal.
export function fieldTradeHeal(run, offer) {
  if (!run.pending || run.index !== 1 || offer?.lane !== 'build' || offer.from) return 0;
  return Math.max(0, Math.min(TUNING.playerHp - run.hp, RUN_TUNING.tradeHeal));
}

/** 맞바꿀 수 있는 남는 기본 카드. 마지막 한 장과 정밀 받기 두 장은 남긴다. */
export const spareCard = run => BASE_CARDS.find(kind =>
  run.deck.filter(entry => entry === kind).length > (kind === 'precise' ? 2 : 1));

// An optional sidegrade for the common tactic. Never reroll the three picks or
// spend a trained card, the last copy of a shape, or either core precise guard.
export function tacticTrade(run, offers) {
  if (!(run.draft >= 5) || !['hero', 'liv'].includes(run.fighter)) return null;
  const slot = offers.find(o => o.lane === 'tactic' && !o.entry && cardRarity(CARD_DEFS[o.kind]) === 'common');
  if (!slot) return null;
  const spare = spareCard(run);
  if (!spare) return null;
  const taken = new Set([...run.deck.map(deckEntryKind), ...offers.map(o => o.kind)]);
  const pool = depthCardsFor(run.fighter).filter(kind =>
    !taken.has(kind) && (CARD_DEFS[kind].since ?? 4) <= run.draft && cardRarity(CARD_DEFS[kind]) === 'common');
  // Pair an attack with setup or vice versa. The same save always previews the same exchange.
  const kind = pool.find(k => !!CARD_DEFS[k].strike !== !!CARD_DEFS[slot.kind].strike) ?? pool[0];
  return kind ? { kind, lane: 'tactic', tradeFor: slot.kind, replace: run.deck.lastIndexOf(spare) } : null;
}

// Autoplay uses the same open choices and recommendation as the checkpoint.
// rewardOptions also generates offers for older saves, including elite stops.
// Check identity, not the equipped index. A trained second copy still unlocks mastery.
export function signatureLoss(run, deck) {
  if (!deck || !['hero','liv'].includes(run.fighter)) return null;
  const tech = treeBattleProfile(run);
  const kind = tech?.signature ?? doctrineFor(run.fighter, run.doctrine)?.technique;
  const has = cards => cards.some(entry => deckEntryKind(entry) === kind);
  if (!kind || !has(run.deck) || has(deck)) return null;
  const name = CARD_DEFS[kind].name;
  const mastery = tech?.capstone?.name;
  return { kind, name, mastery, warning: mastery
    ? `‘${name}’ 카드가 빠지면 완성기 ‘${mastery}’ 사용 불가`
    : `대표 전용기 ‘${name}’ 카드가 덱에 남지 않습니다.` };
}

export function chooseAutoReward(run, index, stop) {
  const paths = rewardPaths(run, stop);
  if (paths.includes('card')) {
    const offer = rewardOptions(run, stop)[0];
    const replace = offer.from || run.deck.length < 11 ? undefined : Math.max(0, run.deck.indexOf('heavy'));
    const next = chooseRunReward(run, index, stop, { kind: offer.kind, replace });
    if (next !== run && signatureLoss(run, next.deck)) {
      if (run.deck.length < DECK_LIMIT) return chooseRunReward(run, index, stop, { kind: offer.kind });
      return chooseRunReward(run, index, stop);
    }
    // A draft can reject a trade for an identical card. Skip instead of stalling autoplay.
    if (next !== run) return next;
  } else if (paths.includes('field')) {
    return chooseRunReward(run, index, stop, { field: true });
  } else {
    const { path } = campAdvice(run, paths);
    if (path === 'rest') return chooseRunReward(run, index, stop, { rest: true });
    if (path === 'upgrade') return chooseRunReward(run, index, stop, { upgrade: run.deck.findIndex(plusable) });
    if (path === 'remove') {
      const equipped = equippedTechnique(run)?.index;
      return chooseRunReward(run, index, stop, { remove: run.deck.findIndex((_, i) => i !== equipped) });
    }
  }
  return chooseRunReward(run, index, stop);
}

/** One settlement advances the checkpoint. Replayed callbacks from an earlier stop are ignored. */
export function chooseRunReward(run, index, stop, choice = null) {
  if (!run.pending || run.relicPending || run.index !== index || runTreeOffers(run).length
      || run.finished || run.failed || run.camps?.[index]?.when === 'early') return run;
  const next = (change) => ({ ...run, ...change, pending: false, index: run.index + 1 });
  if (choice?.field) {
    if (!rewardPaths(run, stop).includes('field')) return run;
    return next({ fieldPrep: true });
  }
  const camp = rewardStopKind(run, stop) === 'camp';
  if (choice?.upgrade != null || choice?.remove != null || choice?.rest) {
    const change = campChange(run, choice, rewardPaths(run, stop), camp ? 'late' : null);
    return change ? next(change) : run;
  }
  if (choice == null && camp) return next({ camps: campHistory(run, 'late', 'skip') });
  const deck = [...run.deck];
  let heal = 0;
  if (choice) {
    // Previous draft versions could save an eligible elite card or swap.
    if (usesFieldPreparation(run) && camp) return run;
    const offers = rewardOptions(run, stop);
    const offer = choice.tradeFor ? tacticTrade(run, offers) : offers.find(option => option.kind === choice.kind);
    if (!offer) return run;
    if (choice.tradeFor && (offer.tradeFor !== choice.tradeFor || offer.kind !== choice.kind || offer.replace !== choice.replace)) return run;
    const entry = offer.entry ?? offer.kind;
    if (offer.from) {
      deck[deck.indexOf(offer.from)] = entry;
    } else if (choice.replace != null) {
      if (!Number.isInteger(choice.replace) || choice.replace < 0 || choice.replace >= deck.length) return run;
      if (usesCardDraft(run) && deck[choice.replace] === entry) return run;
      heal = fieldTradeHeal(run, offer);
      deck[choice.replace] = entry;
    } else {
      if (deck.length >= DECK_LIMIT) return run;
      deck.push(entry);
    }
  }
  const explicit = run.technique;
  const lost = Number.isInteger(explicit) && !runTechniques({ ...run, deck }).some(({ index }) => index === explicit);
  return next({ deck, hp: run.hp + heal, ...(lost ? { technique: undefined } : {}) });
}

export function nameRunRecipe(run, id, label) {
  const name = label.trim().slice(0, 24);
  return { ...run, recipes: run.recipes.map((recipe) => recipe.id === id ? { ...recipe, name } : recipe) };
}

// Existing untagged runs stay in the hand-played deck slot. The fighter
// identity never changes, so story memories and unlocks remain shared.
function deckSlot(fighter, ego) {
  const id = ego ? fighter + ':ego' : fighter;
  return { fighter, key: storagePrefix + 'melee:deck-run:v1:' + id, recipes: storagePrefix + 'melee:deck-recipes:v1:' + id,
    recovery: storagePrefix + 'melee:deck-recovery:v1:' + id };
}
const permitted = (fighter, entry) => {
  const kind = deckEntryKind(entry);
  return (BASE_CARDS.includes(kind) || Object.hasOwn(DRAFT_CARDS, kind) || (Object.hasOwn(DEPTH_CARDS, kind) && !DEPTH_CARDS[kind].owner) || CONCEPT_CARDS[kind] && doctrineFor(fighter, CONCEPT_CARDS[kind].concept) || CARD_DEFS[kind]?.owner === fighter) && !!deckEntryDef(entry);
};
const validRecipe = (r, fighter) => r && typeof r.id === 'string' && typeof r.name === 'string'
  && CARD_DEFS[r.action]?.role === 'followup' && permitted(fighter, r.action)
  && Array.isArray(r.covers) && r.covers.every((item) => {
    if (typeof item !== 'string') return false;
    const [kind, zone] = item.split('@');
    return CARD_DEFS[kind]?.role === 'cover' && permitted(fighter, kind) && /^[0-8]$/.test(zone);
  })
  && Array.isArray(r.mods) && r.mods.every((kind) => CARD_DEFS[kind]?.role === 'mod' && permitted(fighter, kind));

// When permanent storage is full, keep this tab's latest checkpoint through reloads.
// A different checkpoint subsequently written in another tab takes precedence.
const pendingSaves = new Map();

function forgetRecovery(slot) {
  pendingSaves.delete(slot.key);
  try { sessionStorage.removeItem(slot.recovery); } catch { /* storage disabled */ }
}

function queuedSave(slot) {
  let pending = pendingSaves.get(slot.key);
  if (!pending) {
    try { pending = JSON.parse(sessionStorage.getItem(slot.recovery)); } catch { /* storage disabled */ }
  }
  return pending?.run?.fighter === slot.fighter ? pending : null;
}

// One cursor per mounted expedition. Comparing the whole stored snapshot also
// protects an intentional restart, a deleted save and same-index deck edits.
export function openDeckCheckpoint(fighter, { ego = false } = {}) {
  const slot = deckSlot(fighter, ego);
  const cursor = { fighter, ego };
  try { cursor.previous = localStorage.getItem(slot.key); } catch { /* unreadable */ }
  return cursor;
}

function checkpointChanged(slot, pending) {
  if (!pending) return false;
  try {
    const stored = localStorage.getItem(slot.key);
    return pending.previous === undefined ? stored !== null : stored !== pending.previous;
  } catch { return false; }
}

function recoverSave(slot, opening = false) {
  const pending = queuedSave(slot);
  if (checkpointChanged(slot, pending)) {
    if (opening) forgetRecovery(slot);
    return null;
  }
  return pending?.run ?? null;
}

export function readNamedRecipes(fighter, { ego = false } = {}) {
  const slot = deckSlot(fighter, ego);
  if (!hasDeckPilot(fighter)) return [];
  try {
    const recipes = recoverSave(slot)?.recipes ?? JSON.parse(localStorage.getItem(slot.recipes));
    return Array.isArray(recipes) ? recipes.filter((r) => validRecipe(r, fighter) && r.name) : [];
  } catch {
    return [];
  }
}

// Only early visits can already exist at the current elite. Never infer spent
// choices for older saves, or accept future visits that could hide a camp.
function validCamps(run, schedule) {
  if (!run.camps || typeof run.camps !== 'object' || Array.isArray(run.camps)) return undefined;
  const camps = {};
  const night = nightCamp(schedule);
  if (night > run.index && ['upgrade', 'remove'].includes(run.night)
    && run.camps[night]?.when === 'early' && run.camps[night].action === run.night) camps[night] = { when: 'early', action: run.night };
  for (let i = 0; i <= run.index; i += 1) {
    if (!campSlot(schedule, i)) continue;
    const { when, action } = run.camps[i] ?? {};
    if (when !== 'early' && !(when === 'late' && i < run.index)) continue;
    if (['rest', 'upgrade', 'remove'].includes(action) || (when === 'late' && action === 'skip')) {
      camps[i] = { when, action };
    }
  }
  return Object.keys(camps).length ? camps : undefined;
}

export function readDeckRun(fighter, { opening = false, ego = false } = {}) {
  const slot = deckSlot(fighter, ego);
  if (!hasDeckPilot(fighter)) return null;
  try {
    const run = recoverSave(slot, opening) ?? JSON.parse(localStorage.getItem(slot.key));
    if (run?.finished || run?.failed) return null;
    const legacy = run?.version === LEGACY_VERSION;
    const limit = legacy ? DECK_LIMIT : DECK_LIMIT + TUNING.starterPrecise;
    const minimum = legacy ? RUN_TUNING.minDeck - TUNING.starterPrecise : RUN_TUNING.minDeck;
    if ((!legacy && run?.version !== VERSION) || run.fighter !== fighter || !Number.isInteger(run.seed) || run.seed < 0 || run.seed > 0xffffffff
      || !Number.isInteger(run.hp) || run.hp < 1 || run.hp > TUNING.playerHp
      || !Array.isArray(run.deck) || run.deck.length < minimum || run.deck.length > limit
      || !run.deck.every((kind) => typeof kind === 'string' && permitted(fighter, kind))
      || (run.relics != null && (!Array.isArray(run.relics) || !run.relics.every((id) => RELIC_IDS.includes(id))))
      || (run.relicPending != null && typeof run.relicPending !== 'boolean') || (run.relicPending && !run.pending)
      || !Array.isArray(run.recipes) || !run.recipes.every((r) => validRecipe(r, fighter))
      || (run.regions != null && !validRegions(run.regions))) return null;
    // Roads saved with the run (원정 길 순환); a save from before has none and keeps the original three acts.
    const regions = validRegions(run.regions);
    const route = validRoute(run, fighter);
    const schedule = expeditionBattles(run.seed, { fighter, doctrine: run.doctrine, route, regions });
    const last = schedule.length - 1;
    if (!Number.isInteger(run.index) || run.index < 0 || run.index > last
      || typeof run.pending !== 'boolean' || typeof run.finished !== 'boolean'
      || (run.pending && run.index === last) || (run.finished && run.index !== last)) return null;
    if (run.relicGrade != null && (!run.relicPending || !Object.hasOwn(RELIC_GRADES, run.relicGrade)
      || ENEMIES[schedule[run.index].enemy]?.tier !== run.relicGrade)) return null;
    const deck = legacy ? [...run.deck, ...Array(TUNING.starterPrecise).fill('precise')] : run.deck;
    const relics = run.relics ?? [];
    const doctrine = doctrineFor(fighter, run.doctrine)?.id;
    const relicPending = !!run.relicPending && relicPool(run.relicGrade, relics, run).length > 0;
    const tree = restoreTree({ ...run, doctrine }, run.tree);
    const draft = !legacy && doctrine && usesCardDraft(run) ? run.draft : undefined;
    const fieldPrep = usesFieldPreparation({ draft }) && run.fieldPrep === true && run.index > 0
      && !run.pending && !run.finished && !run.failed && fieldBriefing(schedule[run.index]) ? true : undefined;
    const camps = validCamps(run, schedule);
    if (run.gatePromise != null) run.gatePromise = restorePromise(run);
    return advancePastCamp({ ...run, night: NIGHT_CAMPS.includes(run.night) ? run.night : undefined, version: VERSION, deck, doctrine, draft, tree, relics, route, regions, camps,
      fieldPrep, relicPending, relicGrade: relicPending ? run.relicGrade : undefined, trust: ego ? validTrust(run.trust) : undefined,
      wish: ego && typeof run.wish === 'string' && deck.some(entry => deckEntryKind(entry) === run.wish) ? run.wish : undefined });
  } catch {
    return null;
  }
}

export function saveDeckRun(run, cursor) {
  if (!run.deck) return 'saved';
  const { fighter } = run;
  const slot = deckSlot(fighter, cursor?.ego);
  if (cursor && cursor.fighter !== fighter) return 'conflict';
  const queued = queuedSave(slot);
  let previous = cursor ? cursor.previous : queued?.previous;
  try {
    const stored = localStorage.getItem(slot.key);
    if ((cursor && (cursor.previous ?? null) !== stored)
      || (queued && (queued.previous ?? null) !== stored)) return 'conflict';
    previous = stored;
    const serialized = run.finished || run.failed ? null : JSON.stringify(run);
    if (serialized === null) localStorage.removeItem(slot.key);
    else localStorage.setItem(slot.key, serialized);
    // If only the recipe write fails, the run already belongs to this tab.
    previous = serialized;
    if (cursor) cursor.previous = serialized;
    localStorage.setItem(slot.recipes, JSON.stringify(run.recipes.filter((r) => r.name)));
  } catch {
    const pending = { run, previous };
    pendingSaves.set(slot.key, pending);
    try {
      sessionStorage.setItem(slot.recovery, JSON.stringify(pending));
      return 'temporary';
    } catch {
      return 'memory';
    }
  }
  forgetRecovery(slot);
  return 'saved';
}

// ---- 메타 해금 (가안) ----------------------------------------------------------------------------------
const metaKey = (fighter) => `${storagePrefix}melee:deck-meta:v1:${fighter}`;

const pendingMeta = new Map();
const metaRecoveryKey = (fighter) => `${storagePrefix}melee:deck-meta-recovery:v1:${fighter}`;

function parseMeta(fighter, raw) {
  const empty = { fighter, acts: 0, clears: 0 };
  if (!hasDeckPilot(fighter)) return empty;
  try {
    const meta = JSON.parse(raw);
    return Number.isInteger(meta?.acts) && Number.isInteger(meta?.clears) && meta.acts >= 0 && meta.acts <= 3 && meta.clears >= 0
      ? { fighter, acts: meta.acts, clears: meta.clears } : empty;
  } catch {
    return empty;
  }
}

function queuedMeta(fighter) {
  if (pendingMeta.has(fighter)) return pendingMeta.get(fighter);
  try {
    const raw = sessionStorage.getItem(metaRecoveryKey(fighter));
    return raw && parseMeta(fighter, raw);
  } catch { return null; }
}

function mergeMeta(meta, other) {
  return other ? { fighter: meta.fighter, acts: Math.max(meta.acts, other.acts), clears: Math.max(meta.clears, other.clears) } : meta;
}

/** Only verified local records grant unlocks. Use pending progress for the next boss award. */
export function readDeckMeta(fighter, { includePending = false } = {}) {
  let raw;
  try { raw = localStorage.getItem(metaKey(fighter)); } catch { /* inaccessible */ }
  const stored = parseMeta(fighter, raw);
  return includePending ? mergeMeta(stored, queuedMeta(fighter)) : stored;
}

export const unlockedFor = (meta) => UNLOCKS.filter((unlock) => meta.acts > unlock.act).map((unlock) => unlock.id);

/** Record an act boss beaten in this run; returns the meta and the unlocks it opened just now. */
export function recordActCleared(meta, act, final) {
  const next = { ...meta, acts: Math.max(meta.acts, act + 1), clears: meta.clears + (final ? 1 : 0) };
  const before = unlockedFor(meta);
  return { meta: next, opened: UNLOCKS.filter((unlock) => unlockedFor(next).includes(unlock.id) && !before.includes(unlock.id)) };
}

export function saveDeckMeta(meta) {
  const { fighter } = meta;
  // Retry absolute totals rather than re-awarding a clear. A later tab's
  // unlocks must also survive recovery of an older session.
  let next = mergeMeta(meta, queuedMeta(fighter));
  try {
    next = mergeMeta(next, parseMeta(fighter, localStorage.getItem(metaKey(fighter))));
    const encoded = JSON.stringify({ acts: next.acts, clears: next.clears });
    localStorage.setItem(metaKey(fighter), encoded);
    if (localStorage.getItem(metaKey(fighter)) !== encoded) throw new Error('Unlock not persisted');
  } catch {
    pendingMeta.set(fighter, next);
    try {
      sessionStorage.setItem(metaRecoveryKey(fighter), JSON.stringify(next));
      return 'temporary';
    } catch { return 'memory'; }
  }
  pendingMeta.delete(fighter);
  try { sessionStorage.removeItem(metaRecoveryKey(fighter)); } catch { /* storage disabled */ }
  return 'saved';
}

export function retryDeckMeta(fighter) {
  const pending = queuedMeta(fighter);
  return pending ? saveDeckMeta(pending) : 'saved';
}
