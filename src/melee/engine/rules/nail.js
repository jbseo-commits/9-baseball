// 못장수 연맹: 박힌 것은 빠지지 않는다
import { a, burst, cell, clamp, g, native, open, p, s, shards, word } from './kit.js';

export const NAIL = {
  'NAIL-N01': {
    name: '박힌 못', text: '맞을 때마다 못이 박혀 모든 공격이 2씩 더 아프다. 패링하면 하나씩 빠진다.',
    plan: ({ n, m }) => {
      const k = m.k ?? 0;
      return { move: k ? `못 ${k}개` : '못주머니', beats: n % 2 ? [s(7, k * 2)] : [s(7, k * 2), a(1, k * 2)], gauge: [k, 3], tone: k > 1 ? 'threat' : undefined, note: k ? `모든 발이 ${k * 2} 더 아프다` : '맞으면 못이 박힌다', fx: 'nail' };
    },
    learn: ({ m }, r) => ({ k: clamp((m.k ?? 0) + r.hits.length - r.parries.length, 0, 3) }),
  },
  'NAIL-N02': {
    name: '가짜 먼저', text: '첫 발은 간지러운 가짜, 한 박자 늦은 둘째가 진짜다.',
    plan: ({ n, dice }) => { const [fake, real] = dice.spread(n, 2); return { move: '헛찌르기', beats: [burst([fake, real], { gaps: .5, power: [-5, 4] }), ...(n % 2 ? [] : [a(dice.at(n, [1, 3, 5, 7].filter(z => z !== real && z !== fake)), -2)])], marks: [real], note: `진짜는 ${word(real)}`, fx: 'nail' }; },
    learn: () => ({}),
  },
  'NAIL-N03': {
    name: '쐐기 틈', text: '지난 턴 카드를 놓은 자리에 쐐기를 박아 관통한다.',
    plan: ({ n, m }) => m.c == null ? { move: '쐐기발', beats: [g(6), a(4)], note: '놓은 자리를 다음에 뚫는다', fx: 'nail' }
      : { move: '쐐기 박기', beats: [p(m.c), n % 2 ? g(m.c === 6 ? 8 : 6) : s(m.c === 6 ? 8 : 6)], tone: 'threat', marks: [m.c], note: `놓았던 ${word(m.c)}를 뚫는다`, fx: 'nail' },
    learn: (_, r) => ({ c: r.centers[0] ?? null }),
  },
  'NAIL-N04': {
    name: '주워 쓰기', text: '막고 떨어진 쇳조각을 줍는다. 셋을 모으면 한꺼번에 뿌린다. 패링하면 줍지 못한다.',
    plan: ({ n, m }) => {
      const k = m.k ?? 0;
      return k > 2 ? { move: '철편 뿌리기', beats: [shards([0, 2, 4, 6], 9), s(8)], tone: 'threat', fixed: true, gauge: [3, 3], note: '모은 조각을 뿌린다', fx: 'nail' }
        : { move: '철편', beats: n % 2 ? [s(8), a(3)] : [s(8), a(4)], gauge: [k, 3], note: '막으면 조각을 줍는다', fx: 'nail' };
    },
    learn: ({ m }, r) => ({ k: (m.k ?? 0) > 2 ? 0 : clamp((m.k ?? 0) + r.guards.length, 0, 3) }),
  },
  'NAIL-E01': {
    name: '두 홈', text: '멀면 윗홈에서 느리고 무거운 한 발, 붙으면 아랫홈에서 빠른 세 발이 나온다.',
    plan: ({ n, d, m }) => m.jam ? { move: '걸린 홈', ...open(1, '못이 홈에 걸렸다') }
      : d === 'far' ? n % 2 ? { move: '윗홈', beats: [native(0, 5)], tone: 'threat', note: '느리고 무겁다', fx: 'nail' } : { move: '홈 긁기', beats: [native(1), a(1)], note: '다음 턴 다시 윗홈', fx: 'nail' }
        : d === 'close' ? { move: '아랫홈', beats: [burst([7, 7, 4], { gaps: .14, power: -2 })], tone: 'threat', break: 'precise', note: '빠른 세 발', fx: 'nail' }
          : { move: '홈 바꾸기', beats: n % 2 ? [native(0), s(7)] : [native(1), a(1)], note: '멀면 무겁고 붙으면 빠르다', fx: 'nail' },
    learn: (_, r) => ({ jam: r.broken }),
  },
  'NAIL-E02': {
    name: '반대편 창', text: '지난 턴 가린 쪽의 반대편을 찌른다. 가운데를 가렸으면 양쪽을 찌른다.',
    plan: ({ n, m }) => {
      if (m.shut) return { move: '접힌 창', ...open(5, '창이 접혀 걸렸다') };
      const c = m.c ?? 0, opp = 2 - c;
      return { move: c === 1 ? '양쪽 펼침' : opp ? '오른 창' : '왼 창', beats: c === 1 ? [s(3), s(5)] : [s(cell(1, opp)), a(cell(n % 2 ? 0 : 2, opp))], ...(n % 3 === 0 ? { break: 'connect', tone: 'threat' } : {}), note: c === 1 ? '가운데를 가려 양쪽으로' : `가린 쪽의 반대, ${opp ? '오른쪽' : '왼쪽'}`, fx: 'nail' };
    },
    learn: (_, r) => ({ c: r.centers.length ? r.centers[0] % 3 : 1, shut: r.broken }),
  },
  'NAIL-E03': {
    name: '쐐기 바닥', text: '망치질마다 바닥에 쐐기가 하나씩 는다. 둘 이상 솟은 뒤 넘으면 모두 빠진다.',
    plan: ({ m }) => {
      if (m.out) return { move: '빠진 쐐기', ...open(7, '쐐기를 다시 고른다') };
      const k = m.k ?? 0;
      return k ? { move: `쐐기 ${k}개`, beats: [g([[6], [6, 8], [6, 7, 8]][k - 1]), k > 2 ? p(4) : s(4, 1), a(k % 2 ? 1 : 5, 1)], ...(k > 1 ? { break: 'evade' } : {}), tone: k > 1 ? 'threat' : undefined, gauge: [k, 3], note: k > 1 ? '넘으면 모두 빠진다' : '다음 턴 하나 더', fx: 'nail' }
        : { move: '첫 망치질', beats: [s(7), a(4), s(0)], gauge: [0, 3], note: '다음 턴부터 바닥에 솟는다', fx: 'nail' };
    },
    learn: ({ m }, r) => m.out ? {} : r.broken ? { out: true } : { k: clamp((m.k ?? 0) + 1, 0, 3) },
  },
  'NAIL-B01': {
    name: '놓이는 철길', text: '턴마다 침목이 하나씩 놓이고, 셋이 놓이면 쐐기가 한 줄을 달려온다. 한 턴에 두 번 패링하면 침목이 빠진다.',
    plan: ({ m, phase }) => {
      if (m.wreck) return { move: '탈선', ...open(4, '철길에서 벗어났다'), gauge: [0, 3] };
      const r = m.r ?? 0, gauge = [r, 3], fx = 'nail';
      if (r > 2) return { move: '달려오는 쐐기', beats: phase === 1 ? [burst([4, 3, 5], { gaps: .14 }), a(1)] : [p(4), burst([3, 5, 7], { gaps: .14 })], break: 'precise', tone: 'threat', gauge, fx, note: '첫 발을 쳐 내면 탈선한다' };
      return { move: ['첫 침목', '둘째 침목', '셋째 침목'][r], gauge, fx, fixed: r === 2, note: r === 2 ? '다음 턴 달려온다' : '두 번 패링하면 하나 빠진다',
        beats: phase === 1 ? [[native(0)], [s(6), a(4)], [a(5), s(8)]][r] : [[g(7, 8), s(1)], [s(0), s(3), p(6)], [g(6, 7), a(5), s(3)]][r] };
    },
    learn: ({ m, phase }, r) => m.wreck ? {} : (m.r ?? 0) > 2 ? { wreck: r.broken, r: phase - 1 } : { r: clamp((m.r ?? 0) + (r.parries.length > 1 ? -1 : 1), 0, 3) },
  },
};
