// First chapter, an optional point of view on the existing prologue and gate duel.
// Draft staging of docs/narrative/{black-swordsman,riv}-scenario.md, not new combat events.
const chapters = {
  hero: {
    title: '잊혀진 검', name: '검은 검사',
    scenes: [
      { id: 'BS_S01', place: '문설주', art: 'gate', title: '손이 먼저 기억했다',
        prose: '빗금을 손가락으로 짚었다. 날이 닿던 높이에서, 흉터 위로 다른 손 하나가 겹쳤다.',
        voice: '내 손이 아닌데. 검을 쥐는 법은 알고 있다.' },
      { id: 'BS_S02', place: '망루 아래', art: 'sunset', title: '금지된 물건',
        speakers: ['망루의 사수', '검은 검사'],
        prose: '“검을 내려놔. 네가 뭘 들고 있는지는 아나?”\n“무기 아닌가?”',
        speaker: '망루의 사수', voice: '그건 금지된 물건이다.' },
      { id: 'BS_S03', place: '숲길', art: 'road', title: '빈 검집',
        prose: '부러진 활 옆에 검집이 놓여 있다. 순례자가 그것을 발끝으로 밀어 길을 비켰다.',
        speaker: '순례자', voice: '검집은 장식품이지. 안에 뭘 넣는지는 아무도 몰라.',
        inspect: '검집을 살핀다', clue: '검집 안쪽에 날이 스친 자국이 남았다. 손때 묻은 입구의 빗금. 관문의 문설주에도 있었다.' },
      { id: 'BS_S04', place: '마을', art: 'village', title: '나무 활을 받았다',
        speakers: ['아이', '검은 검사'],
        prose: '“멀리서 싸워. 가까이 가면 다친대.”\n“누가 그러던?”',
        speaker: '아이', voice: '엄마가.', found: '나무 활' },
      { id: 'BS_S05', place: '사수가 쓰러진 뒤', art: 'camp', title: '그 기사단은 끝났는데…',
        prose: '사수의 마지막 시선은 내 얼굴이 아니라 칼에 새겨진 문양에 멎었다. 불빛에 비춰 보니, 검집에 난 빗금과 꼭 맞았다.',
        voice: '내가 낯선 건 이 세계인가, 이 몸인가.', found: '기사단의 문양' },
    ],
  },
  liv: {
    title: '기다림', name: '리브',
    scenes: [
      { id: 'RV01', place: '불가', art: 'camp', title: '빈자리 하나',
        prose: '맞은편 돌이 아직 따뜻하다. 나루가 남긴 물건을 그 자리에 놓고 장작을 한 토막 더 얹었다.',
        voice: '불이 꺼지기 전에 돌아온다고 했어.' },
      { id: 'RV02', place: '망루 아래', art: 'gate', title: '한 줄이 비었다',
        prose: '나루의 이름을 대자 사수가 명부를 펼쳤다. 검지가 한 줄을 훑었다. 빈 줄이었다.',
        voice: '잠깐만. 방금 그 자리를 다시 보여 줘.' },
      { id: 'RV03', place: '숲길', art: 'road', title: '발자국 두 줄',
        prose: '둘이 나란히 걷던 길이다. 젖은 흙 위에 찍힌 두 줄의 발자국 중 하나가 문득 끊겼다.',
        voice: '여기서부터 혼자 걸었을 리가 없어.',
        inspect: '흙을 걷어 낸다', clue: '마지막 발자국 옆으로 쇠붙이가 눌린 자리. 나루의 물건을 대 보니 굽은 가장자리까지 들어맞았다.' },
      { id: 'RV04', place: '마을 · 검사가 오기 전', art: 'village', title: '아직 시위가 없는 활',
        speakers: ['아이'],
        prose: '아이가 나뭇가지를 휘고 있다. 두 손이 모자라 보여 한쪽 끝을 잡아 주었다.\n“누구 기다려요?”',
        voice: '응. 조금 늦는 사람이 있어.', found: '나무 활' },
      { id: 'RV05', place: '사수가 쓰러진 뒤', art: 'camp', title: '이송 기록',
        prose: '이름 칸은 비었다. 그런데 옆에 찍힌 도장은 본 적이 있다. 빈자리에 놓아 두었던 나루의 물건에도 같은 문양이 있다.',
        voice: '늦는 것과 돌아오지 않는 건 다르잖아.', found: '이름 없는 도장' },
    ],
  },
};

// Read the existing checkpoint. Defeat, retreat, inspecting a clue or replaying
// a scene cannot open a victory or alter a save. Slot zero is the gate duel.
export function gateMemory({ fighter, index, pending }) {
  const chapter = chapters[fighter];
  if (!chapter) return null;
  const won = index > 0 || Boolean(pending);
  return { ...chapter, won, scenes: chapter.scenes.slice(0, won ? 5 : 4) };
}
