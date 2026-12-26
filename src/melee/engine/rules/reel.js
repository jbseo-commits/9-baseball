// 회수 공방: 나간 것은 돌아온다
import { a, back, burst, clamp, g, mirror, open, p, s, word, words } from './kit.js';

export const REEL = {
  'REEL-N01': {
    name: '하나뿐인 고리', text: '고리가 하나뿐이다. 막으면 주우러 가느라 틈이 나고, 맞으면 곧바로 되찾아 두 번 던진다.',
    plan: ({ n, m, dice }) => m.lost ? { move: '고리 줍기', ...open(1, '떨어진 고리를 줍는다') }
      : m.again ? { move: '되찾은 고리', beats: [burst([1, dice.at(n, [0, 2, 4])]), a(7)], tone: 'threat', note: '바로 되찾았다', fx: 'thread' }
        : { move: '손목 고리', beats: [s(1), a(dice.at(n, [3, 5, 7]))], note: '모두 막으면 고리를 놓친다', fx: 'thread' },
    learn: ({ m }, r) => m.lost ? {} : { lost: r.perfect, again: !r.perfect },
  },
  'REEL-N02': {
    name: '불어나는 빚', text: '맞은 만큼 빚이 쌓여 다음 발이 는다. 모두 막으면 한 발을 갚는다.',
    plan: ({ n, m, dice }) => {
      const debt = m.debt ?? 0;
      return { move: debt ? `빚 독촉 ${debt}` : '줄끝 촉', beats: [burst(dice.spread(n, 2 + debt), { gaps: .24 })], fixed: debt > 1, gauge: [debt, 3], tone: debt > 1 ? 'threat' : undefined, note: debt ? `빚 ${debt}발이 얹혔다` : '맞으면 빚이 된다', fx: 'thread' };
    },
    learn: ({ m }, r) => ({ debt: clamp((m.debt ?? 0) + (r.perfect ? -1 : r.hits.length), 0, 3) }),
  },
  'REEL-N03': {
    name: '끌어당김', text: '맞으면 집게 앞으로 한 걸음 끌려간다. 코앞에서는 관통으로 집는다.',
    plan: ({ d }) => d === 'close' ? { move: '집게 물기', beats: [p(4), s(8)], tone: 'threat', note: '코앞에서는 관통', fx: 'chain' }
      : { move: '자석추', beats: [s(8), a(5)], note: '맞으면 끌려간다', fx: 'chain' },
    learn: ({ d }, r) => ({ push: r.hits.length && d !== 'close' ? 1 : 0 }),
  },
  'REEL-N04': {
    name: '풀리는 실패', text: '실패가 풀릴수록 네 발, 세 발, 두 발로 준다. 다 풀리면 감는 동안 틈이 난다.',
    plan: ({ n, m, d, dice }) => {
      const left = m.left ?? 3;
      return left ? { move: `실패 ${left}바퀴`, beats: [burst(dice.spread(n, left + 1))], fixed: true, retreat: d === 'close', gauge: [left, 3], tone: left === 3 ? 'threat' : undefined, note: `${left}턴 뒤 다 풀린다`, fx: 'thread' }
        : { move: '빈 실패', ...open(1, '실패를 다시 감는다'), gauge: [0, 3] };
    },
    learn: ({ m }) => ({ left: (m.left ?? 3) ? (m.left ?? 3) - 1 : 3 }),
  },
  'REEL-E01': {
    name: '왕복 추', text: '추가 반대편으로 돌아오며 더 세게 친다. 첫 발을 이어 막으면 줄이 엉킨다. 붙으면 돌아올 길이 없다.',
    plan: ({ n, d, m }) => {
      if (m.tangled) return { move: '엉킨 줄', ...open(4, '줄이 엉켰다') };
      if (d === 'close') return { move: '짧은 줄', beats: [s(3), s(5), a(1)], note: '짧아서 돌아오지 못한다', fx: 'chain' };
      if (n % 3 === 0) return { move: '줄 감기', beats: [s(4), a(8)], note: '감는 동안은 왕복하지 않는다', fx: 'chain' };
      const out = n % 2 ? 3 : 5;
      return { move: '무게추 왕복', beats: [back(out, mirror(out), 2)], break: 'connect', tone: 'threat', note: `${word(mirror(out))}로 더 세게 돌아온다`, fx: 'chain' };
    },
    learn: (_, r) => ({ tangled: r.broken }),
  },
  'REEL-E02': {
    name: '박힌 닻', text: '닻이 바닥에 박히면 뽑힐 때까지 매 턴 그 자리를 휩쓴다. 넘어서 피하면 닻이 헛돈다.',
    plan: ({ n, m, dice }) => m.loose ? { move: '헛도는 닻', ...open(6, '닻을 끌어 올린다') }
      : m.stuck ? { move: '닻줄 쓸기', beats: [g(6, 7), s(dice.at(n, [0, 1, 2, 5]))], break: 'evade', tone: 'threat', note: '피하면 닻이 뽑힌다', fx: 'chain' }
        : { move: '닻 던지기', beats: [p(6), a(2)], note: '바닥에 박히면 매 턴 쓴다', fx: 'chain' },
    learn: ({ m }, r) => m.loose ? {} : m.stuck && r.evaded ? { loose: true } : { stuck: true },
  },
  'REEL-E03': {
    name: '태엽', text: '세 번 감으면 네 발이 한꺼번에 풀린다. 감는 동안 두 턴을 패링하면 태엽이 부러진다.',
    plan: ({ m }) => {
      if (m.snapped) return { move: '부러진 태엽', ...open(7, '태엽을 갈아 끼운다'), gauge: [0, 3], fx: 'gear' };
      const w = m.w ?? 0;
      return w < 2 ? { move: `태엽 ${w + 1}번`, beats: w ? [s(7), a(3)] : [s(7), a(5)], gauge: [w + 1, 3], note: m.jam ? '한 번 더 패링하면 부러진다' : '두 번 패링하면 부러진다', fx: 'gear' }
        : { move: '태엽 풀기', beats: [burst([7, 3, 5, 1], { power: -3 })], fixed: true, break: 'precise', tone: 'threat', gauge: [3, 3], note: '네 발이 한꺼번에', fx: 'gear' };
    },
    learn: ({ m }, r) => {
      const w = m.w ?? 0;
      if (m.snapped) return {};
      if (w === 2) return { snapped: r.broken };
      const jam = (m.jam ?? 0) + (r.parries.length ? 1 : 0);
      return jam > 1 ? { snapped: true } : { w: w + 1, jam };
    },
  },
  'REEL-B01': {
    name: '쌍실', text: '왼 실패가 던진 것은 다음 턴 오른 실패가 거둔다. 패링으로 쳐 낸 실은 돌아오지 않는다.',
    plan: ({ m, phase, n }) => {
      if (m.slack) return { move: '느슨한 실', ...open(4, '두 실패가 헛돈다') };
      const i = m.i ?? 0, due = m.due ?? [], home = due.map(z => a(mirror(z), 1));
      const out = [[0, 3], [2, 5], [3, 6]][i % 3];
      if (i % 3 === 2) return { ...(phase === 1 ? { move: '돌아갈 실 끊기', beats: [s(0), s(4), ...home], break: 'precise' }
        : { move: '쌍실 교차망', beats: [g(6, 8), a(3), p(5), ...home], break: 'evade' }), tone: 'threat', marks: due.map(mirror), note: '첫 발을 끊으면 실이 풀린다', fx: 'thread' };
      return { move: i % 3 ? '오른 실패' : '왼 실패', beats: [burst(out), a(i % 2 ? 1 : 7, 1), ...home], marks: due.map(mirror), note: home.length ? `${words(due.map(mirror))}로 거둬들인다` : `다음 턴 ${words(out.map(mirror))}로 돌아온다`, fx: 'thread' };
    },
    learn: ({ m }, r) => {
      const i = m.i ?? 0, out = [[0, 3], [2, 5], []][i % 3];
      return m.slack ? { i } : { i: i + 1, slack: r.broken, due: r.broken ? [] : out.filter(z => !r.parries.includes(z)) };
    },
  },
};
