// One entry per opponent, including the gate archer (null). A return is
// committed by settleHearth, never by viewing a result or leaving the road.
import { ENEMIES } from './route.js';
import { deckEntryKind } from '../engine/content.js';

const count = n => Number.isSafeInteger(n) && n >= 0 && n < 1e9;
const known = id => id === null || (typeof id === 'string' && Object.hasOwn(ENEMIES, id));

export function mergeTraces(first, second) {
  const byEnemy = new Map();
  for (const entries of [first, second]) {
    if (!Array.isArray(entries)) continue;
    for (const item of entries) {
      if (!known(item?.enemy) || !count(item.falls) || !item.falls || !count(item.at) || item.at < item.falls) continue;
      const prior = byEnemy.get(item.enemy);
      const trace = {
        enemy: item.enemy, falls: item.falls, at: item.at, answered: item.answered === true,
        wound: count(item.wound) && item.wound < 9 ? item.wound : null,
        best: count(item.best) ? item.best : 0,
      };
      // A retry may contain the last loss before a victory in a different tab.
      if (!prior || trace.at > prior.at) {
        byEnemy.set(item.enemy, trace);
      } else if (trace.at === prior.at) {
        prior.answered ||= trace.answered;
        prior.best = Math.max(prior.best, trace.best);
      }
    }
  }
  const traces = [...byEnemy.values()].sort((a, b) => b.at - a.at);
  return traces.length ? { traces } : {};
}

export const traceFor = (memory, enemy) => memory?.traces?.find(t => t.enemy === (enemy ?? null));

export function rememberEncounter(memory, enemy, loss, parries, wound) {
  const previous = traceFor(memory, enemy);
  if (!loss && (!previous || (previous.answered && previous.best >= parries))) return memory;
  const next = loss ? {
    enemy: enemy ?? null, falls: (previous?.falls ?? 0) + 1, at: memory.returns + 1,
    best: Math.max(previous?.best ?? 0, parries), wound, answered: false,
  } : { ...previous, answered: true, best: Math.max(previous.best, parries) };
  return { ...memory, ...mergeTraces([next], memory.traces) };
}

// A remembered defence moves an existing ordinary cover to the first hand.
// The player can always leave the original shuffle untouched.
export function openingChoices(run, memory) {
  return memory?.traces?.length && run?.index === 0 && !run.pending && !run.failed && !run.finished && !run.gatePromise
    ? ['wide', 'cut'].filter(kind => hasGuard(run, kind)) : [];
}

export function hasGuard(run, kind) {
  return (kind === 'wide' || kind === 'cut') && run.deck?.some(entry => deckEntryKind(entry) === kind);
}
