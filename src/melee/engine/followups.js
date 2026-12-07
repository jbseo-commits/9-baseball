import { CARD_DEFS } from './content.js';

const SHIELD = ['shieldRush', 'shieldHold'];
const isRowFollowup = (kind) => SHIELD.includes(kind);

export function followupOption(state, kind) {
  if (!state.pilot || CARD_DEFS[kind]?.owner !== state.player.fighter) return '이 전투에서 쓸 수 없는 카드입니다.';
  if (kind === 'shieldRush' && (state.distance === 'close' || state.intent.retreat)) return '방패 돌진은 원거리·중거리에서 쓸 수 있습니다.';
  if (kind === 'crossRiposte' && state.distance !== 'close') return '엇칼 반격은 밀착에서 쓸 수 있습니다.';
  if (kind === 'shadowStep' && !state.intent.shots.some((shot) => shot.ground)) return '장판이 예고된 턴에 쓸 수 있습니다.';
  return null;
}

const rowCovers = (cover, zone) => cover.def.shape === 'row' && cover.cells.includes(zone);
const plantedParry = (kind, covers, shot) =>
  kind === 'shieldHold' && shot.parry && covers.some((cover) => rowCovers(cover, shot.zone));

function defendedPair(kind, covers, links, a, b) {
  if (a.zone === b.zone) return false;
  if (isRowFollowup(kind)) {
    return covers.some((cover) => rowCovers(cover, a.zone) && cover.cells.includes(b.zone));
  }
  return (a.parry || b.parry) && links.some(([x, y]) => (x === a.zone && y === b.zone) || (y === a.zone && x === b.zone));
}

// A pair has to come from two separate incoming attacks. One random shot cannot fill two cells.
export function forecastFollowup(kind, { covers, links, covered, parryChance, preciseZone }, shots) {
  if (kind === 'shadowStep') return shots.some((s) => s.ground);
  const possible = shots.map((s) => {
    if (s.ground) return [];
    if (s.red != null) return s.red === preciseZone ? [{ zone: s.red, parry: true }] : [];
    return Object.entries(s.weights).filter(([z, weight]) => weight > 0 && covered.has(Number(z)))
      .map(([z]) => ({ zone: Number(z), parry: parryChance[z] > 0 }));
  });
  return possible.some((one, i) => one.some((a) => plantedParry(kind, covers, a)
    || possible.slice(i + 1).some((other) => other.some((b) => defendedPair(kind, covers, links, a, b)))));
}

export function resolvedFollowup(analysis, events) {
  const kind = analysis.followup?.kind;
  if (!kind) return null;
  if (kind === 'shadowStep') return events.find((e) => e.type === 'shot' && e.kind === 'evade') ?? null;
  const contacts = events.filter((e) => e.type === 'shot' && (e.kind === 'parry' || e.kind === 'guard'))
    .map((e) => ({ zone: e.zone, parry: e.kind === 'parry' }));
  for (const [i, contact] of contacts.entries()) {
    const earlier = contacts.slice(0, i).find((a) => defendedPair(kind, analysis.covers, analysis.links, a, contact));
    if (earlier || plantedParry(kind, analysis.covers, contact)) return { zone: contact.zone, fromZone: earlier?.zone };
  }
  return null;
}
