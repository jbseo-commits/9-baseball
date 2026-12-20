// A side story at the fire. Returns include both completed and lost runs.
// No page claims the archer was beaten or reveals an ending.
import { ENEMIES, REGIONS } from './route.js';
import { ZONES } from '../engine/zones.js';
import { foeName } from './hearth.js';
import { traceFor } from './return-traces.js';

const leaf = (title, place, detail, question, reply, close, cue) =>
  ({ title, place, detail, question, reply, close, cue });

const hero = [
  leaf('젖은 칼집', 'gate', '눈을 뜨자 제일 먼저 빗소리가 들렸다. 칼집에서 물이 한 방울씩 떨어졌다. 연은 그 밑에 빈 그릇을 받쳤다.',
    '네가 일어나기까지 몇 방울이나 걸리나 세 봤어.', '몇 방울인데?',
    '연이 그릇을 내 쪽으로 기울였다. 가장자리에 입술이 두 번 닿은 자국이 있었다. “중간에 목이 말라서.”', 'water'),
  leaf('왼손으로 쓴 편지', 'camp', '젖은 종이에 내가 모르는 글씨가 있다. 연은 말없이 숯 한 토막을 왼손에 쥐여 줬다.',
    '잠든 채로 이걸 썼어. 읽을 수 있겠어?', '……문을 열 때는 뒤로 한 걸음.',
    '쓰려고 한 글자는 따로 있었다. 손이 멋대로 마지막 획을 그었다. 종이 위에 조그만 발 하나가 생겼다.', 'cloth'),
  leaf('문이 열리는 쪽', 'sunset', '쪽문을 밀자 아이의 나무 활이 돌에 끌렸다. 한 걸음 물러섰다. 아이 하나가 들어설 자리가 났다.',
    '여기서 왜 자꾸 뒤로 가?', '문이 이쪽으로 열리거든.',
    '아이를 지나가게 했다. 뒤에 아무도 없는데 왼손은 한참 더 문을 붙들고 있었다.', 'doorOpen'),
  leaf('손잡이 아래', 'gate', '낮은 곳에 박힌 쇠못 하나가 소매를 찢었다. 검을 쥔 손에 힘이 들어갔다. 못을 두드려 본 적이 있는 손이었다.',
    '누가 이렇게 낮게 박았을까?', '여기에 뭔가를 걸었어.',
    '못 아래로 둥근 자국이 남아 있었다. 연이 국자를 걸어 보았다. 바닥에 닿지 않고 꼭 맞았다.', 'woodHit'),
  leaf('덜어 놓은 몫', 'camp', '연이 국자로 수프를 두 번 뜨고 한 번은 허공에서 멈췄다. 나는 장갑을 벗어 세 번째 그릇을 잡았다.',
    '손님이 오기로 했어?', '몰라. 이 몸은 항상 셋을 세네.',
    '빈자리에 그릇을 놓았다. 김이 걷힌 뒤에야 그릇 밑에 새긴 칼자국이 보였다. 삐뚤삐뚤한 작은 배.', 'wood'),
  leaf('빈자리의 값', 'causeway', '강에서 건져 온 나무 조각을 그릇 밑에 댔다. 작은 돛대 하나가 배 위에 섰다.',
    '이걸 가져온 사람이 뱃삯을 내겠대.', '그럼 그 사람 자리는 비워 둬.',
    '처음으로 그릇이 비어 돌아왔다. 연이 안에 든 구리 한 닢으로 실을 샀다.', 'glass'),
  leaf('붉은 실', 'camp', '찢어진 소매를 꿰매던 연이 붉은 실을 내게 넘겼다. 마지막 한 땀은 손등이 다 보이는 자리에 남았다.',
    '이번엔 네가 해 봐. 눈 뜨고.', '칼을 쥘 때보다 더 떨리는군.',
    '바늘이 손끝을 찔렀다. 내가 실 끝을 자꾸 들여다보자 연이 웃었다. “빨간 건 다 네 피야?”', 'cloth'),
  leaf('빗금 옆의 동그라미', 'gate', '날이 밝기 전에 문설주를 찾았다. 손은 익숙하게 칼등을 돌렸다. 이번에는 검을 도로 집어넣었다.',
    '오늘은 표시를 안 해?', '숯 좀 줘.',
    '오래된 빗금 옆에 작은 원을 그렸다. 내가 여기서 누구와 밥을 먹었는지 기억해 두려고.', 'wood'),
  leaf('세 사람의 아침', 'sunset', '오늘은 눈을 감은 채로도 세 사람이 어디 있는지 알았다. 냄비를 긁는 소리. 젖은 활을 터는 소리. 그리고 내 숨소리.',
    '오늘도 한 그릇 덜어 놓을까?', '내가 뜰게. 넌 앉아.',
    '국자를 쥔 손이 영 어색했다. 첫 그릇은 넘쳤고 두 번째는 모자랐다. 세 번째를 뜰 때 내 손은 아주 조용했다.', 'breath'),
];

const liv = [
  leaf('젖지 않은 자리', 'causeway', '밤새 비가 왔다. 나루의 물건을 놓아둔 돌만 말라 있었다. 연이 그 위에 두 팔을 벌리고 엎드려 있었다.',
    '옮겨도 되는 물건인지 몰라서요.', '그래서 네가 대신 비를 맞았어?',
    '망토 안쪽에 자리를 냈다. 어깨에 닿은 연의 머리에서 강물 냄새가 났다.', 'water'),
  leaf('노 젓는 법', 'camp', '연에게 장병기의 자루를 쥐여 주었다. 둘이 돌 위에 걸터앉아 노를 저었다. 물이 없으니 제법 빨리 갔다.',
    '나루도 이렇게 배웠어요?', '그 애는 내 등 뒤에서 박자를 세었어.',
    '하나, 둘. 셋이 와야 하는 자리에서 내 손이 먼저 멎었다. 등 뒤가 서늘했다.', 'wood'),
  leaf('활을 휜 날', 'sunset', '나무 활 한쪽을 잡아 줬던 날을 떠올렸다. 아이는 활시위를 걸기도 전에 화살이 날아갈 자리를 손가락으로 짚었다.',
    '뭘 맞히려고 했대요?', '문고리. 팔이 안 닿는대.',
    '아이에게 짧은 끈을 줬다. 나루가 노에 감아 두던 매듭을 가르쳐 주었다.', 'rope'),
  leaf('느슨한 매듭', 'causeway', '빈 배가 물을 따라 오르내렸다. 선착장에 묶인 줄은 조금씩 풀렸다가 팽팽해졌다.',
    '더 꽉 묶을까요?', '물이 불면 배가 가라앉아. 조금은 놓아 줘야 해.',
    '내 손목에 유품을 묶은 줄을 보았다. 가죽끈 자리가 하얗게 파여 있었다.', 'water'),
  leaf('돛대 하나', 'gate', '문틈에서 나무 조각 하나를 주웠다. 아이가 손톱으로 긁어 놓은 금 세 개. 세로로 돌리니 바람을 품은 돛이 됐다.',
    '이거 어디다 달아요?', '배부터 찾아야겠지.',
    '나루는 배를 그리면 늘 돛을 빼먹었다. 그래야 내가 마저 그리러 온다고 했다.', 'wood'),
  leaf('늦은 뱃삯', 'camp', '어디선가 따뜻한 수프 한 그릇이 건너왔다. 다 먹고 나니 바닥에 아주 작은 배가 떠 있었다.',
    '돈은 안 받으신대요.', '그럼 이건 내일 아침 몫이라고 해 줘.',
    '그릇에 구리 한 닢을 놓았다. 돌아오는 길에, 나도 모르게 내일 먹을 것을 생각했다.', 'glass'),
  leaf('빌려 온 목소리', 'causeway', '불 꺼진 강에서 나루가 나를 불렀다. 등불을 들자 갈대 두 줄기가 배 옆구리를 문지르고 있었다.',
    '뭐라고 들렸어요?', '집에 가자고.',
    '말을 하고서야 알았다. 그건 늘 내가 먼저 하던 말이었다.', 'breath'),
  leaf('돌아오는 손', 'camp', '연이 잠들기 전에 밤새 물건을 지키는 법을 배워 두겠다고 했다. 나는 유품을 집어 주머니에 넣었다.',
    '오늘은 제가 지키기로 했잖아요.', '오늘은 눈 좀 붙여. 빈자리는 내가 맡을게.',
    '새벽에 작은 손 하나가 망토 밖으로 빠져나왔다. 안으로 도로 넣어 주니 내 손을 꼭 잡았다.', 'cloth'),
  leaf('셋을 세는 사람', 'sunset', '돌 위에 앉아 다시 노를 저었다. 이번엔 연을 등 뒤에 앉혔다. 하나, 둘. 물소리만 들리던 자리에서 가느다란 목소리가 났다.',
    '셋. ……이래도 돼요?', '응. 저 건너까지 한 번만 더.',
    '멀리서도 알아볼 수 있게 선착장 돌에 원을 그렸다. 나루에게 들려줄 이야기가 하나 늘었다.', 'water'),
];

const together = [
  leaf('손이 닿는 높이', 'gate', '쪽문을 잡고 있던 검사의 손에 짧은 끈이 스쳤다. 강가에서 리브가 아이에게 가르친 매듭이었다.',
    '저쪽에서 혼자 열어 보겠대.', '검은 검사가 천천히 손을 뗐다.',
    '작은 매듭이 팽팽해지더니 문이 열렸다. 아이가 두 팔을 활짝 벌렸다. 이번에는 자기가 잡아 줄 차례라고.', 'doorOpen'),
  leaf('한 닢의 행방', 'camp', '리브가 그릇에 남긴 구리 한 닢은 붉은 실 한 타래가 됐다. 검사의 소매를 기우고도 실이 남았다.',
    '남은 건 어디 쓸까?', '리브가 해진 뱃줄 끝을 내밀었다.',
    '강을 따라 작은 붉은 점이 오르내렸다. 검사는 그날 처음으로 빈 그릇이 어디까지 다녀왔는지 알았다.', 'rope'),
  leaf('두 개의 원', 'sunset', '문설주의 숯 자국을 종이에 옮기고, 강가의 둥근 자국을 그 옆에 베껴 왔다. 연이 종이를 반으로 접었다.',
    '봐. 한쪽은 꼭 한 뼘씩 어긋나.', '한쪽에선 손을 뻗었고 다른 쪽에선 기다렸다.',
    '연이 그 사이에 작은 원 하나를 더 그렸다. 셋이 내일 아침에도 같이 앉을 수 있게.', 'wood'),
];

// Each remembered opponent also leaves a revisitable scene. The road
// supplies the prop, the fight supplies the wound, and victory rewrites its ending.
const keepsakes = {
  BELL: ['종루에서 떨어진 청동 조각을 주웠다. 귓가에 대면 아직도 가늘게 울렸다.', 'glass'],
  KITE: ['끊어진 연줄이 한참을 따라왔다. 벼랑 끝에서 불어온 바람이 소매 안에 남았다.', 'rope'],
  REEL: ['물에 잠긴 도르래가 마지막으로 한 바퀴 돌았다. 녹물이 손바닥에 고였다.', 'water'],
  KILN: ['깨진 기와 한 장을 품에 안았다. 불가에 돌아와서도 손을 델 만큼 뜨거웠다.', 'woodHit'],
  SCRIPT: ['둑길의 종잇조각을 불빛에 비췄다. 빗물에 번진 길이 손금처럼 이어졌다.', 'cloth'],
  GLASS: ['돌 틈에서 주운 조각을 불 앞에 내려놓았다. 벽 가득 작은 모닥불이 피었다.', 'glass'],
  ROOT: ['신발 밑창을 뚫고 온 뿌리를 뽑아 물에 담갔다. 흰 잔뿌리가 조용히 펴졌다.', 'water'],
  ASH: ['꺼진 등에서 떨어진 심지를 가져왔다. 불어 보니 잿빛 속에 붉은 빛이 한 점 남았다.', 'breath'],
  TIDE: ['마른 옷깃에 소금이 돋았다. 손끝으로 훑어 낸 흰 가루에서 바다 냄새가 났다.', 'water'],
  NAIL: ['밑창에 박힌 쇠못을 뽑아 돌로 두드렸다. 구부러진 자리는 끝까지 조금 휘어 있었다.', 'woodHit'],
};

export function traceChapter(fighter, trace) {
  const family = ENEMIES[trace.enemy]?.family ?? 'BELL';
  const region = REGIONS.find(r => r.id === family);
  const [detail, cue] = keepsakes[family];
  const place = trace.enemy === 'ASH-B01' ? 'ash' : region.backdrop;
  const spot = ZONES[trace.wound]?.short;
  const liv = fighter === 'liv';
  const ask = spot
    ? liv ? `지난번에 다친 ${spot}, 아직도 아프세요?` : `여기 ${spot} 쪽, 기운 자국이 보여?`
    : liv ? '어디를 다치셨어요?' : '어디 봐. 숨길 생각 하지 말고.';
  const reply = trace.best
    ? liv ? `가장 많이 받아 낸 날은 ${trace.best}번이었어. 그날 얘기도 해 줄까?`
      : `제일 잘한 날엔 ${trace.best}번 받아쳤어. 그만큼만 더 꿰매 줄래?`
    : liv ? '옷은 내가 기울게. 내 옆에서 한 번만 더 박자를 세어 줄래?' : '먼저 네 손부터 봐. 바늘에 또 찔렸지.';
  const close = trace.answered
    ? liv ? '마침내 그 길을 건넜다. 연이 풀어낸 줄로 조그만 그물을 짰다. 내일 아침은 물고기 수프다.'
      : '그 길을 지나온 날, 연이 숯점을 하나씩 이었다. 검을 든 내가 그려질 줄 알았는데, 활짝 열린 문이었다.'
    : liv ? `매듭이 ${trace.falls}개. 연은 줄을 자르지 않았다. 다음에 그 길을 지나면 둘이 같이 풀자고 했다.`
      : `숯점이 ${trace.falls}개. 연이 그 옆에 길을 남겨 두었다. 다음엔 여기서부터 내가 그리기로 했다.`;
  return leaf(foeName(trace), place, detail, ask, reply, close, cue);
}

export function returnShelf(fighter, memory, companion) {
  const story = fighter === 'hero' ? hero : fighter === 'liv' ? liv : [];
  const count = Math.min(memory?.returns ?? 0, story.length);
  const joint = Math.min(together.length, Math.floor(Math.min(count, companion?.returns ?? 0) / 3));
  return {
    pages: story.slice(0, count), shared: together.slice(0, joint),
    total: story.length, next: story[count]?.title,
    crossing: joint < together.length ? (joint + 1) * 3 : null,
  };
}

export function returnLine(fighter, memory) {
  const last = memory.last;
  if (!last || last.won) return null;
  const trace = traceFor(memory, last.enemy);
  const place = last.wound == null ? null : ZONES[last.wound].short;
  const liv = fighter === 'liv';
  const visit = trace?.falls ?? 1;
  if (visit === 1 && last.index === 3) return liv
    ? '강물에 쌍종의 울림이 남았다. 연이 노를 물속에 세워 떨림을 가라앉혔다.'
    : '귀가 먹먹하다. 연은 내 손바닥에 손가락으로 한 자씩 눌러 썼다. 괜. 찮. 아?';
  if (visit === 1 && last.index === 6) return liv
    ? '불씨를 얻지 못했다. 그런데 내 젖은 옷에서는 아직도 김이 난다.'
    : '참다 못해 장갑을 벗었다. 그 안에서 구운 흙 냄새가 났다.';
  if (visit === 1 && last.index === 9) return liv
    ? '다리를 눈앞에 두고 돌아왔다. 연이 무릎에 지도를 펴고 물길을 하나씩 짚어 본다.'
    : '연이 등잔을 받아 들었다. “아직 따뜻해. 저기까지 갔다 왔구나.”';
  if (last.parries && last.parries === trace?.best && visit % 2 === 1) return liv
    ? `“${last.parries}번이요. 물소리에 묻혀도 갈고리 소리는 알아요.”`
    : `“${last.parries}번.” 연이 손가락을 접는다. “네가 받아친 건 다 들었어.”`;
  const lines = liv ? [
    place ? `연이 내 ${place}에 묻은 진흙을 닦아 냈다. “이번엔 제가 노를 저을게요.”` : '물 묻은 신발이 불 옆에 가지런했다. 연은 맨발이었다.',
    '고개를 들자 연이 노를 거꾸로 들고 서 있었다. 웃었더니 그제야 안심한 얼굴이었다.',
    '줄 끝에 매듭이 하나 늘었다. 묶은 사람의 손이 아직 떨리고 있었다.',
    '물이 찼다 빠진 자리까지 작은 발자국이 나 있었다. 전부 강을 향해 있었다.',
    '“돌아오시면 꼭 한 소리 하려고 했는데요.” 연이 내 어깨에 이마를 기댔다.',
    '연은 내가 돌아오는 소리를 안다고 했다. 물이 먼저 한쪽으로 비켜선다고.',
  ] : [
    place ? `연이 내 ${place}에 묻은 재를 턴다. “대답해 봐. 내 이름이 뭐야?”` : '연이 내 입가에 손등을 댔다. 숨이 닿자 손가락이 스르르 펴졌다.',
    '“졌어?” 고개를 끄덕였다. “그래도 대답은 빨라졌네.”',
    '연이 주먹을 펴자 부러진 숯이 나왔다. 지도에다 내 길을 그리던 중이었다.',
    '이번에는 연보다 내가 먼저 불을 피웠다. 연은 잠결에도 내 소매를 잡았다.',
    '칼자루를 쥔 오른손보다 연의 소매를 쥔 왼손이 더 늦게 풀렸다.',
    '“늦었네.” 딱 한마디였다. 내 앞에 놓인 국은 세 번이나 데운 냄새가 났다.',
  ];
  return lines[(visit - 1) % lines.length];
}
