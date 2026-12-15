import { analysePlan, cardDefOf, emptyPlan } from '../engine/plan.js';
import { forecastVolleyDamage } from '../engine/content.js';
import { followupOption } from '../engine/followups.js';
import { coverCells, ZONE_IDS } from '../engine/zones.js';

// No change to the usual seeds or move bag unless the player chooses an opening.
export function openingOptions(index, enemy, kind, relics = []) {
  if (enemy === 'BELL-B01') return [
    { id: 'shoulders', name: '맞종 · 양어깨', move: 1 },
    { id: 'echo', name: '여운 사격 · 머리와 복부', move: 4 },
    { id: 'pair', name: '틈새 울림 · 가슴과 오른팔', move: 1, pair: true },
  ];
  if (index !== 1 || !kind || !['BELL-N01', 'TIDE-N03'].includes(enemy)) return [];
  const tough = ['crossRiposte', 'hookReap'].includes(kind);
  const hp = (tough ? 34 : 28) + (relics.includes('whetstone') ? 6 : 0);
  return [{ id: 'lesson', name: '전용기 연계 도전 · 적 체력 ' + hp,
    move: ['shadowStep', 'ironPoint', 'emberHew'].includes(kind) ? 0 : 1, hp }];
}

export function chooseOpening(assets, option) {
  if (!option) return assets;
  const { encounter } = assets;
  const moves = encounter.moves.slice();
  if (!moves[option.move]) return assets;
  const pairMove = option.pair && { ...moves[option.move], name: '틈새 울림',
    beats: [{ kind: 'arc', zones: [4] }, { kind: 'straight', zones: [5] }] };
  return { ...assets, encounter: { ...encounter, moves,
    hp: Math.max(option.hp ?? 0, encounter.hp),
    openingMove: option.move, pairMove } };
}

// Public targets only. A cross can cover both shots from an untargeted centre.
export function trySignature(state) {
  const followup = state.pilot?.technique;
  if (!followup || state.phase !== 'plan' || followupOption(state, cardDefOf(state, followup).kind)) return null;
  const targets = new Set(state.intent.shots.filter(s => !s.ground)
    .flatMap(s => s.red != null ? [s.red] : Object.keys(s.weights).map(Number)));
  const mods = [[]], picks = [];
  for (const source of state.hand) {
    const def = cardDefOf(state, source);
    if (def.role === 'mod') mods.push([source]);
    if (def.role !== 'cover') continue;
    for (const zone of ZONE_IDS) {
      if (coverCells(def, zone).some(z => targets.has(z))) picks.push({ source, zone });
    }
  }
  let best;
  const consider = covers => {
    for (const add of mods) for (const focus of state.pilot.charge === 2 ? [false, true] : [false]) {
      const plan = { ...emptyPlan(), followup, covers, mods: add, focus };
      const a = analysePlan(state, plan);
      if (!a.valid || !a.followup?.possible) continue;
      const shots = a.shots.slice(0, a.liveCount ?? a.shots.length);
      const hurt = forecastVolleyDamage(state, shots);
      if (hurt >= state.player.hp) continue;
      const score = -hurt * 100 + shots.reduce((n, o) => n + o.parry, 0) * 4 - a.cost * .1 - covers.length * .02 - Number(focus) * .04;
      if (!best || best.score < score) best = { plan, score, hurt };
    }
  };
  consider([]);
  for (const first of picks) {
    consider([first]);
    for (const second of picks) if (second.source !== first.source) consider([first, second]);
  }
  return best;
}
