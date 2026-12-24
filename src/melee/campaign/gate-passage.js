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
      ['연', liv ? '저 수레엔 할머니뿐이네요. …나루 씨도 저 다리를 건넜을까요?' :
        '저 애, 웃는다. …그런데 바다 성의 첫 종이 울리면 여기 쌍종도 다시 울릴 거야.'],
      [speaker, liv ? '건너가 보자. 바다 성의 첫 종을 멈춰야 나루도, 저 두 사람도 집에 갈 수 있어.' :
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
        [speaker, liv ? '마지막 배에서 내렸다는 수레가 저걸까? 내 친구 나루도 저 안에 있을지 몰라.' : '저 바퀴에 새겨진 빗금, 내 검에도 있어. 누가 타고 있지?'],
      ],
      action: '문틈을 들여다본다',
    },
    {
      shot: 'wheel', title: '반 바퀴도 못 가서',
      caption: '종소리. 손도, 바퀴도 그 자리에 굳는다.',
      sound: 'rope',
      lines: [
        ['연', liv ? '할머니를 태우고 손주가 밀어요. 쌍종이 울릴 때마다 저렇게 굳어 버려요.' :
          '손주가 할머니를 모시고 나오는 길이야. 쌍종만 울리면 저렇게 멈춰.'],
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
        ['연', liv ? '큰 문에도 사수가 있어요. 활이 닿는데 어떻게 가시려고요?' : '큰 문에도 사수가 있어. 네 칼이 닿기 전에 쏠 거야.'],
        [speaker, liv ? '자루로 한 발 받아넘기고, 그 힘으로 한 걸음.' : '그래서 붙는 거야. 또 쏘기 전에 내가 닿도록.'],
      ],
      action: '들어간다',
    },
  ];
}

// The cinder travels in the same lantern seen on the two roads. No item
// is awarded here. Replaying the scene must not touch the run.
export function emberPassage(fighter) {
  const liv = fighter === 'liv';
  return [{
    shot: 'ember', title: '등잔 하나만큼',
    caption: '가마 어미가 등을 낮춘다. 마지막 불씨에 심지를 대자 작은 불꽃이 둘로 갈라진다.',
    sound: 'glass',
    lines: liv ? [
      ['리브', '바람은 내가 막을게. …됐다. 네 새끼들 옆에도 아직 불이 있어.'],
      ['연의 메모', '다리 앞에서 이 불을 높이 들어요. 행렬 끝에 선 사람이 볼 수 있게요.'],
    ] : [
      ['검은 검사', '이만하면 돼. …작은 녀석들, 깨지도 않는군.'],
      ['연의 메모', '다리 앞에선 불을 높이 들어. 행렬 끝에 선 사람이 널 알아볼 거야.'],
    ],
    action: '등불을 들고 나선다',
  }];
}
