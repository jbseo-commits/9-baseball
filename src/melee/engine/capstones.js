// Keyed by the same branch that selects the in-world mastery animation.
// These riders run once, only after the signature actually connected.
const paths = {
  'scarfBreak-breach': ['넘어간 거리마다 피해 5.', ({ distance }) => ({ damage: distance === 'far' ? 10 : 5 })],
  'scarfBreak-tempo': ['다음 턴 첫 가로 가드 무료.', () => ({ free: 'row' })],
  'ironPoint-rip': ['다음 턴 같은 부위를 막으면 일반탄 패링 확정.', ({ zone }) => ({ lock: [zone] })],
  'ironPoint-crush': ['다음 턴 처음 놓는 십자 전체 패링 +45%p.', () => ({ shape: 'cross', bonus: .45 })],
  'emberHew-crush': ['다음 턴 패링 반격 +6. 강화 한 장마다 2 추가.', ({ mods }) => ({ counter: 6 + mods * 2 })],
  'emberHew-rip': ['열기를 채우고 다음 턴 첫 한 부위 방어 무료.', () => ({ refill: 2, free: 'point' })],
  'haftBrace-guard': ['막은 화살 한 발마다 체력 2 추가 회복.', ({ caught }) => ({ heal: caught * 2 })],
  'haftBrace-tempo': ['다음 턴 첫 가로와 첫 십자 기력 각각 −1.', () => ({ discounts: ['row', 'cross'] })],
  'shieldHold-guard': ['다음 턴 가드한 모든 관통 피해 −6.', () => ({ pierce: 6 })],
  'shieldHold-tempo': ['막은 부위 하나마다 다음 턴 첫 피해 −3.', ({ zones }) => ({ ward: zones.length * 3 })],
  'shieldRush-breach': ['다음 턴 돌진한 줄에서 막은 한 발마다 반격 피해 +3.', ({ rowHits }) => ({ counter: 3 * rowHits })],
  'shieldRush-tempo': ['다음 턴 돌파·추격·일섬 기력 −1.', () => ({ mobility: 1 })],
  'crossRiposte-rip': ['잔영을 채우고 다음 턴 첫 연결 중심마다 패링 +35%p.', () => ({ refill: 2, pair: .35 })],
  'crossRiposte-retreat': ['다음 턴 엇갈린 두 부위를 막으면 일반탄 패링 확정.', ({ zone, fromZone }) => ({ lock: [zone, fromZone] })],
  'shadowStep-breach': ['다음 턴 피한 장판 수만큼 먼저 놓은 카드의 중심 패링 확정.', ({ evades }) => ({ slip: evades })],
  'shadowStep-guard': ['다음 턴 지면 공격은 기력 소모 없이 자동 회피.', () => ({ dodge: true })],
  'hookReap-crush': ['다음 턴 휩쓴 높이의 일반탄을 막으면 패링 확정.', ({ zone }) => ({ row: Math.floor(zone / 3) })],
  'hookReap-rip': ['다음 턴 반격에 이번 패링 한 번마다 피해 +4.', ({ parries }) => ({ counter: 4 * parries })],
  'hookBind-guard': ['다음 턴 첫 십자 무료. 중심의 일반탄 패링 확정.', () => ({ free: 'cross', pin: true })],
  'hookBind-retreat': ['한 거리 물러서며 다음 연사를 단발로 제한.', () => ({ stagger: true })],
};

export const capstoneText = key => paths[key]?.[0];

export function resolveArt(kind, mastery, trigger, analysis, events, distance) {
  if (!mastery) return null;
  const key = kind + '-' + mastery.mode;
  const path = paths[key];
  if (!path) return null;
  const shots = events.filter(e => e.type === 'shot');
  const catches = shots.filter(e => e.kind === 'parry' || e.kind === 'guard');
  return { key, ...path[1]({
    ...trigger, distance, mods: analysis.mods.length, caught: catches.length,
    zones: [...new Set(catches.map(e => e.zone))],
    parries: catches.filter(e => e.kind === 'parry').length,
    rowHits: catches.filter(e => Math.floor(e.zone / 3) === Math.floor(trigger.zone / 3)).length,
    evades: shots.filter(e => e.kind === 'evade').length,
  }) };
}

export function applyArtParries(art, covers, links, chances) {
  if (!art) return;
  const shape = covers.find(c => c.def.shape === (art.shape ?? 'cross'));
  if (art.slip) for (const c of covers.filter(c => !c.def.precise).slice(0, art.slip)) chances[c.zone] = 1;
  for (const cover of covers) for (const zone of cover.cells) {
    if (art.lock?.includes(zone) || art.row === Math.floor(zone / 3) || (art.pin && shape?.zone === zone)) chances[zone] = 1;
  }
  const add = (zone, n) => { chances[zone] = Math.min(1, chances[zone] + n); };
  if (art.bonus && shape) for (const zone of shape.cells) add(zone, art.bonus);
  if (art.pair && links.length) for (const zone of links[0]) add(zone, art.pair);
}

export function artDiscounts(art, discounts) {
  if (art?.free) discounts[art.free] = Number.MAX_SAFE_INTEGER;
  for (const shape of art?.discounts ?? []) discounts[shape] = (discounts[shape] ?? 0) + 1;
}
