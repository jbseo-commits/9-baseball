// 접지 필경대: 적힌 것은 지워지지 않는다
import { a, burst, clamp, flip, g, mirror, open, p, s, uniq, word, words } from './kit.js';

const LINES = [[0, 4, 8], [1, 4, 7], [2, 4, 6], [3, 4, 5]], LINE = ['사선', '세로줄', '반대 사선', '가로줄'];

export const SCRIPT = {
  'SCRIPT-N01': {
    name: '찍어 둔 자리', text: '찍은 바닥은 다음 턴에 터진다. 그 전에 거리를 바꾸면 빈 땅에 터진다.',
    plan: ({ n, d, m, dice }) => {
      const shot = s(dice.at(n, [1, 3, 5])), next = [6, 8, 7][n % 3], note = `${word(next)} 밑에 찍었다`;
      if (m.stamp == null) return { move: '도장 낙인', beats: [shot, a(4), s(7)], marks: [next], note, fx: 'seal' };
      return m.d === d ? { move: '터지는 낙인', beats: [g(m.stamp), shot, a(4), ...(n % 2 ? [s(2)] : [])], tone: 'threat', marks: [next], note, fx: 'seal' }
        : { move: '빈 낙인', beats: [shot], tone: 'open', armor: 1.5, marks: [next], note: '빈 땅에 찍었다', fx: 'seal' };
    },
    learn: ({ n, d }) => ({ stamp: [6, 8, 7][n % 3], d }),
  },
  'SCRIPT-N02': {
    name: '봉인', text: '맞으면 다음 턴 손패 한 장이 밀랍에 봉인된다.',
    plan: ({ n, m }) => ({ move: '밀랍 봉인', beats: n % 2 ? [s(5), a(7)] : [s(5), a(1), s(3)], tone: m.sealed ? 'threat' : undefined, note: m.sealed ? '손패 한 장이 봉인됐다' : '맞으면 손패가 준다', fx: 'seal' }),
    learn: (_, r) => ({ sealed: r.hits.length > 0, bind: r.hits.length ? { draw: 1 } : null }),
  },
  'SCRIPT-N03': {
    name: '빈칸 찾기', text: '지난 턴에 가리지 않은 자리만 노린다.',
    plan: ({ n, m, dice }) => {
      const left = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(z => !(m.cov ?? []).includes(z)), pick = dice.spread(n, 2, left.length > 1 ? left : [3, 5]);
      return { move: '먹물 지우기', beats: [a(pick[0]), s(pick[1])], note: m.cov?.length ? '비워 둔 자리를 노린다' : '가린 자리를 외운다', fx: 'ink' };
    },
    learn: (_, r) => ({ cov: r.covered }),
  },
  'SCRIPT-N04': {
    name: '접어 둔 쪽', text: '첫 턴의 공격을 접어 두었다가 세 턴마다 다시 펼친다. 그때는 한 발이 더 붙는다.',
    plan: ({ n, dice }) => {
      const page = dice.spread(1, 2);
      return n % 3 === 0 ? { move: '접어 둔 쪽', beats: [burst([...page, dice.at(n, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(z => !page.includes(z)))])], tone: 'threat', note: '첫 턴의 그 공격이다', fx: 'ink' }
        : { move: n === 1 ? '책갈피 끼우기' : '책장 넘김', beats: n === 1 ? page.map(z => s(z)) : [a(dice.at(n, [3, 5])), s(dice.at(n, [1, 7], 1))], marks: page, note: `${3 - n % 3}턴 뒤 ${words(page)}로 다시`, fx: 'ink' };
    },
    learn: () => ({}),
  },
  'SCRIPT-E01': {
    name: '도는 자', text: '자가 한 턴에 한 칸씩 돌며 세 칸을 잇는 줄을 긋는다. 세로줄과 가로줄은 첫 칸을 정밀 패링하면 자가 부러진다.',
    plan: ({ n, m }) => {
      if (m.snapped) return { move: '부러진 자', ...open(2, '자를 다시 맞춘다') };
      const i = (n - 1) % 4;
      return { move: LINE[i], beats: [burst(LINES[i]), a([5, 3, 1, 7][i])], fixed: n % 2 === 0, ...(i % 2 ? { break: 'precise' } : {}), tone: 'threat', marks: LINES[(i + 1) % 4], note: `다음은 ${LINE[(i + 1) % 4]}`, fx: 'ink' };
    },
    learn: (_, r) => ({ snapped: r.broken }),
  },
  'SCRIPT-E02': {
    name: '거꾸로 읽기', text: '한 구절을 바로 읽고, 다음 턴 거꾸로 읽는다. 바로 읽을 때 다 막으면 구절이 짧아진다.',
    plan: ({ n, m, dice }) => {
      if (m.lost) return { move: '끊긴 구절', ...open(1, '읽던 곳을 잃었다'), fx: 'ink' };
      const verse = m.verse ?? dice.spread(n, 3);
      return m.verse ? { move: '거꾸로 읽기', beats: [burst([...verse].reverse())], break: 'connect', tone: 'threat', fixed: true, note: '지난 턴을 거꾸로', fx: 'ink' }
        : { move: '바로 읽기', beats: [burst(verse)], note: '다음 턴 거꾸로 온다', fx: 'ink' };
    },
    learn: ({ n, m, dice }, r) => m.lost ? {} : m.verse ? { lost: r.broken } : { verse: r.perfect ? dice.spread(n, 3).slice(0, 2) : dice.spread(n, 3) },
  },
  'SCRIPT-E03': {
    name: '집행 도장', text: '턴마다 도장이 하나, 맞으면 하나 더 찍힌다. 셋이 모이면 집행한다.',
    plan: ({ n, m }) => {
      if (m.torn) return { move: '찢긴 판결문', ...open(7, '판결문이 찢겼다'), gauge: [0, 3], fx: 'seal' };
      const t = m.t ?? 0;
      return t > 2 ? { move: '집행', beats: [g(6, 7, 8), p(7), a(1)], break: 'evade', tone: 'threat', fixed: true, gauge: [3, 3], note: '바닥을 피하면 무효다', fx: 'seal' }
        : { move: '도장 찍기', beats: n % 2 ? [s(7), a(3)] : [a(7), s(2)], gauge: [t, 3], note: t > 1 ? '하나 더면 집행한다' : '맞으면 하나 더 찍힌다', fx: 'seal' };
    },
    learn: ({ m }, r) => ({ torn: r.broken, t: (m.t ?? 0) > 2 || m.torn ? 0 : clamp((m.t ?? 0) + 1 + (r.hits.length ? 1 : 0), 0, 3) }),
  },
  'SCRIPT-B01': {
    name: '접는 종이', text: '몸을 종이처럼 접는다. 한 칸을 치면 접힌 맞은편도 함께 맞는다. 두 턴 내리 다 막으면 종이가 펴진다.',
    plan: ({ n, m, phase, dice }) => {
      if (m.flat) return { move: '펴진 종이', ...open(4, '종이를 다시 접는다') };
      const i = m.i ?? 0, fold = [mirror, flip, z => mirror(flip(z))][i % 3], name = ['세로로 접힘', '가로로 접힘', '두 번 접힘'][i % 3];
      const z = dice.at(n, i % 3 === 1 ? [0, 1, 2] : [0, 3, 6]), pair = burst([z, fold(z)], { gaps: .16 });
      return { move: name, fx: 'fold', gauge: [m.calm ?? 0, 2],
        ...(i % 3 === 2 ? { break: phase === 1 ? 'connect' : 'evade', tone: 'threat' } : {}),
        beats: i % 3 === 2 && phase === 2 ? [g(6, 7), pair] : i % 3 === 2 ? [s(4), pair] : [pair, ...(phase === 2 ? [a(7)] : [])],
        note: `${word(z)}와 ${word(fold(z))}가 겹쳤다` };
    },
    learn: ({ m }, r) => {
      if (m.flat) return { i: m.i };
      const calm = r.perfect ? (m.calm ?? 0) + 1 : 0;
      return { i: (m.i ?? 0) + 1, calm: calm % 2, flat: r.broken || calm > 1 };
    },
  },
};
