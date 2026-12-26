// 검은뿌리 군락: 머물수록 자란다
import { a, burst, clamp, g, open, p, s, word } from './kit.js';

export const ROOT = {
  'ROOT-N01': {
    name: '발목 덩굴', text: '맞으면 다음 턴 발이 묶여 앞으로 나가지 못한다.',
    plan: ({ n, m }) => ({ move: '새뿌리', beats: n % 2 ? [a(7), s(4)] : [a(7), s(6), a(3)], tone: m.tied ? 'threat' : undefined, note: m.tied ? '발이 묶여 못 나간다' : '맞으면 발이 묶인다', fx: 'root' }),
    learn: (_, r) => ({ tied: r.hits.length > 0, bind: r.hits.length ? { move: 1 } : null }),
  },
  'ROOT-N02': {
    name: '껍질 세 겹', text: '껍질이 피해를 줄인다. 때릴 때마다 한 겹씩 벗겨지고, 다 벗기면 속이 무르다.',
    plan: ({ n, m }) => {
      const h = m.h ?? 3;
      return { move: h ? `껍질 ${h}겹` : '드러난 속', beats: n % 2 ? [a(0), s(7)] : [a(0), s(5), a(4)], armor: [1.5, .8, .65, .5][h], gauge: [h, 3], tone: h ? undefined : 'open', note: h ? '때릴 때마다 벗겨진다' : '속이 드러났다', fx: 'shell' };
    },
    learn: ({ m }, r) => ({ h: Math.max(0, (m.h ?? 3) - (r.dealt > 0 ? 1 : 0)) }),
  },
  'ROOT-N03': {
    name: '자라는 가시', text: '같은 거리에 머물수록 가시가 는다. 거리를 바꾸면 처음부터 자란다.',
    plan: ({ n, m, dice }) => {
      const k = m.k ?? 1;
      return { move: `가시 ${k}줄기`, beats: [burst(dice.spread(n, k + 1, [1, 3, 4, 5, 6, 7, 8]))], fixed: k > 2, gauge: [k, 4], tone: k > 2 ? 'threat' : undefined, note: '거리를 바꾸면 꺾인다', fx: 'root' };
    },
    learn: ({ m }, r) => ({ k: r.moved ? 1 : clamp((m.k ?? 1) + 1, 1, 4) }),
  },
  'ROOT-N04': {
    name: '커지는 혹', text: '혹이 턴마다 무거워진다. 패링하면 깨져 다시 작아진다.',
    plan: ({ m }) => {
      const k = m.k ?? 0;
      return { move: k ? `혹 ${k}겹` : '뿌리혹', beats: [a(8, k * 2), s(1)], fixed: k > 2, gauge: [k + 1, 4], tone: k > 1 ? 'threat' : undefined, note: k ? `한 발이 ${k * 2} 더 아프다` : '두면 무거워진다', fx: 'root' };
    },
    learn: ({ m }, r) => ({ k: r.parries.includes(8) ? 0 : clamp((m.k ?? 0) + 1, 0, 3) }),
  },
  'ROOT-E01': {
    name: '길막이 가시', text: '앞길 바닥에 가시를 깐다. 피하면서 다가갈 수 있고, 두 번 피하면 길이 열린다. 붙으면 물러나며 쏜다.',
    plan: ({ n, d, m, dice }) => (m.pulled ?? 0) > 1 ? { move: '뽑힌 가시', ...open(4, '길이 열렸다') }
      : d === 'close' ? { move: '가시 후퇴', beats: [s(4), a(1), s(6)], retreat: true, note: '물러나며 쏜다', fx: 'root' }
        : { move: '길막이', beats: [g(dice.at(n, [6, 7, 8])), s(4), a(n % 2 ? 0 : 2)], tone: 'threat', gauge: [m.pulled ?? 0, 2], note: '두 번 피하면 길이 열린다', fx: 'root' },
    learn: ({ m }, r) => ({ pulled: (m.pulled ?? 0) > 1 ? 0 : r.move === 'chase' ? 2 : (m.pulled ?? 0) + (r.evaded ? 1 : 0) }),
  },
  'ROOT-E02': {
    name: '세 알', text: '같은 자리에 세 알을 쏘고 한 턴 장전한다. 붙으면 방패에 가려 한 알만 나온다.',
    plan: ({ n, d, m, dice }) => {
      if (m.reload) return { move: '씨앗 장전', ...open(1, '방패를 닫고 장전한다') };
      if (d === 'close') return { move: '막힌 발사구', beats: [s(1, -2)], note: '붙어서 한 알만 나온다', fx: 'root' };
      const z = dice.at(n, [1, 4, 7]);
      return { move: '세 알', beats: [burst([z, z, z], { gaps: .17, power: 1 }), a(z === 4 ? 1 : 4), s(z === 7 ? 3 : 8)], break: 'precise', tone: 'threat', note: `${word(z)} 한 곳에 세 발`, fx: 'root' };
    },
    learn: ({ m }) => ({ reload: !m.reload }),
  },
  'ROOT-E03': {
    name: '되감는 뿌리', text: '두 턴 동안 힘을 감아 무거운 관통 한 발을 쏜다. 감는 동안 크게 때리면 풀린다.',
    plan: ({ m }) => {
      const w = m.w ?? 0;
      return m.slip ? { move: '풀린 뿌리', ...open(4, '감은 힘이 풀렸다') }
        : w < 2 ? { move: `뿌리 감기 ${w + 1}`, beats: [s(4), a(w ? 7 : 2, 2)], gauge: [w + 1, 3], note: '한 턴에 10 넘게 때리면 풀린다', fx: 'charge' }
          : { move: '뿌리 쐐기', beats: [p(4, 8), a(1)], break: 'precise', tone: 'threat', gauge: [3, 3], fixed: true, note: '무거운 관통 한 발', fx: 'charge' };
    },
    learn: ({ m }, r) => { const w = m.w ?? 0; return m.slip || w === 2 ? { slip: r.broken && w === 2 } : r.dealt >= 10 ? { slip: true } : { w: w + 1 }; },
  },
  'ROOT-B01': {
    name: '내린 뿌리', text: '뿌리가 내릴수록 바닥이 넓게 솟고, 턴마다 몸이 아문다. 둘 이상 내린 뒤 바닥을 피하면 뿌리가 모두 끊긴다.',
    plan: ({ n, m, phase }) => {
      if (m.cut) return { move: '끊긴 뿌리', ...open(4, '뿌리가 모두 끊겼다'), gauge: [0, 3] };
      const r = m.r ?? 0, gauge = [r, 3], fx = 'root', cells = [[], [6], [6, 8], [6, 7, 8]][r];
      if (!r) return { move: '씨앗촉', beats: phase === 1 ? [s(4), a(0)] : [p(4), s(3)], gauge, fx, note: '턴마다 뿌리를 내린다' };
      return { move: ['', '문턱 뿌리', '뿌리 밀물', '엉킨 발목뿌리'][r], beats: [g(cells), a(n % 2 ? 0 : 2), s(4), ...(phase === 2 ? [p(1)] : [])], ...(r > 1 ? { break: 'evade' } : {}), tone: r > 1 ? 'threat' : undefined, gauge, fx, note: `이대로면 체력 ${r * 2}이 아문다` };
    },
    learn: ({ m }, r) => m.cut ? {} : r.broken ? { cut: true } : { r: clamp((m.r ?? 0) + 1, 0, 3), heal: (m.r ?? 0) * 2 },
  },
};
