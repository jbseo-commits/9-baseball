// 비탈 연수단: 바람과 거리
import { a, burst, cell, clamp, g, mirror, open, p, s, word, words } from './kit.js';

export const KITE = {
  'KITE-N01': {
    name: '내려앉는 깃', text: '깃이 한 턴에 한 줄씩 내려온다. 바닥에 닿으면 날개를 접느라 틈이 난다.',
    plan: ({ n, m }) => {
      const r = m.row ?? 0;
      if (r > 2) return { move: '접은 날개', ...open(7, '날개를 접는 틈') };
      const c = n % 3;
      return { move: '내려오는 깃', beats: [a(cell(r, c), 1), s(cell(r, (c + 1) % 3), 1), ...(r < 2 ? [a(cell(r + 1, (c + 2) % 3))] : [])], gauge: [r + 1, 3], note: r < 2 ? '다음 턴은 한 줄 아래' : '다음 턴 바닥에 닿는다', fx: 'wind' };
    },
    learn: ({ m }) => ({ row: ((m.row ?? 0) + 1) % 4 }),
  },
  'KITE-N02': {
    name: '조이는 매듭', text: '한 발이라도 맞으면 매듭이 조여 발이 늘고, 모두 막으면 풀려 준다.',
    plan: ({ n, m, dice }) => {
      const k = m.k ?? 3;
      return { move: `매듭 ${k}겹`, beats: [burst(dice.spread(n, k))], fixed: true, gauge: [k - 1, 4], tone: k > 3 ? 'threat' : undefined, note: '맞으면 조이고 막으면 풀린다', fx: 'thread' };
    },
    learn: ({ m }, r) => ({ k: clamp((m.k ?? 3) + (r.perfect ? -1 : 1), 2, 5) }),
  },
  'KITE-N03': {
    name: '늦는 리본', text: '던진 리본은 다음 턴에 온다. 어디로 올지는 한 턴 먼저 보인다.',
    plan: ({ n, dice }) => {
      const ribbon = k => dice.at(k, [0, 2, 3, 5, 6, 8], 'ribbon');
      return { move: '바람 리본', beats: [s(dice.at(n, [1, 4, 7])), ...(n % 2 ? [s(dice.at(n, [3, 5], 1))] : []), ...(n > 1 ? [a(ribbon(n - 1), 2)] : [])], marks: [ribbon(n)], note: `다음 턴 ${word(ribbon(n))}에 리본`, fx: 'mark' };
    },
    learn: () => ({}),
  },
  'KITE-N04': {
    name: '팽팽한 실', text: '멀수록 실이 팽팽해 세다. 붙으면 실을 못 던지고 물러난다.',
    plan: ({ d }) => d === 'far' ? { move: '팽팽한 실촉', beats: [a(8, 2), a(6, 2)], tone: 'threat', note: '멀어서 세다', fx: 'thread' }
      : d === 'mid' ? { move: '실촉', beats: [s(8), a(2)], note: '더 붙으면 못 던진다', fx: 'thread' }
        : { move: '엉킨 실', ...open(8, '실이 엉켜 물러난다'), retreat: true },
    learn: () => ({}),
  },
  'KITE-E01': {
    name: '선회', text: '좌우를 번갈아 돌며 쏘고, 붙으면 물러난다. 물러날 때 추격에 성공하면 날개가 꺾인다.',
    plan: ({ n, d, m }) => {
      if (m.caught) return { move: '꺾인 날개', ...open(4, '붙잡혀 날개가 꺾였다') };
      const c = n % 2 ? 2 : 0;
      if (n % 3 === 0) return { move: '하강 선회', beats: [g(6 + c), a(c), s(3 + c)], break: 'evade', tone: 'threat', retreat: d === 'close', note: '바닥을 피하면 선회가 끊긴다', fx: 'wind' };
      return { move: c ? '오른 선회' : '왼 선회', beats: [a(c), s(3 + c), a(7)], retreat: d === 'close', note: d === 'close' ? '물러난다 · 추격하면 꺾인다' : `다음은 ${c ? '왼쪽' : '오른쪽'}`, fx: 'wind' };
    },
    learn: ({ m }, r) => ({ caught: !m.caught && (r.move === 'chase' || r.broken) }),
  },
  'KITE-E02': {
    name: '사냥감', text: '맞은 자리를 다음 턴 관통으로 다시 노린다. 그 한 발을 정밀 패링하면 사냥을 멈춘다.',
    plan: ({ n, m, dice }) => {
      if (m.lost) return { move: '놓친 사냥감', ...open(5, '사냥감을 놓쳤다') };
      if (m.prey == null) return { move: '사냥촉', beats: [s(5), a(dice.at(n, [0, 1, 7]))], note: '맞은 자리가 사냥감이 된다', fx: 'mark' };
      return { move: '사냥감 꿰기', beats: [p(m.prey, 2), a(mirror(m.prey) === m.prey ? 4 : mirror(m.prey))], break: 'precise', tone: 'threat', marks: [m.prey], note: `${word(m.prey)}를 노린다`, fx: 'mark' };
    },
    learn: (_, r) => r.broken ? { lost: true } : r.hits.length ? { prey: r.hits[0] } : {},
  },
  'KITE-E03': {
    name: '떨어지는 짐', text: '셋을 세면 짐이 바닥 전체로 떨어진다. 피하면 짐꾼이 짐에 깔린다.',
    plan: ({ m }) => {
      if (m.pinned) return { move: '짐에 깔림', ...open(7, '제 짐에 깔렸다') };
      const c = m.c ?? 3;
      return c === 3 ? { move: '짐 풀기', beats: [a(7), s(4), a(0)], gauge: [1, 3], note: '두 턴 뒤 짐이 떨어진다', fx: 'charge' }
        : c === 2 ? { move: '기우는 짐', beats: [a(7), s(4), a(1), s(5)], gauge: [2, 3], note: '다음 턴 짐이 떨어진다', fx: 'charge' }
          : { move: '낙하', beats: [g(6, 7, 8), a(4), s(1)], break: 'evade', tone: 'threat', gauge: [3, 3], fixed: true, note: '바닥 전체', fx: 'charge' };
    },
    learn: ({ m }, r) => m.pinned ? {} : (m.c ?? 3) === 1 ? (r.broken ? { pinned: true } : {}) : { c: (m.c ?? 3) - 1 },
  },
  'KITE-B01': {
    name: '돌개바람', text: '맞으면 바람에 밀려 한 걸음 멀어진다. 내리꽂은 돛을 한 발도 안 맞으면 돛이 바닥에 박힌다.',
    plan: ({ m, phase, d }) => {
      if (m.stuck) return { move: '박힌 돛', ...open(4, '돛이 바닥에 박혔다') };
      const i = (m.i ?? 0) % 3, wind = d === 'far' ? '맞으면 더 세게 몰린다' : '맞으면 바람에 밀려난다';
      return { ...(phase === 1 ? [
        { move: '상승풍 쌍침', beats: [a(0), a(2)] }, { move: '절벽 하강', beats: [a(1), s(7)] },
        { move: '돌개바람 매듭', beats: [a(1), s(4), a(7)], break: 'connect', tone: 'threat' },
      ] : [
        { move: '돛살 투하', beats: [p(4), s(2)] }, { move: '사선 끌기', beats: [burst([0, 4, 8])] },
        { move: '깃 끝 낙하', beats: [s(2), a(6)], break: 'precise', tone: 'threat' },
      ])[i], note: phase === 2 ? '다 막으면 돛이 박힌다' : wind, fx: 'wind' };
    },
    learn: ({ m, phase, d }, r) => ({ i: m.stuck ? m.i : (m.i ?? 0) + 1, stuck: !m.stuck && (r.broken || (phase === 2 && r.perfect)), push: phase === 1 && r.hits.length && d !== 'far' ? -1 : 0 }),
  },
};
