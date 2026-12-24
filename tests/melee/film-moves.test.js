import { beforeAll, expect, it } from 'vitest';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { FILM_MOVES, withFilmMoves } from '../../src/melee/art/film-moves.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { PoseFlow, heroPoses } from '../../src/melee/stage/pose-flow.js';
import data from '../../assets/melee/reel/hero-flow.json';

let kit, art;
beforeAll(async () => { kit = await loadFlow(castArt('hero')); art = { ...kit.art, flowKeys: kit.flowKeys, flowPivots: kit.flowPivots }; });
const won = [{ type: 'end', result: 'won' }];

it('has every drawing the new moves ask for, clean of the painted light', () => {
  for (const name of Object.keys(FILM_MOVES.hero.clips)) {
    const clip = art.clip(name);
    expect(clip.row, name).toBe('flow');
    for (const f of clip.frames) expect(kit.flowKeys.has('flow:' + f.i), name).toBe(true);
  }
  for (let n = 85; n <= 106; n++) expect(data.film[4 * 288 + n - 1]).toBe(-1); // 붉은 빛에 가려진 장
});

it('keeps the length of the wind-ups it replaces, so no turn changes its beat', () => {
  const old = castArt('hero');
  for (const name of ['hero-reel-heroLunge-wind', 'hero-reel-finisher-wind', 'hero-reel-finisher-cut']) {
    expect(Math.abs(art.clip(name).total - old.clip(name).total)).toBeLessThan(.02);
  }
});

it('hops back before a first lunge, and skips the hop between two cuts', () => {
  const cue = { pose: 'hero-finisher-ready', reel: 'heroLunge', beat: 'wind' };
  expect(reelPose(art, { ...cue, fit: .42 })).toBe('hero-reel-heroLunge-wind');
  expect(reelPose(art, { ...cue, fit: .14 })).toBe('hero-reel-heroLunge-wind-quick');
  const poses = [{ cue: {}, at: 0, pose: 'hero-reel-heroLunge-wind', fit: .42 }, { cue: {}, at: .42, pose: 'hero-reel-heroLunge-cut', fit: .24 }];
  const flow = new PoseFlow(art, kit.graph, poses, 1.2), seen = [];
  for (let t = 0; t < .42; t += .02) seen.push(flow.at(t).v - 3 * 288 + 1);
  expect(Math.min(...seen)).toBeLessThan(56); // 뒤로 뛰는 장
  expect(Math.max(...seen)).toBeGreaterThan(88);
  expect(seen).toEqual([...seen].sort((a, b) => a - b)); // 영상 순서 그대로
});

it('raises the sword only over a beaten boss, and lets it finish before the result', () => {
  const at = grandWin => {
    const { cues } = compileTurn(won, { cutChain: 'hero', grandWin });
    const pose = cues.findLast(c => c.pose === 'hero-victory'), result = cues.find(c => c.type === 'result');
    return { name: reelPose(art, pose), wait: result.t - pose.t, motes: cues.some(c => c.fx === 'raiseMotes') };
  };
  expect(at(false)).toMatchObject({ name: null, motes: false });
  const boss = at(true);
  expect(boss).toMatchObject({ name: 'hero-raise', motes: true });
  expect(boss.wait).toBeGreaterThan(art.clip('hero-raise').total);
  const plain = compileTurn(won, { cutChain: 'hero', grandWin: true, reducedMotion: true }).cues;
  expect(plain.some(c => c.grand || c.fx === 'raiseMotes')).toBe(false);
});

it('leaves a fighter without films as they were, and falls back when the drawings are missing', () => {
  const liv = castArt('liv'), hero = castArt('hero');
  expect(withFilmMoves(liv, data)).toBe(liv);
  expect(withFilmMoves(hero, { film: [] })).toBe(hero);
  const torn = withFilmMoves(hero, { film: data.film.map((n, v) => v >= 4 * 288 && v < 5 * 288 ? -1 : n) });
  expect(torn.plunge).toBe(false);
  expect(torn.clip('hero-reel-finisher-cut')).toEqual(hero.clip('hero-reel-finisher-cut'));
  expect(heroPoses({ cues: [], freezes: [] }, () => '')).toEqual([]);
});
