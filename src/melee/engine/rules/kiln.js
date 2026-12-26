// 가마등 생물: 불은 쌓이고 식는다
import { a, burst, calm, clamp, g, native, open, p, s, word } from './kit.js';

export const KILN = {
  'KILN-N01': {
    name: '달굼', text: '턴마다 달아올라 한 발씩 늘고, 다 달궈지면 한 턴 식는다.',
    plan: ({ m }) => {
      const h = m.h ?? 0;
      return h > 2 ? { move: '식는 등', ...open(8, '식는 동안 틈이 난다'), fx: 'heat', gauge: [0, 3] }
        : { move: `달굼 ${h + 1}`, beats: [burst([8, 5, 2].slice(0, h + 1)), a(h % 2 ? 0 : 3), ...(h > 1 ? [s(1)] : [])], fixed: h > 1, gauge: [h + 1, 3], tone: h > 1 ? 'threat' : undefined, note: h > 1 ? '다음 턴 식는다' : '다음 턴 한 발 더', fx: 'heat' };
    },
    learn: ({ m }) => ({ h: ((m.h ?? 0) + 1) % 4 }),
  },
  'KILN-N02': {
    name: '피는 재꽃', text: '꽃심에 맞으면 다음 턴 꽃잎 넷이 핀다. 꽃심을 막으면 피지 않는다.',
    plan: ({ m }) => m.bloom ? { move: '만개', beats: [burst([1, 5, 7, 3], { gaps: .16, power: -1 })], fixed: true, tone: 'threat', note: '꽃잎 넷이 폈다', fx: 'heat' }
      : { move: '꽃심', beats: [a(4), s(1), a(6)], marks: [4], note: '가슴을 막으면 안 핀다', fx: 'heat' },
    learn: ({ m }, r) => ({ bloom: !m.bloom && r.hits.includes(4) }),
  },
  'KILN-N03': {
    name: '불씨 발자국', text: '이번에 쏜 다리 밑이 다음 턴에 타오른다. 발밑을 피하면 불씨가 꺼진다.',
    plan: ({ n, m }) => {
      const step = [6, 8, 7][(n - 1) % 3];
      return { move: m.fire != null ? '타는 발자국' : '흙구슬', beats: [...(m.fire != null ? [g(m.fire)] : []), s(step), ...(n % 2 ? [] : [a(1)])], marks: [step], tone: m.fire != null ? 'threat' : undefined, note: `다음 턴 ${word(step)} 밑이 탄다`, fx: 'heat' };
    },
    learn: ({ n }, r) => r.evaded ? {} : { fire: [6, 8, 7][(n - 1) % 3] },
  },
  'KILN-N04': {
    name: '단지 둘', text: '귀 단지 둘이 피해를 절반 받아 낸다. 때릴 때마다 하나씩 깨지고, 깨지면 성을 낸다.',
    plan: ({ n, m }) => {
      const pots = m.pots ?? 2;
      return { move: m.angry ? '성난 고블린' : '옹기 파편', beats: [a(7), s(n % 2 ? 4 : 1), ...(m.angry ? [s(3)] : [])], armor: pots ? .5 : 1.25, gauge: [pots, 2], tone: m.angry ? 'threat' : pots ? undefined : 'open', note: pots ? `단지 ${pots}개가 막아 준다` : '단지가 다 깨졌다', fx: 'shell' };
    },
    learn: ({ m }, r) => { const pots = m.pots ?? 2, broke = pots && r.dealt > 0; return { pots: pots - (broke ? 1 : 0), angry: !!broke }; },
  },
  'KILN-E01': {
    name: '두꺼운 유약', text: '유약이 피해를 크게 줄인다. 패링 두 번이면 깨지고, 두 턴 뒤 다시 굳는다.',
    plan: ({ n, m }) => {
      const set = [{ move: '유약 흘리기', beats: [s(5), a(1)] }, { move: '유약 바늘', beats: [p(5), s(8)] }, { move: '유약 이음', beats: [s(5), a(1)], break: 'connect', tone: 'threat' }][(n - 1) % 3];
      return m.bare ? { ...set, armor: 1.4, tone: 'open', gauge: [0, 2], note: `유약이 깨졌다 · ${m.bare}턴`, fx: 'shell' }
        : { ...set, armor: .6, gauge: [2 - (m.cracks ?? 0), 2], note: `패링 ${2 - (m.cracks ?? 0)}번이면 깨진다`, fx: 'shell' };
    },
    learn: ({ m }, r) => {
      if (m.bare > 1) return { bare: m.bare - 1 };
      if (m.bare) return {};
      const cracks = (m.cracks ?? 0) + r.parries.length + (r.broken ? 2 : 0);
      return cracks >= 2 ? { bare: 2 } : { cracks };
    },
  },
  'KILN-E02': {
    name: '세 번째 망치', text: '하나, 둘, 그리고 바닥을 내려친다. 셋째를 피하면 망치가 박힌다.',
    plan: ({ m }) => [
      { move: '첫 망치', beats: [a(1), s(4)], gauge: [1, 3], note: '셋째가 크다', fx: 'charge' },
      { move: '둘째 망치', beats: [a(1), s(4), s(5), a(6)], gauge: [2, 3], note: '다음이 셋째다', fx: 'charge' },
      { move: '셋째 망치', beats: [g(6, 8), a(1), p(4)], break: 'evade', tone: 'threat', gauge: [3, 3], note: '바닥부터 온다', fx: 'charge' },
      { move: '박힌 망치', ...open(1, '망치를 뽑는 틈') },
    ][m.i ?? 0],
    learn: ({ m }, r) => ({ i: (m.i ?? 0) === 2 && !r.broken ? 0 : ((m.i ?? 0) + 1) % 4 }),
  },
  'KILN-E03': {
    name: '껍질 속', text: '한 턴에 크게 맞으면 다음 턴 껍질에 숨어 피해를 거의 안 받는다. 나눠서 때리면 숨지 않는다.',
    plan: ({ n, m }) => m.flipped ? { move: '뒤집힌 달팽이', ...open(8, '뒤집혀 버둥거린다'), fx: 'shell' } : m.hid ? { move: '껍질 속', beats: [a(8), s(6)], armor: .3, note: '숨어서 거의 안 다친다', fx: 'shell' }
      : n % 3 === 0 ? { move: '가마바닥', beats: [g(7), a(8), s(5)], break: 'evade', tone: 'threat', armor: 1.2, note: '몸을 내밀었다', fx: 'shell' }
        : { move: '껍질 회전', beats: [s(8), a(5), s(2)], armor: 1.2, note: '12 넘게 맞으면 숨는다', fx: 'shell' },
    learn: ({ m }, r) => ({ flipped: r.broken, hid: !r.broken && !m.hid && r.dealt >= 12 }),
  },
  'KILN-B01': {
    name: '끓는 가마', text: '턴마다 끓어오르고, 넘치면 바닥까지 덮친다. 패링할 때마다 한 눈금씩 식고, 다 식으면 틈이 난다.',
    plan: ({ m, phase }) => {
      if (m.cool) return { move: '식은 가마', ...open(4, '불이 꺼졌다'), fx: 'heat', gauge: [0, 4] };
      const h = m.h ?? 2, gauge = [h, 4], fx = 'heat';
      if (h > 3) return { move: '넘친 화구', beats: [g(7, 8), a(1), a(5)], break: 'evade', tone: 'threat', gauge, fx, note: '피하면 불이 꺼진다' };
      return { move: ['', '두 화구', '가마턱 도탄', '불씨 촘촘히'][h], gauge, fx, tone: h > 2 ? 'threat' : undefined, note: '다 막으면 안 끓고 패링하면 식는다',
        beats: h === 1 ? [native(), a(2)] : h === 2 ? [s(6), a(8), ...(phase === 2 ? [p(1)] : [])] : [a(1), burst([4, 7]), ...(phase === 2 ? [p(3)] : [])] };
    },
    learn: ({ m }, r) => {
      if (m.cool) return { h: 2 };
      const h = m.h ?? 2;
      if (h > 3) return r.broken ? { cool: true } : { h: 2 };
      const next = clamp(h + 1 - calm(r), 0, 4);
      return next ? { h: next } : { cool: true };
    },
  },
};
