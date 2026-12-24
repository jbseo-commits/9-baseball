import { expect, it } from 'vitest';
import { ARCHER_ART } from '../../src/melee/art/assets.js';
import { BLOWS, blowsFor } from '../../src/melee/stage/action-stage-model.js';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const shot = (over = {}) => ({ type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'parry', precise: false,
  covered: true, playerDamage: 0, enemyDamage: 6, playerHp: 90, enemyHp: 50, ...over });
const strike = (over = {}) => ({ type: 'strike', kinds: ['quickCut', 'heroLunge', 'cleave'], name: '짧은 베기 · 파고드는 베기 · 일도양단', heavy: false,
  wounds: 0, enemyDamage: 17, playerHp: 90, enemyHp: 33, ...over });
const run = events => compileTurn(events, { cutFighter: 'hero', cutChain: 'hero', doctrineArt: true }).cues;
const poses = cues => cues.filter(c => c.type === 'pose' && c.actor === 'archer' && c.pose !== 'archer-idle').map(c => c.pose);

it('answers three weights of blow with three different poses', () => {
  expect(poses(run([shot()]))).toContain('archer-hit');
  expect(poses(run([shot({ enemyDamage: 17, precise: true })]))).toContain('archer-fold');
  expect(poses(run([strike()]))).toEqual(['archer-hit', 'archer-fold', 'archer-kneel']);
  const drawn = ['archer-hit', 'archer-sway', 'archer-kneel'].map(n => {
    const clip = ARCHER_ART.clip(n), longest = clip.frames.reduce((a, b) => (b.d > a.d ? b : a));
    return `${clip.row}:${longest.i}`;
  });
  expect(new Set(drawn).size).toBe(3);
});

it('holds the kneel, then stands before the next plan', () => {
  const clip = ARCHER_ART.clip('archer-kneel');
  expect(Math.max(...clip.frames.map(f => f.d))).toBeGreaterThanOrEqual(.35);
  const cues = run([strike()]);
  const down = cues.find(c => c.pose === 'archer-kneel').t;
  const up = cues.find(c => c.pose === 'archer-idle' && c.t > down).t;
  expect(up - down).toBeGreaterThanOrEqual(clip.total);
});

it('never kneels and stands again on the killing slam', () => {
  const cues = run([strike({ enemyHp: 0 }), { type: 'end', result: 'won' }]);
  expect(poses(cues)).toEqual(['archer-hit', 'archer-fold', 'archer-sway', 'archer-down']);
});

it('keeps the largest light for the strong blow', () => {
  const at = { enemy: { x: 0, y: 0 } };
  const size = kind => Math.max(...BLOWS[blowsFor({ type: 'outline', kind }, at)[0].kind].cuts.map(c => c.type === 'arc' ? c.r * 2 : c.back + c.front));
  expect(size('counter')).toBeLessThan(size('heavy') * .6);
});

it('never cuts into the next draw of a volley with the return to idle', () => {
  for (const fighter of ['hero', 'liv']) for (let seed = 1; seed <= 40; seed++) {
    let state = createBattle(seed, { fighter, startDistance: ['far', 'mid', 'close'][seed % 3],
      expeditionDeck: ['precise', 'precise', 'precise', 'wide', 'cut', 'assist', 'heavy', 'quickCut', 'edgeBurst', 'stance'] });
    while (state.phase === 'plan' && state.turn <= 12) {
      const turn = commitTurn(state, STRATEGIES.greedy(state));
      const { cues } = compileTurn(turn.events, { cutFighter: fighter, cutChain: fighter, doctrineArt: true });
      const enemy = cues.filter(c => c.type === 'pose' && c.actor === 'archer');
      enemy.forEach((c, i) => {
        const before = enemy[i - 1];
        if (c.pose === 'archer-idle' && /draw|nock/.test(before?.pose ?? '')) throw new Error(`${fighter} ${seed} turn ${state.turn}: ${before.pose} cut at ${c.t}`);
      });
      state = turn.state;
    }
  }
});

it('answers a single close parry with a counter shaped by the caught zone', () => {
  const forms = [], reacts = [];
  for (let zone = 0; zone < 9; zone++) {
    const cues = run([{ type: 'volley', turn: 1, distance: 'close', shots: 1, retreat: false }, shot({ zone, precise: true, enemyDamage: 16 })]);
    forms.push(cues.find(c => c.pose === 'hero-counter').form ?? 'stab');
    reacts.push(poses(cues).at(-1));
  }
  expect(new Set(forms)).toEqual(new Set(['fall', 'turn', 'stab', 'rise']));
  expect(new Set(reacts).size).toBeGreaterThanOrEqual(3);
});
