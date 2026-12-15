import { afterEach, expect, it, vi } from 'vitest';
import { createCombatEffects } from '../../src/melee/combat-effects.js';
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
  expect(sources).toHaveLength(5);
  expect(sources[1].start).toHaveBeenCalledWith(2, ...sections.heavyCounter);
  expect(sources[2].start).toHaveBeenCalledWith(2.106, ...sections.heavyCounter);
  expect(sources[2].playbackRate.value).toBeCloseTo(sources[1].playbackRate.value * .72);
  expect(sources[3].start).toHaveBeenCalledWith(2.064, ...sections.counter);
  expect(sources[4].start).toHaveBeenCalledWith(2.008, ...sections.hit);
  effects.stop();
  for (const source of sources) {
    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(source.disconnect).toHaveBeenCalledTimes(1);
  }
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
