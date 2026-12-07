export const PRECISE_SOURCE = 'lesson-precise';

// Scripted resolver and art tests put the card in a real hand. Production battles use the shuffled deck.
export function withPrecise(state) {
  state.cards[PRECISE_SOURCE] = { uid: PRECISE_SOURCE, kind: 'precise' };
  if (!state.hand.includes(PRECISE_SOURCE)) state.hand.push(PRECISE_SOURCE);
  state.deck = state.deck.filter((uid) => uid !== PRECISE_SOURCE);
  state.discard = state.discard.filter((uid) => uid !== PRECISE_SOURCE);
  return state;
}
