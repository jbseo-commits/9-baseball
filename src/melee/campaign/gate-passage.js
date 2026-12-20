// The person behind the postern can hear the fighter, never the player's
// inner voice. This remains an observation, not an explanation of the bell.
const greeting = {
  hero: {
    water: '네가 준 물, 한 모금 남겨 뒀어. 큰 문 안에서 누가 자꾸 기침을 해.',
    knock: '똑, 똑… 똑. 이번엔 내가 아냐. 큰 문 너머에서 우리한테 답한 거야.',
    met: '나야, 연. 쪽문에서 보던 것보다 큰 문이 훨씬 두껍지?',
    first: '난 연이야. 저 쪽문으로 겨우 나왔어. 큰 문 안에는 아직 사람들이 있어.',
  },
  liv: {
    water: '물병 채워 드리러 왔는데… 큰 문 안에서 누가 자꾸 기침을 해요.',
    knock: '똑, 똑… 똑. 들으셨어요? 저희가 두드린 대로 큰 문 안에서 답이 왔어요.',
    met: '리브 씨, 저예요. 연이요. 지도에 그려 드린 큰 문이 여기예요.',
    first: '전 연이에요. 쪽문으로 빠져나왔어요. 큰 문 안에는 아직 사람들이 있어요.',
  },
};

export function gatePassage({ fighter, response, met, ego, released }) {
  const liv = fighter === 'liv';
  const speaker = liv ? '리브' : '검은 검사';
  if (released) return [{
    shot: 'release', title: '바퀴가 한 바퀴, 또 한 바퀴.',
    sound: 'doorOpen',
    caption: '쌍종이 멎었다. 수레가 마침내 문턱을 넘는다.',
    lines: [
      ['연', liv ? '보세요, 리브 씨. 할머니가 손을 흔드세요!' : '저기 봐. 할머니가 너한테 손 흔드셔!'],
      [speaker, liv ? '잘 가요. 바다 성의 첫 종을 멈추고 올게요. 다음엔 손잡고 배에 타세요.' :
        '…저 둘이 또 굳는 건 못 봐. 바다 성으로 가겠어. 첫 종을 멈추러.'],
    ],
    action: '길을 이어 간다',
  }];
  const salutation = greeting[liv ? 'liv' : 'hero'][response ?? (met ? 'met' : 'first')];
  return [
    {
      shot: 'approach', title: '빗장 너머',
      caption: '끼익. 젖은 나무가 문지방을 긁는다.',
      sound: response === 'knock' ? 'doorKnock' : response === 'water' ? 'glass' : 'wood',
      lines: [
        ['연', salutation],
        [speaker, liv ? '저 틈에 바퀴가 보여. 누가 수레를 밀고 있구나.' : '쇠 긁는 소린 줄 알았는데… 수레바퀴군.'],
      ],
      action: '문틈을 들여다본다',
    },
    {
      shot: 'wheel', title: '반 바퀴도 못 가서',
      caption: '종소리. 손도, 바퀴도 그 자리에 굳는다.',
      sound: 'rope',
      lines: [
        ['연', liv ? '할머니를 태우고 손주가 밀어요. 쌍종이 울릴 때마다 저렇게 굳어 버려요.' :
          '저 애가 할머니를 모시고 나오는 길이야. 쌍종만 울리면 저렇게 멈춰.'],
        [speaker, liv ? '그런데 난… 아직 줄을 당길 수 있어.' : '…내 손은 움직인다. 내가 저 종을 멈추지.'],
      ],
      action: ego ? '속으로 연을 불러 본다' : '사수의 활을 살핀다',
    },
    {
      shot: 'pact', title: ego ? '한 사람만 대답했다' : '활시위 한 번, 한 걸음',
      caption: ego ? '“연, 들려?” 연은 여전히 수레만 본다.' : '망루에서 시위가 팽팽해진다.',
      sound: ego ? 'breath' : 'nock',
      lines: ego ? [
        [speaker, liv ? '나한테만 들리나 봐. 너, 내 안에서 말하고 있지?' : '…나만 들리나 보군.'],
        [speaker, liv ? '난 종줄을 볼게. 넌 활을 봐 줘. 내가 또 발을 못 떼면, 그때 재촉해 줄래?' :
          '난 빗장을 살펴야 해. 넌 저 활을 지켜봐 줘. 언제 칼을 쓸지는 내가 정한다.'],
      ] : [
        ['연', liv ? '저 사수부터 지나야 해요. 활이 닿는데 어떻게 가시려고요?' : '저 사수는 네 칼이 닿기도 전에 쏠 거야.'],
        [speaker, liv ? '노를 젓듯이. 한 발 받아넘기고, 그 힘으로 한 걸음.' : '그래서 붙는 거야. 또 쏘기 전에 내가 닿도록.'],
      ],
      action: '들어간다',
    },
  ];
}
