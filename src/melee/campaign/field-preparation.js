import { BOSS_MOVES } from '../engine/boss-moves.js';
import { ENCOUNTER_MOVES } from '../engine/encounter-moves.js';
import { ZONE_IDS, shapeCells } from '../engine/zones.js';
import { ENEMIES } from './route.js';

const FIELD_CARDS = {
  ground: { entry: 'assist+', label: '장판과 후속 사격', advice: '장판은 회피하고, 1기력으로 후속 사격 한 부위를 방어한다.' },
  split: { entry: 'cut+', label: '높이가 다른 사격', advice: '십자가 겹치는 부위를 찾아 위아래 사격을 함께 받는다.' },
  row: { entry: 'wide+', label: '가로 연사', advice: '한 줄을 가드해 여러 발에 대응한다.' },
  pierce: { entry: 'precise+', label: '관통탄', advice: '관통탄의 확정 조준 칸을 정밀 패링한다.' },
};

export function fieldBriefing(stop) {
  const enemy = ENEMIES[stop?.enemy];
  if (!enemy) return null;
  const boss = BOSS_MOVES[enemy.id];
  const moves = (boss?.moves ?? ENCOUNTER_MOVES[enemy.id] ?? []).map(([, ...beats]) => beats);
  const packets = [...moves, ...(boss?.specials.map(({ beats }) => beats) ?? [])];
  const shots = packets.flat();
  const attacks = [];
  if (shots.some(({ kind }) => kind === 'ground')) attacks.push('ground');
  if (stop.act > 0 || shots.some(({ kind }) => kind === 'pierce')) attacks.push('pierce');
  const volleys = moves.map((beats) => beats.filter(({ kind }) => kind !== 'ground').flatMap(({ zones = [] }) => zones));
  const heightCount = (zones) => new Set(zones.map((zone) => Math.floor(zone / 3))).size;
  const rows = volleys.filter((zones) => zones.length > 1 && heightCount(zones) === 1).length;
  const splits = volleys.filter((zones) => heightCount(zones) > 1);
  const crossable = splits.filter((zones) => ZONE_IDS.some((center) => {
    const covered = shapeCells('cross', center);
    return heightCount(zones.filter((zone) => covered.includes(zone))) > 1;
  })).length;
  if (splits.length) attacks.push('split');
  if (rows > 0) attacks.push('row');
  const approach = stop.distance ?? 'far';
  const main = approach === 'close' && attacks.includes('ground') ? 'ground'
    : rows >= crossable && rows > 0 ? 'row'
      : crossable > 1 ? 'split'
        : attacks.includes('pierce') ? 'pierce' : attacks[0] ?? 'row';
  return { name: enemy.name, marks: attacks.map((id) => FIELD_CARDS[id].label), ...FIELD_CARDS[main] };
}
