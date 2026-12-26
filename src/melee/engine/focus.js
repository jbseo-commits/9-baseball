// Two charges per activation. Ordinary catches refill the reserve, even if
// the parry roll misses. A charged turn cannot pay for itself.
export const RESERVES = {
  hero: { name: '검기', needs: '정밀 받기가 아닌 방어 카드', effect: '처음 놓은 방어 카드의 중심을 반드시 패링한다. 전용기의 정밀 패링 조건도 채워 준다.', refill: '일반 패링 후 무피격 돌파·추격' },
  karna: { name: '열기', needs: '방어 카드', effect: '모든 패링이 강반격으로 바뀌고 반격 피해 +6. 잿불 내리치기 연계 가능.', refill: '일반 패링' },
  sera: { name: '철벽', needs: '가로 가드', effect: '첫 가로 가드 기력 −1. 가로 가드를 맞추면 반격 +6.', refill: '가로 가드로 방어' },
  ines: { name: '잔영', needs: 'CONNECT', effect: '연결된 중심을 맞추면 반격 +6. 서로 다른 두 중심을 막으면 다음 기력 +1.', refill: '연결 중심 방어 또는 장판 회피' },
  liv: { name: '장력', needs: '십자 가드', effect: '첫 십자 중심 패링 확정. 십자 외곽을 맞추면 반격 +5.', refill: '십자 외곽 방어' },
};

const topic = word => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '은' : '는');

export function prepareFocus(state, plan, covers, errors) {
  if (!plan.focus) return null;
  const id = state.player.fighter;
  const reserve = RESERVES[id];
  if (state.pilot?.charge !== 2 || !reserve) {
    errors.push((reserve?.name ?? '전용 자원') + ' 두 칸을 모두 모아야 합니다.');
    return null;
  }
  const eligible = covers.filter(c => !c.def.precise);
  const row = covers.filter(c => c.def.shape === 'row');
  const cross = covers.filter(c => c.def.shape === 'cross');
  const required = { hero: eligible, karna: covers, sera: row, liv: cross }[id];
  if (required && !required.length) {
    errors.push(`${topic(reserve.name)} ${reserve.needs}와 함께 써야 합니다.`);
    return null;
  }
  const center = id === 'hero' ? eligible[0].zone : id === 'liv' ? cross[0].zone : null;
  return { id, center, cells: (id === 'liv' ? cross : row).flatMap(c => c.cells) };
}

export function chargeParries(focus, links, chances, errors) {
  if (!focus) return;
  if (focus.id === 'ines') {
    if (!links.length) errors.push('잔영에는 CONNECT가 필요합니다.');
    focus.cells = links.flat();
  }
  if (focus.center != null) chances[focus.center] = 1;
  const bonus = { sera: .35, ines: .5, liv: .25 }[focus.id] ?? 0;
  if (bonus) for (const z of new Set(focus.cells)) chances[z] = Math.min(1, chances[z] + bonus);
}

export function settleFocus(state, analysis, events) {
  const pilot = state.pilot;
  if (pilot?.charge == null) return;
  const id = state.player.fighter;
  const contacts = events.filter(e => e.type === 'shot' && (e.kind === 'guard' || e.kind === 'parry'));
  const linked = analysis.links.flat();
  if (analysis.focus) {
    pilot.charge = 0;
    if (id === 'ines' && new Set(contacts.filter(e => linked.includes(e.zone)).map(e => e.zone)).size >= 2) {
      pilot.focusEnergy = 1;
    }
    return;
  }
  const ordinary = contacts.filter(e => !e.precise);
  const shape = (shape, edge = false) => ordinary.some(e => analysis.covers.some(c =>
    c.def.shape === shape && c.cells.includes(e.zone) && (!edge || e.zone !== c.zone)));
  const bonus = {
    hero: ordinary.some(e => e.kind === 'parry') && analysis.move && !events.some(e => e.kind === 'hit'),
    karna: ordinary.some(e => e.kind === 'parry'),
    sera: shape('row'),
    ines: ordinary.some(e => linked.includes(e.zone)) || events.some(e => e.kind === 'evade'),
    liv: shape('cross', true),
  }[id];
  pilot.charge = Math.min(2, pilot.charge + (bonus ? 2 : ordinary.length ? 1 : 0));
}
