// 세계관 가안 (작가 수용 2026-12-14, 작가 정리 같은 날): "스무 걸음의 법".
// 바다 성의 첫 종은 초자연적인 존재다. 종이 울리면 남의 스무 걸음 안에 든 몸은 사람·짐승·기계 가리지 않고 굳는다.
// 그래서 칼이 닿는 거리의 싸움(근딜)이 쓸모를 잃었고, 모두가 스무 걸음 밖에서 쏘고 던진다. 섬의 종들은 첫 종에 답해 운다.
// 주인공만 종소리 속에서 굳지 않는다(첫 종이 되돌려 보낸 몸, journey.js). 적은 종을 지키도록 묶인 자, 다가오는 것이 두려운 생존자,
// 종이 울린 뒤 처음부터 멀리서 쏘는 몸으로 태어난 생물이다. 원정의 목적(첫 종까지)은 journey.js가 맡는다.
// 주인공 전생의 정체, 누가 종과 그들을 묶었는지, 연의 정체는 정하지 않는다 (docs/melee/WORLD-LORE.ko.md).

/** The opening, shown once before the roster: each slide is one painted place and one or two short lines. */
export const WORLD_INTRO = [
  { art: 'map', kicker: '닿을 수 없는 시대', lines: ['한때 칼과 칼이 맞닿던 시대가 있었다.', '그러나 붉은 종이 울린 밤 이후 검술은 금지되었고, 바다 성의 첫 종이 그 시대를 끝냈다.'] },
  { art: 'bell', kicker: '스무 걸음의 법', lines: ['종이 울리면, 남의 스무 걸음 안에 든 몸은 돌처럼 굳는다. 사람도, 짐승도, 기계도.', '사람들은 벽의 흰 선 아래로 고개를 숙이고, 그것을 스무 걸음의 법이라 불렀다.'] },
  { art: 'kiln', kicker: '남겨진 것들', lines: ['칼은 쓸모를 잃었다. 종을 치던 망치도, 가마의 불씨도 모두 멀리서 쏘는 무기가 되었다.', '가까이 서지 않는 세상에서, 누군가의 이름은 조용히 명부에서 지워졌다.'] },
  { art: 'road', kicker: '사선을 지키는 자들', lines: ['관문을 지키도록 묶인 사수들, 다가오는 온기를 두려워하는 자들.', '그들은 스무 걸음 안으로 들어오는 모든 것을 쏜다. 누가 그들을 묶었는지는 아무도 말하지 않는다.'] },
  { art: 'gate', kicker: '한 걸음', lines: ['그리고 비 오는 밤, 폐허 관문 아래에서—', '칼을 쥔 누군가는 낯선 몸으로, 또 누군가는 잊힌 이름을 안고 굳지 않는 몸으로 다시 숨을 쉬었다.'] },
];

/** What a region's enemies are and why they shoot, said as the act begins. Falls back to the roster's one line. */
export const REGION_LORE = {
  BELL: ['관문을 지키던 순찰대와 신호 종. 쌍종이 울리면 관문 앞의 몸이 모두 굳고, 순찰대는 굳은 자를 쏜다.', '종소리 속에서 움직일 수 있는 건 너뿐이다. 굳은 사선을 걸어 들어가 종줄을 끊는다.'],
  KILN: ['종이 울린 뒤 식은 가마에서 태어난 생물들. 다가갈 수 없는 세상에서 처음부터 도기 껍질을 갈아 쏘는 몸으로 났다.', '불이 꺼진 가마는 다가오는 온기를 모두 적으로 여긴다.'],
  ASH: ['잿빛 시야를 헤쳐 가던 등불 행렬. 서로 곁에 설 수 없어 등불과 표지깃으로만 말을 건넨다.', '행렬은 아직도 누군가를 기다리며 걷는다.'],
};

/** Chapter-1 bridge from each fighter's gate prologue into Act 1 (승인 2026-12-21). */
export const FIGHTER_REGION_LORE = {
  hero: {
    BELL: [
      '관문 본문을 막아선 쌍종과 순찰대. 종이 울리는 한 스무 걸음 안쪽은 사선이고, 본문 안쪽 사람들은 나오지 못한다.',
      '사수가 알아본 검의 문양, 그리고 손에 남은 낯선 흉터. 답을 찾으려면 이 사선을 정면으로 걸어 들어가는 수밖에 없다.',
    ],
    KILN: [
      REGION_LORE.KILN[0],
      '식은 가마 언덕 너머에도 문설주와 같은 빗금이 이어져 있다. 불씨를 얻어야 다음 진실로 걸어 들어간다.',
    ],
    ASH: [
      REGION_LORE.ASH[0],
      '등불 행렬이 막은 다리 끝 바다 성에 첫 종이 있다. 이 검이 누구의 것이었는지, 그 앞에서 끝을 본다.',
    ],
  },
  liv: {
    BELL: [
      '관문 본문을 막아선 쌍종과 순찰대. 이송 기록의 이름은 비어 있었지만, 유품과 같은 인장이 본문 너머를 가리키고 있다.',
      '모두가 잊어버린 이름이라도, 유품이 남아 있는 한 길은 아직 끝나지 않았다.',
    ],
    KILN: [
      REGION_LORE.KILN[0],
      '이송 수레의 바퀴 자국이 식은 가마 언덕을 지나간다. 불씨를 얻지 못하면 그 뒤를 쫓을 수 없다.',
    ],
    ASH: [
      REGION_LORE.ASH[0],
      '지워진 이송 기록의 끝은 다리 너머 바다 성을 가리킨다. 불이 꺼지기 전에, 그곳까지 닿아야 한다.',
    ],
  },
  karna: {
    BELL: [
      '관문 본문을 막아선 쌍종과 순찰대. 사수의 발목을 묶던 쇠테에 찍힌 각인은 분명 내 작업장의 것이었다.',
      '쇠테를 실은 수레가 본문 너머 북쪽으로 향했다. 주문한 자에게 값을 돌려주러 간다.',
    ],
  },
  sera: {
    BELL: [
      '관문 본문을 막아선 쌍종과 순찰대. 흰 선을 따라 여기까지 온 피난민들이 아직 본문 안쪽에 남아 있다.',
      '방패 뒤에는 사선이 닿지 않는다. 남은 이름을 모두 부를 때까지 이 걸음을 멈추지 않는다.',
    ],
  },
  ines: {
    BELL: [
      '관문 본문을 막아선 쌍종과 순찰대. 문 안의 연이 기억하던 암호 박자는 사라진 인계책의 것이었다.',
      '화살촉의 각인도, 두 번 뒤 한 번의 박자도 모두 본문 너머로 이어져 있다. 이번엔 내가 먼저 답하러 간다.',
    ],
  },
};

/** A boss's line before the fight: [speaker or null for narration, text]. */
import { actGoal, rewakeLine } from './journey.js';

export const BOSS_LINES = {
  'BELL-B01': [null, '두 개의 종을 실은 수레가 관문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 그 안에 든 몸은 종소리에 굳는다. …왜 너는 움직이지?'],
  'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 그 속에서 섬의 마지막 불씨가 아직 탄다.', '…식은 흙 속에서, 낮은 울음이 끓어오른다.'],
  'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 등 안의 가마 불씨를 보고, 처음으로 걸음을 멈춘다.', '등불을 꺼뜨린 자는 행렬에 들 수 없다. 돌아가라, 칼잡이.'],
};

export const FIGHTER_BOSS_LINES = {
  hero: {
    'BELL-B01': [null, '두 개의 종을 실은 수레가 본문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 그 안에 든 몸은 모두 멈춘다. …그 금지된 검을 들고, 어떻게 걸어오는 거지?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 타오르는 불씨 빛에 장검의 문양과 손등의 흉터가 동시에 비친다.', '…식은 흙 속에서 낮은 울음이 끓어오른다. 이 불씨를 가져가야 다음 빗금의 끝을 본다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 등 안의 불씨와 장검의 문양을 번갈아 본다.', '불씨를 품고도 검을 내려놓지 않는군. …그 문양을 들고 다리를 건너려는 칼잡이는, 네가 처음이 아니다.'],
  },
  liv: {
    'BELL-B01': [null, '두 개의 종을 실은 수레가 본문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 여기 기록에 없는 이름은 처음부터 없던 것이다. …누구를 찾으러 걸어오는 거지?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 꺼지지 않은 마지막 불씨 너머로, 식은 재 위에 남은 수레 자국이 보인다.', '…낮은 울음이 가마 속에서 울린다. 불이 꺼지기 전에 돌아온다고 했어. 이 불씨, 여기서 가져가겠어.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 네 손에 매달린 유품의 매듭을 보고 처음으로 걸음을 멈춘다.', '이 행렬엔 이름 없는 등불만 남는다. 지워진 이름을 부르며 다리를 건너려는 추적자는 돌려보내라.'],
  },
  karna: {
    'BELL-B01': [null, '두 개의 종을 실은 수레가 본문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 네가 만든 쇠테가 이 관문을 묶고 있다. …대장장이, 제 손으로 벼린 법을 깨려는 거냐?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 대장간 화덕보다 오래된 불씨 냄새가 젖은 공기 사이로 번진다.', '…식은 흙 속에서 낮은 울음이 끓어오른다. 식은 쇠를 다시 달굴 불이로군. 한 줌만 빌려 가겠다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 도끼 자루의 각인을 보자 행렬장의 등잔이 낮게 떨린다.', '관문의 쇠를 벼린 대장장이가 이제 와 다리를 건너려 하는가. 값을 치르겠다면, 이 행렬부터 넘어라.'],
  },
  sera: {
    'BELL-B01': [null, '두 개의 종을 실은 수레가 본문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 허가받지 않은 방패는 이 관문을 넘지 못한다. …아직도 세어야 할 이름이 남았나?'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 행렬로를 건너려면 저 등가마의 불빛을 방패 앞에 밝혀야 한다.', '…가마가 낮게 울며 열기를 뿜는다. 불이 없으면 뒤따르는 길도 어둡지. 여기서 받아 간다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 등불 대신 방패를 앞세운 걸음에 행렬 전체가 멈춰 선다.', '남을 등 뒤에 세우고 다리를 건널 수는 없다. 돌아가라, 문지기. 여긴 혼자만 지나가는 길이다.'],
  },
  ines: {
    'BELL-B01': [null, '두 개의 종을 실은 수레가 본문을 막아선다. 망치가 윗종 쪽으로 천천히 올라간다.', '스무 걸음. 그림자도 종소리 아래서는 멈춘다. …그 암호를 아는 자가 아직 남아 있었군.'],
    'KILN-B01': [null, '가마 어미가 등의 가마를 세운다. 가마 틈새로 새어 나오는 불빛이 벼랑 너머 행렬로의 길을 비춘다.', '…식은 흙 속에서 낮은 울음이 끓어오른다. 불씨 하나면 충분해. 행렬 너머로 건너갈 몫만 챙긴다.'],
    'ASH-B01': [null, '꺼진 등불들 맨 앞에서, 행렬장이 등잔틀을 세운다. 발소리 없이 다가오는 두 칼을 향해 등잔틀을 겨눈다.', '표지깃도, 등불도 없이 박자만으로 길을 찾는 그림자군. 그 암호를 아는 자는 다리 너머로 보낼 수 없다.'],
  },
};

export function regionCut(stop, meta, fighter) {
  const region = stop?.region;
  if (!region) return null;
  const lines = FIGHTER_REGION_LORE[fighter]?.[region.id] ?? REGION_LORE[region.id] ?? [region.worldLink];
  const again = stop.act === 0 ? rewakeLine(meta) : null;
  return { kicker: `${stop.act + 1}막 · ${region.zone}`, title: region.name, lines: again ? [again, ...lines] : lines, goal: actGoal(stop.act) };
}

export function bossCut(stop, enemy, fighter) {
  const line = FIGHTER_BOSS_LINES[fighter]?.[stop?.enemy] ?? BOSS_LINES[stop?.enemy];
  if (!line) return null;
  const [, narration, speech] = line;
  return { kicker: `${stop.act + 1}막 보스`, title: enemy?.name ?? stop.enemy, narration,
    speech: speech.replace('칼잡이', { karna: '대장장이', liv: '추적자', sera: '문지기', ines: '그림자' }[fighter] ?? '칼잡이'),
    enemy: stop.enemy, stake: actGoal(stop.act)?.prize };
}

/** The cut a stop opens with: an act's first stop introduces its region, an act's last stop its boss. */
export function stopCut(stop, enemy, meta, fighter) {
  if (!stop) return null;
  if (stop.endOfAct) return bossCut(stop, enemy, fighter);
  if (stop.index === 0) return regionCut(stop, meta, fighter);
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
