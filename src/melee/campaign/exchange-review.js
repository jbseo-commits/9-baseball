// Authoring encounters composed from the shield soldier's real three release sockets.
// Only the review route constructs these. The expedition keeps its authored move packets.
export const EXCHANGE_LENGTHS = [5, 6, 8];
export const NINE_ZONE_REVIEW_LENGTH = 9;
export const NINE_ZONE_REVIEW_ENERGY = 6;
export const NINE_ZONE_REVIEW_DECK = ['wide+', 'wide+', 'wide+', 'assist', 'precise', 'cut'];

export function prepareNineZoneReview(battle) {
  const cards = [...battle.hand, ...battle.deck];
  const guards = cards.filter((uid) => battle.cards[uid].kind === 'wide' && battle.cards[uid].plus);
  if (guards.length !== 3) throw new Error('The nine-zone review needs three trained row guards');
  return {
    ...battle, energy: NINE_ZONE_REVIEW_ENERGY, hand: guards,
    deck: cards.filter((uid) => !guards.includes(uid)),
  };
}

export const EXCHANGE_REVIEW_DECK = ['cut+', 'cut+', 'cut', 'assist', 'wide', 'precise', 'heavy'];
export const RIPOSTE_REVIEW_DECK = ['threadGuard', 'assist', 'assist', 'threadGuard', 'precise', 'precise', 'crossRiposte+'];
export const RIPOSTE_REVIEWS = [
  { id: 'cross', name: '옆베기', thread: 5, assist: 7 },
  { id: 'rise', name: '올려베기', thread: 7, assist: 5, lowFirst: true },
  { id: 'drop', name: '내려베기', thread: 7, assist: 5 },
];

const PHRASES = {
  5: [[4, 7, 5], [7, 4]],
  6: [[4, 7, 5], [7, 4, 5]],
  8: [[4, 7, 5], [7, 4, 7], [5, 4]],
  9: [[1, 0, 2], [4, 3, 5], [7, 6, 8]],
};

export function buildExchangeReview(encounter, length, { lowFirst = false } = {}) {
  const phrases = PHRASES[length];
  if (!phrases) throw new RangeError('Unknown defense review length');
  const native = encounter.patterns.find((pattern) => !pattern.ground && !pattern.secondContactMs && pattern.releases.length === 3);
  if (!native) throw new Error('Defense review needs the original triple release');

  const patterns = phrases.map((sequence, index) => {
    const zones = lowFirst && index === 0 ? [sequence[1], sequence[0], sequence[2]] : sequence;
    const nextRelease = native.releases[zones.length]?.at;
    return {
      ...native, index, zones, phase: 1, releases: native.releases.slice(0, zones.length),
      releaseHold: nextRelease == null ? undefined : nextRelease - 0.003,
      releaseSeconds: nextRelease ?? native.releaseSeconds,
    };
  });
  const beats = patterns.map(({ index: source }) => ({ kind: 'native', source }));
  return {
    ...encounter, rule: false, name: `연발 방패병 · ${length}타`, hp: 240, patterns,
    retreat: false, pressure: false, specials: [], signature: undefined,
    moves: [{ name: length === NINE_ZONE_REVIEW_LENGTH ? '삼단 연사' : `${length}타 연사`, beats }],
  };
}
