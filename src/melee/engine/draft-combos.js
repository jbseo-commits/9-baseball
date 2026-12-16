import { CARD_DEFS, DISTANCES } from './content.js';

const drawFilter = {
  advance: { kind: 'precise' },
  linkedPoint: { shape: 'point' },
  linkedMod: { role: 'mod' },
  linkedStrike: { strike: true },
  followup: { shape: 'cross' },
  crossToMod: { role: 'mod' },
  rowToPoint: { shape: 'point' },
};

export const DRAFT_DISCOUNT_NAMES = { point: '한 부위', row: '가로', cross: '십자' };

function nextDraftCard(state, spec) {
  const reserved = state.pilot.techDraw && state.deck.find((uid) => state.cards[uid].kind === state.pilot.techDraw);
  return state.deck.find((uid) => {
    const kind = state.cards[uid].kind;
    const def = CARD_DEFS[kind];
    if (uid === reserved) return false;
    if (spec.strike) return Boolean(def.strike);
    return Object.entries(spec).every(([key, value]) => (key === 'kind' ? kind : def[key]) === value);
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
    const linked = () => analysis.links.some((link) => link.includes(card.zone));
    const covered = () => safe.filter(inRange);
    let effect;
    let contact;
    const paid = (text) => events.push({ type: 'draftCombo', name, text, ...(contact && { shot: contact.index }) });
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
      case 'linkedStrike':
        if (linked() && safe.some(inRange)) effect = 'draw';
        break;
      case 'advance':
        if (closer) effect = 'draw';
        break;
      case 'followup':
        if (followed) effect = 'draw';
        break;
      case 'advanceCovered':
        if (closer && safe.some(inRange)) effect = 'point';
        break;
      case 'closePrecise':
        if (from !== 'close') break;
        contact = safe.find((shot) => shot.kind === 'parry' && shot.precise);
        if (contact) effect = 'ward';
        break;
      case 'crossToMod': {
        const catches = covered();
        contact = catches.find(({ zone }) => zone !== catches[0].zone);
        if (contact) effect = 'draw';
        break;
      }
      case 'closeGuard':
        if (from === 'close' && safe.some((shot) => shot.kind === 'guard')) effect = 'energy';
        break;
      case 'rowToPoint':
        contact = covered()[1];
        if (contact) effect = 'draw';
        break;
      case 'bracePierce':
        if (shots.some((shot) => shot.pierceGuard && inRange(shot))) effect = 'row';
        break;
      case 'linkedParry':
        if (!linked()) break;
        contact = safe.find((shot) => shot.kind === 'parry' && inRange(shot));
        if (contact) effect = 'point';
        break;
      case 'evadeWard':
        if (shots.some((shot) => shot.kind === 'evade')) effect = 'ward';
        break;
      case 'rangedCrossArm':
        if (from === 'close') break;
        contact = safe.find((shot) => shot.kind === 'parry' && shot.zone !== card.zone && inRange(shot));
        if (contact) effect = 'energy';
        break;
      case 'rangedCrossCentre':
        if (from === 'close') break;
        contact = safe.find((shot) => shot.kind === 'parry' && shot.zone === card.zone);
        if (contact) effect = 'energy';
        break;
      case 'hookReturn':
        if (events.some(({ type, kind }) => type === 'followup' && (kind === 'hookBind' || kind === 'hookReap'))) effect = 'cross';
        break;
    }
    if (effect === 'energy' && !pilot.draftEnergy) {
      pilot.draftEnergy = 1;
      paid('다음 턴 기력 +1');
    } else if (effect === 'ward' && (pilot.techWard ?? 0) < (card.def.ward ?? 4)) {
      pilot.techWard = card.def.ward ?? 4;
      paid(`다음 턴 첫 피격 피해 −${pilot.techWard}`);
    } else if (Object.hasOwn(DRAFT_DISCOUNT_NAMES, effect) && !pilot.draftDiscounts?.includes(effect)) {
      pilot.draftDiscounts = [...(pilot.draftDiscounts ?? []), effect];
      paid(`다음 턴 첫 ${DRAFT_DISCOUNT_NAMES[effect]} 가드 기력 −1`);
    } else if (effect === 'draw' && !pilot.draftDraw) {
      const uid = nextDraftCard(state, drawFilter[combo]);
      if (uid) {
        pilot.draftDraw = uid;
        paid('다음 손패 준비');
      }
    }
  }
}
