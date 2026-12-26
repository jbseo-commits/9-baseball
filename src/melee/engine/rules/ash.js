// 재등 행렬: 불은 번지고 따라온다
import { a, burst, calm, clamp, g, native, open, p, s, words } from './kit.js';

export const ASH = {
  'ASH-N01': {
    name: '부르는 깃발', text: '한 턴에 12를 못 때리면 뒤 행렬이 한 발씩 보탠다. 크게 때리면 깃발이 꺾인다.',
    plan: ({ n, m, dice }) => {
      const k = m.k ?? 0;
      return { move: k ? `행렬 ${k}발` : '재깃발', beats: [a(1), s(6), ...dice.spread(n, k, [3, 4, 5, 7]).map(z => s(z))], fixed: k > 1, gauge: [k, 3], tone: k > 1 ? 'threat' : undefined, note: k ? `뒤에서 ${k}발이 붙었다` : '12 넘게 때려야 안 는다', fx: 'heat' };
    },
    learn: ({ m }, r) => ({ k: r.dealt >= 12 ? 0 : clamp((m.k ?? 0) + 1, 0, 3) }),
  },
  'ASH-N02': {
    name: '타는 심지', text: '셋을 세면 바닥이 터진다. 왼 다리로 오는 심지 불을 패링하면 꺼져 처음부터 탄다.',
    plan: ({ m }) => {
      const f = m.f ?? 3;
      return m.burnt ? { move: '빈 등잔', ...open(6, '심지를 갈아 끼운다') }
        : f ? { move: `심지 ${f}`, beats: f === 1 ? [s(6), a(1), s(4)] : [s(6), a(f === 3 ? 4 : 0)], gauge: [3 - f, 3], note: `${f}턴 뒤 터진다 · 왼다리를 패링`, fx: 'fuse' }
          : { move: '심지 폭발', beats: [g(6, 7, 8), a(1)], tone: 'threat', fixed: true, gauge: [3, 3], note: '바닥 전체가 터진다', fx: 'fuse' };
    },
    learn: ({ m }, r) => { const f = m.f ?? 3; return m.burnt ? {} : !f ? { burnt: true } : { f: r.parries.includes(6) ? 3 : f - 1 }; },
  },
  'ASH-N03': {
    name: '따라오는 불', text: '가까울수록 불씨가 는다. 멀면 두 발, 붙으면 네 발이다.',
    plan: ({ n, d, dice }) => {
      const k = { far: 1, mid: 2, close: 3 }[d];
      return { move: `불씨 ${k}점`, beats: [s(8), ...dice.spread(n, k, [0, 3, 5, 7]).map(z => a(z))], gauge: [k, 3], tone: k > 1 ? 'threat' : undefined, note: k > 2 ? '코앞이라 네 발' : k > 1 ? '가까워져 세 발' : '다가가면 는다', fx: 'heat' };
    },
    learn: () => ({}),
  },
  'ASH-N04': {
    name: '훔치는 쥐', text: '맞으면 다음 턴 기력 1을 훔쳐 간다. 훔친 쥐는 배가 불러 둔하다.',
    plan: ({ n, m }) => m.full ? { move: '배부른 쥐', beats: [s(5, -2), a(7, -2)], tone: 'open', armor: 1.5, note: '기력을 훔쳐 둔해졌다', fx: 'heat' }
      : { move: '재받이', beats: n % 2 ? [s(5)] : [s(5), a(7)], note: '맞으면 기력을 훔친다', fx: 'heat' },
    learn: ({ m }, r) => ({ full: !m.full && r.hits.length > 0, bind: !m.full && r.hits.length ? { energy: 1 } : null }),
  },
  'ASH-E01': {
    name: '횃불 셋', text: '켜진 횃불만큼 쏜다. 패링할 때마다 하나씩 꺼지고, 모두 끄면 다시 켜느라 틈이 난다.',
    plan: ({ n, d, m, dice }) => {
      const t = m.t ?? 3;
      return t ? { move: `횃불 ${t}개`, beats: [burst([5, ...dice.spread(n, t - 1, [0, 1, 3, 7])])], fixed: t > 2, retreat: d === 'close', gauge: [t, 3], tone: t > 2 ? 'threat' : undefined, ...(t > 2 && n % 2 === 0 ? { break: 'precise' } : {}), note: '패링하면 하나 꺼진다', fx: 'lamps' }
        : { move: '꺼진 횃불', ...open(5, '횃불을 다시 켠다'), gauge: [0, 3] };
    },
    learn: ({ m }, r) => ({ t: (m.t ?? 3) ? (r.broken ? 0 : Math.max(0, (m.t ?? 3) - r.parries.length)) : 3 }),
  },
  'ASH-E02': {
    name: '세 구멍', text: '중거리에서만 세 발을 이어 쏜다. 멀면 힘이 빠지고, 붙으면 방패가 구멍을 가린다.',
    plan: ({ n, d, m }) => m.empty ? { move: '빈 향로', ...open(7, '향로를 다시 채운다') }
      : d === 'close' ? { move: '가려진 구멍', ...open(7, '방패가 구멍을 가렸다') }
        : d === 'far' ? { move: '식은 재탄', beats: [s(7, -3), a(1, -3)], fixed: n % 2 === 0, note: '멀어서 약하다', fx: 'lamps' }
          : { move: '향로 세 발', beats: [native()], fixed: true, tone: 'threat', break: 'connect', note: '중거리가 가장 위험하다', fx: 'lamps' },
    learn: ({ d, m }) => ({ empty: d === 'mid' && !m.empty }),
  },
  'ASH-E03': {
    name: '잔불 추적', text: '지난 턴 카드를 놓은 자리를 뒤쫓는다. 같은 자리를 또 가리면 관통으로 파고든다.',
    plan: ({ n, m, dice }) => {
      if (m.lost) return { move: '흩어진 잔불', ...open(1, '불씨를 놓쳤다') };
      const c = m.c?.length ? m.c.slice(0, 2) : dice.spread(n, 2, [1, 4, 7]);
      return { move: '잔불 추적', beats: c.map((z, i) => m.same === z ? p(z) : i ? a(z) : s(z)), marks: c, ...(m.same != null && c[0] === m.same ? { break: 'precise' } : {}), tone: m.same != null ? 'threat' : undefined, note: m.c?.length ? `가렸던 ${words(c)}` : '가린 자리를 뒤쫓는다', fx: 'mark' };
    },
    learn: ({ m }, r) => ({ c: r.centers, same: r.centers.find(z => (m.c ?? []).includes(z)) ?? null, lost: r.broken }),
  },
  'ASH-B01': {
    name: '등불 행렬', text: '턴마다 등불이 하나씩 켜지고, 넷이 켜지면 행렬이 지나간다. 패링할 때마다 하나씩 꺼지고, 모두 끄면 틈이 난다.',
    plan: ({ m, phase, answer }) => {
      if (m.dark) return { move: '꺼진 행렬', ...open(1, '등불이 모두 꺼졌다'), gauge: [0, 4] };
      const l = m.l ?? 2, gauge = [l, 4], fx = 'lamps';
      if (l > 3) {
        const evade = answer ? answer === 'evade' : m.turned;
        return { ...(evade ? { move: '타는 발자국', beats: [g(7, 8), a(0), s(2), ...(phase === 2 ? [s(4)] : [])], break: 'evade' }
          : { move: '선두 등불 소등', beats: [p(1), a(7), s(4), ...(phase === 2 ? [a(3)] : [])], break: 'precise' }), ...(answer ? { adapted: true } : {}), tone: 'threat', gauge, fx, note: '끊으면 모두 꺼진다' };
      }
      return { move: ['', '행렬 선두', '재등 그늘', '바람 탄 잿불'][l], gauge, fx, note: '다 막으면 안 는다 · 패링하면 꺼진다',
        beats: phase === 1 ? [[s(1)], [a(2), s(3)], [a(1), a(5), s(7)]][l - 1] : [[g(6, 8), s(4)], [g(6, 8), a(2)], [s(0), p(8), s(7)]][l - 1] };
    },
    learn: ({ m }, r) => {
      if (m.dark) return { turned: m.turned };
      const l = m.l ?? 2;
      if (l > 3) return { dark: r.broken, l: 2, turned: !m.turned };
      const next = clamp(l + 1 - calm(r), 0, 4);
      return next ? { l: next, turned: m.turned } : { dark: true, turned: m.turned };
    },
  },
};
