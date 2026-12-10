import { expect, it } from 'vitest';
import { cohort, order, readResponse } from '../../docs/melee/playtest/records.js';

const anonymous = {
  version: 1,
  slot: 1,
  answers: { risk: '오른팔', motion: 'unsure', cue: '모르겠다', next: '넓은 가드' },
  help: { risk: false, motion: false, next: true },
};

it('alternates the first blind clip and keeps the two groups at five each', () => {
  const slots = Array.from({ length: 10 }, (_, i) => i + 1);
  expect(slots.filter((slot) => cohort(slot) === '초심자')).toHaveLength(5);
  expect(slots.filter((slot) => order(slot)[0] === 'b')).toHaveLength(5);
  expect(order(1)).toEqual(order(6).toReversed());
});

it('opens earlier anonymous answers and copies only protocol fields from new records', () => {
  expect(readResponse(anonymous)).toEqual(anonymous);
  const latest = { ...anonymous, version: 2, device: 'phone', gateResult: 'left' };
  expect(readResponse({ ...latest, extra: 'discard this field' })).toEqual(latest);
  expect(() => readResponse({ ...latest, device: ['phone'] })).toThrow();
  expect(() => readResponse({ ...latest, gateResult: ['left'] })).toThrow();
});
