// The person behind the postern can hear the fighter, never the player's
// inner voice. This remains an observation, not an explanation of the bell.
const greeting = {
  hero: {
    water: '네가 준 물 덕에 버텼어. 큰 문 안에서 누가 자꾸 기침을 해.',
    knock: '똑, 똑… 똑. 이번엔 내가 아냐. 큰 문 너머에서 우리한테 답한 거야.',
    met: '다 왔어. 여기가 큰 문이야. 쪽문보다 훨씬 두껍지?',
    first: '난 연이야. 저 쪽문으로 겨우 나왔어. 큰 문 안에는 아직 사람들이 있어.',
  },
  liv: {
    water: '물병은 제가 다시 채워 둘게요. 그런데 큰 문 안에서 누가 자꾸 기침을 해요.',
    knock: '똑, 똑… 똑. 들으셨어요? 저희가 두드린 대로 큰 문 안에서 답이 왔어요.',
    met: '리브 씨, 다 왔어요. 지도에 그려 드린 큰 문이 여기예요.',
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
  // Whoever freed the postern archer hears at once that the watchtower holds someone else.
  const known = Boolean(met || response);
  if (released) return [{
    shot: 'release', title: '바퀴가 한 바퀴, 또 한 바퀴.',
    sound: 'doorOpen',
    caption: '쌍종이 멎었다. 수레가 마침내 문턱을 넘는다.',
    lines: [
      ['연', liv ? '보세요, 리브 씨. 할머니가 손을 흔드세요! 저는 여기 남아서 다른 분들을 챙길게요.' : '저기 봐. 할머니가 너한테 손 흔드셔! 난 여기 남아서 다른 사람들을 챙길게.'],
      [speaker, liv ? '저 손, 이젠 꼭 잡고 가세요. 전 바다 성에 가서 첫 종을 멈출게요.' :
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
        [speaker, liv ? '수레가 있어! 나루가 탔던 수레일까?' : '저 수레바퀴에 난 빗금… 내 검에 새긴 것과 똑같아.'],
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
      action: ego ? '속으로 연을 불러 본다' : '망루의 활을 살핀다',
    },
    {
      shot: 'pact', title: ego ? '한 사람만 대답했다' : '활시위 한 번, 한 걸음',
      caption: `망루에서 ${known ? '다른 ' : ''}사수가 시위를 당긴다.${ego ? ' “연, 들려?” 연은 여전히 수레만 본다.' : ''}`,
      sound: ego ? 'breath' : 'nock',
      lines: ego ? [
        [speaker, recognition[fighter]?.[echo] ?? (liv ? '나한테만 들리나 봐. 너, 내 안에서 말하고 있지?' : '…나만 들리나 보군.')],
        [speaker, liv ? '난 종줄을 끊으러 갈게. 넌 활을 봐 줘. 내가 또 멈추면 ‘괜찮아, 쳐’라고 해 줄래?' :
          '난 빗장을 풀러 간다. 넌 저 활을 봐 줘. 언제 칼을 쓸지는 내가 정한다.'],
      ] : [
        ['연', liv ? `${known ? '쪽문 사수는 풀려났는데, 망루에 한 명 더 있어요.' : '망루에 사수가 있어요.'} 화살이 날아올 텐데 어떻게 가시려고요?` :
          `${known ? '쪽문 사수는 풀려났지만, 망루에 한 명 더 있어.' : '망루에 사수가 있어.'} 네 칼이 닿기도 전에 쏠 거야.`],
        [speaker, liv ? '자루로 한 발 받아넘기고, 그 힘으로 한 걸음.' : '그래서 붙는 거야. 또 쏘기 전에 내가 닿도록.'],
      ],
      action: '들어간다',
    },
  ];
}
