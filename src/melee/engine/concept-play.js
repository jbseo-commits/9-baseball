import { CARD_DEFS, DISTANCES, TUNING } from './content.js';
import { DECK_CONCEPTS } from './deck-concepts.js';

export function conceptModCost(state, def) {
  const charged = def.kind === 'cinderHammer' && state.pilot?.conceptMarks?.['ember-hew'];
  return Math.max(0, def.cost - Number(Boolean(charged)));
}

/** Cost and forecast implications of preparations earned on earlier turns. */
export function planConcepts(state, covers, mods, plan, followup, preciseZone) {
  const marks = state.pilot?.conceptMarks ?? {};
  const prepared = (kind) => {
    const picked = mods.find((card) => card.kind === kind);
    return picked && Object.hasOwn(marks, picked.def.concept) ? picked : null;
  };
  const needle = prepared('ironSting');
  const iron = !!needle && state.distance === 'close' && marks[needle.def.concept] === preciseZone;
  const cinder = prepared('cinderHammer');
  if (cinder) {
    cinder.cost = conceptModCost(state, cinder.def);
    cinder.conceptCounter = 7;
  }
  const shadow = !!prepared('shadowFury') && preciseZone != null;
  const reap = prepared('lowReap');
  return {
    iron,
    cinder: !!cinder,
    shadow,
    advance: prepared('marshalRush') && plan.move === true && state.distance !== 'close' ? state.distance : null,
    reapDamage: reap && followup?.kind === reap.def.requiresTechnique ? 8 : 0,
    hinge: Object.hasOwn(marks, 'hinge-hook') ? covers.filter(({ kind }) => kind === 'hingeRing') : [],
    preciseBonus: (iron ? 12 : 0) + (shadow ? 9 : 0),
  };
}

export function prepareDraw(state, filters) {
  const pilot = state.pilot;
  const destined = pilot.conceptDraw ?? [];
  const reserved = new Set(destined);
  if (pilot.draftDraw) reserved.add(pilot.draftDraw);
  if (pilot.techDraw) {
    const first = [...state.deck, ...state.discard, ...state.hand].find((uid) => state.cards[uid].kind === pilot.techDraw);
    if (first) reserved.add(first);
  }
  let slots = TUNING.handSize - reserved.size;
  for (const filter of filters) {
    if (slots <= 0) break;
    const next = state.deck.find((uid) => !reserved.has(uid) && filter(CARD_DEFS[state.cards[uid].kind]));
    if (!next) continue;
    destined.push(next);
    reserved.add(next);
    slots--;
  }
  if (destined.length) pilot.conceptDraw = destined;
}

const preciseGuard = ({ kind }) => kind === 'precise';
const pointGuard = ({ shape }) => shape === 'point';
const payoffPartners = {
  'iron-point': [preciseGuard],
  'ember-hew': [preciseGuard],
  'haft-brace': [pointGuard],
  'shield-march': [preciseGuard],
  'veil-knives': [pointGuard, pointGuard],
  'shadow-trail': [preciseGuard],
  'thorn-reap': [({ shape }) => shape === 'cross', preciseGuard],
};

function preparePayoff(state, concept, payoff) {
  if (!state.deck.some((uid) => state.cards[uid].kind === payoff)) return;
  prepareDraw(state, [({ kind }) => kind === payoff, ...(payoffPartners[concept] ?? [])]);
}

export function conceptStatus(state) {
  return Object.entries(state.pilot?.conceptMarks ?? {}).map(([id, value]) => ({ marker: DECK_CONCEPTS[id].marker, zone: Number.isInteger(value) ? value : null }));
}

function prepareMarks(state, marks, events, cards, safe, analysis, from, to, shots) {
  const close = DISTANCES.indexOf(to) > DISTANCES.indexOf(from);
  const parry = safe.find((shot) => shot.precise && shot.kind === 'parry');
  for (const card of cards) {
    const { kind, zone, cells = [], def } = card;
    const group = safe.filter((shot) => cells.includes(shot.zone));
    const ranks = new Set(group.map((shot) => Math.floor(shot.zone / 3))).size;
    let value;
    switch (kind) {
      case 'redFlank':
        if (close && group.some((shot) => shot.kind === 'parry')) value = true;
        break;
      case 'ironMark':
        if (parry) value = parry.zone;
        break;
      case 'kilnBank':
        if (from === 'close' && shots.some((shot) => shot.kind === 'guard' || shot.pierceGuard)) value = true;
        break;
      case 'ashCatch':
      case 'rootCross':
        if (ranks >= 2) value = true;
        break;
      case 'ribbedWall':
        if (group.length >= 2) value = true;
        break;
      case 'marshalGuard':
        if (new Set(group.map((shot) => shot.zone)).size >= 2) value = true;
        break;
      case 'threadBind':
        if (group.length && analysis.links.some((link) => link.includes(zone))) value = true;
        break;
      case 'shadowMark':
        if (shots.some((shot) => shot.kind === 'evade')) value = true;
        break;
      case 'latchCenter':
        if (group.some((shot) => shot.kind === 'parry' && shot.zone === zone)) value = true;
        break;
    }
    if (value !== undefined && marks[def.concept] !== value) {
      marks[def.concept] = value;
      const { marker, payoff } = DECK_CONCEPTS[def.concept];
      preparePayoff(state, def.concept, payoff);
      events.push({ type: 'concept', text: `${marker} 준비`, id: def.concept, kind, step: 'prepare' });
    }
  }
}

export function resolveConcepts(state, analysis, events, from, to, ending = false) {
  const cards = [...analysis.covers, ...analysis.mods].filter(({ def }) => def.concept);
  if (!state.pilot || !cards.length) return;
  const pilot = state.pilot;
  const marks = pilot.conceptMarks ?? {};
  const spent = (id, contact) => {
    delete marks[id];
    events.push({ type: 'concept', text: `${DECK_CONCEPTS[id].marker} 발동`, id,
      kind: DECK_CONCEPTS[id].payoff, step: 'release', shot: contact?.index });
  };
  const shots = events.filter(({ type }) => type === 'shot');
  const safe = shots.filter(({ kind }) => kind === 'guard' || kind === 'parry');
  const parries = safe.filter(({ kind }) => kind === 'parry');
  const precise = parries.find((shot) => shot.precise);
  const bonus = analysis.concept;
  if (bonus.iron && precise) spent('iron-point', precise);
  if (bonus.cinder && parries.length) spent('ember-hew', parries[0]);
  if (bonus.shadow && precise) spent('shadow-trail', precise);
  const reap = bonus.reapDamage && events.find(({ type, kind }) => type === 'followup' && kind === 'hookReap');
  if (reap) spent('thorn-reap', safe.find(shot => shot.zone === reap.zone));
  const hinge = bonus.hinge.length && shots.find((shot) => shot.pierceGuard && analysis.shots[shot.index].conceptPierce);
  if (hinge) spent('hinge-hook', hinge);
  if (ending) return;
  if (bonus.advance && to === 'close') {
    if (bonus.advance === 'mid') pilot.draftEnergy = 1;
    spent('shield-march', parries[0]);
  }

  for (const { kind, cells = [], zone, def } of cards) {
    if (!Object.hasOwn(marks, def.concept)) continue;
    const defended = safe.find((shot) => cells.includes(shot.zone));
    if (kind === 'redPursuit' && from === 'close' && defended) {
      pilot.draftEnergy = 1;
      prepareDraw(state, [({ kind: entry }) => entry === 'precise']);
      spent(def.concept, defended);
    } else if (kind === 'haftWeave' && defended && analysis.links.some((link) => link.includes(zone))) {
      pilot.conceptCrossDiscount = true;
      prepareDraw(state, [({ shape }) => shape === 'cross']);
      spent(def.concept, defended);
    } else if (kind === 'whiteGate' && defended) {
      pilot.techWard = Math.max(pilot.techWard ?? 0, 8);
      spent(def.concept, defended);
    } else if (kind === 'threadPivot' && analysis.connect && safe.length) {
      const prepared = pilot.conceptDraw?.length ?? 0;
      prepareDraw(state, [({ shape }) => shape === 'point', ({ role }) => role === 'mod']);
      if ((pilot.conceptDraw?.length ?? 0) > prepared) spent(def.concept, safe[0]);
    }
  }
  prepareMarks(state, marks, events, cards, safe, analysis, from, to, shots);
  if (Object.keys(marks).length) pilot.conceptMarks = marks;
}
