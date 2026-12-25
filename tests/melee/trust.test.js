// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { AFTER_UNION, carryTrust, trustAfterClear, validTrust } from '../../src/melee/engine/ego.js';
import { readKeptTrust, settleTrust } from '../../src/melee/campaign/kept-trust.js';
import { createRun, readDeckRun, saveDeckRun } from '../../src/melee/campaign/deck-run.js';
import { paintPulse, PULSE, pulseShape } from '../../src/melee/ui/TwinPulse.jsx';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

it('한 원정 동안 이어지고, 합일한 뒤에는 60%에서 다시 맞춘다', () => {
  expect(carryTrust(.35, false)).toBe(.35);
  expect(carryTrust(.95, false)).toBe(.95);
  expect(carryTrust(1, true)).toBe(AFTER_UNION);
  expect(carryTrust(.4, true)).toBe(AFTER_UNION); // 합일한 전투는 그 뒤에 흔들려도 같다
  expect(carryTrust(0, false)).toBe(0);
});

it('에고 원정의 저장에만 남고, 예전 저장과 망가진 값은 0에서 시작한다', () => {
  const run = createRun('hero', 7, null, 'red-oath');
  saveDeckRun({ ...run, trust: .45 }, { fighter: 'hero', ego: true });
  expect(readDeckRun('hero', { ego: true }).trust).toBe(.45);
  expect(readDeckRun('hero')).toBeNull();
  localStorage.clear();
  saveDeckRun({ ...run, trust: .45 }, { fighter: 'hero', ego: false });
  expect(readDeckRun('hero').trust).toBeUndefined();
  for (const trust of [undefined, null, 'x', -1, 0, 1, 4, NaN]) {
    localStorage.clear();
    saveDeckRun({ ...run, trust }, { fighter: 'hero', ego: true });
    expect(readDeckRun('hero', { ego: true }).trust, String(trust)).toBeUndefined();
  }
  expect(validTrust(.456)).toBe(.46);
});

it('완주하면 절반까지, 많아야 30%를 다음 원정으로 가져가고, 지면 사라진다', () => {
  expect([.2, .6, .95, 0, undefined].map(trustAfterClear)).toEqual([.1, .3, .3, 0, 0]);
  settleTrust('hero', true, .5);
  expect(readKeptTrust('hero')).toBe(.25);
  expect(readKeptTrust('liv')).toBe(0);
  settleTrust('hero', false, .9);
  expect(readKeptTrust('hero')).toBe(0);
});

it('두 맥박은 신뢰가 오를수록 가까워지고 100%에서 한 줄이 된다', () => {
  const shapes = [0, .25, .5, .75, .95].map(t => pulseShape(t));
  for (let i = 1; i < shapes.length; i++) {
    expect(shapes[i].lag).toBeLessThan(shapes[i - 1].lag);
    expect(shapes[i].gap).toBeLessThanOrEqual(shapes[i - 1].gap);
    expect(shapes[i].one).toBe(false);
  }
  expect(shapes[0].lag).toBe(PULSE.period / 2); // 0%에서는 정확히 엇박이다
  expect(pulseShape(1)).toEqual({ one: true, lag: 0, gap: 0 });
  expect(pulseShape(.3, true).one).toBe(true);
  const colours = trust => {
    const seen = new Set(), g = { clearRect() {}, fillRect(x, y, w, h) { seen.add(this.fillStyle); expect(y >= 0 && y + h <= PULSE.height).toBe(true); } };
    for (let at = 0; at < PULSE.period; at++) paintPulse(g, { trust, fighter: 'liv', at, jolt: .8 });
    return seen.size;
  };
  expect(colours(0)).toBe(4); // 나와 리브, 줄마다 두 색
  expect(colours(1)).toBe(2);
});
