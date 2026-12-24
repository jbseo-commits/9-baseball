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
    '갈고리에 매달린 인장을 내려다봤다. 얼마나 꽉 쥐고 있었는지 손바닥에 매듭 자국이 났다.', 'water'),
  leaf('돛대 하나', 'gate', '문틈에서 나무 조각 하나를 주웠다. 아이가 손톱으로 긁어 놓은 금 세 개. 세로로 돌리니 바람을 품은 돛이 됐다.',
    '이거 어디다 달아요?', '배부터 찾아야겠지.',
    '나루는 배를 그리면 늘 돛을 빼먹었다. 그래야 내가 마저 그리러 온다고 했다.', 'wood'),
  leaf('늦은 뱃삯', 'camp', '어디선가 따뜻한 수프 한 그릇이 건너왔다. 다 먹고 나니 바닥에 아주 작은 배가 떠 있었다.',
    '돈은 안 받으신대요.', '그럼 이건 내일 아침 몫이라고 해 줘.',
    '그릇에 구리 한 닢을 놓았다. 돌아오는 길에, 나도 모르게 내일 먹을 것을 생각했다.', 'glass'),
  leaf('빌려 온 목소리', 'causeway', '불 꺼진 강에서 나루가 나를 불렀다. 등불을 들자 갈대 두 줄기가 배 옆구리를 문지르고 있었다.',
    '뭐라고 들렸어요?', '집에 가자고.',
    '말을 하고서야 알았다. 그건 늘 내가 먼저 하던 말이었다.', 'breath'),
  leaf('돌아오는 손', 'camp', '꾸벅꾸벅 졸던 연이 인장만은 밤새 지키겠다고 했다. 나는 갈고리를 끌어다 내 쪽에 눕혔다.',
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

// The prop and the words come from the same event. They are not a new
// collectible. First visits to the three bosses take priority over records.
const beat = (care, detail, answer) => ({ care, detail, answer });

function spokenCount(n) {
  if (n >= 100) return n + '번';
  if (n === 20) return '스무 번';
  const tens = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  const ones = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
  return tens[Math.floor(n / 10)] + ones[n % 10] + ' 번';
}

// Paired beats in the ZONES order. A ground-only defeat uses its own wording.
const ash = [
  ['끊어진 왼쪽 어깨끈을 물고 일어나려다 연과 눈이 마주쳤다.', '그거 놔. 입으로 꿰맬 셈이야?'],
  ['“연.” 내 이마에서 재를 털던 손이 멎었다.', '한 번만 더, 내 이름 불러 봐.'],
  ['오른쪽 어깨가 말을 듣지 않았다. 나는 자꾸만 칼 쪽을 봤다.', '칼은 거기 있어. 너는 잠깐만 여기 있어.'],
  ['왼팔로 땅을 짚자 팔꿈치가 꺾였다. 연이 내 눈높이까지 내려왔다.', '오늘은 내가 일으켜 줄게.'],
  ['찌그러진 가슴받이가 숨통을 조였다. 연이 내 이마에 손을 얹고 천천히 숨을 들이켰다.', '같이 하자. 하나, 둘…… 이제 내쉬어.'],
  ['오른손에서 칼이 빠지질 않았다. 연이 내 이마를 짚었다.', '손가락 하나씩. 그래, 천천히.'],
  ['왼쪽 무릎을 세우려는데 연이 먼저 무릎을 꿇었다.', '아직 안 가도 돼. 우리 둘 다.'],
  ['배를 감싼 손에 힘을 줬다. 눈을 감으려니 이마에 찬 손이 닿았다.', '자지 마. 할 얘기 남았단 말이야.'],
  ['오른발을 끌고 온 자국이 모닥불 앞까지 길게 남았다.', '발소리가 반밖에 안 나서 얼마나 놀랐는데.'],
];
const salt = [
  ['외투 왼쪽 어깨가 찢어져 있었다. 연이 접어 둔 천을 내밀었다.', '이걸로 어깨부터 닦으세요. 외투는 제가 꿰맬게요. 돛도 기워 봤거든요.'],
  ['“배는?” 손끝에 젖은 천이 닿았다.', '배야 묶어 뒀죠. 이마에 좀 대세요.'],
  ['노를 저을 때마다 아프던 오른쪽 어깨였다.', '내일은 제가 저을게요. 오늘은 좀 쉬세요.'],
  ['왼팔에 들러붙은 옷자락을 잡았다. 연이 천을 물에 적셨다.', '뜯지 마세요. 물에 불리면 풀려요.'],
  ['기침이 터졌다. 연이 내 앞에 무릎을 꿇었다.', '저 보이세요? 숨부터 돌려요. 배는 안 가요.'],
  ['오른팔에서 흘러내린 물이 붉었다. 연이 천을 내밀었다.', '이걸로 누르고 계세요. 제가 묶을게요.'],
  ['왼쪽 장화에 고인 물을 쏟았다. 연이 마른 천을 꺼냈다.', '발 디뎌 봐요. 제 쪽으로요.'],
  ['배를 감싸고 웃었다. 연이 노를 거꾸로 들고 오던 게 생각나서.', '웃으면 아프잖아요. 저 이제 앞뒤는 알아요.'],
  ['오른쪽 장화 끈을 풀 힘이 없었다. 연이 내 옆에 주저앉았다.', '조금만 기다려요. 매듭은 제가 더 잘 풀잖아요.'],
];

export function returnMoment(fighter, memory) {
  const last = memory.last;
  if (!last || last.won) return null;
  const trace = traceFor(memory, last.enemy);
  const liv = fighter === 'liv';
  const visit = trace?.falls ?? 1;
  if (visit === 1 && last.index === 3) return liv
    ? beat('palm', '연이 내 손 옆에 손을 폈다. 둘 다 떨고 있었다.', '쌍종이 울리니까 강까지 들썩였어요.')
    : beat('palm', '쌍종 소리에 귀가 먹먹했다. 연이 내 손바닥에 한 자씩 눌러 썼다.', '괜. 찮. 아?');
  if (visit === 1 && last.index === 6) return liv
    ? beat('wick', '빈손으로 왔는데 연이 내 젖은 소매에 불을 비췄다.', '보세요. 아직도 김이 나요.')
    : beat('palm', '장갑을 벗어 연에게 건넸다. 손바닥에 구운 흙 냄새가 뱄다.', '이 안에 뭐가 남았어. 아직 따뜻해.');
  if (visit === 1 && last.index === 9) return liv
    ? beat('route', '다리를 눈앞에 두고 돌아왔다. 연이 지도 위에 물길 하나를 그렸다.', '여기도 물이 통해요. 저 어릴 땐 그랬어요.')
    : beat('wick', '불씨가 작아졌다. 연이 내 등잔을 받아 들었다.', '아직 따뜻해. 저기까지 갔다 왔구나.');
  if (last.parries && last.parries === trace?.best && visit % 2 === 1) {
    const count = spokenCount(last.parries);
    const foe = foeName(last);
    return liv ? {
      title: '매듭을 풀며', care: 'palm',
      detail: `${foe}한테 진 얘기를 하는 동안, 연은 내 손목의 매듭을 풀었다.`,
      answer: last.parries === 1 ? '한 번 받아칠 때마다 손에 얼마나 힘이 들겠어요. 오늘은 제가 노를 저을게요.' :
        count + '이나 받아치셨잖아요. 이 손으로요. 오늘은 제가 노를 저을게요.',
    } : {
      title: '연이 세고 있던 것', care: 'palm',
      detail: `${foe}한테 어떻게 졌는지 한 합씩 들려줬다. 연이 내 손을 잡았다.`,
      answer: last.parries === 1 ? '난 네가 한 번 받아쳤다는 대목이 제일 좋았어. 거기부터 다시 들려줘.' :
        count + '이나 받아쳤잖아. 이 손으로. …이제 좀 쉬어도 돼.',
    };
  }

  switch ((visit - 1) % 6) {
    case 0: {
      const z = last.wound;
      if (Number.isInteger(z) && ZONES[z]) return liv ? beat('cloth', ...salt[z]) : beat('brow', ...ash[z]);
      return liv
        ? beat('cloth', '물 묻은 신발이 불 옆에 가지런했다. 연이 천을 내밀었다.', '발부터 닦아요. 얼음장 같잖아요.')
        : beat('brow', '연이 내 이마에 손을 댔다. 숨이 닿자 손가락이 스르르 펴졌다.', '왜 이렇게 오래 걸려.');
    }
    case 1: return liv
      ? beat('route', '지도를 거꾸로 든 연이 제법 진지해서, 그만 웃음이 났다.', '거봐요. 이제 좀 얼굴이 펴지잖아요.')
      : beat('palm', '“졌어?” 고개를 끄덕였다. 연이 손을 내밀었다.', '그래도 대답은 빨라졌네.');
    case 2: return liv
      ? beat('palm', '줄 끝에 매듭이 하나 늘었다. 묶은 사람의 손이 아직 떨리고 있었다.', '돌아오셨으니까, 이제 풀어 주세요.')
      : beat('route', '연이 내 길을 그린 지도를 폈다. 숯이 부러진 자리가 유난히 검었다.', '여기서 네가 안 보였어.');
    case 3: return liv
      ? beat('wick', '강 쪽으로 이어지는 발자국을 등불이 비췄다.', '기다리다가 저도 모르게 자꾸 저쪽으로 가요.')
      : beat('wick', '이번엔 내가 먼저 불을 피웠다. 연이 졸린 눈으로 등잔을 들었다.', '왜 안 깨웠어. 같이 하기로 해 놓고.');
    case 4: return liv
      ? beat('cloth', '연이 물기를 짜지도 않고 수건을 건넸다. 내 손등에 물이 뚝뚝 떨어졌다.', '돌아오시면 꼭 한 소리 하려고 했는데요.')
      : beat('palm', '칼자루를 쥔 손보다 연의 소매를 쥔 손이 더 늦게 풀렸다.', '잡고 있어도 돼.');
    default: return liv
      ? beat('route', '“이번엔 어떻게 알았어?” 연이 지도에서 강 한쪽을 짚었다.', '돌아오실 땐 물이 먼저 비켜서요. 이쪽으로.')
      : beat('brow', '연이 내 이마를 짚었다. 옆에선 식은 국을 벌써 세 번째 데우고 있었다.', '한 번 더 데워 줄까?');
  }
}
