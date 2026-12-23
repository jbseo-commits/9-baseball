// The road changes with the seed. Only the last encounter of each act is
// fixed. The first line is something visible here, the second a decision
// by the traveller. Neither the lamp nor its ribbon is a combat item.
const roads = {
  KILN: [
    '식은 가마에 손을 대자, 도기 틈에서 작은 이빨이 돋았다.',
    '칼에 새겨진 빗금이 여기에도 있군. 이쪽 가마엔 불이 남았을까?',
    '이송 수레가 여기서 꺾였네. 가마까지 자국을 따라가자.',
  ],
  REEL: [
    '물에 잠긴 공방에서 줄이 올라왔다. 끝에 달린 건 빈 등잔이었다.',
    '이 사람들도 불을 찾았군. 가마 어미한테 가 보자.',
    '이걸 건지려고 저 깊이까지… 가마에 불씨가 남아 있어야 할 텐데.',
  ],
  KITE: [
    '맞은편 벼랑에서 연 하나가 날아왔다. 꼬리에 그을린 심지가 묶여 있다.',
    '심지는 구했어. 저 바람을 뚫고 가마까지 가면 돼.',
    '배에선 소매로 바람을 막았지. 가마 불씨를 옮길 땐 네가 좀 도와줘.',
  ],
  SCRIPT: [
    '필경사가 둑에 먹줄을 튕겼다. 등잔을 내려놓자 두 줄을 더 그었다.',
    '빈 등잔은 여기까지란 말이지. 가마 어미가 있는 쪽은 어딘가.',
    '뱃길도 저렇게 지우던데. 가마까지 가는 길 하나는 남겨 줄래?',
  ],
  GLASS: [
    '채석장에 불빛이 수백 개나 떴다. 손으로 해를 가리니 하나도 남지 않았다.',
    '거울이었나. 불씨를 얻으려면 결국 가마까지 가야겠군.',
    '하나쯤은 배인 줄 알았어. 가마에서 불을 얻으면 내가 먼저 신호를 보낼게.',
  ],
  ASH: [
    '재 속으로 불씨를 비추자, 맨 뒤에 선 사람이 꺼진 등을 들어 보였다.',
    '등잔에 새긴 빗금이 내 검의 문양과 같아. 다리 너머에서 온 건가?',
    '이송 기록에 나온 다리가 저기야. 나루야, 조금만 더 기다려.',
  ],
  ROOT: [
    '뿌리 사이에 등불을 비췄다. 묻혀 있던 돌계단이 한 단씩 드러났다.',
    '뿌리가 계단을 통째로 삼켰군. 이 위가 다리로 가는 길이다.',
    '나루야, 발밑 조심해. 다리까진… 아, 또 혼잣말을 했네.',
  ],
  TIDE: [
    '물이 빠지자 등불 아래로 두 줄의 발자국이 드러났다. 돌아온 자국은 없다.',
    '다리 쪽으로 갔군. 첫 종이 울리기 전에 따라잡자.',
    '물때를 놓쳤구나. 다리 아래서 기다려. 내가 불을 비출 테니.',
  ],
  NAIL: [
    '침목 하나에 못이 반쯤 박혀 있다. 옆에는 손때 묻은 망치가 두 자루.',
    '둘이 놓던 길이었나. 다리 건너 첫 종을 멎게 하면 마저 놓을 수 있겠지.',
    '배 한 척 짤 만큼 남았네. 다리에서 길이 막히면 물로 가자.',
  ],
};

export function lampScene(stop, fighter) {
  if (fighter !== 'hero' && fighter !== 'liv') return null;
  const lines = roads[stop.region?.id];
  if (!lines || !stop.act) return null;
  const lit = stop.act === 2;
  return {
    fighter, lit, detail: lines[0], speaker: fighter === 'liv' ? '리브' : '검은 검사',
    voice: lines[fighter === 'liv' ? 2 : 1],
    // The same sign on the map now means the opposite. A light can
    // announce a traveller, but it cannot make the procession let her pass.
    message: lit
      ? (fighter === 'liv' ? '등불을 보면 길을 내줄 거예요. 다리 앞에선 행렬장을 조심해요.' : '등불을 보면 길을 내줄 거야. 다리 앞을 지키는 행렬장만 빼고.')
      : (fighter === 'liv' ? '다리까지는 행렬을 따라가요. 빈 등잔엔 화살을 쏘니 가마에서 불을 얻어요.' : '다리까진 행렬을 따라가. 빈 등잔엔 화살을 쏘니까 가마에서 불부터 얻어.'),
  };
}
