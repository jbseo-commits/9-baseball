// 덱빌딩 깊이 (가안): the planner's one-line reading of what this turn's depth cards will do. It only words
// analysis.depth, which is the same object commitTurn resolves, so the line and the result cannot disagree.
import { AXES } from '../engine/depth-cards.js';

export function axisFor(battle) {
  if (battle?.pilot?.stacks == null) return null;
  return { ...(AXES[battle.player.fighter] ?? { name: '축', text: '' }), stacks: battle.pilot.stacks };
}

/** `live`: how many of the volley's shots can still arrive (analysis.liveCount); a sure 일섬 cancels the rest. */
export function depthLines(battle, depth, live = Infinity) {
  if (!depth) return [];
  const axis = axisFor(battle)?.name ?? '축';
  const lines = [];
  if (depth.strikeCards.length) {
    lines.push({ key: 'strike', tone: 'deal', text: `베기 ${depth.strike}${depth.woundStrike ? ` · 맞을 때마다 +${depth.woundStrike}` : ''}${depth.blockStrike ? ` · 막을 때마다 +${depth.blockStrike}` : ''}${depth.boost ? ` · 말뚝 +${depth.boost} 포함` : ''}` });
  }
  if (depth.echo) lines.push({ key: 'echo', ...(depth.strikeCards.length ? { tone: 'deal', text: '분신이 절반 피해로 한 번 더' } : { tone: 'cost', text: '따라 벨 베기가 없다 · 베기와 함께 내야 한다' }) });
  if (depth.strikeNext) lines.push({ key: 'stake', text: `다음 턴 첫 베기 +${depth.strikeNext}` });
  if (depth.hpCost) lines.push({ key: 'pay', tone: 'cost', text: `체력 −${depth.hpCost}` });
  if (depth.shield) lines.push({ key: 'shield', text: `이번 턴 첫 피격 피해 −${depth.shield}` });
  const next = [depth.draw && `손패 +${depth.draw}`, depth.energy && `기력 +${depth.energy}`].filter(Boolean);
  if (next.length) lines.push({ key: 'next', text: `다음 턴 ${next.join(' · ')}` });
  if (depth.woundEnergy) lines.push({ key: 'wound', text: `맞을 때마다 다음 기력 +1 (최대 ${depth.woundEnergy})` });
  if (depth.spent) lines.push({ key: 'spend', tone: 'deal', text: `${axis} ${depth.spent} 모두 사용` });
  const gain = [
    depth.gain.flat && `+${depth.gain.flat}`,
    depth.gain.parry && `패링마다 +${depth.gain.parry}`,
    depth.gain.guard && `가드마다 +${depth.gain.guard}`,
    depth.gain.hit && `피격마다 +${depth.gain.hit}`,
    ...depth.catches.map(({ stack }) => `돌려막을 때마다 +${stack}`),
  ].filter(Boolean);
  if (gain.length) lines.push({ key: 'gain', text: `${axis} ${gain.join(' · ')}` });
  // 장판은 막을 수 없고, 확정된 일섬은 남은 화살을 끊는다. 막을 화살이 모자란 턴에는 헛되이 쓰지 않게 미리 알린다.
  const incoming = battle.intent.shots.slice(0, live).filter(({ ground }) => !ground).length;
  for (const [i, { need, stack, energy }] of depth.tallies.entries()) {
    lines.push({ key: `tally${i || ''}`, ...(incoming < need
      ? { tone: 'cost', text: `막을 화살 ${incoming}발 · ${need}발 보상은 이번 턴 없음` }
      : { text: `${need}발 이상 막으면 ${axis} +${stack} · 다음 기력 +${energy}` }) });
  }
  if (depth.exhaust.length) lines.push({ key: 'exhaust', tone: 'cost', text: `소모 ${depth.exhaust.length}장 · 이번 전투에서 사라짐` });
  return lines;
}
