import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { MeleeStage, nextHeroBeat, queueStrikes, visiblePoseStep } from '../../src/melee/stage/stage.js';
import { bladeRibbon } from '../../src/melee/stage/technique-fx.js';

it('schedules each contact once, preserves rhythm, and falls back if the sample is unavailable', () => {
  const ids = ['guard', 'guardHeavy', 'hit', 'parry', 'parryPrecise', 'hitBig', 'counter', 'counterCrit', 'heavyCounter', 'finisher', 'draw'];
  const cues = ids.map(id => ({ type: 'sfx', id, t: .06, beat: { order: 2 } }));
  const scheduled = [], fallback = [];
  const stage = { script: { cues, slows: [] }, speed: 1, cueIndex: 0, heroArt: { id: 'liv' }, queuedAudio: new WeakSet(),
    sound: {
      scheduleStrike(id, delay, opts) {
        if (id === 'hit') return false;
        scheduled.push([id, delay, opts]);
        return true;
      },
      play(id) { fallback.push(id); },
    } };
  for (const at of [.03, .04]) queueStrikes(stage, at, 1, 1 / 60);
  expect(scheduled.map(x => x[0])).toEqual(ids.filter(id => id !== 'draw' && id !== 'hit'));
  expect(scheduled[0]).toMatchObject(['guard', .03, { fighter: 'liv', beat: { order: 2 }, mastery: undefined }]);
  for (const cue of cues) MeleeStage.prototype.runShow.call(stage, cue);
  expect(fallback).toEqual(['hit', 'draw']);
});

it('does not schedule across an upcoming pose or either boundary of slow motion', () => {
  const impact = { type: 'sfx', id: 'finisher', t: .06 };
  const calls = [];
  const stage = { script: { cues: [impact], slows: [{ t: .02, d: .03, k: .5 }] },
    speed: 1, cueIndex: 0, heroArt: { id: 'hero' }, queuedAudio: new WeakSet(),
    sound: { scheduleStrike(id) { calls.push(id); return true; } } };
  queueStrikes(stage, .01, 1, .016);
  queueStrikes(stage, .04, .5, .016);
  stage.script.cues.unshift({ type: 'pose', actor: 'hero', t: .055 });
  queueStrikes(stage, .05, 1, .016);
  expect(calls).toEqual([]);
  queueStrikes(stage, .055, 1, .016);
  expect(calls).toEqual(['finisher']);
});

const ids = ['karna', 'sera', 'ines'];

it.each([.037, .046, .08])('holds impact audio until contact at %s s per frame without delaying the swing', period => {
  const cues = [{ type: 'sfx', id: 'slash', mastery: true, t: .044 },
    { type: 'sfx', id: 'heavyCounter', t: .09 }];
  const calls = [];
  const stage = { script: { cues, slows: [] }, cueIndex: 0, heroArt: { id: 'hero' },
    paintPeriod: period, queuedAudio: new WeakSet(),
    sound: { scheduleStrike(id) { calls.push(id); return true; } } };
  queueStrikes(stage, .035, 1, .046);
  queueStrikes(stage, .081, 1, .046);
  expect(calls).toEqual(['slash']);
  queueStrikes(stage, .127, 1, .046);
  queueStrikes(stage, .173, 1, .046);
  expect(calls).toEqual(['slash', 'heavyCounter']);
});

it('keeps the scheduled strike behind the last mandatory drawing on a slow frame', () => {
  const cues = [
    { type: 'pose', actor: 'hero', t: 6.425 },
    { type: 'pose', actor: 'archer', t: 6.429 },
    { type: 'pose', actor: 'hero', t: 6.485 },
    { type: 'sfx', mastery: true, t: 6.529 },
    { type: 'pose', actor: 'hero', t: 6.529 },
  ];
  expect(nextHeroBeat(cues, 0, 6.425, 6.545)).toBe(6.485);
  expect(nextHeroBeat(cues, 0, 6.485, 6.605)).toBe(6.529);
  expect(nextHeroBeat(cues, 2, 6.529, 6.649)).toBe(6.649);
});

it.each(Object.keys(FIGHTER_ART))('%s never skips a short catch recovery on a 30 Hz tick', id => {
  for (const move of FIGHTER_ART[id].liveDefense) {
    for (const pose of [move.prepare, move.contact, move.recover]) {
      const cues = [
        { type: 'pose', actor: 'hero', pose, t: 2.035 },
        { type: 'fx', t: 2.035 },
        { type: 'pose', actor: 'archer', pose: 'release', t: 2.039 },
        { type: 'pose', actor: 'hero', pose: 'hero-ready', t: 2.060 },
      ];
      const now = 2.031;
      const next = now + visiblePoseStep(cues, 0, now, 1 / 30);
      expect(next).toBeGreaterThanOrEqual(2.035);
      expect(next).toBeLessThan(2.060);
      expect(visiblePoseStep(cues, 3, next, 1 / 30)).toBe(1 / 30);
    }
  }
});

it.each(ids)('%s addresses 24 individual drawings, including three different hit heights', id => {
  const art = FIGHTER_ART[id];
  const png = readFileSync('assets/melee/turns/responses/' + id + '.png');
  // Our packer writes a single unfiltered RGBA block with a byte at the start of each scanline.
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]]).toEqual([480, 1280, 8, 6]);
  const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  const stride = 480 * 4 + 1;
  const names = [...art.liveDefense.map(m => m.prepare), ...art.liveDefense.map(m => m.recover),
    ...['high', 'mid', 'low'].map(level => 'hero-hit-' + level), 'hero-heavy-counter'];
  const frames = names.flatMap(name => {
    const clip = art.clip(name);
    expect(clip.row).toBe('response');
    return clip.frames;
  });
  expect(frames.map(f => f.i)).toEqual(Array.from({ length: 24 }, (_, i) => i));
  const masks = new Set();
  const palette = new Set();
  for (const { x, y, i } of frames) {
    const { at, sole, edges, sockets } = art.responseCells[i];
    expect(at).toEqual([x, y]);
    expect(art.frames.find(f => f.key === 'response:' + i)).toMatchObject({ sheet: 'response', x, y });
    expect(art.socketsAt('response', i).map(s => [s.x, s.y])).toEqual(sockets);
    expect(new Set(sockets.map(p => p.join(','))).size).toBe(9);
    expect(edges.length).toBe(id === 'karna' ? 1 : 2);
    const pixel = (u, v) => raw.readUInt32BE((y + v) * stride + 1 + 4 * (x + u));
    for (const [u, v] of [sole, ...sockets, ...edges]) {
      expect(pixel(u, v) & 255, id + '/' + i + ' ' + u + ',' + v).toBe(255);
    }
    expect(sole[1]).toBeGreaterThanOrEqual(139);
    const mask = Buffer.alloc(160 * 160);
    for (let v = 0; v < 160; v++) {
      for (let u = 0; u < 160; u++) {
        const c = pixel(u, v);
        if (c & 255) { palette.add(c); mask[v * 160 + u] = 1; }
      }
    }
    masks.add(createHash('sha256').update(mask).digest('hex'));
  }
  expect(masks.size).toBe(24);
  expect(palette.size).toBeLessThanOrEqual(48);
});

it.each(ids)('%s heavy stroke goes behind the head and meets the painted edge only once', id => {
  const art = FIGHTER_ART[id];
  const hero = { pose: 'hero-heavy-counter', cur: { row: 'response', i: 21 }, k: 1, painted: (x, y) => ({ x, y }) };
  const front = [], rear = [];
  const recorder = target => ({ spawn: (effect, o) => { expect(effect).toBe(bladeRibbon); target.push(o); } });
  const stage = { heroArt: art, hero, fx: recorder(front), fxBack: recorder(rear) };
  const track = () => MeleeStage.prototype.trackResponse.call(stage);
  track();
  hero.cur.i++;
  track();
  track();
  expect(front).toHaveLength(1);
  expect(rear).toHaveLength(id === 'ines' ? 2 : 1);
  const [x, y] = art.responseCells[22].edges[0];
  expect(front[0]).toMatchObject({ x, y, front: true });
  expect(front[0].splitX).toBeGreaterThan(art.responseCells[22].sockets[1][0]);
  const points = o => {
    const samples = [];
    bladeRibbon.draw({ blend: u => samples.push(Math.round(u + o.x)), line() {}, glow() {} }, .025, o);
    return samples;
  };
  const together = [...points(front[0]), ...points(rear[0])].sort((a, b) => a - b);
  expect(together).toEqual(points({ ...front[0], splitX: undefined }).sort((a, b) => a - b));
  expect(Math.min(...points(front[0]))).toBeGreaterThan(art.responseCells[22].sockets[1][0]);
  stage.reducedMotion = true;
  track();
  expect(stage.responseTrace).toBeNull();
});
