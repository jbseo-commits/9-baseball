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
  // 빛, 먼지, 잔상이 몸을 가린 장은 담지 않는다: 찌르기 72~100, 내리꽂기 97~127, 물러나기 60~115
  for (const [reel, from, to] of [[6, 72, 100], [7, 97, 127], [8, 60, 115]]) for (let n = from; n <= to; n++) expect(data.film[reel * 288 + n - 1]).toBe(-1);
});

it('keeps the length of the wind-ups it replaces, so no turn changes its beat', () => {
  const old = castArt('hero');
  for (const name of ['hero-reel-heroLunge-wind', 'hero-reel-finisher-wind', 'hero-reel-finisher-cut', 'hero-reel-cleave-wind']) {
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
  const sera = castArt('sera'), hero = castArt('hero');
  expect(withFilmMoves(sera, data)).toBe(sera);
  expect(withFilmMoves(hero, { film: [] })).toBe(hero);
  const torn = withFilmMoves(hero, { film: data.film.map((n, v) => v >= 7 * 288 && v < 8 * 288 ? -1 : n) });
  expect(torn.plunge).toBe(false);
  expect(torn.clip('hero-reel-finisher-cut')).toEqual(hero.clip('hero-reel-finisher-cut'));
  expect(heroPoses({ cues: [], freezes: [] }, () => '')).toEqual([]);
});

it('drops the sword through every height of the plunge instead of jumping to the ground', () => {
  const at = name => art.clip(name).frames.map(f => kit.flowKeys.get('flow:' + f.i) - 7 * 288 + 1);
  expect(at('hero-reel-finisher-wind').slice(-2)).toEqual([93, 95]); // 치켜든 칼이 내려온다 (93과 94는 같은 그림)
  expect(at('hero-reel-finisher-cut')[0]).toBe(96);
});

it('slides back in the redrawn film, with a red trail, wherever the hero gives ground', () => {
  expect(art.clip('hero-step-back').row).toBe('flow');
  const poses = [{ cue: {}, at: 0, pose: 'hero-step-back' }, { cue: {}, at: .43, pose: 'hero-ready' }];
  const flow = new PoseFlow(art, kit.graph, poses, 1);
  for (let t = 0; t < .42; t += .04) expect(flow.at(t).v).toBeGreaterThanOrEqual(8 * 288);
});

it('leaves shades on the way back for the redrawn fighters only', () => {
  const evade = { type: 'shot', index: 0, zone: 7, kind: 'evade', ground: true, evade: true, playerDamage: 0, enemyDamage: 0, playerHp: 80, enemyHp: 60 };
  const shades = extra => compileTurn([evade], { overlap: true, defenseFlow: false, ...extra }).cues.filter(c => c.shade);
  expect(shades({ cutChain: 'hero' })).toHaveLength(1);
  expect(shades({})).toHaveLength(0);
  expect(shades({ cutChain: 'hero', reducedMotion: true })).toHaveLength(0);
});

it('runs Liv into range on the sent film: crouch, a full stride, a skid, all in gold', async () => {
  const liv = (await loadFlow(castArt('liv'))).art;
  expect(liv.sprint).toBe(true);
  expect(art.sprint).toBe(false);
  for (const name of ['hero-dash', 'hero-land']) expect(liv.clip(name).row).toBe('flow');
  expect(liv.clip('hero-dash').total).toBeCloseTo(.38, 2); // 다가가는 시간과 같다
  expect(liv.clip('hero-land').total).toBeLessThanOrEqual(.24);
  const move = extra => compileTurn([{ type: 'move', reason: 'advance', from: 'far', to: 'mid' }], extra).cues;
  const run = move({ cutChain: 'liv', sprint: true }), old = move({ cutChain: 'hero' });
  expect(run.filter(c => ['dashStreaks', 'skidSparks'].includes(c.fx)).map(c => c.fx)).toEqual(['dashStreaks', 'skidSparks']);
  expect(run.find(c => c.type === 'afterimage').shade).toBe('run');
  expect(run.find(c => c.type === 'dash').sprint).toBe(true);
  expect(old.some(c => c.shade || c.sprint || c.fx === 'dashStreaks')).toBe(false);
  expect(run.at(-1).t).toBeCloseTo(old.at(-1).t, 3);
});

it('cuts with the six sent card films, and never draws a second arc over the painted one', async () => {
  const liv = (await loadFlow(castArt('liv'))).art;
  expect(art.drawnCuts).toEqual(['cleave', 'heroRelease', 'edgeBurst', 'heroOath']);
  expect(liv.drawnCuts).toEqual(['cleave', 'livReap', 'livHarvest']);
  for (const [who, a] of [['hero', art], ['liv', liv]]) for (const move of a.drawnCuts) {
    for (const beat of ['wind', 'wind-quick', 'cut']) expect(a.clip(`hero-reel-${move}-${beat}`).row, move).toBe('flow');
    expect(a.posesByName[`hero-reel-${move}-cut`].phase).toBe('strike');
    // 준비의 길이는 예전 그대로라 박자가 바뀌지 않는다
    expect(a.clip(`hero-reel-${move}-wind`).total).toBeCloseTo(castArt(who).clip(`hero-reel-${move}-wind`).total, 2);
    const strike = { type: 'strike', name: '', kinds: [move], enemyDamage: 12, playerHp: 80, enemyHp: 40, heavy: false };
    for (const parried of [false, true]) {
      const events = [...(parried ? [{ type: 'shot', index: 0, zone: 4, kind: 'parry', playerDamage: 0, enemyDamage: 0, playerHp: 80, enemyHp: 52 }] : []), strike];
      const cues = compileTurn(events, { overlap: true, cutChain: who, cutFighter: who, drawnCuts: a.drawnCuts }).cues;
      const contact = cues.find(c => c.fx === 'cutContact');
      expect(contact.drawn, move).toBe(true);
      expect(cues.some(c => c.fx === 'chainHit')).toBe(false);
      expect(cues.some(c => c.fx === 'plungeRing')).toBe(move === 'heroOath');
      expect(cues.find(c => c.type === 'outline' && c.drawnArc).drawnArc).toBe(who === 'liv' ? 'gold' : true);
      const old = compileTurn(events, { overlap: true, cutChain: who, cutFighter: who }).cues;
      expect(old.at(-1).t).toBeCloseTo(cues.at(-1).t, 3);
      expect(old.some(c => c.drawn || c.drawnArc)).toBe(false);
    }
  }
});
