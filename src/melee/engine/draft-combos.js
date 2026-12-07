import { CARD_DEFS, DISTANCES } from './content.js';

const drawFilter = {
  advance: { kind: 'precise' },
  linkedPoint: { shape: 'point' },
  linkedMod: { role: 'mod' },
  followup: { shape: 'cross' },
};

function nextDraftCard(state, spec) {
  const reserved = state.pilot.techDraw && state.deck.find((uid) => state.cards[uid].kind === state.pilot.techDraw);
  return state.deck.find((uid) => {
    const kind = state.cards[uid].kind;
    const def = CARD_DEFS[kind];
    return uid !== reserved && Object.entries(spec).every(([key, value]) => (key === 'kind' ? kind : def[key]) === value);
  });
}

/** Trigger from resolved contacts and movement. A forecast alone never earns a draft effect. */
export function applyDraftCombos(state, analysis, events, from, to) {
  const pilot = state.pilot;
  if (!pilot) return;
  const cards = [...analysis.covers, ...analysis.mods].filter(({ def }) => def.combo);
  if (!cards.length) return;
  const shots = events.filter(({ type }) => type === 'shot');
  const safe = shots.filter(({ kind }) => kind === 'parry' || kind === 'guard');
  const closer = DISTANCES.indexOf(to) > DISTANCES.indexOf(from);
  const followed = events.some(({ type }) => type === 'followup');

  for (const card of cards) {
    const { combo, name } = card.def;
    const inRange = (shot) => card.cells?.includes(shot.zone);
    const linked = () => analysis.links.some((link) => link.includes(card.zone)) && safe.some(inRange);
    let effect;
    switch (combo) {
      case 'rangedParry':
        if (from !== 'close' && safe.some((shot) => shot.kind === 'parry' && inRange(shot))) effect = 'energy';
        break;
      case 'pierceGuard':
        if (shots.some((shot) => shot.pierceGuard && inRange(shot))) effect = 'energy';
        break;
      case 'doubleGuard':
        if (new Set(safe.filter(inRange).map(({ zone }) => zone)).size >= 2) effect = 'ward';
        break;
      case 'linkedPoint':
      case 'linkedMod':
        if (linked()) effect = 'draw';
        break;
      case 'advance':
        if (closer) effect = 'draw';
        break;
      case 'followup':
        if (followed) effect = 'draw';
        break;
    }
    if (effect === 'energy' && !pilot.draftEnergy) {
      pilot.draftEnergy = 1;
      events.push({ type: 'draftCombo', name, text: '다음 턴 기력 +1' });
    } else if (effect === 'ward' && (pilot.techWard ?? 0) < 4) {
      pilot.techWard = 4;
      events.push({ type: 'draftCombo', name, text: '다음 턴 첫 피격 피해 −4' });
    } else if (effect === 'draw' && !pilot.draftDraw) {
      const uid = nextDraftCard(state, drawFilter[combo]);
      if (uid) {
        pilot.draftDraw = uid;
        events.push({ type: 'draftCombo', name, text: '다음 손패 준비' });
      }
    }
  }
}
