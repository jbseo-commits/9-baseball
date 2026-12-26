// 염조 경비: 물은 들고 난다
import { a, beside, burst, clamp, g, native, open, p, s, shards, words } from './kit.js';

export const TIDE = {
  'TIDE-N01': {
    name: '갈라지는 방울', text: '막기만 한 방울은 둘로 갈라져 다음 턴에 온다. 패링하면 터져 없어진다.',
    plan: ({ m, n }) => ({ move: m.split ? '갈라진 방울' : '염방울', beats: [a(n % 2 ? 7 : 4), ...(m.split ? [shards(m.split, 4)] : [])], tone: m.split ? 'threat' : undefined, marks: m.split ?? [], note: m.split ? `${words(m.split)}로 갈라졌다` : '막으면 갈라지고 패링하면 터진다', fx: 'water' }),
    learn: ({ n, dice }, r) => r.guards.length ? { split: dice.spread(n, 2, beside(r.guards[0])) } : {},
  },
  'TIDE-N02': {
    name: '밀물과 썰물', text: '한 턴은 물이 바닥을 덮고, 한 턴은 빠진다. 물이 빠진 턴에는 소라가 드러난다.',
    plan: ({ n }) => n % 2 ? { move: '썰물', beats: [s(0), a(4), s(5)], armor: 1.25, note: '물이 빠졌다 · 다음 턴 밀물', fx: 'water' }
      : { move: '밀물', beats: [g(6, 7, 8), s(0)], armor: .7, tone: 'threat', note: '물이 바닥을 덮는다', fx: 'water' },
    learn: () => ({}),
  },
  'TIDE-N03': {
    name: '옆걸음', text: '게가 옆으로 한 칸씩 걸으며 발밑에 소금 기둥을 세운다. 다음에 설 자리가 보인다.',
    plan: ({ n }) => {
      const c = [0, 1, 2, 1][(n - 1) % 4], next = [0, 1, 2, 1][n % 4];
      return { move: ['왼쪽 집게', '가운데 집게', '오른쪽 집게'][c], beats: [g(6 + c), a(3 + c), ...(n % 2 ? [] : [s(1)])], marks: [6 + next, 3 + next], note: `다음은 ${['왼쪽', '가운데', '오른쪽'][next]}`, fx: 'mark' };
    },
    learn: () => ({}),
  },
  'TIDE-N04': {
    name: '물결', text: '한 줄을 아래에서 위로 훑는 물결이 온다. 다음 턴은 잔잔하다.',
    plan: ({ n }) => {
      const c = [2, 0, 1][Math.floor(n / 2) % 3];
      return n % 2 ? { move: '물결', beats: [burst([6 + c, 3 + c, c], { gaps: .15 }), a(4 - c + 1)], tone: 'threat', note: '다음 턴은 잔잔하다', fx: 'water' }
        : { move: '잔물결', beats: [a(8), s(4)], armor: 1.25, note: `다음 물결은 ${['왼쪽', '가운데', '오른쪽'][[2, 0, 1][Math.floor((n + 1) / 2) % 3]]}`, fx: 'water' };
    },
    learn: () => ({}),
  },
  'TIDE-E01': {
    name: '밀고 당기는 물', text: '밀물에 맞으면 밀려나고, 썰물이면 저절로 끌려간다. 지금이 어느 물인지가 거리를 정한다.',
    plan: ({ n, m }) => {
      if (m.choked) return { move: '막힌 포구', ...open(7, '포구가 막혔다') };
      const flood = (n - 1) % 4 < 2;
      return { move: flood ? '밀물 포격' : '썰물 포격', beats: flood ? [native(0), s(4), a(2)] : [native(1), p(7)], ...(n % 4 === 0 ? { break: 'precise', beats: [p(7), a(1), s(4)], tone: 'threat' } : {}), note: flood ? '맞으면 밀려난다' : '끝나면 한 걸음 끌려간다', fx: 'water' };
    },
    learn: ({ n, d, m }, r) => ({ choked: !m.choked && r.broken, push: m.choked ? 0 : (n - 1) % 4 < 2 ? (r.hits.length && d !== 'far' ? -1 : 0) : d !== 'close' ? 1 : 0 }),
  },
  'TIDE-E02': {
    name: '겹물띠', text: '물띠를 못 넘을 때마다 한 줄씩 겹친다. 두 겹부터는 넘는 순간 남은 물이 모두 빠진다.',
    plan: ({ m }) => {
      if (m.dry) return { move: '마른 바닥', ...open(6, '물이 다 빠졌다') };
      const k = m.k ?? 1;
      return { move: `물띠 ${k}겹`, beats: [g([[6], [6, 8], [6, 7, 8]][k - 1]), s(4, 1), a(1, 1), ...(k > 1 ? [p(5)] : [])], ...(k > 1 ? { break: 'evade' } : {}), tone: k > 1 ? 'threat' : undefined, gauge: [k, 3], note: k > 1 ? '넘으면 물이 빠진다' : '다음 턴 한 줄 더', fx: 'water' };
    },
    learn: ({ m }, r) => m.dry ? {} : r.broken ? { dry: true } : { k: clamp((m.k ?? 1) + 1, 1, 3) },
  },
  'TIDE-E03': {
    name: '잠수', text: '붙으면 물속으로 숨어 거의 다치지 않고 멀어진다. 떨어져 있을 때 이어 막으면 물주머니가 터진다.',
    plan: ({ n, d, m }) => m.burst ? { move: '터진 물주머니', ...open(4, '물주머니가 터졌다') }
      : d === 'close' ? { move: '잠수', beats: [g(7), a(5)], armor: .4, note: '물속이라 거의 안 다친다', fx: 'burrow' }
        : { move: n % 2 ? '왼 물주머니' : '오른 물주머니', beats: n % 2 ? [native(0)] : [s(5), a(3)], ...(n % 2 ? {} : { break: 'connect', tone: 'threat' }), note: '붙으면 잠수한다', fx: 'water' },
    learn: ({ d, m }, r) => ({ burst: !m.burst && r.broken, push: d === 'close' && !m.burst ? -1 : 0 }),
  },
  'TIDE-B01': {
    name: '조수', text: '물이 차고, 만조에 바닥을 덮고, 빠지면 몸이 드러난다. 만조를 넘기면 간조가 두 턴 이어진다.',
    plan: ({ m, phase }) => {
      const t = m.t ?? 0, gauge = [[1, 3], [2, 3], [3, 3], [0, 3], [0, 3]][t], fx = 'water';
      return [
        { move: '차오르는 물', beats: phase === 1 ? [burst([4, 4], { gaps: .4 })] : [p(4), burst([4, 0], { gaps: .3 })], note: '두 턴 뒤 만조' },
        { move: '사선 물살', beats: phase === 1 ? [a(0), s(8)] : [a(0), s(8), p(7)], note: '다음 턴 만조' },
        { move: '만조', beats: [g(6, 7, 8), s(4), a(1), ...(phase === 2 ? [p(5)] : [])], break: 'evade', tone: 'threat', note: '넘기면 물이 오래 빠진다' },
        { move: '간조', ...open(4, '몸이 드러났다') },
        { move: '긴 간조', ...open(4, '물이 아직 멀다') },
      ].map(x => ({ ...x, gauge, fx }))[t];
    },
    learn: ({ m }, r) => { const t = m.t ?? 0; return { t: t === 2 ? (r.broken ? 4 : 3) : t === 4 ? 3 : (t + 1) % 4 }; },
  },
};
