import { ACT_HOMES, HIDDEN_ROAD, tracedRoad } from './expedition.js';

// In-run titles and a second effect on the first boss relic. Everything
// follows from recorded picks, so reloads cannot stack a reward.
const vows = {
  hero: {
    name: '종줄의 검사', effect: '정밀 반격 피해 +4',
    line: '연이 칼집에 흰 실을 맨다. “돌아오는 길은 내가 잡고 있을게.”',
    returnLine: '검은 검사가 칼집의 실을 두 번 당긴다. 저편에서 한 번, 작은 손이 당겨 온다.',
  },
  liv: {
    name: '매듭의 추적자', effect: '서로 다른 높이에 방어를 놓으면 반격 피해 +3',
    line: '“이 매듭, 어디서 본 것 같아.” 연이 내민 흰 실 끝을 리브가 나루의 매듭 옆에 나란히 묶는다.',
    returnLine: '관문 돌계단에 빈 등불 하나가 켜져 있다. 리브가 남긴 매듭 옆에 연이 서툰 매듭을 세 개 더 지어 놓았다.',
  },
  karna: {
    name: '잿불 대장장이', effect: '강반격 카드를 쓰면 반격 피해 +5',
    line: '연이 구겨진 쇠테를 건넨다. 카르나는 무릎을 꿇고 쇠테를 아이 손목에 맞춘다.',
    returnLine: '카르나가 보낸 작은 쇠테에서 맑은 소리가 난다. 연이 빗방울을 받아 연주하고 있다.',
  },
  sera: {
    name: '흰 선의 문지기', effect: '가로 방어 범위를 맞추면 반격 +2',
    line: '“다 왔어?” 세라가 묻는다. 연은 고개를 젓고 마지막 한 명의 이름을 부른다.',
    returnLine: '방패 안쪽 명단에 글씨 한 줄이 늘었다. 연이 마지막 칸에 세라의 이름을 새겼다.',
  },
  ines: {
    name: '실그림자', effect: 'CONNECT가 있으면 반격 피해 +4',
    line: '이네스가 실을 걸자 연이 반대편 끝을 물속에 숨긴다. “이제 두 사람이 지나간 줄 모를 거야.”',
    returnLine: '등잔이 비춘 벽에 그림자가 둘이다. 이번에는 이네스가 먼저 손을 흔든다.',
  },
};

export function riverBond(run) {
  if (run?.index < 7 || !tracedRoad(run?.route) || run?.route?.[7] !== HIDDEN_ROAD) return null;
  const vow = vows[run.fighter];
  if (!vow) return null;
  const relic = run.relics?.find(id => ['fractured-bell', 'ashplate', 'thorn-knot'].includes(id));
  return { ...vow, relic };
}

export function routeWhisper(picked, fighter, run) {
  if (run?.regions && !run.regions.every((id, i) => id === ACT_HOMES[i])) return null;
  if (run && picked === 'KILN-E03' && run.route?.[4] !== 'KILN-N02') return null;
  if (picked === 'KILN-N02') return '연의 흰 실이 재받이 잔교로 이어진다';
  if (picked === 'KILN-E03') return '연의 실을 따라가면 3막에 숨은 나루터가 열린다';
  if (picked === HIDDEN_ROAD) return '연과의 약속 · ' + (vows[fighter]?.name ?? '숨은 길');
  return null;
}
