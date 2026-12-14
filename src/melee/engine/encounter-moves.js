// Authored expedition move packets for non-boss enemies.
// A native beat reuses a manifest's release pattern unchanged. Synthetic beats keep
// one displayed target (or one low ground footprint) so intent and stage cues agree.
const native = (source = 0) => ({ kind: 'native', source });
const straight = (zone) => ({ kind: 'straight', zones: [zone] });
const arc = (zone) => ({ kind: 'arc', zones: [zone] });
const pierce = (zone) => ({ kind: 'pierce', zones: [zone] });
const ground = (...zones) => ({ kind: 'ground', zones });
const move = (name, ...beats) => [name, ...beats];

export const ENCOUNTER_MOVES = Object.freeze({
  // 종루 잔해단 · 폐허 관문
  'BELL-N01': [
    move('종편', native()), move('금 간 울림', straight(5), arc(4)), move('문틈 파편', pierce(5), straight(2)),
  ],
  'BELL-N02': [
    move('종줄 훑기', native()), move('낮은 진동', ground(6), arc(3)), move('매듭 튕김', straight(6), pierce(4)),
  ],
  'BELL-N03': [
    move('입막이 파편', native()), move('놋쇠 부채', arc(7), straight(4)), move('잔향 찌르기', pierce(7), arc(1)),
  ],
  'BELL-N04': [
    move('받침 굴림', native()), move('경사 종편', straight(8), arc(5)), move('울림 고리', ground(6), pierce(2)),
  ],
  'BELL-E01': [
    move('되울림', native()), move('고리 반격', arc(2), straight(4)), move('회수 잔향', pierce(2), arc(5)),
    move('문턱 울림', ground(6, 8), straight(2)), move('엇박 회수', native(), arc(4)),
  ],
  'BELL-E02': [
    move('걸쇠 직사', native()), move('문틈 비껴쏘기', arc(0), straight(4)), move('빗장 관통', pierce(0), arc(2)),
    move('하부 진동', ground(6), straight(0)), move('걸쇠 되튐', native(), pierce(3)),
  ],
  'BELL-E03': [
    move('잔향 부채', native()), move('놋쇠 원호', arc(1), straight(5)), move('좁은 종편', pierce(1), arc(4)),
    move('받침 고리', ground(6, 8), straight(1)), move('메아리 역류', straight(3), arc(1)),
  ],

  // 비탈 연수단 · 바람깎이 벼랑
  'KITE-N01': [
    move('날개 쓸기', native()), move('바람 비껴치기', arc(6), straight(3)), move('깃끝 찌르기', pierce(6), arc(1)),
  ],
  'KITE-N02': [
    move('실매듭 직사', native()), move('매듭 포물선', arc(1), straight(4)), move('끊긴 실', pierce(1), arc(7)),
  ],
  'KITE-N03': [
    move('털바람', native()), move('채집 갈퀴', straight(3), arc(6)), move('깃털 관통', pierce(3), straight(8)),
  ],
  'KITE-N04': [
    move('절벽 실낱', native()), move('옆바람 낙하', arc(8), straight(5)), move('실낱 찌르기', pierce(8), arc(2)),
  ],
  'KITE-E01': [
    move('추침 선회', native()), move('날개 비탈', arc(2), straight(5)), move('추침 관통', pierce(2), arc(8)),
    move('하강 바람', ground(6), straight(2)), move('빈 발사대', native(), pierce(4)),
  ],
  'KITE-E02': [
    move('돛날 직사', native()), move('돛 접기', arc(5), straight(1)), move('사냥촉 관통', pierce(5), arc(7)),
    move('측풍 압박', straight(5), ground(6, 8)), move('역돛 찌르기', arc(3), pierce(5)),
  ],
  'KITE-E03': [
    move('낙하 짐추', native()), move('낙하 궤도', arc(7), straight(2)), move('짐끈 관통', pierce(7), straight(5)),
    move('바람 착지', ground(7), arc(3)), move('접힌 낙하산', native(), arc(4)),
  ],

  // 회수 공방 · 가라앉은 주물터
  'REEL-N01': [
    move('손목 고리', native()), move('짧은 회수', straight(1), arc(5)), move('고리 꿰기', pierce(1), straight(8)),
  ],
  'REEL-N02': [
    move('줄끝 빚', native()), move('빚 독촉', arc(0), straight(4)), move('닻끝 관통', pierce(0), arc(6)),
  ],
  'REEL-N03': [
    move('접이 수거', native()), move('손잡이 되튐', arc(8), straight(3)), move('회수 갈고리', pierce(8), arc(1)),
  ],
  'REEL-N04': [
    move('빈 스풀', native()), move('풀린 줄', straight(1), arc(5)), move('스풀 파편', pierce(1), straight(7)),
  ],
  'REEL-E01': [
    move('무게추 왕복', native()), move('옆줄 당김', arc(3), straight(5)), move('갈고리 꿰기', pierce(3), arc(7)),
    move('바닥 고정', ground(6, 8), straight(3)), move('스풀 회수', straight(3), pierce(5)),
  ],
  'REEL-E02': [
    move('닻 회수', native()), move('앵커 궤도', arc(6), straight(2)), move('고리 관통', pierce(6), arc(8)),
    move('줄 고정', ground(6), straight(6)), move('빈손 되감기', native(), arc(4)),
  ],
  'REEL-E03': [
    move('실패공 튕김', native()), move('옆구리 회수', straight(7), arc(3)), move('공침 관통', pierce(7), straight(1)),
    move('발목 고정', ground(8), arc(7)), move('빗나간 갈고리', native(), pierce(4)),
  ],

  // 잿가마 길 · 가마등 생물
  'KILN-N01': [
    move('옹기등 불씨', native()), move('불씨 튀기기', arc(8), straight(4)), move('뜨거운 파편', pierce(8), arc(2)),
  ],
  'KILN-N02': [
    move('재꽃 낙하', native()), move('재꽃 갈래', straight(1), arc(5)), move('꽃심 관통', pierce(1), straight(7)),
  ],
  'KILN-N03': [
    move('재발굽 튕김', native()), move('발굽 튐', arc(6), straight(3)), move('그을음 찌르기', pierce(6), arc(8)),
  ],
  'KILN-N04': [
    move('옹기귀 직사', native()), move('고블린 도약', arc(7), straight(4)), move('깨진 귀', pierce(7), arc(1)),
  ],
  'KILN-E01': [
    move('유약 미끄럼', native()), move('갑옷 쓸기', straight(5), arc(1)), move('유약 바늘', pierce(5), straight(8)),
    move('가마턱 불씨', arc(3), ground(7)), move('깨진 유약', native(), arc(4)),
  ],
  'KILN-E02': [
    move('망치 원호', native()), move('문짝 내리치기', straight(1), arc(4)), move('망치 쐐기', pierce(1), straight(8)),
    move('재구름', arc(5), ground(6, 8)), move('가마문 진동', native(), pierce(3)),
  ],
  'KILN-E03': [
    move('재받이 밀기', native()), move('달팽이 회전', arc(8), straight(5)), move('껍질 파편', pierce(8), arc(2)),
    move('가마바닥', ground(6), straight(8)), move('재받이 튕김', native(), arc(4)),
  ],

  // 접지 필경대 · 이음돌 둑길
  'SCRIPT-N01': [
    move('도장 낙인', native()), move('잉크 줄긋기', straight(6), arc(2)), move('봉인 찌르기', pierce(6), straight(4)),
  ],
  'SCRIPT-N02': [
    move('밀랍 봉인', native()), move('봉랍 포물선', arc(5), straight(1)), move('봉랍 쐐기', pierce(5), arc(7)),
  ],
  'SCRIPT-N03': [
    move('먹물 지우기', native()), move('지운 자리', straight(3), arc(7)), move('먹선 관통', pierce(3), straight(0)),
  ],
  'SCRIPT-N04': [
    move('책갈피 날림', native()), move('책장 넘김', arc(7), straight(3)), move('접힌 모서리', pierce(7), arc(1)),
  ],
  'SCRIPT-E01': [
    move('측량 균열', native()), move('잉크 자', straight(2), arc(5)), move('각도 관통', pierce(2), straight(7)),
    move('붉은 각주', ground(6, 8), arc(2)), move('선분 지우기', native(), pierce(4)),
  ],
  'SCRIPT-E02': [
    move('각주 직사', native()), move('낭독 되울림', arc(1), straight(5)), move('마침표 관통', pierce(1), arc(8)),
    move('문장 낙하', ground(7), straight(1)), move('주석 반전', native(), arc(4)),
  ],
  'SCRIPT-E03': [
    move('집행 도장', native()), move('잉크 찍기', arc(7), straight(2)), move('붉은 봉인', ground(6), pierce(7)),
    move('도장 가장자리', straight(7), arc(4)), move('명령 취소', native(), straight(5)),
  ],

  // 굴절 채굴조 · 각광 채석장
  'GLASS-N01': [
    move('유리 굴절', native()), move('격자 반사', arc(1), straight(5)), move('유리 실금', pierce(1), arc(7)),
  ],
  'GLASS-N02': [
    move('톱니 미끄럼', native()), move('유리 이빨', straight(6), arc(2)), move('톱니 관통', pierce(6), straight(8)),
  ],
  'GLASS-N03': [
    move('반사판 직사', native()), move('반사 뒤집기', arc(7), straight(3)), move('유리 빛줄', pierce(7), arc(0)),
  ],
  'GLASS-N04': [
    move('광맥 도탄', native()), move('굴절 파편', straight(8), arc(4)), move('광맥 꿰기', pierce(8), straight(1)),
  ],
  'GLASS-E01': [
    move('격자 직사', native()), move('광선 분기', arc(1), straight(4)), move('격자 관통', pierce(1), arc(7)),
    move('유리턱 파쇄', ground(6, 8), straight(1)), move('빛의 모서리', native(), arc(5)),
  ],
  'GLASS-E02': [
    move('굴절창 굴절', native()), move('창 너머 굴절', arc(0), straight(5)), move('광창 관통', pierce(0), straight(8)),
    move('반사면 파동', arc(4), ground(7)), move('굴절 역상', native(), pierce(3)),
  ],
  'GLASS-E03': [
    move('편광 직사', native()), move('방패 빛튐', arc(5), straight(2)), move('편광 관통', pierce(5), arc(8)),
    move('유리 바닥선', ground(6), straight(5)), move('방패 뒤 빛', native(), arc(4)),
  ],

  // 검은뿌리 군락 · 검은뿌리 둔덕
  'ROOT-N01': [
    move('새뿌리 도약', native()), move('뿌리 솟음', arc(7), straight(4)), move('가느다란 뿌리', pierce(7), arc(1)),
  ],
  'ROOT-N02': [
    move('열매갑 포물선', native()), move('껍질 파편', straight(0), arc(5)), move('씨앗 침', pierce(0), straight(8)),
  ],
  'ROOT-N03': [
    move('가시발 쓸기', native()), move('벌레 걸음', arc(6), straight(3)), move('뿌리 못', pierce(6), arc(8)),
  ],
  'ROOT-N04': [
    move('뿌리혹 굴림', native()), move('혹 튕기기', straight(8), arc(4)), move('뿌리 고리', ground(6), pierce(8)),
  ],
  'ROOT-E01': [
    move('가시 길잡이', native()), move('뿌리 활', arc(4), straight(7)), move('길목 꿰기', pierce(4), arc(1)),
    move('뿌리 장판', ground(6, 8), straight(4)), move('가시 길막', native(), pierce(5)),
  ],
  'ROOT-E02': [
    move('씨앗 방패', native()), move('방패 씨앗', arc(1), straight(6)), move('갑피 관통', pierce(1), arc(8)),
    move('뿌리 고정', straight(1), ground(7)), move('씨앗 반동', arc(4), pierce(1)),
  ],
  'ROOT-E03': [
    move('굴근 원호', native()), move('파수 회전', straight(4), arc(0)), move('뿌리 쐐기', pierce(4), straight(8)),
    move('지면 뻗침', ground(6), arc(4)), move('굴근 되감기', native(), pierce(2)),
  ],

  // 재등 행렬 · 꺼진 재의 행렬로
  'ASH-N01': [
    move('재깃발 흔들기', native()), move('깃발 불씨', straight(1), arc(5)), move('재깃대 찌르기', pierce(1), straight(7)),
  ],
  'ASH-N02': [
    move('등심지 살포', native()), move('흩어진 심지', arc(6), straight(2)), move('심지 관통', pierce(6), arc(8)),
  ],
  'ASH-N03': [
    move('그을음 발굽', native()), move('발굽 재분사', straight(8), arc(3)), move('검댕 못', pierce(8), straight(5)),
  ],
  'ASH-N04': [
    move('재받이 포물선', native()), move('쥐불 튕김', straight(5), arc(1)), move('재받이 쐐기', pierce(5), arc(7)),
  ],
  'ASH-E01': [
    move('검댕 횃불', native()), move('횃불 궤도', straight(5), arc(1)), move('불씨 관통', pierce(5), straight(7)),
    move('재바닥 점화', ground(6, 8), arc(5)), move('검댕 역류', native(), pierce(3)),
  ],
  'ASH-E02': [
    move('향로 직사', native()), move('향재 부채', arc(7), straight(3)), move('향로 못', pierce(7), arc(1)),
    move('향재 낙인', ground(6), straight(7)), move('방패 연무', arc(4), pierce(7)),
  ],
  'ASH-E03': [
    move('불씨 추적', native()), move('뒤따른 불씨', straight(1), arc(6)), move('불씨 관통', pierce(1), straight(8)),
    move('재의 흔적', arc(3), ground(7)), move('횃불 잔상', native(), pierce(5)),
  ],

  // 염조 경비 · 염풍 갯벌
  'TIDE-N01': [
    move('염방울 튕김', native()), move('소금 방울', straight(7), arc(3)), move('방울 꿰기', pierce(7), straight(0)),
  ],
  'TIDE-N02': [
    move('소라창 직사', native()), move('조개 나선', arc(0), straight(5)), move('소라끝 관통', pierce(0), arc(7)),
  ],
  'TIDE-N03': [
    move('소금발 낙인', native()), move('게발 튐', arc(6), straight(3)), move('백염 선', ground(6), pierce(6)),
  ],
  'TIDE-N04': [
    move('물결씨 곡사', native()), move('물결 번짐', straight(8), arc(4)), move('물방울 관통', pierce(8), straight(1)),
  ],
  'TIDE-E01': [
    move('소금껍질 포수', native(0)), move('맞은편 곡사', native(1)), move('염수 직사', straight(1), arc(5)),
    move('포수 관통', pierce(7), straight(4)), move('염풍 궤도', arc(1), straight(8)),
  ],
  'TIDE-E02': [
    move('조개 고리', native()), move('물띠 회전', arc(6), straight(8)), move('소금 고리', ground(6, 8), pierce(6)),
    move('물띠 직사', straight(6), arc(3)), move('조개판 반동', native(), straight(4)),
  ],
  'TIDE-E03': [
    move('물주머니', native(0)), move('잠수 반대편', native(1)), move('수압 궤도', arc(0), straight(5)),
    move('물주머니 관통', pierce(5), arc(8)), move('잠수 상승', straight(0), arc(7)),
  ],

  // 못장수 연맹 · 철침목 길
  'NAIL-N01': [
    move('못주머니 발사', native()), move('못머리 굴림', arc(7), straight(3)), move('못끝 관통', pierce(7), arc(1)),
  ],
  'NAIL-N02': [
    move('장대끝 직사', native()), move('막대 훑기', arc(0), straight(5)), move('긴 끝 관통', pierce(0), arc(8)),
  ],
  'NAIL-N03': [
    move('쐐기발 낙인', native()), move('기어 발톱', straight(6), arc(2)), move('바닥 쐐기', ground(6), pierce(6)),
  ],
  'NAIL-N04': [
    move('철편 고리', native()), move('철편 튕김', straight(8), arc(4)), move('바닥 조각', ground(8), pierce(8)),
  ],
  'NAIL-E01': [
    move('장대못 조준', native(0)), move('낮은 홈', native(1)), move('못줄 관통', { ...pierce(1), poseSource: 2 }, { ...straight(7), poseSource: 3 }),
    move('못비', straight(4), arc(1)), move('꺾인 연사', arc(7), pierce(2), straight(5)),
  ],
  'NAIL-E02': [
    move('접이창 좌측', native(0)), move('접이창 우측', native(1)), move('창날 관통', pierce(3), straight(5)),
    move('접힌 창끝', arc(5), straight(3)), move('창문 되튐', native(0), arc(8)),
  ],
  'NAIL-E03': [
    move('쐐기꾼 낙인', native(0)), move('받침 파동', ground(6), arc(4)), move('망치와 쐐기', { ...ground(6, 8), poseSource: 1 }, straight(6)),
    move('철못 관통', pierce(8), arc(4)), move('쐐기발 역점화', ground(6), arc(8)),
  ],
});
