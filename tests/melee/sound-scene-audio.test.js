import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let ctx, sources;
const param = () => ({ value: 0, cancelScheduledValues: vi.fn(), setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
const node = () => ({ connect: vi.fn((n) => n), disconnect: vi.fn(), gain: param(), threshold: param(), ratio: param() });

beforeEach(() => {
  vi.resetModules();
  sources = [];
  ctx = {
    currentTime: 4, sampleRate: 1000, state: 'running', destination: {},
    resume: vi.fn(() => Promise.resolve()), suspend: vi.fn(() => Promise.resolve()), close: vi.fn(),
    createGain: node, createDynamicsCompressor: node, createConvolver: node,
    createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => {
      const s = { ...node(), start: vi.fn(), stop: vi.fn(), playbackRate: { value: 1 } };
      sources.push(s);
      return s;
    },
    decodeAudioData: vi.fn(async (bytes) => ({ duration: 30, url: bytes.url })),
  };
  vi.stubGlobal('window', { AudioContext: vi.fn(function AudioContext() { return ctx; }) });
  vi.stubGlobal('fetch', vi.fn(async (url) => ({ ok: true, arrayBuffer: async () => ({ url: String(url) }) })));
});
afterEach(() => vi.unstubAllGlobals());

const fetched = () => fetch.mock.calls.map(([url]) => String(url).match(/(amb|bgm|sfx)\/([\w-]+)\.mp3/).slice(1).join('/'));
const playing = (name) => sources.filter((s) => s.buffer?.url.includes(name));

it("starts the scene's track, bed and fighter bank on the first gesture, and nothing before it", async () => {
  const { createSound } = await import('../../src/melee/audio.js');
  const sound = createSound();
  sound.setScene({ fighter: 'sera', arena: 'kiln', enemy: 'KILN-N01' });
  expect(fetch).not.toHaveBeenCalled();
  sound.unlock();
  await vi.waitFor(() => expect(playing('amb/kiln')).toHaveLength(1));
  expect(fetched().sort()).toEqual(['amb/kiln', 'bgm/deep', 'sfx/combat', 'sfx/fighter-sera']);
  expect(playing('bgm/deep')[0]).toMatchObject({ loop: true });
  expect(playing('amb/kiln')[0]).toMatchObject({ loop: true });
  sound.close();
});

it('crosses the score and the bed over when the scene changes, and keeps both when it does not', async () => {
  const { createSound } = await import('../../src/melee/audio.js');
  const sound = createSound();
  sound.unlock();
  await vi.waitFor(() => expect(playing('amb/gate')).toHaveLength(1));
  expect(fetched()).toContain('bgm/arena');
  const [arena] = playing('bgm/arena');
  const [gate] = playing('amb/gate');

  sound.setScene({ fighter: 'hero', arena: 'gate', enemy: 'BELL-N01' });
  expect(arena.stop).not.toHaveBeenCalled();
  expect(gate.stop).not.toHaveBeenCalled();

  sound.setScene({ fighter: 'liv', arena: 'ash', enemy: 'ASH-B01' });
  await vi.waitFor(() => expect(playing('bgm/boss')).toHaveLength(1));
  await vi.waitFor(() => expect(playing('amb/ash')).toHaveLength(1));
  expect(arena.stop).toHaveBeenCalledWith(expect.closeTo(4.9, 5));
  expect(gate.stop).toHaveBeenCalledWith(expect.closeTo(4.9, 5));
  expect(fetched()).toContain('sfx/fighter-liv');
  sound.close();
});

it('keeps a muted battle silent until sound is turned back on, and stops everything on close', async () => {
  const { createSound } = await import('../../src/melee/audio.js');
  const sound = createSound({ bgm: false });
  sound.setMuted(true);
  sound.unlock();
  await Promise.resolve();
  expect(fetch).not.toHaveBeenCalled();
  sound.setMuted(false);
  await vi.waitFor(() => expect(playing('amb/gate')).toHaveLength(1));
  expect(fetched().some((f) => f.startsWith('bgm/'))).toBe(false);
  const [bed] = playing('amb/gate');
  sound.close();
  expect(bed.stop).toHaveBeenCalled();
  expect(ctx.close).toHaveBeenCalled();
});

it.each([['hero', 'scorn'], ['liv', 'fear'], ['liv', 'pride']])('plays %s defiance for %s with mute support and cancels its tail', async (fighter, reason) => {
  const { createSound } = await import('../../src/melee/audio.js');
  const tones = [];
  ctx.createBiquadFilter = () => ({ ...node(), Q: param(), frequency: param() });
  ctx.createOscillator = () => {
    const voice = { ...node(), start: vi.fn(), stop: vi.fn(), frequency: param() };
    tones.push(voice);
    return voice;
  };
  const sound = createSound();
  sound.setMuted(true);
  sound.play('defiance', { fighter, reason });
  expect(tones).toHaveLength(0);
  sound.setMuted(false);
  sound.play('defiance', { fighter, reason });
  expect(tones.some(v => v.type === 'sawtooth')).toBe(fighter === 'hero');
  expect(tones.some(v => v.start.mock.calls[0][0] > ctx.currentTime + .2)).toBe(reason === 'fear');
  expect(sources).toHaveLength(2);
  sound.stopCombat();
  for (const v of [...tones, ...sources]) expect(v.disconnect).toHaveBeenCalledOnce();
  sound.close();
});

it.each([
  ['wound', 2, 1, false], ['fracture', 1, 2, false], ['wound', 4, 2, true],
  ['fracture', 2, 3, true], ['collapse', 2, 1, true],
])('keeps %s on the cancellable combat bus and respects mute (%i noise layers)', async (id, noise, pitched, deep) => {
  const { createSound } = await import('../../src/melee/audio.js');
  const tones = [];
  ctx.createBiquadFilter = () => ({ ...node(), Q: param(), frequency: param() });
  ctx.createOscillator = () => {
    const tone = { ...node(), start: vi.fn(), stop: vi.fn(), frequency: param() };
    tones.push(tone);
    return tone;
  };
  const sound = createSound({ bgm: false });
  const options = { fighter: 'liv', force: .7, deep };
  sound.setMuted(true);
  sound.play(id, options);
  expect(tones).toHaveLength(0);
  sound.setMuted(false);
  sound.play(id, options);
  expect(sources).toHaveLength(noise);
  expect(tones).toHaveLength(pitched);
  sound.stopCombat();
  for (const source of [...sources, ...tones]) expect(source.disconnect).toHaveBeenCalledOnce();
  sound.close();
});

it.each([['firstPulse', 2], ['firstEcho', 1], ['firstInhale', 1], ['firstExhale', 1]])(
  'synthesizes %s only while unmuted and running', async (cue, count) => {
    const { createSound } = await import('../../src/melee/audio.js');
    const sound = createSound({ bgm: false });
    ctx.createBiquadFilter = () => ({ ...node(), Q: param(), frequency: param() });
    ctx.createOscillator = () => Object.assign(ctx.createBufferSource(), { frequency: param() });
    ctx.state = 'suspended';
    sound.play(cue);
    ctx.state = 'running';
    sound.setMuted(true);
    sound.play(cue);
    expect(sources).toHaveLength(0);
    sound.setMuted(false);
    sound.play(cue);
    expect(sources).toHaveLength(count);
    for (const source of sources) expect(source.start).toHaveBeenCalledWith(ctx.currentTime + .005);
    sound.close();
  });
