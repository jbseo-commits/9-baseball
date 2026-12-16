import { expect, it } from 'vitest';
import { battlePhrases, followPhrase, loadDistance, readPhrase } from '../../src/melee/stage/battle-phrase.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const strike = (id, kinds, enemyDamage = 9, reducedMotion = false) => compileTurn([
  { type: 'strike', kinds, enemyDamage, enemyHp: 26 - enemyDamage, playerHp: 44 },
  { type: 'turn' },
], { cutFighter: id, reducedMotion }).cues;

for (const id of ['hero', 'liv']) {
  it(id + ' draws a full arc only for a confirmed combination or heavy hit', () => {
    const pair = ['quickCut', id === 'hero' ? 'heroLunge' : 'livSweep'];
    const cues = strike(id, pair);
    const contact = cues.find(c => c.type === 'hp').t;
    const track = battlePhrases(cues, id, false);
    expect(track).toHaveLength(1);
    const [beat] = track;
    expect(beat.kind).toBe('cut');
    expect(beat.at).toBe(contact);
    expect(readPhrase(track, beat.begin - .001)).toBeNull();
    expect(readPhrase(track, contact - .04).light).toBe(0);
    const impact = readPhrase(track, contact);
    expect(impact.light).toBe(1);
    expect(readPhrase(track, contact + .235).light).toBe(0);
    expect(readPhrase(track, beat.end)).toBeNull();
    expect(readPhrase(track, cues.find(c => c.mode === 'plan').t)).toBeNull();
    expect(battlePhrases(strike(id, ['quickCut']), id)).toEqual([]);
    expect(battlePhrases(strike(id, pair, 0), id)).toEqual([]);
    expect(battlePhrases(cues, id, true)).toEqual([]);
    expect(battlePhrases(cues, 'other')).toEqual([]);
    const [heavy] = battlePhrases(strike(id, ['cleave']), id);
    expect(heavy.strength).toBeLessThan(beat.strength);
    const pass = cues.find(c => c.type === 'cutPass');
    for (const lane of ['close', 'mid', 'far']) {
      expect(loadDistance(pass, 0, lane)).toBe(0);
      expect(loadDistance(pass, pass.wind, lane)).toBeGreaterThan(0);
      expect(loadDistance(pass, pass.land, lane)).toBe(0);
      expect(loadDistance(pass, pass.end, lane)).toBe(0);
    }
    expect(loadDistance({ ...pass, linked: false }, pass.wind, 'close')).toBe(0);
    expect(followPhrase(readPhrase(track, contact - .115), id === 'liv').zoom).toBeLessThan(1);
    expect(followPhrase(impact, id === 'liv').pan).toBeGreaterThan(0);
  });
}

it('saves the full silhouette for the final reflected arrow and never awards it on a partial block', () => {
  const cues = [1, 2, 3].map(intensity => ({ type: 'exchangeCut', t: intensity * .22, intensity,
    reflected: true, last: intensity === 3 }));
  expect(battlePhrases(cues.slice(0, 2), 'liv')).toEqual([]);
  expect(battlePhrases([{ ...cues[2], reflected: false }], 'liv')).toEqual([]);
  const track = battlePhrases(cues, 'liv');
  expect(track.map(b => [b.kind, b.at])).toEqual([['volley', cues[2].t]]);
});

it('keeps mastery, defensive light and zero-range execution separate even during an early return to play', () => {
  const cues = [
    { t: 1, type: 'fx', flourish: 'support' },
    { t: 1.39, type: 'fx', flourish: 'strike', lethal: true },
    { t: 1.95, type: 'accent', kind: 'finisher' },
    { t: 2.4, type: 'camera', mode: 'plan' },
  ];
  const beats = battlePhrases(cues, 'hero');
  expect(beats.map(b => b.kind)).toEqual(['support', 'mastery', 'finisher']);
  for (const b of beats) {
    expect(readPhrase(beats, b.at).beat).toBe(b);
    for (let t = b.begin; t < b.end; t += .016) {
      const f = readPhrase(beats, t);
      expect(f.beat).toBe(b);
      expect(f.shade).toBeGreaterThanOrEqual(0);
      expect(f.shade).toBeLessThanOrEqual(.81);
    }
  }
  expect(readPhrase(beats, 2.4)).toBeNull();
  expect(readPhrase(null, 1.95)).toBeNull();
});
