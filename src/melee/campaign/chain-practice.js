import { deckEntryDef } from '../engine/content.js';
import { ZONES } from '../engine/zones.js';

// Each line describes human inputs and the opponent's intent. Only the first
// three cards are dealt explicitly. The engine must earn and draw the payoff.
const turn = (cards, targets = [4], flags = {}) => ({ cards, targets, ...flags });
const chest = kind => [kind, 4];
const precise = chest('precise+');
const pair = (distance, first, second, reserve) => ({ distance, first, second, reserve });
export const CHAIN_PRACTICES = {
  'red-oath': pair('mid',
    turn([precise, chest('redFlank')], [4], { move: true }),
    turn([chest('redPursuit')]), ['assist', 'wide', 'precise', 'cut']),
  'iron-point': pair('close',
    turn([precise, ['ironMark']]),
    turn([['ironSting'], precise]), ['assist', 'wide', 'heavy']),
  'ember-hew': pair('close',
    turn([['kilnBank'], chest('cut')], [4], { kind: 'pierce' }),
    turn([['cinderHammer'], precise]), ['assist', 'heavy', 'wide']),
  'haft-brace': pair('mid',
    turn([chest('ashCatch')], [1, 4]),
    turn([chest('haftWeave'), ['assist', 5]]), ['cut', 'heavy', 'wide']),
  'ossuary-wall': pair('mid',
    turn([chest('ribbedWall')], [3, 5]),
    turn([chest('whiteGate')]), ['cut', 'wide', 'assist', 'precise']),
  'shield-march': pair('mid',
    turn([chest('marshalGuard')], [3, 5]),
    turn([['marshalRush'], precise], [4], { move: true }), ['cut', 'wide', 'assist']),
  'veil-knives': pair('close',
    turn([chest('threadBind'), ['assist', 5]]),
    turn([['threadPivot'], precise, ['assist', 5]]), ['cut', 'heavy']),
  'shadow-trail': pair('mid',
    turn([['shadowMark']], [6], { kind: 'ground', evade: true }),
    turn([['shadowFury'], precise]), ['cut', 'wide', 'assist']),
  'thorn-reap': pair('close',
    turn([chest('rootCross')], [1, 4]),
    turn([['lowReap'], chest('cut'), precise], [4], { followup: 'hookReap+' }), ['assist', 'heavy']),
  'hinge-hook': pair('mid',
    turn([chest('latchCenter'), precise]),
    turn([chest('hingeRing')], [3, 5], { kind: 'pierce' }), ['cut', 'wide', 'assist', 'heavy']),
};

export function chainHint({ cards, move, evade, followup }) {
  const labels = cards.map(([entry, zone]) => deckEntryDef(entry).name + (zone == null ? '' : '·' + ZONES[zone].short));
  if (move) labels.push('전진');
  if (evade) labels.push('회피');
  if (followup) labels.push(deckEntryDef(followup).name + ' 예약');
  return labels.join(' + ');
}

export function chainPractice(fighter, id, source) {
  const { first, second, reserve, distance } = CHAIN_PRACTICES[id];
  const deck = first.cards.map(([entry]) => entry);
  for (const extra of ['stance', 'wide']) if (deck.length < 3) deck.push(extra);
  deck.push(...second.cards.map(([entry]) => entry), ...reserve);
  // Allow the next three-card draw without a reshuffle immediately after the lesson.
  deck.push('stance');
  const techniqueIndex = second.followup ? deck.push(second.followup) - 1 : undefined;
  const moves = [first, second].map((input, i) => ({
    name: i ? '연계' : '시동',
    beats: input.targets.map(zone => ({ kind: input.kind ?? 'straight', zones: [zone] })),
  }));
  return {
    encounter: { ...source, rule: false, moves, specials: [], signature: undefined, retreat: false, pressure: false, hp: 240 },
    loadout: { fighter, startDistance: distance, seedInput: 18, expeditionDeck: deck,
      runMods: { openingSlots: [0, 1, 2], techniqueIndex, relics: ['flask'] } },
  };
}
