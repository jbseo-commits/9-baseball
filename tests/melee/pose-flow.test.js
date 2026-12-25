import { beforeAll, expect, it } from 'vitest';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';
import { castArt } from '../../src/melee/art/cast.js';
import { reelPose } from '../../src/melee/art/reel.js';
import { flowFrames, flowUrl, loadFlow } from '../../src/melee/art/flow.js';
import { PoseFlow, STEP, glide, heroPoses } from '../../src/melee/stage/pose-flow.js';
import heroData from '../../assets/melee/reel/hero-flow.json';
import livData from '../../assets/melee/reel/liv-flow.json';

const data = { hero: heroData, liv: livData }, kits = {};
const deck = {
  hero: ['precise', 'wide', 'cut', 'cleave', 'quickCut', 'heroLunge', 'heavy', 'assist', 'woundCut', 'heroRelease'],
  liv: ['precise', 'wide', 'cut', 'cleave', 'quickCut', 'livSweep', 'heavy', 'assist', 'woundCut', 'livReap'],
};
beforeAll(async () => {
  for (const id of ['hero', 'liv']) {
    const art = castArt(id), kit = await loadFlow(art);
    kits[id] = { kit, art: { ...art, flowKeys: kit.flowKeys, flowPivots: kit.flowPivots } };
  }
});

function* turns(id, seeds = 14) {
  const { art } = kits[id];
  for (let seed = 1; seed <= seeds; seed++) {
    let s = createBattle(seed, { fighter: id, startDistance: ['close', 'mid', 'far'][seed % 3], expeditionDeck: seed % 2 ? deck[id] : undefined });
    for (let n = 0; n < 4 && s.phase === 'plan'; n++) {
      const { state, events } = commitTurn(s, STRATEGIES[['greedy', 'turtle', 'rush', 'precise'][seed % 4]](s));
      const script = compileTurn(events, { liveDefense: s.distance === 'close' ? art.liveDefense : art.wideDefense, whirl: art.whirl, cutChain: art.cutChain,
        exchangeMoves: art.exchangeMoves, doctrineArt: true, masteryMotion: art.masteryMotion, cutFighter: art.cutFighter, overlap: true, drawnParry: id === 'hero' });
      yield { script, end: script.duration - frozenBefore(script, script.duration), poses: heroPoses(script, c => reelPose(art, c) ?? c.pose) };
      s = state;
    }
  }
}
const isCatch = pose => /^hero-(ward-\d|reel-wide-\d-contact)$/.test(pose);

it.each(['hero', 'liv'])('keeps every catch and cut of %s on its own drawing at its own moment', id => {
  const { kit, art } = kits[id];
  let caught = 0, cuts = 0;
  for (const { poses, end } of turns(id)) {
    const flow = new PoseFlow(art, kit.graph, poses, end);
    poses.forEach((p, n) => {
      flow.arrive(p.cue); // 멈춘 화면: 다음 자세의 시각이 같아도 닿은 그림이 남는다
      if (!isCatch(p.pose) && !/-cut$/.test(p.pose)) return;
      if (poses[n + 1] && poses[n + 1].at < p.at) return;
      const clip = art.clip(p.pose);
      expect(flow.at(p.at).key).toBe(`${clip.row}:${clip.frames[0].i}`);
      isCatch(p.pose) ? caught++ : cuts++;
    });
  }
  expect(caught).toBeGreaterThan(20);
  expect(cuts).toBeGreaterThan(5);
});

it.each(['hero', 'liv'])('joins the poses of %s far more smoothly than showing them as they are', id => {
  const { kit, art } = kits[id], g = kit.graph;
  let still = 0, frames = 0, jumps = 0, wild = 0, slides = 0;
  for (const { poses, end } of turns(id)) {
    const flow = new PoseFlow(art, g, poses, end);
    let last = null;
    for (let t = 0; t < end; t += STEP) {
      const part = flow.at(t);
      if (!part) continue;
      expect(part.v).toBeGreaterThanOrEqual(0);
if (last?.between && part.between && flow.gap === last.gap && flow.gap.path.length > 3) {
        const far = Math.abs(flow.place(flow.gap.b) - flow.place(flow.gap.a));
        const inFilm = part.v >= last.v && part.v - last.v <= 3 && g.reel(part.v) === g.reel(last.v);
        // 영상 한 구간을 타는 동안 칸이 놓인 자리: 딛은 발이 미끄러지는 양이다
        if (inFilm) slides = Math.max(slides, Math.abs(last.place - g.body(last.v) - part.place + g.body(part.v)) - far * .3);
      }
      if (part.between && g.marks(part.v) & 1 && ![flow.gap.a.v, flow.gap.b.v].some(v => g.film[v] === g.film[part.v])) wild++;
      if (last) { frames++; if (last.v === part.v) still++; if (last.between && part.between && g.distance(last.v, part.v) > 9) jumps++; }
      last = { ...part, gap: flow.gap };
    }
  }
  expect(wild).toBe(0); // 막기 불꽃이 그려진 그림은 사이에 끼우지 않는다
  expect(jumps / frames).toBeLessThan(.005);
  expect(still / frames).toBeLessThan(.45);
  expect(slides).toBeLessThan(8); // 발이 자리에서 확 미끄러지지 않는다
});

it.each(['hero', 'liv'])('never shows %s bracing for a hit before it lands', id => {
  const { kit, art } = kits[id], g = kit.graph;
  let hits = 0;
  for (const { poses, end } of turns(id)) {
    const flow = new PoseFlow(art, g, poses, end);
    poses.forEach((p, n) => {
      if (!/hit/.test(p.pose) || !n || p.at - poses[n - 1].at < .4) return;
      const before = flow.at(p.at - .004);
      if (!before?.between) return;
      hits++;
      expect(g.distance(before.v, g.rest)).toBeLessThanOrEqual(g.distance(kit.flowKeys.get(`${art.clip(p.pose).row}:${art.clip(p.pose).frames[0].i}`), g.rest) + .01);
    });
  }
  expect(hits).toBeGreaterThan(3);
});

it('plants the last in-between where the next pose stands, and follows the film within a run', () => {
  const { graph } = kits.hero.kit, a = graph.rest, b = kits.hero.kit.flowKeys.get('guard:12');
  const path = graph.path(a, b, 8), places = graph.places(a, b, path, 0, 6);
  expect(path).toHaveLength(8);
  expect(Math.abs(places.at(-1) - 6)).toBeLessThan(12);
  expect(graph.path(a, b, 0)).toEqual([]);
});

it('glides between stances while cards are being chosen, and leaves tiny changes alone', () => {
  const { kit } = kits.liv, at = key => ({ v: kit.flowKeys.get(key), place: 0 });
  const move = glide(kit, at('guard:0'), at('guard:20'), 1);
  expect(move.t1 - move.t0).toBeLessThan(.25);
  expect(move.path.length).toBeGreaterThan(1);
  expect(glide(kit, at('guard:0'), at('guard:1'), 1)).toBeNull();
});

it.each(['hero', 'liv'])('changes the rest of the path when %s receives the arrow with another guard', id => {
  const { kit, art } = kits[id];
  for (const { poses, end } of turns(id)) {
    const n = poses.findIndex((p, i) => i > 1 && isCatch(p.pose) && p.at - poses[i - 1].at > 0 && p.at > .5);
    if (n < 0) continue;
    const flow = new PoseFlow(art, kit.graph, poses, end), t = poses[n].at - .1, swap = poses[n].pose === 'hero-ward-8' ? 'hero-ward-0' : 'hero-ward-8';
    flow.at(t);
    flow.revise(poses.map((p, i) => i === n ? { ...p, pose: swap } : p), t);
    flow.arrive(poses[n].cue);
    const clip = art.clip(swap);
    expect(flow.at(poses[n].at).key).toBe(`${clip.row}:${clip.frames[0].i}`);
    return;
  }
  throw new Error('no catch to test');
});

it('ships a small sheet of trimmed drawings, and only for the redrawn fighters', async () => {
  for (const id of ['hero', 'liv']) {
    const frames = flowFrames(data[id]);
    expect(frames).toHaveLength(data[id].trunk.length);
    expect(data[id].distances).toHaveLength(frames.length * (frames.length - 1) / 2);
    for (const f of frames.filter(f => f.trim)) {
      const [x, y, w, h] = f.trim;
      expect(x + w).toBeLessThanOrEqual(180);
      expect(y + h).toBeLessThanOrEqual(180);
      expect(f.x + w).toBeLessThanOrEqual(2048);
      expect(f.y + h).toBeLessThanOrEqual(4096); // 2048보다 큰 그림을 못 읽는 기기는 stage.loadFlow가 예전 동작으로 돌린다
    }
  }
  expect(flowUrl(castArt('sera'))).toBeNull();
  expect(await loadFlow(castArt('sera'))).toBeNull();
});

it('never lets the pose clock put its own drawing over the in-between', async () => {
  const { Actor } = await import('../../src/melee/stage/stage.js');
  const { kit, art } = kits.liv, shown = [];
  const actor = Object.create(Actor.prototype);
  Object.assign(actor, { flowKit: kit, flowing: null, glide: null, sprite: { anchor: {} }, white: { anchor: {} } });
  Object.defineProperty(actor, 'cur', { value: { row: 'travel', i: 0 }, writable: true });
  actor.show = key => { actor.drawnKey = key; shown.push(key); };
  actor.flow = { at: () => ({ v: 5, place: 3 }) };
  actor.showFlow(0);
  actor.show('travel:1'); // 돌진의 예전 그림
  actor.showFlow(.01);
  expect(actor.drawnKey).toBe('flow:' + kit.graph.film[5]);
  const calls = shown.length;
  actor.showFlow(.02);
  expect(shown).toHaveLength(calls); // 바뀐 것이 없으면 다시 그리지 않는다
  actor.flow = { at: () => null };
  actor.showFlow(.03);
  expect(actor.drawnKey).toBe('travel:0');
  expect(art.clip('hero-dash')).toBeTruthy();
});

it('plays the source at its own pace: every small movement of the idle, never frozen on one drawing', () => {
  const { graph, flowKeys } = kits.liv.kit;
  expect(graph.idle).toHaveLength(24);
  expect(new Set(graph.idle.map(v => graph.film[v])).size).toBeGreaterThanOrEqual(12); // 전에는 1초에 여섯 장이었다
  const path = graph.path(graph.rest, flowKeys.get('guard:20'), 30);
  let run = 1, longest = 1;
  path.forEach((v, k) => { run = k && graph.film[v] === graph.film[path[k - 1]] ? run + 1 : 1; longest = Math.max(longest, run); });
  expect(longest).toBeLessThanOrEqual(8);
  for (const id of ['hero', 'liv']) {
    const g = kits[id].kit.graph;
    for (const m of kits[id].art.liveDefense) {
      const v = kits[id].kit.flowKeys.get(m.guard ? kits[id].art.clip(m.contact).row + ':' + kits[id].art.clip(m.contact).frames[0].i : '');
      for (const now of g.linger(v)) expect(g.distance(v, now)).toBeLessThanOrEqual(2.6); // 버티는 자세는 자세를 바꾸지 않는다
    }
  }
});

it.each(['hero', 'liv'])('never trembles: %s does not flip back and forth between two drawings', id => {
  const { kit, art } = kits[id], g = kit.graph;
  let flips = 0, seconds = 0;
  for (const { poses, end } of turns(id)) {
    const flow = new PoseFlow(art, g, poses, end), seen = [];
    for (let t = 0; t < end; t += STEP) { const part = flow.at(t); if (part && g.film[part.v] !== seen.at(-1)) seen.push(g.film[part.v]); }
    for (let i = 2; i < seen.length; i++) if (seen[i] === seen[i - 2]) flips++;
    seconds += end;
  }
  expect(flips / seconds).toBeLessThan(.4); // 고치기 전에는 1초에 다섯 번이 넘었다
  for (const v of g.all) {
    const loop = g.linger(v);
    if (loop.length) expect(new Set(loop.map(i => g.film[i])).size).toBeGreaterThanOrEqual(6); // 짧은 왕복은 떨림이다
  }
});

it('lets the film breathe alone: no stretching or leaning of the pixels on top', async () => {
  const { Actor } = await import('../../src/melee/stage/stage.js');
  const life = kit => {
    const actor = Object.create(Actor.prototype, { pose: { value: 'hero-ready' } });
    Object.assign(actor, { alive: true, flowKit: kit, calm: 0, lastT: null, lifeTime: 0, phase: 1 });
    let most = 0;
    for (let t = 0; t < 4; t += .05) { const { breath, lean } = actor.life(t); most = Math.max(most, Math.abs(breath), Math.abs(lean)); }
    return most;
  };
  expect(life(null)).toBeGreaterThan(0); // 영상이 없는 인물은 예전처럼 숨을 쉰다
  expect(life(kits.liv.kit)).toBe(0);
});
