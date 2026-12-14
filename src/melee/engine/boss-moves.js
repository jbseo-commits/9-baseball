const native = (source = 0) => ({ kind: 'native', source });
const straight = (zone) => ({ kind: 'straight', zones: [zone] });
const arc = (zone) => ({ kind: 'arc', zones: [zone] });
const pierce = (zone) => ({ kind: 'pierce', zones: [zone] });
const ground = (...zones) => ({ kind: 'ground', zones });

export const BOSS_MOVES = {
  'BELL-B01': {
    moves: [
      ['첫 울림', native()],
      ['맞종', arc(0), straight(2)],
      ['종설 찌르기', pierce(4)],
      ['깨진 종좌', ground(6, 7), straight(3)],
      ['여운 사격', straight(1), pierce(7)],
    ],
    specials: [
      { name: '침묵의 쇠테', rule: 'precise', beats: [pierce(4), arc(0), arc(2)] },
      { name: '두 종의 공명', rule: 'evade', beats: [ground(6, 8), straight(7), straight(5)] },
    ],
  },
  'KITE-B01': {
    moves: [
      ['상승풍 쌍침', native(), { ...straight(2), poseSource: 1 }],
      ['절벽 하강', arc(1), straight(7)],
      ['끊어진 연줄', straight(3), arc(8)],
      ['풍혈 관통', pierce(2)],
      ['사선 끌기', arc(0), straight(5), straight(8)],
    ],
    specials: [
      { name: '돌개바람 매듭', rule: 'connect', beats: [arc(1), straight(4), arc(7)] },
      { name: '깃 끝 낙하', rule: 'precise', beats: [straight(2), arc(6), pierce(5)] },
    ],
  },
  'REEL-B01': {
    moves: [
      ['쌍실 왕복', native()],
      ['상하 감기', arc(2), straight(5), straight(8)],
      ['감개축 관통', pierce(1)],
      ['바닥 줄 엮기', ground(6, 8), straight(4)],
      ['실패치 압박', straight(3), pierce(6)],
    ],
    specials: [
      { name: '돌아갈 실 끊기', rule: 'precise', beats: [straight(0), native()] },
      { name: '쌍실 교차망', rule: 'evade', beats: [ground(6, 8), arc(3), pierce(5)] },
    ],
  },
  'KILN-B01': {
    moves: [
      ['두 화구', native(), native(1)],
      ['가마턱 도탄', straight(6), arc(8)],
      ['불씨 촘촘히', arc(1), arc(4), arc(7)],
      ['가마문 관통', pierce(3), straight(5)],
      ['타오른 벽돌', ground(7), arc(2)],
    ],
    specials: [
      { name: '넘친 화구', rule: 'evade', beats: [ground(7, 8), arc(1), arc(5)] },
      { name: '불씨 심지 꺾기', rule: 'precise', beats: [pierce(1), straight(6), straight(8)] },
    ],
  },
  'SCRIPT-B01': {
    moves: [
      ['접지 낙점', native(), { ...straight(3), poseSource: 1 }],
      ['먹줄 사선', straight(2), straight(6)],
      ['금단 구절', pierce(5)],
      ['바닥 인장', ground(6, 7), straight(1)],
      ['겹쳐 쓴 문장', arc(0), pierce(4), arc(8)],
    ],
    specials: [
      { name: '닫히는 접지', rule: 'connect', beats: [straight(4), pierce(1), straight(7)] },
      { name: '잉크 번짐', rule: 'evade', beats: [ground(6, 7), straight(0), arc(3)] },
    ],
  },
  'GLASS-B01': {
    moves: [
      ['두 줄 반사', native(), native(1)],
      ['깨진 격자', straight(3), arc(5)],
      ['날 세운 굴절', pierce(2), straight(4)],
      ['흩어진 파편', arc(0), arc(7), straight(8)],
      ['유리틈 직사', straight(1), pierce(5)],
    ],
    specials: [
      { name: '수렴점 균열', rule: 'precise', beats: [pierce(4), straight(0), straight(2)] },
      { name: '세 면 반사', rule: 'connect', beats: [straight(5), arc(2), arc(8)] },
    ],
  },
  'ROOT-B01': {
    moves: [
      ['문턱 뿌리', native()],
      ['움트는 가지', arc(0), straight(3)],
      ['묵은 가시', pierce(7), straight(1)],
      ['뿌리 밀물', ground(7, 8), straight(5)],
      ['삼중 가지', straight(2), arc(4), straight(6)],
    ],
    specials: [
      { name: '엉킨 발목뿌리', rule: 'evade', beats: [ground(6, 7), arc(0), arc(8)] },
      { name: '뿌리목 가르기', rule: 'connect', beats: [straight(4), pierce(7), straight(6)] },
    ],
  },
  'ASH-B01': {
    moves: [
      ['행렬 선두', native()],
      ['재등 그늘', arc(2), straight(3)],
      ['바람 탄 잿불', arc(1), arc(5)],
      ['탄재 자국', ground(6, 8), straight(4)],
      ['불씨 역풍', straight(0), pierce(8), straight(7)],
    ],
    specials: [
      { name: '타는 발자국', rule: 'evade', beats: [ground(7, 8), arc(0), straight(2)] },
      { name: '선두 등불 소등', rule: 'precise', beats: [pierce(1), arc(7), straight(4)] },
    ],
  },
  'TIDE-B01': {
    moves: [
      ['조수의 포말', native(), { ...straight(4), poseSource: 1 }],
      ['사선 물살', arc(0), straight(8)],
      ['밀물 홈', ground(6, 7), arc(5)],
      ['쏟아지는 염수', straight(5), straight(4), straight(3)],
      ['역류 관통', pierce(7), arc(2)],
    ],
    specials: [
      { name: '염수 문턱 넘기', rule: 'evade', beats: [ground(6, 8), straight(4), arc(7)] },
      { name: '쌍물살 연결', rule: 'connect', beats: [straight(4), arc(3), pierce(5)] },
    ],
  },
  'NAIL-B01': {
    moves: [
      ['첫째 침목', native(), { ...straight(4), poseSource: 1 }],
      ['철쐐기 튐', straight(6), arc(4)],
      ['눌러 찍기', pierce(5), straight(8)],
      ['철길 균열', ground(7, 8), straight(1)],
      ['이어 박기', straight(0), straight(3), pierce(6)],
    ],
    specials: [
      { name: '쐐기 축 파단', rule: 'precise', beats: [pierce(4), straight(1), straight(7)] },
      { name: '침목 도미노', rule: 'evade', beats: [ground(6, 7), straight(3), arc(5)] },
    ],
  },
};
