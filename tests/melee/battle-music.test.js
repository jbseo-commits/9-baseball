import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBattleMusic } from '../../src/melee/battle-music.js';

function audio() {
  const gain = { value: 0, cancelScheduledValues: vi.fn(), setTargetAtTime: vi.fn() };
  const mix = { gain, connect: vi.fn(), disconnect: vi.fn() };
  const source = { connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() };
  const loop = { duration: 36 };
  const ctx = {
    currentTime: 5, createGain: () => mix,
    createBufferSource: vi.fn(() => source), decodeAudioData: vi.fn(async () => loop),
  };
  return { gain, mix, source, loop, ctx };
}

describe('melee battle music', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('swells for committed links and preserves the full impact dip when the plan clears', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
    const { ctx, gain, source } = audio();
    const music = createBattleMusic(ctx, {}, 'arena.mp3');
    await music.start();
    music.setLinks(1);
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(.62 * 1.06, 5, .16);
    music.setLinks(3);
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(.62 * 1.12, 5, .16);
    music.duck('mastery');
    music.setLinks(0);
    expect(gain.cancelScheduledValues).toHaveBeenLastCalledWith(5.21);
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(.62, 5.21, .16);
    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('loads and loops one recording across repeated gestures and ducks without restarting it', async () => {
    const fetchMusic = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
    vi.stubGlobal('fetch', fetchMusic);
    const { ctx, gain, source, loop } = audio();
    const music = createBattleMusic(ctx, {}, 'arena.mp3');
    await Promise.all([music.start(), music.start()]);
    await music.start();
    expect(fetchMusic).toHaveBeenCalledTimes(1);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(1);
    expect(source).toMatchObject({ loop: true, buffer: loop });
    expect(source.start).toHaveBeenCalledTimes(1);

    music.duck('guard');
    expect(gain.setTargetAtTime).not.toHaveBeenCalled();
    music.duck('finisher');
    expect(gain.setTargetAtTime).toHaveBeenCalledWith(0.18, 5, expect.any(Number));
    expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(gain.value, 5.32, expect.any(Number));
    expect(source.start).toHaveBeenCalledTimes(1);
    music.close();
    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('keeps the deepest dip through overlapping accents and releases from scheduled contact', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
    const { ctx, gain } = audio();
    const music = createBattleMusic(ctx, {}, 'arena.mp3');
    await music.start();
    music.duck('mastery');
    ctx.currentTime = 5.08;
    music.duck('heavyCounter', 5.11);
    expect(gain.setTargetAtTime.mock.calls.at(-2)[0]).toBe(.22);
    expect(gain.setTargetAtTime.mock.calls.at(-1)[1]).toBeCloseTo(5.25);
    music.reset();
    music.duck('parryPrecise');
    expect(gain.setTargetAtTime.mock.calls.at(-2)[0]).toBe(.4);
    expect(gain.setTargetAtTime.mock.calls.at(-1)[1]).toBeCloseTo(5.17);
    music.close();
  });

  it('discards a decode finishing after the player has left the battle', async () => {
    const fetchMusic = vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
    vi.stubGlobal('fetch', fetchMusic);
    const { ctx, mix } = audio();
    let finish;
    ctx.decodeAudioData.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    const music = createBattleMusic(ctx, {}, 'arena.mp3');
    const started = music.start();
    await vi.waitFor(() => expect(ctx.decodeAudioData).toHaveBeenCalled());
    music.close();
    finish({ duration: 36 });
    await started;
    expect(fetchMusic.mock.calls[0][1].signal.aborted).toBe(true);
    expect(ctx.createBufferSource).not.toHaveBeenCalled();
    expect(mix.disconnect).toHaveBeenCalledTimes(1);
  });

  it('settles a failed request without scheduling any sound', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
    const { ctx } = audio();
    const music = createBattleMusic(ctx, {}, 'missing.mp3');
    await expect(music.start()).resolves.toBeUndefined();
    expect(ctx.decodeAudioData).not.toHaveBeenCalled();
    expect(ctx.createBufferSource).not.toHaveBeenCalled();
    music.close();
  });
});
