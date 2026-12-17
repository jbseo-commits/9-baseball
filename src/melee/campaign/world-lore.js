// 세계관 가안 (작가 수용 2026-12-14, 작가 정리 같은 날): "스무 걸음의 법".
// 바다 성의 첫 종은 초자연적인 존재다. 종이 울리면 남의 스무 걸음 안에 든 몸은 사람·짐승·기계 가리지 않고 굳는다.
// 그래서 칼이 닿는 거리의 싸움(근딜)이 쓸모를 잃었고, 모두가 스무 걸음 밖에서 쏘고 던진다. 섬의 종들은 첫 종에 답해 운다.
// 주인공만 종소리 속에서 굳지 않는다(첫 종이 되돌려 보낸 몸, journey.js). 적은 종을 지키도록 묶인 자, 다가오는 것이 두려운 생존자,
// 종이 울린 뒤 처음부터 멀리서 쏘는 몸으로 태어난 생물이다. 원정의 목적(첫 종까지)은 journey.js가 맡는다.
// 주인공 전생의 정체, 누가 종과 그들을 묶었는지, 연의 정체는 정하지 않는다 (docs/melee/WORLD-LORE.ko.md).

/** The opening, shown once before the roster: each slide is one painted place and one or two short lines. */
export const WORLD_INTRO = [
  { art: 'map', kicker: '잿빛 국경', lines: ['아주 오래전, 칼이 닿는 거리에서 사람이 사람을 베던 시대가 있었다.', '그 시대를 끝낸 것은 바다 성에서 울린 첫 종이었다.'] },
  { art: 'bell', kicker: '스무 걸음의 법', lines: ['종이 울리면, 남의 스무 걸음 안에 든 몸은 돌처럼 굳는다. 사람도, 짐승도, 기계도.', '섬의 종들이 첫 종에 답해 울었고, 사람들은 그것을 스무 걸음의 법이라 불렀다.'] },
  { art: 'kiln', kicker: '멀리서 사는 법', lines: ['칼은 쓸모를 잃었다. 사람들은 사거리 뒤에 숨어 살았다.', '종을 치던 망치도, 연을 날리던 실도, 가마의 불씨도 모두 멀리서 쏘는 무기가 되었다.'] },
  { art: 'road', kicker: '사선을 지키는 것들', lines: ['종을 지키도록 묶인 자들, 다가오는 것이 두려운 생존자들, 종이 울린 뒤 처음부터 쏘는 몸으로 태어난 생물들.', '그들은 이제 다가오는 모든 것을 쏜다. 누가 그들을 묶었는지는 아무도 말하지 않는다.'] },
  { art: 'gate', kicker: '한 걸음', lines: ['그리고 비 오는 밤, 폐허 관문 아래에서', '칼을 쥔 누군가가 다시 숨을 쉬었다. 종소리 속에서도 굳지 않는 몸으로.'] },
];

/** What a region's enemies are and why they shoot, said as the act begins. Falls back to the roster's one line. */
export const REGION_LORE = {
  BELL: ['관문을 지키던 순찰대와 신호 종. 쌍종이 울리면 관문 앞의 몸이 모두 굳고, 순찰대는 굳은 자를 쏜다.', '종소리 속에서 움직일 수 있는 건 너뿐이다. 굳은 사선을 걸어 들어가 종줄을 끊는다.'],
  KILN: ['종이 울린 뒤 식은 가마에서 태어난 생물들. 다가갈 수 없는 세상에서 처음부터 도기 껍질을 갈아 쏘는 몸으로 났다.', '불이 꺼진 가마는 다가오는 온기를 모두 적으로 여긴다.'],
  ASH: ['잿빛 시야를 헤쳐 가던 등불 행렬. 서로 곁에 설 수 없어 등불과 표지깃으로만 말을 건넨다.', '행렬은 아직도 누군가를 기다리며 걷는다.'],
};

/** A boss's line before the fight: [speaker or null for narration, text]. */
import { actGoal, rewakeLine } from './journey.js';

export const BOSS_LINES = {
  'BELL-B01': [null, '두 개의 종을 실은 수레가 관문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 그 안에 든 몸은 종소리에 굳는다. …왜 너는 움직이지?'],
  'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 그 속에서 섬의 마지막 불씨가 아직 탄다.', '…식은 흙 속에서, 낮은 울음이 끓어오른다.'],
  'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 등 안의 가마 불씨를 보고, 처음으로 걸음을 멈춘다.', '등불을 꺼뜨린 자는 행렬에 들 수 없다. 돌아가라, 칼잡이.'],
};

export function regionCut(stop, meta) {
  const region = stop?.region;
  if (!region) return null;
  const lines = REGION_LORE[region.id] ?? [region.worldLink];
  const again = stop.act === 0 ? rewakeLine(meta) : null;
  return { kicker: `${stop.act + 1}막 · ${region.zone}`, title: region.name, lines: again ? [again, ...lines] : lines, goal: actGoal(stop.act) };
}

export function bossCut(stop, enemy, fighter) {
  const line = BOSS_LINES[stop?.enemy];
  if (!line) return null;
  const [, narration, speech] = line;
  return { kicker: `${stop.act + 1}막 보스`, title: enemy?.name ?? stop.enemy, narration,
    speech: speech.replace('칼잡이', { karna: '대장장이', liv: '뱃사공', sera: '문지기', ines: '그림자' }[fighter] ?? '칼잡이'),
    enemy: stop.enemy, stake: actGoal(stop.act)?.prize };
}

/** The cut a stop opens with: an act's first stop introduces its region, an act's last stop its boss. */
export function stopCut(stop, enemy, meta, fighter) {
  if (!stop) return null;
  if (stop.endOfAct) return bossCut(stop, enemy, fighter);
  if (stop.index === 0) return regionCut(stop, meta);
  return null;
}

const SEEN = 'melee:lore-seen:v1';
const INTRO = 'melee:world-intro:v1';
function read(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}
export const cutKey = (seed, index, fighter, returns = 0) =>
  fighter ? `${fighter}:${returns}:${seed}:${index}` : `${seed}:${index}`;
export function cutSeen(key) { return read(SEEN).includes(key); }
export function markCutSeen(key) {
  try { localStorage.setItem(SEEN, JSON.stringify([...read(SEEN).filter((k) => k !== key)].slice(-40).concat(key))); } catch { /* replays next time */ }
}
export function introSeen() { try { return localStorage.getItem(INTRO) === '1'; } catch { return true; } }
export function markIntroSeen() { try { localStorage.setItem(INTRO, '1'); } catch { /* plays again next time */ } }
