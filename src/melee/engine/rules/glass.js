// 굴절 채굴조: 빛은 갈라지고 꺾인다
import { a, beside, burst, calm, clamp, g, native, open, p, s, shards, words } from './kit.js';

export const GLASS = {
  'GLASS-N01': {
    name: '갈라지는 빛', text: '한 발이 붙은 두 칸으로 갈라져 힘을 나눈다. 한 칸만 막으면 절반만 막힌다.',
    plan: ({ n, dice }) => {
      const z = dice.at(n, [1, 3, 5, 7]), pair = [z, dice.at(n, beside(z), 1)], next = dice.at(n, [0, 2, 6, 8]);
      return { move: '갈라진 파편', beats: [shards(pair, 3), ...(n % 2 ? [s(next)] : [])], note: `${words(pair)}로 갈라진다`, fx: 'glass' };
    },
    learn: () => ({}),
  },
  'GLASS-N02': {
    name: '오르는 톱니', text: '톱니가 가로 한 줄을 훑고, 턴마다 한 줄씩 올라온다. 머리를 지나면 다시 바닥이다.',
    plan: ({ m }) => {
      const r = m.row ?? 2;
      return { move: ['윗줄 톱니', '가운데 톱니', '아랫줄 톱니'][r], beats: [burst([r * 3, r * 3 + 1, r * 3 + 2], { gaps: .16, power: -1 }), a(((r + 2) % 3) * 3 + 1)], gauge: [3 - r, 3], marks: [0, 1, 2].map(c => ((r + 2) % 3) * 3 + c), note: r ? '다음은 한 줄 위' : '다음은 바닥부터', fx: 'glass' };
    },
    learn: ({ m }) => ({ row: ((m.row ?? 2) + 2) % 3 }),
  },
  'GLASS-N03': {
    name: '되비침', text: '내가 준 피해만큼 되비쳐 온다. 크게 때린 다음 턴이 가장 아프다.',
    plan: ({ n, m, dice }) => {
      const k = m.k ?? 0;
      return { move: k ? `되비침 ${k}` : '빛점', beats: [s(7), a(4), ...dice.spread(n, k, [0, 1, 2, 3, 5]).map(z => a(z))], fixed: k > 1, gauge: [k, 3], tone: k > 1 ? 'threat' : undefined, note: k ? `때린 만큼 ${k}발이 돌아왔다` : '때린 만큼 돌아온다', fx: 'glass' };
    },
    learn: (_, r) => ({ k: clamp(Math.floor(r.dealt / 9), 0, 3) }),
  },
  'GLASS-N04': {
    name: '땅굴', text: '한 턴은 땅속에서 바닥을 치고, 한 턴은 올라와 쏜다. 땅속에 있을 때는 때려도 거의 안 다친다.',
    plan: ({ n, m, dice }) => m.under ? { move: '땅굴', beats: [g(dice.at(n, [6, 7, 8])), a(4)], armor: .15, note: '땅속이라 거의 안 다친다', fx: 'burrow' }
      : { move: '굴 밖', beats: [a(8), s(4)], armor: 1.3, tone: 'open', note: '올라왔다 · 지금 때린다', fx: 'burrow' },
    learn: ({ m }) => ({ under: !m.under }),
  },
  'GLASS-E01': {
    name: '두 톱니', text: '왼 톱니와 오른 톱니를 차례로 잠그고, 셋째 턴에 가운데를 꿰뚫는다. 첫 칸을 정밀 패링하면 톱니가 빠진다.',
    plan: ({ m }) => [
      { move: '왼 톱니', beats: [s(0), a(3)], gauge: [1, 3], note: '다음은 오른쪽', fx: 'glass' },
      { move: '오른 톱니', beats: [s(2), a(5)], gauge: [2, 3], note: '다음은 가운데 한 줄', marks: [1, 4, 7], fx: 'glass' },
      { move: '격자광', beats: [burst([1, 4, 7], { gaps: .14, power: 1, red: 1 })], break: 'precise', tone: 'threat', gauge: [3, 3], note: '가운데를 꿰뚫는다', fx: 'glass' },
      { move: '빠진 톱니', ...open(1, '톱니를 다시 맞춘다') },
    ][m.i ?? 0],
    learn: ({ m }, r) => ({ i: (m.i ?? 0) === 2 && !r.broken ? 0 : ((m.i ?? 0) + 1) % 4 }),
  },
  'GLASS-E02': {
    name: '꺾는 창', text: '지난 턴 카드를 놓은 자리의 바로 옆으로 꺾여 들어온다.',
    plan: ({ n, m, dice }) => {
      if (m.bent) return { move: '휜 창', ...open(0, '창이 휘었다') };
      const near = m.c == null ? [0, 4] : dice.spread(n, 2, beside(m.c));
      return { move: '굴절창', beats: near.map((z, i) => i % 2 ? a(z) : s(z, -1)), ...(n % 2 === 0 ? { break: 'connect', tone: 'threat' } : {}), note: m.c == null ? '놓은 자리 옆으로 꺾인다' : `${words(near)}로 꺾였다`, fx: 'glass' };
    },
    learn: (_, r) => ({ c: r.centers[0] ?? 4, bent: r.broken }),
  },
  'GLASS-E03': {
    name: '거울 방패', text: '떨어져서 주는 피해는 거울이 거의 절반 튕긴다. 붙으면 거울이 비출 자리가 없다.',
    plan: ({ n, d, m }) => m.dazed ? { move: '눈부신 방패병', ...open(5, '제 빛에 눈이 멀었다'), fx: 'shell' } : ({ ...(n % 3 === 0 ? { move: '유리 바닥선', beats: [g(6), s(5), a(1)], break: 'evade', tone: 'threat' } : n % 3 === 1 ? { move: '편광', beats: [s(5), a(1)] } : { move: '편광 관통', beats: [p(5), a(8)] }),
      armor: d === 'close' ? 1.25 : .6, note: d === 'close' ? '거울 안쪽이다' : '멀어서 피해가 준다', fx: 'shell' }),
    learn: ({ m }, r) => ({ dazed: !m.dazed && r.broken }),
  },
  'GLASS-B01': {
    name: '프리즘', text: '빛이 턴마다 갈래를 늘린다. 패링할 때마다 프리즘이 하나씩 꺼지고, 모두 끄면 틈이 난다.',
    plan: ({ n, m, phase, dice }) => {
      if (m.dark) return { move: '꺼진 프리즘', ...open(4, '프리즘이 모두 꺼졌다'), gauge: [0, 4] };
      const l = m.l ?? 2, z = dice.spread(n, 4, phase === 1 ? [0, 1, 2, 3, 5] : [1, 3, 5, 6, 7, 8]), gauge = [l, 4], fx = 'glass';
      if (l > 3) return { move: phase === 1 ? '세 면 반사' : '수렴점 균열', beats: phase === 1 ? [s(5), shards([1, 3, 7, 0], 5)] : [p(4), shards([0, 2, 6, 8], 5)], break: phase === 1 ? 'connect' : 'precise', tone: 'threat', gauge, fx, note: '끊으면 모두 꺼진다' };
      return { move: ['', '두 줄 반사', '깨진 격자', '흩어진 빛'][l], gauge, fx, note: '다 막으면 안 는다 · 패링하면 꺼진다',
        beats: l === 1 ? [s(z[0]), a(4)] : l === 2 ? [shards(z.slice(0, 2), 4), phase === 2 ? p(4) : a(4)] : [shards(z.slice(0, 3), 4), s(4), ...(phase === 2 ? [p(1)] : [])] };
    },
    learn: ({ m }, r) => {
      if (m.dark) return { l: 2 };
      const l = m.l ?? 2, next = l > 3 ? 2 : clamp(l + 1 - calm(r), 0, 4);
      return r.broken || !next ? { dark: true } : { l: next };
    },
  },
};
