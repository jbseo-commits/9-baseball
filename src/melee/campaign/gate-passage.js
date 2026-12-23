// The person behind the postern can hear the fighter, never the player's
// inner voice. This remains an observation, not an explanation of the bell.
const greeting = {
  hero: {
    water: '네가 준 물 덕에 버텼어. 큰 문 안에서 누가 자꾸 기침을 해.',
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

const recognition = {
  hero: {
    refused: '아까처럼 고집부릴까 봐? 그래도 넌 한 번 더 말해 줘.',
    held: '아까 날 멈춰 세운 목소리군. 이번에도 부탁한다.',
    trusted: '또 내게 맡길 텐가? 위험하면 주저 말고 불러.',
    hurt: '상처는 얕아. 이번엔 화살이 닿기 전에 알려 줘.',
    heard: '연은 못 듣는군. 난 아까부터 네 숨소리까지 들리는데.',
  },
  liv: {
    refused: '아까 내가 멈췄을 때도 거기 있었지? 이번엔 같이 가자.',
    held: '아까 그 박자, 아직 기억해. 한 번만 더 맞춰 볼래?',
    trusted: '내 걸음에 맞춰 줬구나. 이번에도 같이 걸어 줘.',
    hurt: '아까 맞은 데는 괜찮아. 네 목소리가 끊긴 줄 알고 놀랐어.',
    heard: '역시 나한테만 들려. 아까 쪽문 앞에서처럼.',
  },
};

export function gatePassage({ fighter, response, met, ego, echo, released }) {
  const liv = fighter === 'liv';
  const speaker = liv ? '리브' : '검은 검사';
  if (released) return [{
    shot: 'release', title: '할머니가 손을 흔든다.',
    sound: 'doorOpen',
    caption: '쌍종이 멎자 굳어 있던 손주가 다시 수레를 민다. 바퀴가 문턱을 넘는다.',
    lines: [
      ['연', liv ? '강 건너에선 아직도 종이 울려요. 저쪽 나루에도 발이 묶인 사람들이 있을 텐데…' :
        '다행이다. …그런데 첫 종이 울리면 온 섬의 종이 또 울릴 텐데.'],
      [speaker, liv ? '바다 성의 첫 종을 멈추면 다른 종도 잠잠해지겠지. 그럼 내가 배로 데리러 갈게.' :
        '그럼 바다 성으로 가야지. 첫 종을 멈춰야 저 두 사람이 집까지 갈 테니까.'],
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
        [speaker, liv ? '수레바퀴가 보여. 나루가 저기 있을까?' : '검에 새긴 것과 같은 빗금이야. 저 수레바퀴에 보여?'],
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
        [speaker, recognition[fighter]?.[echo] ?? (liv ? '나한테만 들리나 봐. 너, 내 안에서 말하고 있지?' : '…나만 들리나 보군.')],
        [speaker, liv ? '난 종줄을 볼게. 넌 활을 봐 줘. 내가 또 발을 못 떼면, 그때 재촉해 줄래?' :
          '난 빗장을 살펴야 해. 넌 저 활을 지켜봐 줘. 언제 칼을 쓸지는 내가 정한다.'],
      ] : [
        ['연', liv ? '저 사수부터 지나야 해요. 활이 닿는데 어떻게 가시려고요?' : '저 사수는 네 칼이 닿기도 전에 쏠 거야.'],
        [speaker, liv ? '자루로 한 발 받아넘기고, 그 힘으로 한 걸음.' : '그래서 붙는 거야. 또 쏘기 전에 내가 닿도록.'],
      ],
      action: '들어간다',
    },
  ];
}
