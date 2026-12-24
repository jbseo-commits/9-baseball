import { expect, it } from 'vitest';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { chainOffset, chainScore } from '../../src/melee/stage/cut-chain.js';
import { castArt } from '../../src/melee/art/cast.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { PIVOT } from '../../src/melee/art/assets.js';

const options = art => ({ liveDefense: art.liveDefense, whirl: art.whirl, cutChain: art.cutChain, exchangeMoves: art.exchangeMoves,
  doctrineArt: !!art.doctrineUrl, masteryMotion: art.masteryMotion, cutFighter: art.cutFighter, overlap: true });
const deck = { hero: ['precise', 'wide', 'cut', 'cleave', 'quickCut', 'heroLunge', 'heavy', 'precise', 'wide', 'cut'],
  liv: ['precise', 'wide', 'cut', 'cleave', 'quickCut', 'livSweep', 'heavy', 'precise', 'wide', 'cut'] };

function* endings(fighter, art, extra) {
  for (let seed = 1; seed <= 90; seed++) {
    let s = createBattle(seed, { fighter, startDistance: 'close', expeditionDeck: seed % 3 ? deck[fighter] : undefined });
    s = { ...s, player: { ...s.player, hp: seed % 2 ? 100 : 9 }, enemy: { ...s.enemy, hp: seed % 2 ? 20 : 72 } };
    while (s.phase === 'plan' && s.turn < 12) {
      const { state, events } = commitTurn(s, STRATEGIES.greedy(s));
      if (state.phase !== 'plan') yield { won: state.phase === 'won', cues: compileTurn(events, { ...options(art), ...extra }).cues };
      s = state;
    }
  }
}

it.each(['hero', 'liv'])('ends every fight of %s on the redrawn sheets', id => {
  const art = castArt(id);
  for (const pose of ['hero-victory', 'hero-victory-rise', 'hero-down']) {
    const clip = art.clip(pose);
    expect(clip.next).toBeNull();
    for (const f of clip.frames) {
      const cell = art.frames.find(g => g.key === clip.row + ':' + f.i);
      expect(['reel', 'wide']).toContain(cell.sheet);
      expect(cell).toMatchObject({ x: f.x, y: f.y, cell: 180 });
    }
  }
});

it.each(['hero', 'liv'])('holds the last cut of %s until the enemy falls, then rises; a loss never returns to a ready stance first', id => {
  const art = castArt(id), seen = { low: 0, stand: 0, lost: 0 };
  for (const { won, cues } of endings(id, art)) {
    const poses = cues.filter(c => c.type === 'pose' && c.actor === 'hero').sort((a, b) => a.t - b.t);
    const end = poses.at(-1), before = poses.at(-2);
    expect(before.pose).not.toBe('hero-ready');
    if (won) {
      const fall = cues.findLast(c => c.pose === 'archer-down').t;
      expect(end.pose).toBe('hero-victory');
      expect(end.t - fall).toBeCloseTo(.3, 2);
      expect(cues.find(c => c.type === 'result').t).toBeGreaterThan(end.t);
      const low = before.pose === 'hero-finisher-cut' && ['finisher', 'chainSlam'].includes(before.reel);
      expect(!!end.low).toBe(low);
      expect(reelPose(art, end)).toBe(low ? 'hero-victory-rise' : null);
      seen[low ? 'low' : 'stand']++;
    } else { expect(end.pose).toBe('hero-down'); seen.lost++; }
  }
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(0);
});

it('keeps the older endings for reduced motion', () => {
  for (const { won, cues } of endings('hero', castArt('hero'), { reducedMotion: true })) {
    if (won) expect(cues.findLast(c => c.pose === 'hero-victory').low).toBeUndefined();
  }
});

it('stays where the killing slam landed, and walks back after any other', () => {
  const art = castArt('hero'), root = { x: 150, y: 212, k: 1.25 }, target = { x: 300, feetY: 212 };
  const at = hp => {
    const cut = chainScore('hero', { kinds: ['cleave', 'quickCut', 'heroLunge'], enemyDamage: 20, enemyHp: hp });
    return [chainOffset(cut, cut.land, root, art.posesByName, target, PIVOT[0]), chainOffset(cut, cut.end - .001, root, art.posesByName, target, PIVOT[0])];
  };
  const [hit, held] = at(0), [, home] = at(30);
  expect(held.dx).toBeCloseTo(hit.dx, 1);
  expect(Math.abs(home.dx)).toBeLessThan(2);
});
