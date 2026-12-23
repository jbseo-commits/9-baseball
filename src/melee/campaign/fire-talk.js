import { FIRES } from './fire-stories.js';

// A cue survives missing a conversation. No combat or reward RNG is read.
const doctrineCue = new Map([
  ['red-oath', 'oath'], ['iron-point', 'point'], ['thorn-reap', 'thorn'], ['hinge-hook', 'hook'],
]);
const losses = new Map([['red-oath', 'looseEnd'], ['iron-point', 'needle'], ['thorn-reap', 'bramble'], ['hinge-hook', 'latch']]);
const fallen = new Set(losses.values());
const personal = ['concord', 'mend', 'rebuff'];
const bosses = new Map([[3, 'twin'], [6, 'kiln'], [9, 'ash']]);
export const bossCue = index => bosses.get(index);
const rare = ['close', 'dodge', 'tired'];
const flags = new Set([...personal, ...losses.values(), ...rare, 'water', 'knock', 'win', 'parry', 'rope', 'archer', 'bruise', ...bosses.values(), ...doctrineCue.values()]);
const fork = new Map([['hero', ['chalk', 'broom', 'block']], ['liv', ['fare', 'ticket', 'seat']]]);
export const fireById = (fighter, id) => fork.has(fighter) && FIRES[fighter].find(t => t.id === id);
const array = data => Array.isArray(data) ? data : [];

// One answer per return. If tabs disagree, the persisted answer wins.
// Keep no prose, run states or open-ended play log in the save.
export function mergeFire(fighter, returns, primary, secondary) {
  if (!fork.has(fighter) || !returns) return {};
  const cues = [];
  const talks = [];
  for (const source of [primary, secondary]) {
    for (const cue of array(source?.cues)) {
      if (flags.has(cue) && fireById(fighter, cue) && !cues.includes(cue)) cues.push(cue);
    }
    for (const t of array(source?.talks)) {
      if (!Number.isInteger(t?.at) || t.at < 1 || t.at > returns || ![0, 1].includes(t.pick) || !fireById(fighter, t.id)) continue;
      if (!talks.some(other => other.id === t.id || other.at === t.at)) talks.push({ at: t.at, id: t.id, pick: t.pick });
    }
  }
  talks.sort((a, b) => a.at - b.at);
  return { ...(cues.length ? { cues } : {}), ...(talks.length ? { talks } : {}) };
}

export function fireEvents(memory, run, last, response, battle, voice) {
  const ego = voice?.mode === 'ego';
  const cues = [
    ego && voice.united && 'concord',
    ego && (voice.reconciled || ['wait','change','insist'].includes(voice.answer)) && 'mend',
    ego && voice.refusals >= 2 && 'rebuff',
    !last.won && last.index > 0 && losses.get(run.doctrine),
    last.won && 'win', bossCue(last.index), response, last.bond && 'rope',
    !last.won && battle?.enemy?.hp > 0 && battle.enemy.hp * 10 <= battle.enemy.maxHp && 'close',
    battle?.stats?.evades > 0 && 'dodge', battle?.fatigue?.count > 0 && 'tired',
    last.parries >= 3 && 'parry', last.index > 0 && 'archer', last.wound != null && 'bruise',
    doctrineCue.get(run.doctrine),
  ];
  return mergeFire(run.fighter, memory.returns + 1, { cues }, memory);
}

export const fireAt = (fighter, memory, at = memory.returns) => {
  const entry = memory.talks?.find(t => t.at === at);
  const story = entry && fireById(fighter, entry.id);
  return story && { story, answer: story.answers[entry.pick] };
};

export function nextFire(fighter, memory, companion) {
  if (!fork.has(fighter) || !memory?.returns || fireAt(fighter, memory)) return null;
  const [first, left, right] = fork.get(fighter);
  const prior = memory.talks?.find(t => t.id === first);
  const signs = memory.cues ?? [];
  const gate = memory.traces?.find(t => t.enemy == null);
  const other = fighter === 'hero' ? 'liv' : 'hero';
  const [opening, a, b] = fork.get(other);
  const shared = companion?.talks?.find(t => t.id === opening);
  const candidates = [
    memory.last?.won && 'win',
    memory.last && bossCue(memory.last.index),
    ...signs.filter(cue => personal.includes(cue)),
    signs.find(cue => cue === 'water' || cue === 'knock'),
    prior && (prior.pick ? right : left),
    shared && memory.returns >= 2 && (shared.pick ? b : a) + 'Across',
    ...signs.filter(cue => rare.includes(cue)),
    (gate?.falls >= 2 || gate?.answered) && 'archer',
    ...signs.filter(cue => fallen.has(cue)),
    first,
    memory.returns >= 3 && companion?.returns >= 3 && 'guest',
    ...signs,
    memory.last?.wound != null && 'bruise', memory.last?.parries >= 3 && 'parry',
    'bread', 'market', 'spoon',
  ];
  for (const id of candidates) {
    if (!id || memory.talks?.some(t => t.id === id)) continue;
    const story = fireById(fighter, id);
    if (story) return story;
  }
  return null;
}

export function answerFire(fighter, memory, companion, id, pick) {
  if (![0, 1].includes(pick) || !id || nextFire(fighter, memory, companion)?.id !== id) return memory;
  return { ...memory, talks: [...(memory.talks ?? []), { id, at: memory.returns, pick }] };
}
