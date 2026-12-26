// The fixed volleys isolate each fighter's defenses and use the normal card resolver.
export const bellShot = (zone, profile = 'rush') => ({ weights: { [zone]: 1 }, profile, red: profile === 'heavy' ? zone : null });

export const AIM_NOTE = '조준 1 · 멀리서 버틸수록 화살이 깊이 박힌다';
export const UPGRADE_NOTE = '이름 뒤의 +는 단련한 카드 · 기력이 덜 든다';
const place = (text, kind, zone) => [text, (analysis) => analysis.covers.some((cover) => cover.kind === kind && cover.zone === zone), kind, zone];
const row = (text, kind, height) => [text, (analysis) => analysis.covers.some((cover) => cover.kind === kind && Math.floor(cover.zone / 3) === height), kind, height * 3 + 1];
export const precise = (placeName, zone) => place(`${placeName}에 정밀 받기`, 'precise', zone);
const advance = ['돌파 예약', (analysis) => analysis.move === 'advance', 'advance'];
const connect = ['두 방어를 이어 CONNECT', (analysis) => analysis.connect > 0];
const mod = (name, kind) => [`${name} 예약`, (analysis) => analysis.mods.some((card) => card.kind === kind), kind];

// The archer's loose clip releases on its first of three 100 ms cels.
const socket = { at: 0, point: [33, 72] };
export const lowTrap = {
  ...bellShot(6, 'drop'), zone: 6, ground: true,
  visual: { first: true, socket, pattern: {
    index: 0, zones: [6], travel: 'stamp', tell: 'archer-draw-low', tellSeconds: 0.48,
    release: 'archer-loose', releaseSeconds: 0.30, releases: [socket], recovery: 'archer-idle', recoverSeconds: 0.24,
    flightMs: 320, displayShot: { kind: 'arrow', ink: '#d99070' },
  } },
};

export const FIGHTER_LESSONS = {
  karna: [
    {
      id: 'karna-haft', distance: 'far', hand: ['cut'], shots: [bellShot(7), bellShot(4)],
      intent: '복부와 가슴을 오르는 두 발', title: '자루를 세운다',
      cue: '도끼날이 돌에 닿기 전에 자루부터 세운다. 복부에 커트 가드를 놓아 두 높이를 한 번에 가려라.',
      tasks: [place('복부에 커트 가드', 'cut', 7)],
      pass: '자루가 복부와 가슴의 두 발을 모두 가렸다.',
      retry: '커트 가드의 중심을 복부에 놓아라. 바로 위 가슴까지 함께 막힌다.',
    },
    {
      id: 'karna-low', distance: 'far', hand: ['precise'], shots: [bellShot(6)],
      intent: '왼 다리를 노린 화살', title: '한 발을 딛는다',
      cue: '왼 다리를 노린 한 발. 정밀 받기로 받아친 뒤 돌파를 예약해 한 걸음 들어가라.',
      tasks: [precise('왼 다리', 6), advance],
      pass: '낮은 화살을 튕겨내며 중거리까지 파고들었다.',
      retry: '왼 다리 칸에 정밀 받기를 놓고 돌파를 함께 예약해라.',
    },
    {
      id: 'karna-ember', distance: 'mid', hand: ['precise', 'emberSet'], shots: [bellShot(1, 'heavy')],
      intent: '머리를 겨눈 관통탄', title: '불씨를 품는다',
      cue: '붉은 관통탄이 머리를 겨눈다. 머리에 정밀 받기, 불씨 모으기와 돌파를 함께 예약해라.',
      tasks: [precise('머리', 1), mod('불씨 모으기', 'emberSet'), advance],
      pass: '불씨 모으기의 반격 피해를 얹어 관통탄을 받아쳤다. 이제 도끼가 닿는다.',
      retry: '머리에 정밀 받기를 놓고 불씨 모으기와 돌파를 함께 예약해라.',
    },
    {
      id: 'karna-hew', distance: 'close', hand: ['precise', 'emberSet', 'emberHew'], shots: [bellShot(4)],
      intent: '가슴으로 향한 마지막 한 발', title: '모루에 한 번',
      cue: '가슴으로 오는 마지막 한 발. 정밀 받기로 받아친 뒤 불씨 모으기와 잿불 내리치기를 이어 떨어뜨려라.',
      tasks: [precise('가슴', 4), mod('불씨 모으기', 'emberSet')],
      followup: 'emberHew',
      pass: '강화된 패링 뒤 잿불 내리치기가 쇠테와 종줄을 끊어냈다.',
      retry: '가슴에 정밀 받기, 그리고 불씨 모으기와 잿불 내리치기를 함께 예약해라.',
    },
  ],
  sera: [
    {
      id: 'sera-wall', distance: 'far', hand: ['shieldLine', 'shieldHold'], shots: [bellShot(0), bellShot(2)],
      intent: '양쪽 어깨를 훑는 연사', title: '세는 사람이 남아야 한다',
      cue: '양쪽 어깨를 훑는 연사. 머리 높이에 겹판 가드를 세우고 성벽 유지를 예약해 자리를 지켜라.',
      tasks: [row('머리 높이에 겹판 가드', 'shieldLine', 0)],
      followup: 'shieldHold',
      pass: '양쪽 어깨를 한 줄로 막고 성벽 유지가 발동했다. 다음 첫 가로 가드의 기력이 1 줄어든다.',
      retry: '겹판 가드를 머리 높이 한 줄에 놓고 성벽 유지를 함께 예약해라.',
    },
    {
      id: 'sera-march', distance: 'far', hand: ['wide', 'shieldRush'], shots: [bellShot(3), bellShot(4)],
      intent: '왼 팔과 가슴을 잇는 두 발', title: '방패가 먼저 간다',
      cue: '가슴 높이 두 곳을 함께 막는다. 넓은 가드로 받은 뒤 방패 돌진을 예약해 밀고 들어가라.',
      tasks: [row('가슴 높이에 넓은 가드', 'wide', 1)],
      followup: 'shieldRush',
      pass: '두 곳을 막아낸 방패가 그대로 길을 열어 중거리에 닿았다.',
      retry: '가슴 높이에 넓은 가드, 이어서 방패 돌진을 예약해라. 패링은 필수가 아니다.',
    },
    {
      id: 'sera-under', distance: 'mid', hand: ['precise', 'assist'], shots: [bellShot(0, 'heavy'), bellShot(3)],
      intent: '왼 어깨 관통탄과 팔 높이의 화살', title: '방패 위로 넘어온 화살',
      cue: '방패 위로 파고드는 관통탄. 왼 어깨에 정밀 받기, 왼 팔에 보조 받기를 놓고 돌파를 예약해라.',
      tasks: [precise('왼 어깨', 0), place('왼 팔에 보조 받기', 'assist', 3), advance],
      pass: '왼 어깨와 팔을 지켜 밀착했다. 방패가 문턱까지 닿는다.',
      retry: '왼 어깨에 정밀 받기, 왼 팔에 보조 받기를 놓고 돌파를 예약해라.',
    },
    {
      id: 'sera-shelter', distance: 'close', hand: ['shieldLine', 'shieldHold'], shots: [bellShot(3), bellShot(5)],
      intent: '문턱을 가로지르는 두 발', title: '방패 뒤 한 사람',
      cue: '문턱을 가로지르는 마지막 두 발. 가슴 높이에 겹판 가드를 세우고 성벽 유지로 연이 건널 길을 지켜라.',
      tasks: [row('가슴 높이에 겹판 가드', 'shieldLine', 1)],
      followup: 'shieldHold',
      pass: '마지막 두 발이 방패에 막혔다. 연이 문턱을 건널 길이 열렸다.',
      retry: '겹판 가드로 가슴 높이 두 발을 막고 성벽 유지를 함께 예약해라.',
    },
  ],
  ines: [
    {
      id: 'ines-thread', distance: 'far', hand: ['assist', 'threadGuard'], shots: [bellShot(3), bellShot(4)],
      intent: '왼 팔에서 가슴으로 이어지는 두 발', title: '첫 칼과 둘째 칼 사이',
      cue: '왼 팔에 보조 받기, 그 옆 가슴에 실 잇기를 붙여 두 방어를 CONNECT로 이어라.',
      tasks: [place('왼 팔에 보조 받기', 'assist', 3), place('가슴에 실 잇기', 'threadGuard', 4), connect],
      pass: '두 칼의 방어가 이어졌다. 연결된 실 잇기와 CONNECT의 패링 보너스가 함께 켜졌다.',
      retry: '왼 팔에 보조 받기, 바로 옆 가슴에 실 잇기를 놓아 CONNECT를 만들어라.',
    },
    {
      id: 'ines-shadow', distance: 'far', hand: ['shadowStep'], shots: [lowTrap],
      intent: '왼 다리 밑에 열리는 장판', title: '세 번째 소리는 바닥에서',
      cue: '빗금은 발밑 장판이다. 방어 대신 손패의 잔영 회피를 예약해 반 걸음을 훔쳐라.',
      tasks: [],
      followup: 'shadowStep',
      pass: '장판을 빠져나가며 중거리로 들어갔다. 다음 CONNECT에 패링 보너스가 더해진다.',
      retry: '장판은 방어 카드로 막히지 않는다. 손패의 잔영 회피를 예약해라.',
    },
    {
      id: 'ines-gap', distance: 'mid', hand: ['precise', 'threadGuard'], shots: [bellShot(2, 'heavy'), bellShot(5)],
      intent: '오른 어깨 관통탄과 뒤따르는 두 번째 화살', title: '한 박자가 빈다',
      cue: '오른 어깨 관통탄을 정밀 받기로 튕기고, 오른 팔에 실 잇기를 붙여 돌파를 예약해라.',
      tasks: [precise('오른 어깨', 2), place('오른 팔에 실 잇기', 'threadGuard', 5), connect, advance],
      pass: '어깨와 팔을 이어 받아냈다. 이제 두 칼이 사수에게 닿는다.',
      retry: '오른 어깨에 정밀 받기, 오른 팔에 실 잇기를 붙여 연결하고 돌파까지 예약해라.',
    },
    {
      id: 'ines-riposte', distance: 'close', hand: ['precise', 'threadGuard', 'crossRiposte'], shots: [bellShot(4), bellShot(5)],
      intent: '가슴과 오른 팔을 재빨리 잇는 연사', title: '답장이 돌아오기 전에',
      cue: '가슴에 정밀 받기, 오른 팔에 실 잇기를 이어 놓고 엇칼 반격을 예약해 두 칼로 되받아쳐라.',
      tasks: [precise('가슴', 4), place('오른 팔에 실 잇기', 'threadGuard', 5), connect],
      followup: 'crossRiposte',
      pass: '연결된 두 부위를 막아내며 엇칼 반격이 종줄을 갈랐다.',
      retry: '정밀 받기와 실 잇기를 이웃한 가슴과 오른 팔에 놓고 엇칼 반격을 예약해라.',
    },
  ],
  liv: [
    {
      id: 'liv-cross', distance: 'far', hand: ['shaftGuard'], shots: [bellShot(1), bellShot(5), bellShot(7)],
      intent: '머리·오른 팔·복부를 찌르는 세 발', title: '세 줄기를 한 번에',
      cue: '세 발이야. 자루를 가슴 앞에 세우면 다 닿아.',
      tasks: [place('가슴에 자루 가로막기', 'shaftGuard', 4)],
      pass: '자루 하나로 세 발을 막았습니다.',
      retry: '자루 가로막기를 가슴에 놓으세요. 중심과 상하좌우를 함께 막습니다.',
    },
    {
      id: 'liv-current', distance: 'far', hand: ['precise'], aim: 1, note: AIM_NOTE, shots: [bellShot(7, 'drop')],
      intent: '복부를 노리는 낮은 화살', title: '팽팽한 줄을 따라',
      cue: '낮게 오네. 튕겨 내면 한 걸음 들어갈 수 있어.',
      tasks: [precise('복부', 7), advance],
      pass: '낮은 화살을 튕겨 내고 중거리까지 들어갔습니다.',
      retry: '복부에 정밀 받기를 놓고 돌파를 예약하세요.',
    },
    {
      id: 'liv-moor', distance: 'mid', hand: ['precise+', 'wide'], note: UPGRADE_NOTE, shots: [bellShot(7, 'heavy'), bellShot(8)],
      intent: '복부 관통탄과 오른 다리의 뒤따르는 화살', title: '두 발에 줄을 받친다',
      cue: '붉은 촉은 뚫고 와. 튕겨 내고 다음 발도 막자.',
      tasks: [precise('복부', 7), place('오른 다리에 넓은 가드', 'wide', 8), advance],
      pass: '두 낮은 화살을 받아냈습니다. 갈고리를 쓸 만큼 가까워졌습니다.',
      retry: '복부에 정밀 받기+, 오른 다리에 넓은 가드, 마지막에 돌파를 예약하세요.',
    },
    {
      id: 'liv-reap', scene: 3, note: UPGRADE_NOTE, distance: 'close', hand: ['precise', 'shaftGuard', 'hookReap+'], shots: [bellShot(4), bellShot(7)],
      intent: '가슴과 복부를 잇는 마지막 연사', title: '매듭째 걷어 올린다',
      cue: '가슴과 배로 한 발씩. 한 발만 되받아도 줄을 걸 수 있어.',
      tasks: [
        ['두 발을 십자로 덮는 자루 가로막기', a => a.covers.some(c =>
          c.kind === 'shaftGuard' && c.cells.includes(4) && c.cells.includes(7)), 'shaftGuard', 4],
        ['정밀 받기 · 가슴이나 복부', a => [4, 7].includes(a.preciseZone), 'precise', 4, true],
      ],
      followup: 'hookReap',
      pass: '십자로 두 발을 받아 내고 가시 휩쓸기로 매듭을 걸었습니다.',
      retry: '자루로 두 발을 막고 가시 휩쓸기+를 예약하세요. 가슴이나 복부에 정밀 받기를 더하면 한 발은 꼭 튕깁니다.',
    },
    {
      id: 'liv-finish', secured: true, scene: 3, distance: 'close', hand: ['precise'], shots: [bellShot(7, 'drop')],
      intent: '복부를 노리는 낮은 화살', title: '매듭을 끊는다',
      cue: '매듭에 걸렸어. 낮게 오는 화살을 튕기고 끊자.',
      tasks: [precise('복부', 7), ['일섬 예약', a => a.finisher, 'finisher']],
      pass: '밀착 패링으로 일섬이 발동했습니다. 사수가 활을 놓고 종줄은 끊어졌습니다.',
      retry: '복부를 정밀 받기로 막고 일섬을 함께 예약하세요. 밀착에서 패링이 성공해야 결정타가 나갑니다.',
    },
  ],
};
