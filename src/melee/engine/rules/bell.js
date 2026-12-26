// 종루 잔해단: 소리는 남는다
import { a, back, burst, g, native, open, p, s, uniq, word, words } from './kit.js';

const PATH = [8, 7, 6, 3, 4, 5, 2, 1, 0]; // 받침이 튀어 오르는 길

export const BELL = {
  'BELL-N01': {
    name: '되울림', text: '맞은 자리로 다음 턴에 한 발이 더 온다. 막으면 울리지 않는다.',
    plan: ({ n, m }) => {
      const base = [[s(5), a(4)], [burst([1, 1]), a(3)], [a(1), s(7)]][(n - 1) % 3], echo = m.echo ?? [];
      return { move: echo.length ? '되울림' : '금 간 울림', beats: [...base, ...echo.map(z => a(z))], fx: 'echo', marks: echo,
        ...(echo.length ? { tone: 'threat', note: `${words(echo)}에 울림이 남았다` } : m.rang ? { tone: 'open', armor: 1.25, note: '받아친 울림에 비틀거린다' } : { note: '맞은 자리가 다시 울린다' }) };
    },
    learn: (_, r) => ({ echo: uniq(r.hits).slice(0, 2), rang: !r.hits.length && r.parries.length > 0 }),
  },
  'BELL-N02': {
    name: '낮은 종편', text: '다리만 노린다. 멀면 약하지만 두 턴마다 한 걸음씩 기어온다. 붙으면 쏜 뒤 틈이 난다.',
    plan: ({ n, d, m }) => d === 'far' ? { move: '힘 빠진 종편', beats: [a(6, -3), s(8, -3)], ...(n % 2 ? {} : { tone: 'threat' }), note: n % 2 ? '멀어서 약하다' : '쏘고 한 걸음 기어온다', fx: 'low' }
      : d === 'mid' ? { move: '낮은 진동', beats: [s(6), s(8)], note: '두 다리를 함께 노린다', fx: 'low' }
        : m.spent ? { move: '빈 받침', ...open(6, '받침을 끼우는 틈') } : { move: '두 줄 종편', beats: [burst([6, 8, 6])], note: '쏘고 나면 틈이 난다', fx: 'low' },
    learn: ({ n, m, d }) => ({ spent: d === 'close' && !m.spent, push: d !== 'close' && n % 2 === 0 ? 1 : 0 }),
  },
  'BELL-N03': {
    name: '다문 입', text: '한 턴 숨을 모으고 다음 턴에 세 발을 뱉는다. 모으는 동안 받아치면 한 발씩 준다.',
    plan: ({ m }) => m.held == null ? { move: '숨 모으기', beats: [s(7), a(4)], note: '받아치면 다음 발이 준다', gauge: [3, 3], fx: 'charge' }
      : { move: '공명탄', beats: [burst([7, 4, 1].slice(0, m.held))], tone: 'threat', fixed: true, note: `모은 숨 ${m.held}발`, gauge: [m.held, 3], fx: 'charge' },
    learn: ({ m }, r) => m.held == null ? { held: Math.max(1, 3 - r.parries.length) } : {},
  },
  'BELL-N04': {
    name: '튀는 받침', text: '받침이 몸을 따라 한 칸씩 튀어 오른다. 다 막으면 처음 자리로 떨어진다.',
    plan: ({ m }) => {
      const i = m.i ?? 0;
      if (i > 6) return { move: '떨어진 받침', ...open(8, '받침을 다시 세우는 틈') };
      return { move: '편심 받침', beats: [a(PATH[i], 1), s(PATH[i + 1], 1)], note: `다음은 ${word(PATH[i + 1])}와 ${word(PATH[i + 2])}`, marks: [PATH[i + 2]], fx: 'mark' };
    },
    learn: ({ m }, r) => ({ i: (m.i ?? 0) > 6 || r.perfect ? 0 : (m.i ?? 0) + 1 }),
  },
  'BELL-E01': {
    name: '돌아오는 종추', text: '멀면 한 번 속이고 다음 턴 크게 친다. 중거리에서는 나간 추가 돌아오며 또 친다. 첫 발을 정밀 패링하면 사슬이 끊긴다.',
    plan: ({ n, d, m }) => {
      if (m.cut) return { move: '끊긴 사슬', ...open(2, '사슬을 다시 잇는 틈') };
      const [out, home] = [[2, 0], [5, 3], [8, 6]][(n - 1) % 3];
      if (d === 'far') return n % 2 ? { move: '헛당김', beats: [a(4, -3), s(7, -3)], note: '속임수 · 다음 턴이 진짜다', fx: 'chain' } : { move: '진짜 추', beats: [s(out, 4), a(4)], tone: 'threat', fixed: true, note: `${word(out)}로 무거운 한 발`, fx: 'chain' };
      if (d === 'close') return { move: '짧은 추', beats: [s(4), a(1), s(8)], note: '사슬이 짧아 돌아오지 못한다', fx: 'chain' };
      return { move: '왕복 종추', beats: [back(out, home, 3), a(4)], tone: 'threat', break: 'precise', note: `${word(out)}로 나가 ${word(home)}로 돌아온다`, fx: 'chain' };
    },
    learn: (_, r) => ({ cut: r.broken }),
  },
  'BELL-E02': {
    name: '닫힌 문', text: '닫힌 문은 받은 피해를 절반으로 줄인다. 크게 쏜 다음 턴에 활짝 열린다. 첫 발을 정밀 패링하면 걸쇠가 바로 부서진다.',
    plan: ({ m }) => [
      { move: '걸쇠 틈', beats: [s(0), a(4), s(8)], armor: .5, note: '문이 닫혀 피해가 절반', gauge: [1, 3], fx: 'door' },
      { move: '덧문 개방', beats: [burst([0, 4, 8])], tone: 'threat', break: 'precise', note: '쏘고 나면 문이 열린다', gauge: [2, 3], fx: 'door' },
      { move: '열린 문', ...open(0, '문이 열렸다 · 피해 1.5배'), gauge: [3, 3], fx: 'door' },
    ][m.step ?? 0],
    learn: ({ m }, r) => ({ step: r.broken ? 2 : ((m.step ?? 0) + 1) % 3 }),
  },
  'BELL-E03': {
    name: '되풀이', text: '지난 턴에 쏜 순서를 그대로 쏘고 한 발을 더한다. 셋 이상을 한 턴에 모두 막으면 처음으로 돌아간다.',
    plan: ({ n, m, dice }) => {
      if (m.hush) return { move: '잦아든 잔향', ...open(1, '소리를 다시 고르는 틈') };
      const song = m.song ?? dice.spread(1, 2);
      return { move: `잔향 ${song.length}박`, beats: [burst(song)], fixed: true, gauge: [song.length, 5], fx: 'echo',
        ...(song.length > 3 ? { tone: 'threat', break: 'connect' } : {}), note: song.length > 4 ? '가장 긴 되풀이' : `다음 턴 ${song.length + 1}발` };
    },
    learn: ({ n, m, dice }, r) => {
      if (m.hush) return { song: dice.spread(n + 1, 2) };
      const song = m.song ?? dice.spread(1, 2);
      if (r.broken || song.length > 4) return { hush: true };
      if (r.perfect && song.length > 2) return { hush: true };
      return { song: [...song, dice.at(n, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(z => !song.includes(z)))] };
    },
  },
  'BELL-B01': {
    name: '두 종', text: '윗종은 가슴을, 아랫종은 바닥을 친다. 맞은 자리는 다시 울린다. 셋째 울림을 하나도 안 맞고 넘기면 두 종이 멎는다.',
    plan: ({ m, phase }) => {
      if (m.quiet) return { move: '멎은 종', ...open(4, '두 종이 멎었다'), fx: 'bells' };
      const i = m.i ?? 0, echo = (m.echo ?? []).map(z => a(z));
      const set = phase === 1 ? [
        { move: '첫 울림', beats: [native(), s(2), a(7)] },
        { move: '맞종', beats: [a(0), s(2), a(4, 2)] },
        { move: '침묵의 쇠테', beats: [p(4), a(0), a(2)], break: 'precise', tone: 'threat' },
      ] : [
        { move: '아랫종', beats: [g(6, 8), s(4, 2), a(1)] },
        { move: '여운 사격', beats: [s(1), p(7), a(3)] },
        { move: '두 종의 공명', beats: [g(6, 8), burst([4, 4], { gaps: .45 }), a(1)], break: 'evade', tone: 'threat' },
      ];
      const move = set[i % 3];
      return { ...move, beats: [...move.beats, ...echo], marks: m.echo ?? [], fx: 'bells',
        note: echo.length ? `${words(m.echo)}에 울림이 남았다` : i % 3 === 2 ? '안 맞고 넘기면 종이 멎는다' : `큰 울림까지 ${2 - i % 3}턴` };
    },
    learn: ({ m, phase }, r) => ({ i: m.quiet ? m.i : (m.i ?? 0) + 1, quiet: !m.quiet && r.perfect && (r.broken || (m.i ?? 0) % 3 === 2), echo: uniq(r.hits).slice(0, phase) }),
  },
};
