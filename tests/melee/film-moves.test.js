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
  // 빛, 먼지, 잔상이 몸을 가린 장은 담지 않는다: 찌르기 72~100, 내리꽂기 97~127, 물러나기 105~115 (그 앞의 분신은 붉은 그림자 카드가 쓴다)
  for (const [reel, from, to] of [[6, 72, 100], [7, 97, 127], [8, 105, 115]]) for (let n = from; n <= to; n++) expect(data.film[reel * 288 + n - 1]).toBe(-1);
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
  expect(art.sprint).toBe('rush'); // 검은 검사는 붉은 분신을 끌고 달린다
  const rush = compileTurn([{ type: 'move', reason: 'advance', from: 'far', to: 'mid' }], { cutChain: 'hero', sprint: 'rush' }).cues;
  expect(rush.find(c => c.type === 'dash').rush).toBe(true);
  expect(rush.some(c => c.shade === 'run' || ['dashStreaks', 'skidSparks'].includes(c.fx))).toBe(false); // 금빛은 리브의 것
  for (const name of ['hero-dash', 'hero-land']) expect(art.clip(name).row).toBe('flow');
  expect(art.clip('hero-dash').total).toBeCloseTo(.38, 2);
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
  expect(art.drawnCuts).toEqual(['cleave', 'heroRelease', 'edgeBurst', 'heroOath', 'heroMoon', 'spin-crimson', 'spin-lunar']);
  expect(liv.drawnCuts).toEqual(['cleave', 'livReap', 'livHarvest', 'woundCut', 'edgeBurst', 'livStorm', 'spin-wreath', 'spin-whirl']);
  for (const [who, a] of [['hero', art], ['liv', liv]]) for (const move of a.drawnCuts.filter(m => !m.startsWith('spin-'))) {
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
      expect(cues.find(c => c.type === 'outline' && c.drawnArc).drawnArc).toBe(who === 'liv' ? 'gold' : move === 'heroMoon' ? 'moon' : true);
      const old = compileTurn(events, { overlap: true, cutChain: who, cutFighter: who }).cues;
      expect(old.at(-1).t).toBeCloseTo(cues.at(-1).t, 3);
      expect(old.some(c => c.drawn || c.drawnArc)).toBe(false);
    }
  }
});

it('plays the signature moves and the heavy counter on the sent films without moving a single hit', async () => {
  const liv = (await loadFlow(castArt('liv'))).art;
  expect(art.filmTechniques).toEqual(['heavy', 'scarfBreak', 'ironPoint']);
  expect(liv.filmTechniques).toEqual(['heavy', 'hookReap', 'hookBind']);
  const hits = cues => cues.filter(c => ['hp', 'number', 'outline', 'dash', 'knock'].includes(c.type)).map(c => [c.type, c.t]);
  const run = (a, who, events, films = a.filmTechniques) => compileTurn(events, { overlap: true, cutChain: who, cutFighter: who, doctrineArt: true,
    masteryMotion: a.masteryMotion, liveDefense: a.liveDefense, exchangeMoves: a.exchangeMoves, filmTechniques: films }).cues;
  for (const [a, who, kind, modes] of [[art, 'hero', 'scarfBreak', ['breach', 'tempo']], [art, 'hero', 'ironPoint', ['rip', 'crush']],
    [liv, 'liv', 'hookReap', ['rip', 'crush']], [liv, 'liv', 'hookBind', ['guard', 'retreat']]]) for (const mode of [null, ...modes]) {
    const events = [{ type: 'shot', index: 0, zone: 4, kind: 'parry', precise: true, playerDamage: 0, enemyDamage: 8, playerHp: 80, enemyHp: 52 },
      { type: 'followup', kind, name: '완성기', enemyDamage: kind === 'hookBind' ? 0 : 14, playerHp: 80, enemyHp: 38, ...(mode && { mastery: { name: '완성기', mode } }) }];
    const now = run(a, who, events), old = run(a, who, events, []);
    expect(hits(now), `${kind} ${mode}`).toEqual(hits(old));
    expect(now.at(-1).t).toBeCloseTo(old.at(-1).t, 3);
    const film = now.filter(c => c.reel === kind);
    expect(film.map(c => c.beat)).toEqual(['wind', 'cut']);
    if (kind !== 'hookBind') expect(film[1].t).toBe(now.findLast(c => c.type === 'outline').t);
    // 예전 자세가 영상 사이에 끼어들지 않는다
    expect(now.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > film[0].t && c.t < film[1].t).length).toBe(0);
    for (const c of film) expect(a.clip(reelPose(a, c)).row).toBe('flow');
  }
  for (const [a, who] of [[art, 'hero'], [liv, 'liv']]) {
    const clip = a.clip('hero-reel-heavy-counter');
    expect(clip.row).toBe('flow');
    const heavy = [{ type: 'shot', index: 0, zone: 4, kind: 'parry', precise: true, heavy: true, playerDamage: 0, enemyDamage: 24, playerHp: 80, enemyHp: 30, distance: 'close' }];
    expect(hits(run(a, who, heavy))).toEqual(hits(run(a, who, heavy, [])));
  }
  expect(compileTurn([{ type: 'followup', kind: 'ironPoint', name: '', enemyDamage: 9, playerHp: 80, enemyHp: 30 }], { reducedMotion: true, filmTechniques: ['ironPoint'] }).cues.some(c => c.reel)).toBe(false);
});

it('keeps the light cuts light: no painted crescent, and the thin game trail stays', async () => {
  const liv = (await loadFlow(castArt('liv'))).art;
  for (const a of [art, liv]) {
    expect(a.drawnCuts).not.toContain('quickCut');
    expect(a.posesByName['hero-reel-quickCut-cut'].arc).toBe(false);
    expect(a.quiet.has('hero-reel-quickCut-cut')).toBe(true); // 화면을 덮는 큰 빛줄기는 긋지 않는다
  }
});
