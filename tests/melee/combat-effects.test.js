import { afterEach, expect, it, vi } from 'vitest';
import { createCombatEffects } from '../../src/melee/combat-effects.js';
import { createSound } from '../../src/melee/audio.js';
import sections from '../../assets/melee/sfx/combat.json';

const load = () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });

function mixer() {
  const source = () => ({
    start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(), connect: (node) => node, playbackRate: { value: 1 },
  });
  const output = {};
  const ctx = {
    createBufferSource: vi.fn(source),
    createGain: () => ({ gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() }),
    decodeAudioData: vi.fn(async () => ({ duration: 3.571 })),
  };
  return { ctx, effects: createCombatEffects(ctx, output) };
}

afterEach(() => vi.unstubAllGlobals());

it('uses synchronous fallback while loading, then permits overlapping cues at exact offsets', async () => {
  const fetchBank = vi.fn(async () => load());
  vi.stubGlobal('fetch', fetchBank);
  const { effects, ctx } = mixer();
  const preparing = effects.prepare();
  expect(effects.play('guard', 1)).toBe(false);
  await Promise.all([preparing, effects.prepare()]);
  expect(fetchBank).toHaveBeenCalledTimes(1);
  expect(ctx.decodeAudioData).toHaveBeenCalledTimes(1);
  expect(ctx.createBufferSource).not.toHaveBeenCalled();
  expect(effects.play('guard', 2)).toBe(true);
  expect(effects.play('hitBig', 2.02)).toBe(true);
  expect(effects.play('ui', 2.03)).toBe(false);
  const [guard, hit] = ctx.createBufferSource.mock.results.map(({ value }) => value);
  expect(guard.start).toHaveBeenCalledWith(2, ...sections.guard);
  expect(hit.start).toHaveBeenCalledWith(2.02, ...sections.hit);
  expect(hit.playbackRate.value).toBeLessThan(1);
  guard.onended();
  effects.stop();
  expect(guard.stop).not.toHaveBeenCalled();
  expect(hit.stop).toHaveBeenCalledTimes(1);
  expect(hit.disconnect).toHaveBeenCalledTimes(1);
});

it('keeps a normal guard short and interrupts every scheduled mastery layer on skip', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => load()));
  const { effects, ctx } = mixer();
  await effects.prepare();
  effects.play('guard', 1, { fighter: 'ines' });
  expect(ctx.createBufferSource).toHaveBeenCalledTimes(1);
  effects.play('heavyCounter', 2, { fighter: 'ines', mastery: true });
  const sources = ctx.createBufferSource.mock.results.map(({ value }) => value);
  expect(sources).toHaveLength(4);
  expect(sources[1].start).toHaveBeenCalledWith(2, ...sections.heavyCounter);
  expect(sources[2].start).toHaveBeenCalledWith(2.064, ...sections.counter);
  expect(sources[3].start).toHaveBeenCalledWith(2.008, ...sections.hit);
  effects.stop();
  for (const source of sources) {
    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(source.disconnect).toHaveBeenCalledTimes(1);
  }
});

it('gives the light sword counter its own onset before the metallic ring', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => load()));
  const { effects, ctx } = mixer();
  await effects.prepare();
  effects.play('counter', 1, { fighter: 'hero', mastery: true });
  effects.play('heavyCounter', 2, { fighter: 'hero', mastery: true });
  const sources = ctx.createBufferSource.mock.results.map(({ value }) => value);
  expect(sources[0].start).toHaveBeenCalledWith(1, ...sections.counter);
  expect(sources[2].start).toHaveBeenCalledWith(1.052, ...sections.parry);
  expect(sources[5].start).toHaveBeenCalledWith(2.028, ...sections.parry);
});

it('uses only the axe accent for Karna’s body impact', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => load()));
  const { effects, ctx } = mixer();
  await effects.prepare();
  effects.play('heavyCounter', 2, { fighter: 'karna', mastery: true });
  const samples = ctx.createBufferSource.mock.results.map(({ value }) => value.start.mock.calls[0]);
  expect(samples.filter(([, offset]) => offset === sections.hit[0])).toEqual([[2.013, ...sections.hit]]);
  effects.stop();
});

it('can leave during decoding or use fallback after an unsuccessful download', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => load()));
  const { effects, ctx } = mixer();
  let done;
  ctx.decodeAudioData.mockImplementation(() => new Promise((resolve) => { done = resolve; }));
  const pending = effects.prepare();
  await vi.waitFor(() => expect(ctx.decodeAudioData).toHaveBeenCalled());
  effects.close();
  done({});
  await pending;
  expect(effects.play('finisher', 1)).toBe(false);
  expect(ctx.createBufferSource).not.toHaveBeenCalled();

  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
  const failed = mixer();
  await failed.effects.prepare();
  expect(failed.effects.play('parry', 1)).toBe(false);
  expect(failed.ctx.decodeAudioData).not.toHaveBeenCalled();
});

it.each([['hero', .004, .143], ['liv', .021, .232], ['karna', .003, .286], ['ines', .006, .112]])(
  '%s ties the low attack to the same clock as its sample and cuts both on skip',
  async (fighter, delay, span) => {
    vi.stubGlobal('fetch', vi.fn(async () => load()));
    const { effects, ctx } = mixer();
    const param = () => ({ setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
    ctx.createOscillator = vi.fn(() => ({
      frequency: param(), connect: node => node, start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(),
    }));
    ctx.createGain = () => ({ gain: param(), connect: vi.fn(), disconnect: vi.fn() });
    await effects.prepare();
    expect(effects.play('guardHeavy', 1, { fighter, mastery: true })).toBe(true);
    expect(ctx.createOscillator).not.toHaveBeenCalled();
    expect(effects.play('heavyCounter', 2, { fighter, mastery: true })).toBe(true);
    const osc = ctx.createOscillator.mock.results[0].value;
    expect(osc.start).toHaveBeenCalledWith(2 + delay);
    expect(osc.stop).toHaveBeenCalledWith(2 + delay + span);
    effects.stop();
    effects.stop();
    expect(osc.stop).toHaveBeenLastCalledWith();
    expect(osc.disconnect).toHaveBeenCalledTimes(1);
    for (const { value } of ctx.createBufferSource.mock.results) expect(value.stop).toHaveBeenCalledTimes(1);
  },
);

it('plays the shadow landing as a slip and a light step without an enemy hit', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => load()));
  const { effects, ctx } = mixer();
  await effects.prepare();
  effects.play('guard', 4, { fighter: 'ines', mastery: true, step: true });
  const sounds = ctx.createBufferSource.mock.results.map(({ value }) => value.start.mock.calls[0]);
  expect(sounds).toEqual([[4, ...sections.slash], [4.052, ...sections.guard]]);
  effects.stop();
});

it('cancels synth landings on skip, preserves UI sounds and silences all voices on mute', () => {
  const nodes = [];
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
  const node = () => ({ connect: dest => dest, disconnect: vi.fn(), gain: param(), frequency: param(), Q: {} });
  const voice = () => {
    const source = { ...node(), start: vi.fn(), stop: vi.fn() };
    nodes.push(source);
    return source;
  };
  vi.stubGlobal('window', { AudioContext: class {
    currentTime = 5;
    sampleRate = 100;
    createGain = node;
    createDynamicsCompressor = () => ({ ...node(), threshold: {}, ratio: {} });
    createConvolver = node;
    createBiquadFilter = node;
    createBuffer = () => ({ getChannelData: () => new Float32Array(160) });
    createBufferSource = voice;
    createOscillator = voice;
  } });
  const sound = createSound({ bgm: false });
  sound.play('dash', { fighter: 'ines' });
  sound.play('ui');
  const [wind, landing, ui] = nodes;
  expect(landing.start.mock.calls[0][0]).toBeCloseTo(5.365);
  wind.onended();
  sound.stopCombat();
  sound.stopCombat();
  expect(wind.disconnect).not.toHaveBeenCalled();
  expect(landing.stop).toHaveBeenLastCalledWith();
  expect(landing.disconnect).toHaveBeenCalledTimes(1);
  expect(ui.disconnect).not.toHaveBeenCalled();
  sound.setMuted(true);
  expect(ui.disconnect).toHaveBeenCalledTimes(1);
  sound.close();
});
