// 세계관 가안 (작가 수용 2026-12-14): "스무 걸음의 법".
// 칼이 닿는 거리의 시대를 종루가 끝냈고, 스무 걸음 안으로 다가가는 자에게는 종이 울리고 망루가 쏜다.
// 사람들은 사거리 뒤에 숨어 살며 생업 도구를 원거리 무기로 바꿨고, 법을 지키도록 묶인 사람·버려진 기계·깨어난 생물이
// 지금의 적이다. 원정의 목적(첫 종까지)은 journey.js가 맡는다. 환생의 원인, 누가 그들을 묶었는지, 세계의 최종 진실은 정하지 않는다 (docs/melee/WORLD-LORE.ko.md).

/** The opening, shown once before the roster: each slide is one painted place and one or two short lines. */
export const WORLD_INTRO = [
  { art: 'map', kicker: '잿빛 국경', lines: ['아주 오래전, 칼이 닿는 거리에서 사람이 사람을 베던 시대가 있었다.', '그 시대를 끝낸 것은 종이었다.'] },
  { art: 'bell', kicker: '스무 걸음의 법', lines: ['국경의 종루는 법을 하나 세웠다. 누구도 남에게 스무 걸음 안으로 다가가지 말 것.', '선을 넘는 자가 있으면 종이 울리고, 망루가 쏜다.'] },
  { art: 'kiln', kicker: '멀리서 사는 법', lines: ['사람들은 사거리 뒤에 숨어 살았다.', '종을 치던 망치도, 연을 날리던 실도, 가마의 불씨도 모두 멀리서 쏘는 무기가 되었다.'] },
  { art: 'road', kicker: '사선을 지키는 것들', lines: ['법을 지키라고 묶인 사람들, 버려진 기계, 식은 가마에서 깨어난 생물.', '그들은 이제 다가오는 모든 것을 쏜다. 누가 그들을 묶었는지는 아무도 말하지 않는다.'] },
  { art: 'gate', kicker: '한 걸음', lines: ['그리고 비 오는 밤, 폐허 관문 아래에서', '칼을 쥔 누군가가 다시 숨을 쉬었다.'] },
];

/** What a region's enemies are and why they shoot, said as the act begins. Falls back to the roster's one line. */
export const REGION_LORE = {
  BELL: ['관문을 지키던 순찰대와 신호 종. 관문이 닫힌 뒤에도 종은 멈추지 않았다.', '종이 울리기 전에 다가가 줄을 끊는다.'],
  KILN: ['식어 버린 가마에서 깨어난 생물들. 도기 껍질을 갈아 갑옷과 탄으로 쓴다.', '불이 꺼진 가마는 다가오는 온기를 모두 적으로 여긴다.'],
  ASH: ['잿빛 시야를 헤쳐 가던 등불 행렬. 등불과 표지깃은 이제 조준과 경계의 신호다.', '행렬은 아직도 누군가를 기다리며 걷는다.'],
};

/** A boss's line before the fight: [speaker or null for narration, text]. */
import { actGoal } from './journey.js';

export const BOSS_LINES = {
  'BELL-B01': [null, '두 개의 종을 실은 수레가 관문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 그 법을 어긴 자에게는 두 번 울린다.'],
  'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 그 속에서 섬의 마지막 불씨가 아직 탄다.', '…식은 흙 속에서, 낮은 울음이 끓어오른다.'],
  'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 등 안의 가마 불씨를 보고, 처음으로 걸음을 멈춘다.', '등불을 꺼뜨린 자는 행렬에 들 수 없다. 돌아가라, 칼잡이.'],
};

export function regionCut(stop) {
  const region = stop?.region;
  if (!region) return null;
  return { kicker: `${stop.act + 1}막 · ${region.zone}`, title: region.name, lines: REGION_LORE[region.id] ?? [region.worldLink], goal: actGoal(stop.act) };
}

export function bossCut(stop, enemy) {
  const line = BOSS_LINES[stop?.enemy];
  if (!line) return null;
  const [, narration, speech] = line;
  return { kicker: `${stop.act + 1}막 보스`, title: enemy?.name ?? stop.enemy, narration, speech, enemy: stop.enemy, stake: actGoal(stop.act)?.prize };
}

/** The cut a stop opens with: an act's first stop introduces its region, an act's last stop its boss. */
export function stopCut(stop, enemy) {
  if (!stop) return null;
  if (stop.endOfAct) return bossCut(stop, enemy);
  if (stop.index === 0) return regionCut(stop);
  return null;
}

const SEEN = 'melee:lore-seen:v1';
const INTRO = 'melee:world-intro:v1';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; } };
export const cutKey = (seed, index) => `${seed}:${index}`;
export function cutSeen(key) { return read(SEEN).includes(key); }
export function markCutSeen(key) {
  try { localStorage.setItem(SEEN, JSON.stringify([...read(SEEN).filter((k) => k !== key)].slice(-40).concat(key))); } catch { /* replays next time */ }
}
export function introSeen() { try { return localStorage.getItem(INTRO) === '1'; } catch { return true; } }
export function markIntroSeen() { try { localStorage.setItem(INTRO, '1'); } catch { /* plays again next time */ } }
