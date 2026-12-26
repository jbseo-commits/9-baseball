import { CARD_DEFS } from './content.js';

const CLOSE = { crossRiposte: '엇칼 반격', ironPoint: '철야 찌르기', emberHew: '잿불 내리치기', hookReap: '가시 휩쓸기' };
export const FOLLOWUP_ADVANCE = { shieldRush: 'shield-rush', scarfBreak: 'scarf-break' };
export const FOLLOWUP_OPENINGS = {
  shieldHold: { shape: 'row', discount: 1, text: '첫 가로 가드 기력 −1' },
  shadowStep: { connect: 0.15, text: 'CONNECT를 맞추면 반격 +3' },
  scarfBreak: { shape: 'point', discount: 1, text: '첫 한 부위 가드 기력 −1' },
  haftBrace: { shape: 'cross', discount: 1, text: '첫 십자 가드 기력 −1' },
  hookBind: { shape: 'cross', parry: 0.20, text: '첫 십자 가드를 맞추면 반격 +4' },
};

export function followupOption(state, kind) {
  const def = CARD_DEFS[kind];
  if (!state.pilot || def?.role !== 'followup' || def.owner !== state.player.fighter) return '이 전투에서 쓸 수 없는 카드입니다.';
  if (FOLLOWUP_ADVANCE[kind] && state.intent.retreat) return '적이 물러나는 턴에는 이 전용기를 쓸 수 없습니다.';
  if (FOLLOWUP_ADVANCE[kind] && state.distance === 'close') return `${def.name}은 원거리·중거리에서 쓸 수 있습니다.`;
  if (CLOSE[kind] && state.distance !== 'close') return '적에게 밀착해야 쓸 수 있습니다.';
  if (kind === 'shadowStep' && !state.intent.shots.some((shot) => shot.ground)) return '장판이 예고된 턴에 쓸 수 있습니다.';
  return null;
}

const hasCover = (cover, shape, zone) => cover.def.shape === shape && cover.cells.includes(zone);

function single(kind, analysis, shot) {
  if (!shot.parry) return false;
  if (kind === 'scarfBreak' || kind === 'ironPoint') return shot.precise || analysis.focus?.center === shot.zone;
  if (kind === 'emberHew') {
    if (analysis.focus?.id === 'karna') return true;
    return (shot.precise && analysis.followup?.mastery?.precise) || analysis.mods?.some(({ counterBonus }) => counterBonus > 0) || false;
  }
  if (kind === 'shieldHold') return analysis.covers.some((cover) => hasCover(cover, 'row', shot.zone));
  if (kind === 'haftBrace') return analysis.covers.some((cover) => hasCover(cover, 'cross', shot.zone));
  if (kind === 'hookReap' && analysis.concept?.reapDamage) return analysis.covers.some((cover) => hasCover(cover, 'cross', shot.zone));
  if (kind === 'hookBind') return analysis.covers.some((cover) => cover.def.shape === 'cross' && cover.zone === shot.zone);
  return false;
}

function defendedPair(kind, { covers, links }, a, b) {
  if (a.zone === b.zone) return false;
  if (kind === 'shieldRush' || kind === 'shieldHold') {
    return covers.some((cover) => hasCover(cover, 'row', a.zone) && cover.cells.includes(b.zone));
  }
  if (kind === 'hookReap') {
    return (a.parry || b.parry) && covers.some((cover) => hasCover(cover, 'cross', a.zone) && cover.cells.includes(b.zone));
  }
  if (kind !== 'crossRiposte') return false;
  return (a.parry || b.parry) && links.some(([x, y]) => (x === a.zone && y === b.zone) || (y === a.zone && x === b.zone));
}

// One random shot cannot provide both contacts. A forecast can show that a trigger is possible before a roll.
export function forecastFollowup(kind, analysis, shots) {
  if (kind === 'shadowStep') return shots.some((s) => s.ground);
  const { covered, parryChance, preciseZone } = analysis;
  const possible = shots.map((s) => {
    if (s.ground) return [];
    if (s.red != null) return s.red === preciseZone ? [{ zone: s.red, parry: true, precise: true }] : [];
    return Object.entries(s.weights).filter(([z, weight]) => weight > 0 && covered.has(Number(z)))
      .map(([z]) => ({ zone: Number(z), parry: parryChance[z] > 0, precise: Number(z) === preciseZone }));
  });
  if (kind === 'scarfBreak' && possible.some((contacts) => contacts.length === 0)) return false;
  return possible.some((one, i) => one.some((a) => single(kind, analysis, a)
    || possible.slice(i + 1).some((other) => other.some((b) => defendedPair(kind, analysis, a, b)))));
}

export function resolvedFollowup(analysis, events) {
  const kind = analysis.followup?.kind;
  if (!kind) return null;
  if (kind === 'shadowStep') return events.find((e) => e.type === 'shot' && e.kind === 'evade') ?? null;
  if (kind === 'scarfBreak' && events.some((e) => e.type === 'shot' && e.kind === 'hit')) return null;
  const contacts = events.filter((e) => e.type === 'shot' && (e.kind === 'parry' || e.kind === 'guard'))
    .map((e) => ({ zone: e.zone, parry: e.kind === 'parry', precise: e.precise }));
  for (const [i, contact] of contacts.entries()) {
    const earlier = contacts.slice(0, i).find((a) => defendedPair(kind, analysis, a, contact));
    if (earlier || single(kind, analysis, contact)) return { zone: contact.zone, fromZone: earlier?.zone };
  }
  return null;
}
