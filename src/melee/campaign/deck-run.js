import { CARD_DEFS, RUN_TUNING, TUNING, deckEntryDef, deckEntryKind } from '../engine/content.js';
import { fighterFor } from '../engine/fighters.js';
import { createCursor, seedFrom } from '../engine/rng.js';
import { expeditionBattles } from './expedition.js';
import { ENEMIES } from './route.js';
import { doctrineFor } from './deck-doctrines.js';

const VERSION = 2;
const LEGACY_VERSION = 1;
export const DECK_LIMIT = 14;
const BASE_CARDS = ['wide', 'cut', 'assist', 'stance', 'heavy', 'precise'];
const PILOTS = {
  hero: { support: 'oathEdge', actions: ['scarfBreak', 'ironPoint'], upgrade: 'assist', pivot: ['wide', 'stance'] },
  karna: { support: 'emberSet', actions: ['emberHew', 'haftBrace'], upgrade: 'cut', pivot: ['wide', 'heavy'] },
  sera: { support: 'shieldLine', actions: ['shieldRush', 'shieldHold'], upgrade: 'wide', pivot: ['assist', 'wide'] },
  ines: { support: 'threadGuard', actions: ['crossRiposte', 'shadowStep'], upgrade: 'assist', pivot: ['wide', 'cut'] },
  liv: { support: 'shaftGuard', actions: ['hookReap', 'hookBind'], upgrade: 'cut', pivot: ['wide', 'cut'] },
};

export const hasDeckPilot = (fighter) => Object.hasOwn(PILOTS, fighter);

// 유물 (가안): passive effects for the rest of the run, picked one of three after an elite or an act boss.
export const RELICS = Object.freeze({
  knot: { id: 'knot', name: '엮은 매듭', text: 'CONNECT 하나마다 패링 +5%p 더' },
  bandage: { id: 'bandage', name: '붕대 주머니', text: '전투에서 이길 때마다 체력 +8' },
  flask: { id: 'flask', name: '각성 물약', text: '매 전투 첫 턴 기력 +1' },
  padding: { id: 'padding', name: '가죽 덧댐', text: '맞은 공격 피해 -1' },
  whetstone: { id: 'whetstone', name: '숫돌', text: '패링 반격 +3' },
  'second-wind': { id: 'second-wind', name: '두 번째 숨', text: '지침 피해 절반' },
});
const RELIC_IDS = Object.keys(RELICS);

// 메타 해금 (가안): what a fighter's earlier expeditions open for the next one.
export const UNLOCKS = Object.freeze([
  { id: 'startRelic', act: 0, name: '시작 유물', text: '원정을 유물 하나(무작위)와 함께 시작' },
  { id: 'startUpgrade', act: 1, name: '단련된 시작 덱', text: '선택한 시작 덱에서 기본 방어 카드 한 장을 단련한 채 시작' },
]);

export function createRun(fighter, seed, meta = null, doctrineId = null) {
  const doctrine = doctrineFor(fighter, doctrineId);
  const previousPilot = fighter === 'sera' || fighter === 'ines';
  const run = { version: VERSION, fighter, seed: seedFrom(seed), index: 0, hp: TUNING.playerHp, pending: false, finished: false,
    deck: doctrine || previousPilot ? [...(doctrine?.deck ?? fighterFor(fighter).startDeck)] : null, recipes: [], relics: [], relicPending: false,
    ...(doctrine ? { doctrine: doctrine.id } : {}) };
  if (!run.deck || !meta) return run;
  const unlocked = unlockedFor(meta);
  if (unlocked.includes('startUpgrade')) {
    const at = run.deck.indexOf(PILOTS[fighter].upgrade);
    if (at >= 0) run.deck[at] = `${run.deck[at]}+`;
  }
  if (unlocked.includes('startRelic')) run.relics = [RELIC_IDS[createCursor(seedFrom(`relic:${run.seed}:start`)).int(RELIC_IDS.length)]];
  return run;
}

/**
 * 원정 실패 (가안): with damage carried between fights a fallen hero cannot retry the same fight at the same HP; the
 * expedition ends there (its save is removed; acts already cleared stay unlocked) and a new one starts from the top.
 */
export function failRun(run, index) {
  if (run.finished || run.failed || run.index !== index) return run;
  return { ...run, failed: true, pending: false, relicPending: false };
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
  return techniques.find(({ index }) => index === run.technique) ?? techniques[0] ?? null;
}

export function equipRunTechnique(run, index) {
  if (run.pending || run.finished || run.failed || !run.deck) return run;
  if (index !== null && !runTechniques(run).some((technique) => technique.index === index)) return run;
  return { ...run, technique: index };
}

/** Snapshot combat modifiers and the equipped deck index for this fight and its retries. */
export function runBattleMods(run, stop) {
  const technique = equippedTechnique(run);
  return { pressure: stop.act, relics: run.relics ?? [], ...(technique ? { techniqueIndex: technique.index } : {}),
    ...(stop.openingCards ? { openingCards: stop.openingCards } : {}) };
}

export function relicOptions(run) {
  if (!run.relicPending) return [];
  const random = createCursor(seedFrom(`relic:${run.seed}:${run.index}`));
  const pool = RELIC_IDS.filter((id) => !run.relics.includes(id));
  const picks = [];
  while (pool.length && picks.length < 3) picks.push(pool.splice(random.int(pool.length), 1)[0]);
  return picks.map((id) => RELICS[id]);
}

export function chooseRunRelic(run, index, id) {
  if (!run.relicPending || run.index !== index || !relicOptions(run).some((relic) => relic.id === id)) return run;
  return { ...run, relics: [...run.relics, id], relicPending: false };
}

export function rewardOptions(run, stop) {
  if (!run.pending || !run.deck) return [];
  const { support, actions, upgrade, pivot } = PILOTS[run.fighter];
  const doctrine = doctrineFor(run.fighter, run.doctrine);
  const preferred = doctrine?.technique;
  const signatures = preferred ? [preferred, ...actions.filter((kind) => kind !== preferred)] : actions;
  if (stop.endOfAct) return [...signatures, support].map((kind) => ({ kind }));
  if (ENEMIES[stop.enemy]?.tier === 'elite') {
    return [{ kind: support, from: upgrade }, { kind: pivot[1], from: pivot[0] }]
      .filter(({ from }) => run.deck.includes(from));
  }
  if (!stop.enemy) return [...signatures, support].map((kind) => ({ kind }));
  // The encounter RNG and rewards each have their own seed, so choosing cards keeps the route intact.
  const random = createCursor(seedFrom(`reward:${run.seed}:${run.index}`));
  const rolled = actions[random.int(actions.length)];
  const missingSignature = preferred && !run.deck.some((entry) => deckEntryKind(entry) === preferred);
  return [missingSignature ? preferred : rolled, support, BASE_CARDS[random.int(BASE_CARDS.length)]].map((kind) => ({ kind }));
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
  if (run.finished || run.pending || run.index !== index) return run;
  const final = index === schedule.length - 1;
  const stop = schedule[index];
  // 체력 이월 (가안): a deck run keeps the fight's damage; only an act's end heals fully. The hero's run keeps +30.
  const carried = run.deck ? battle.player.hp + ((run.relics ?? []).includes('bandage') ? 8 : 0) : battle.player.hp + 30;
  return {
    ...run,
    hp: stop.endOfAct ? TUNING.playerHp : Math.min(TUNING.playerHp, carried),
    relicPending: !final && !!run.deck && (stop.endOfAct || ENEMIES[stop.enemy]?.tier === 'elite')
      && RELIC_IDS.some((id) => !(run.relics ?? []).includes(id)), // nothing left to offer: no relic step
    recipes: run.deck ? collectRecipes(run.recipes, battle.log) : run.recipes,
    finished: final,
    pending: !final && !!run.deck,
    index: !final && !run.deck ? index + 1 : index,
  };
}

const plusable = (entry) => !entry.endsWith('+') && !CARD_DEFS[entry]?.basic;

/**
 * After a fight the run takes one of: a card (from the offers), 단련 (upgrade one card), 덜어내기 (remove one card) or
 * 숨 고르기 (heal) — growth or safety, never both (가안). Elites and act bosses first give a relic (chooseRunRelic).
 */
export function rewardPaths(run, stop) {
  if (!run.pending || !run.deck || run.relicPending) return [];
  return [
    rewardOptions(run, stop).length && 'card',
    run.deck.some(plusable) && 'upgrade',
    run.deck.length > RUN_TUNING.minDeck && 'remove',
    run.hp < TUNING.playerHp && 'rest',
  ].filter(Boolean);
}

/** One settlement advances the checkpoint. Replayed callbacks from an earlier stop are ignored. */
export function chooseRunReward(run, index, stop, choice = null) {
  if (!run.pending || run.relicPending || run.index !== index) return run;
  const deck = [...run.deck];
  const next = (change) => ({ ...run, ...change, pending: false, index: run.index + 1 });
  if (choice?.upgrade != null) {
    if (!rewardPaths(run, stop).includes('upgrade') || !plusable(deck[choice.upgrade] ?? '+')) return run;
    deck[choice.upgrade] = `${deck[choice.upgrade]}+`;
    return next({ deck });
  }
  if (choice?.remove != null) {
    if (!rewardPaths(run, stop).includes('remove') || !Number.isInteger(choice.remove) || deck[choice.remove] == null) return run;
    deck.splice(choice.remove, 1);
    let technique = run.technique;
    if (technique === choice.remove) technique = undefined;
    else if (Number.isInteger(technique) && choice.remove < technique) technique -= 1;
    return next({ deck, technique });
  }
  if (choice?.rest) {
    if (!rewardPaths(run, stop).includes('rest')) return run;
    return next({ hp: Math.min(TUNING.playerHp, run.hp + RUN_TUNING.restHeal) });
  }
  if (choice) {
    const offer = rewardOptions(run, stop).find((option) => option.kind === choice.kind);
    if (!offer) return run;
    if (offer.from) {
      deck[deck.indexOf(offer.from)] = offer.kind;
    } else if (choice.replace != null) {
      if (!Number.isInteger(choice.replace) || choice.replace < 0 || choice.replace >= deck.length) return run;
      deck[choice.replace] = offer.kind;
    } else {
      if (deck.length >= DECK_LIMIT) return run;
      deck.push(offer.kind);
    }
  }
  const explicit = run.technique;
  const lost = Number.isInteger(explicit) && !runTechniques({ ...run, deck }).some(({ index }) => index === explicit);
  return { ...run, deck, ...(lost ? { technique: undefined } : {}), pending: false, index: run.index + 1 };
}

export function nameRunRecipe(run, id, label) {
  const name = label.trim().slice(0, 24);
  return { ...run, recipes: run.recipes.map((recipe) => recipe.id === id ? { ...recipe, name } : recipe) };
}

const key = (fighter) => `melee:deck-run:v1:${fighter}`;
const permitted = (fighter, entry) => {
  const kind = deckEntryKind(entry);
  return (BASE_CARDS.includes(kind) || CARD_DEFS[kind]?.owner === fighter) && !!deckEntryDef(entry);
};
const validRecipe = (r, fighter) => r && typeof r.id === 'string' && typeof r.name === 'string'
  && CARD_DEFS[r.action]?.role === 'followup' && permitted(fighter, r.action)
  && Array.isArray(r.covers) && r.covers.every((item) => {
    if (typeof item !== 'string') return false;
    const [kind, zone] = item.split('@');
    return CARD_DEFS[kind]?.role === 'cover' && permitted(fighter, kind) && /^[0-8]$/.test(zone);
  })
  && Array.isArray(r.mods) && r.mods.every((kind) => CARD_DEFS[kind]?.role === 'mod' && permitted(fighter, kind));

const recipeKey = (fighter) => `melee:deck-recipes:v1:${fighter}`;

export function readNamedRecipes(fighter) {
  if (!hasDeckPilot(fighter)) return [];
  try {
    const recipes = JSON.parse(localStorage.getItem(recipeKey(fighter)));
    return Array.isArray(recipes) ? recipes.filter((r) => validRecipe(r, fighter) && r.name) : [];
  } catch {
    return [];
  }
}

export function readDeckRun(fighter) {
  if (!hasDeckPilot(fighter)) return null;
  try {
    const run = JSON.parse(localStorage.getItem(key(fighter)));
    const legacy = run?.version === LEGACY_VERSION;
    const limit = legacy ? DECK_LIMIT : DECK_LIMIT + TUNING.starterPrecise;
    const minimum = legacy ? RUN_TUNING.minDeck - TUNING.starterPrecise : RUN_TUNING.minDeck;
    if ((!legacy && run?.version !== VERSION) || run.fighter !== fighter || !Number.isInteger(run.seed) || run.seed < 0 || run.seed > 0xffffffff
      || !Number.isInteger(run.hp) || run.hp < 1 || run.hp > TUNING.playerHp
      || !Array.isArray(run.deck) || run.deck.length < minimum || run.deck.length > limit
      || !run.deck.every((kind) => typeof kind === 'string' && permitted(fighter, kind))
      || (run.relics != null && (!Array.isArray(run.relics) || !run.relics.every((id) => RELIC_IDS.includes(id))))
      || (run.relicPending != null && typeof run.relicPending !== 'boolean') || (run.relicPending && !run.pending)
      || !Array.isArray(run.recipes) || !run.recipes.every((r) => validRecipe(r, fighter))) return null;
    const last = expeditionBattles(run.seed).length - 1;
    if (!Number.isInteger(run.index) || run.index < 0 || run.index > last
      || typeof run.pending !== 'boolean' || typeof run.finished !== 'boolean'
      || (run.pending && run.index === last) || (run.finished && run.index !== last)) return null;
    // Append the missing cards once to preserve purchases and any equipped index.
    const deck = legacy ? [...run.deck, ...Array(TUNING.starterPrecise).fill('precise')] : run.deck;
    const doctrine = doctrineFor(fighter, run.doctrine)?.id;
    return { ...run, version: VERSION, deck, doctrine, relics: run.relics ?? [], relicPending: run.relicPending ?? false };
  } catch {
    return null;
  }
}

export function saveDeckRun(run) {
  if (!run.deck) return;
  try {
    localStorage.setItem(recipeKey(run.fighter), JSON.stringify(run.recipes.filter((r) => r.name)));
    if (run.finished || run.failed) localStorage.removeItem(key(run.fighter));
    else localStorage.setItem(key(run.fighter), JSON.stringify(run));
  } catch {
    // Storage may be blocked, with the assembled deck still playable during this visit.
  }
}

// ---- 메타 해금 (가안) ----------------------------------------------------------------------------------
const metaKey = (fighter) => `melee:deck-meta:v1:${fighter}`;

/** How far a fighter's deck expeditions have got: the acts whose boss fell at least once, and full clears. */
export function readDeckMeta(fighter) {
  const empty = { fighter, acts: 0, clears: 0 };
  if (!hasDeckPilot(fighter)) return empty;
  try {
    const meta = JSON.parse(localStorage.getItem(metaKey(fighter)));
    return Number.isInteger(meta?.acts) && Number.isInteger(meta?.clears) && meta.acts >= 0 && meta.acts <= 3 && meta.clears >= 0
      ? { fighter, acts: meta.acts, clears: meta.clears } : empty;
  } catch {
    return empty;
  }
}

export const unlockedFor = (meta) => UNLOCKS.filter((unlock) => meta.acts > unlock.act).map((unlock) => unlock.id);

/** Record an act boss beaten in this run; returns the meta and the unlocks it opened just now. */
export function recordActCleared(meta, act, final) {
  const next = { ...meta, acts: Math.max(meta.acts, act + 1), clears: meta.clears + (final ? 1 : 0) };
  const before = unlockedFor(meta);
  return { meta: next, opened: UNLOCKS.filter((unlock) => unlockedFor(next).includes(unlock.id) && !before.includes(unlock.id)) };
}

export function saveDeckMeta(meta) {
  try {
    localStorage.setItem(metaKey(meta.fighter), JSON.stringify({ acts: meta.acts, clears: meta.clears }));
  } catch {
    // Storage may be blocked; the unlock then lasts this visit only.
  }
}
