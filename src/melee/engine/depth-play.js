// 덱빌딩 깊이 (가안): forecast and resolution of the depth-card effects in depth-cards.js. planDepth runs inside
// analysePlan, so the planner shows exactly what commitTurn applies; the settle helpers run inside commitTurn.

import { AXES, AXIS_MAX, NEXT_TURN_CAP, SPEND_CAP, usesAxis } from './depth-cards.js';

const sum = (cards, read) => cards.reduce((total, card) => total + (read(card.def) ?? 0), 0);

/** Everything the turn's depth cards will do, or null when the plan holds none and no axis is running. */
export function planDepth(state, covers, mods, links, errors) {
  const cards = [...covers, ...mods].filter(({ def }) => def.depth || usesAxis(def));
  const pilot = state.pilot;
  const boost = pilot?.strikeBoost ?? 0; // 지난 턴에 박아 둔 말뚝
  if (!cards.length) return null;
  const stacks = pilot?.stacks ?? 0;
  const spenders = cards.filter(({ def }) => def.spend);
  if (spenders.length > 1 && spenders.some(({ def }) => def.sole)) errors.push(`${AXES[state.player.fighter]?.name ?? '축'}은 한 번만 쓸 수 있습니다`.replace('가시은', '가시는'));
  const spent = spenders.length ? stacks : 0;
  const per = (key) => sum(spenders, (def) => def.spend[key]);
  const strikers = mods.filter(({ def }) => def.strike);
  const hpCost = sum(cards, (def) => def.hpCost);
  if (hpCost && state.player.hp <= hpCost) errors.push(`체력이 부족합니다 · ${hpCost} 필요`);
  const strike = strikers.length
    ? sum(strikers, (def) => def.strike[state.distance]) + spent * per('strike') + boost : 0;
  return {
    stacks,
    spent,
    strike,
    // heavy: how the cut is drawn (a spent card or a big close-range blow swings overhead), never its damage
    strikeCards: strikers.map(({ source, kind, def }) => ({ source, kind, name: def.name, heavy: !!def.exhaust || def.strike.close >= 16 })),
    boost: strikers.length ? boost : 0,
    blockStrike: strikers.length ? sum(cards, (def) => def.strikeOnBlock) : 0,
    echo: Math.max(0, ...cards.map(({ def }) => def.echo ?? 0)),
    strikeNext: sum(cards, (def) => def.strikeNext),
    woundStrike: strikers.length ? sum(cards, (def) => def.woundStrike) : 0,
    hpCost,
    counter: spent * per('counter'),
    shield: sum(cards, (def) => def.shield) + spent * per('shield'),
    draw: sum(cards, (def) => def.draw) + Math.min(SPEND_CAP, spent * per('draw')),
    energy: sum(cards, (def) => def.energyNext) + Math.min(SPEND_CAP, spent * per('energy')),
    woundEnergy: sum(cards, (def) => def.woundEnergy),
    gain: {
      flat: sum(cards, (def) => def.stack) + links.length * sum(cards, (def) => def.stackOnLink),
      parry: sum(cards, (def) => def.stackOnParry),
      guard: sum(cards, (def) => def.stackOnGuard),
      hit: sum(cards, (def) => def.stackOnHit),
    },
    // a guard card's own cells: each shot caught inside them builds the axis
    catches: covers.filter(({ def }) => def.stackOnCover).map(({ def, cells }) => ({ cells, stack: def.stackOnCover })),
    tallies: cards.filter(({ def }) => def.tally).map(({ def }) => def.tally),
    exhaust: cards.filter(({ def }) => def.exhaust).map(({ source }) => source),
  };
}

/** Contacts of the volley that count for wounds and axis gains. */
export function volleyContacts(events) {
  const shots = events.filter((event) => event.type === 'shot');
  return {
    hits: shots.filter((shot) => shot.kind === 'hit').length,
    parries: shots.filter((shot) => shot.kind === 'parry').length,
    guards: shots.filter((shot) => shot.kind === 'guard' || (shot.kind === 'hit' && shot.pierceGuard)).length,
  };
}

/** Axis gained by guard cards that caught shots inside their own cells. */
const caughtStacks = (depth, events) => events.filter((event) => event.type === 'shot'
  && (event.kind === 'parry' || event.kind === 'guard' || event.pierceGuard))
  .reduce((n, { zone }) => n + depth.catches.reduce((m, { cells, stack }) => m + (cells.includes(zone) ? stack : 0), 0), 0);

/** The strike's damage once the volley is over: base plus 위험 베기 for every hit the hero took and 회오리 for every shot caught. */
export const strikeDamage = (depth, hits, blocks = 0) => depth.strike + depth.woundStrike * hits + depth.blockStrike * blocks;

/** Axis, next turn's hand and energy. Called once per committed turn after the volley and follow-up. */
export function settleDepth(state, analysis, events) {
  const depth = analysis.depth;
  const pilot = state.pilot;
  if (!pilot) return;
  const { hits, parries, guards } = volleyContacts(events);
  // 말뚝의 힘은 한 턴만 남는다
  delete pilot.strikeBoost;
  if (depth?.strikeNext) pilot.strikeBoost = depth.strikeNext;
  let energy = 0;
  let draw = 0;
  if (depth) {
    const met = depth.tallies.filter(({ need }) => parries + guards >= need);
    energy += met.reduce((n, tally) => n + tally.energy, 0);
    energy += depth.energy + Math.min(depth.woundEnergy, hits);
    draw += depth.draw;
    if (pilot.stacks != null) {
      const gain = depth.gain.flat + depth.gain.parry * parries + depth.gain.guard * guards + depth.gain.hit * hits
        + caughtStacks(depth, events) + met.reduce((n, tally) => n + tally.stack, 0);
      pilot.stacks = Math.min(AXIS_MAX, pilot.stacks + gain);
    }
    // 불씨 갈무리 relic (가안): playing a 소모 card gives next turn +1 energy.
    if (depth.exhaust.length && pilot.relics?.includes('ember-keeper')) energy += 1;
  }
  // 격앙 되받기 relic (가안): guarding, parrying or evading the rage shot gives next turn +1 energy.
  const rage = state.intent?.shots.findIndex((shot) => shot.rage);
  if (rage >= 0 && pilot.relics?.includes('rage-reversal')
    && events.some((event) => event.type === 'shot' && event.index === rage && event.kind !== 'hit')) energy += 1;
  if (energy) pilot.deckEnergy = Math.min(NEXT_TURN_CAP.energy, (pilot.deckEnergy ?? 0) + energy);
  if (draw) pilot.deckDraw = Math.min(NEXT_TURN_CAP.draw, (pilot.deckDraw ?? 0) + draw);
}

/** 가벼운 짐 relic (가안): a deck of 10 cards or fewer draws one more card each turn. */
export function lightPackDraw(state) {
  if (!state.pilot?.relics?.includes('light-pack')) return 0;
  return Object.values(state.cards).filter((card) => !card.loan).length <= 10 ? 1 : 0;
}
