import { CARD_DEFS, TUNING } from '../engine/content.js';
import { fighterFor } from '../engine/fighters.js';
import { createCursor, seedFrom } from '../engine/rng.js';
import { expeditionBattles } from './expedition.js';
import { ENEMIES } from './route.js';

const VERSION = 1;
export const DECK_LIMIT = 14;
const BASE_CARDS = ['wide', 'cut', 'assist', 'stance', 'heavy'];
const PILOTS = {
  sera: { support: 'shieldLine', actions: ['shieldRush', 'shieldHold'], upgrade: 'wide', pivot: ['assist', 'wide'] },
  ines: { support: 'threadGuard', actions: ['crossRiposte', 'shadowStep'], upgrade: 'assist', pivot: ['wide', 'cut'] },
};

export const hasDeckPilot = (fighter) => Object.hasOwn(PILOTS, fighter);

export function createRun(fighter, seed) {
  return { version: VERSION, fighter, seed: seedFrom(seed), index: 0, hp: TUNING.playerHp, pending: false, finished: false,
    deck: hasDeckPilot(fighter) ? [...fighterFor(fighter).startDeck] : null, recipes: [] };
}

export function rewardOptions(run, stop) {
  if (!run.pending || !run.deck) return [];
  const { support, actions, upgrade, pivot } = PILOTS[run.fighter];
  if (stop.endOfAct) return [...actions, support].map((kind) => ({ kind }));
  if (ENEMIES[stop.enemy]?.tier === 'elite') {
    return [{ kind: support, from: upgrade }, { kind: pivot[1], from: pivot[0] }]
      .filter(({ from }) => run.deck.includes(from));
  }
  if (!stop.enemy) return [...actions, support].map((kind) => ({ kind }));
  // The encounter RNG and rewards each have their own seed, so choosing cards keeps the route intact.
  const random = createCursor(seedFrom(`reward:${run.seed}:${run.index}`));
  return [actions[random.int(actions.length)], support, BASE_CARDS[random.int(BASE_CARDS.length)]].map((kind) => ({ kind }));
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
  return {
    ...run,
    hp: schedule[index].endOfAct ? TUNING.playerHp : Math.min(TUNING.playerHp, battle.player.hp + 30),
    recipes: run.deck ? collectRecipes(run.recipes, battle.log) : run.recipes,
    finished: final,
    pending: !final && !!run.deck,
    index: !final && !run.deck ? index + 1 : index,
  };
}

/** One settlement advances the checkpoint. Replayed callbacks from an earlier stop are ignored. */
export function chooseRunReward(run, index, stop, choice = null) {
  if (!run.pending || run.index !== index) return run;
  const deck = [...run.deck];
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
  return { ...run, deck, pending: false, index: run.index + 1 };
}

export function nameRunRecipe(run, id, label) {
  const name = label.trim().slice(0, 24);
  return { ...run, recipes: run.recipes.map((recipe) => recipe.id === id ? { ...recipe, name } : recipe) };
}

const key = (fighter) => `melee:deck-run:v${VERSION}:${fighter}`;
const permitted = (fighter, kind) => BASE_CARDS.includes(kind) || CARD_DEFS[kind]?.owner === fighter;
const validRecipe = (r, fighter) => r && typeof r.id === 'string' && typeof r.name === 'string'
  && CARD_DEFS[r.action]?.role === 'followup' && permitted(fighter, r.action)
  && Array.isArray(r.covers) && r.covers.every((item) => {
    if (typeof item !== 'string') return false;
    const [kind, zone] = item.split('@');
    return (kind === 'precise' || CARD_DEFS[kind]?.role === 'cover' && permitted(fighter, kind)) && /^[0-8]$/.test(zone);
  })
  && Array.isArray(r.mods) && r.mods.every((kind) => CARD_DEFS[kind]?.role === 'mod' && permitted(fighter, kind));

const recipeKey = (fighter) => `melee:deck-recipes:v${VERSION}:${fighter}`;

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
    if (run?.version !== VERSION || run.fighter !== fighter || !Number.isInteger(run.seed) || run.seed < 0 || run.seed > 0xffffffff
      || !Number.isInteger(run.hp) || run.hp < 1 || run.hp > TUNING.playerHp
      || !Array.isArray(run.deck) || run.deck.length < 10 || run.deck.length > DECK_LIMIT
      || !run.deck.every((kind) => permitted(fighter, kind))
      || !Array.isArray(run.recipes) || !run.recipes.every((r) => validRecipe(r, fighter))) return null;
    const last = expeditionBattles(run.seed).length - 1;
    if (!Number.isInteger(run.index) || run.index < 0 || run.index > last
      || typeof run.pending !== 'boolean' || typeof run.finished !== 'boolean'
      || (run.pending && run.index === last) || (run.finished && run.index !== last)) return null;
    return run;
  } catch {
    return null;
  }
}

export function saveDeckRun(run) {
  if (!run.deck) return;
  try {
    localStorage.setItem(recipeKey(run.fighter), JSON.stringify(run.recipes.filter((r) => r.name)));
    if (run.finished) localStorage.removeItem(key(run.fighter));
    else localStorage.setItem(key(run.fighter), JSON.stringify(run));
  } catch {
    // Storage may be blocked, with the assembled deck still playable during this visit.
  }
}
