import { afterEach, expect, it, vi } from 'vitest';
import { createCombatEffects } from '../../src/melee/combat-effects.js';
import { createSound } from '../../src/melee/audio.js';
import sections from '../../assets/melee/sfx/combat.json';

// Each bank decodes to a buffer tagged with the file it came from.
const load = (url) => ({ ok: true, arrayBuffer: async () => ({ url: String(url) }) });
const bankOf = (source) => source.buffer.url.match(/(combat|fighter-\w+)/)[1];

function mixer() {
  const source = () => ({
    start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(), connect: (node) => node, playbackRate: { value: 1 },
  });
  const gains = [];
  const ctx = {
    currentTime: 0,
    createBufferSource: vi.fn(source),
    createGain: () => {
      const g = { gain: { value: 1, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
      gains.push(g);
      return g;
    },
    decodeAudioData: vi.fn(async (bytes) => ({ duration: 60, url: bytes.url })),
  };
  return { ctx, gains, effects: createCombatEffects(ctx, {}) };
}
const sources = (ctx) => ctx.createBufferSource.mock.results.map(({ value }) => value);

afterEach(() => vi.unstubAllGlobals());

it('uses the synchronous fallback while loading, then loads the core and fighter banks once each', async () => {
  const fetchBank = vi.fn(async (url) => load(url));
  vi.stubGlobal('fetch', fetchBank);
  const { effects, ctx } = mixer();
  const preparing = effects.prepare('karna');
  expect(effects.play('guard', 1)).toBe(false);
  await Promise.all([preparing, effects.prepare('karna'), effects.prepare()]);
  expect(fetchBank).toHaveBeenCalledTimes(2);
  expect(ctx.decodeAudioData).toHaveBeenCalledTimes(2);
  expect(ctx.createBufferSource).not.toHaveBeenCalled();

  expect(effects.play('hitBig', 2)).toBe(true);
  expect(effects.play('ui', 2.01)).toBe(true);
  const [hit, ui] = sources(ctx);
  expect(hit.start).toHaveBeenCalledWith(2, ...sections.core.hitBig[0]);
  expect(ui.start).toHaveBeenCalledWith(2.01, ...sections.core.ui[0]);
  expect(bankOf(hit)).toBe('combat');
  ui.onended();
  effects.stop();
  expect(ui.stop).not.toHaveBeenCalled();
  expect(hit.stop).toHaveBeenCalledTimes(1);
  expect(hit.disconnect).toHaveBeenCalledTimes(1);
});

it('rotates takes so a repeated cue never fires the same recording twice in a row', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare();
  const takes = sections.core.guard;
  expect(takes.length).toBeGreaterThan(1);
  for (let i = 0; i <= takes.length; i++) effects.play('guard', i);
  const starts = sources(ctx).map((s) => s.start.mock.calls[0].slice(1));
  expect(starts).toEqual([...takes, takes[0]]);
});

it("plays the fighter's own weapon at its recorded pitch and pitches only a core stand-in", async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare('karna');
  expect(Object.hasOwn(sections.karna, 'slash')).toBe(true);
  expect(Object.hasOwn(sections.karna, 'parryPrecise')).toBe(false);
  effects.play('slash', 1, { fighter: 'karna' });
  effects.play('parryPrecise', 2, { fighter: 'karna' });
  effects.play('slash', 3, { fighter: 'hero' }); // hero's bank was never asked for: the core take covers it
  const [own, standIn, hero] = sources(ctx);
  expect(bankOf(own)).toBe('fighter-karna');
  expect(own.start).toHaveBeenCalledWith(1, ...sections.karna.slash[0]);
  expect(own.playbackRate.value).toBe(1);
  expect(bankOf(standIn)).toBe('combat');
  expect(standIn.playbackRate.value).toBeCloseTo(.86);
  expect(bankOf(hero)).toBe('combat');
  expect(hero.start).toHaveBeenCalledWith(3, ...sections.core.slash[0]);
});

it('layers a mastery strike with its accent, body thud and family, and interrupts every layer on skip', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare('ines');
  effects.play('guard', 1, { fighter: 'ines' });
  expect(ctx.createBufferSource).toHaveBeenCalledTimes(1);
  effects.play('heavyCounter', 2, { fighter: 'ines', mastery: true, family: 'BELL' });
  const all = sources(ctx);
  expect(all).toHaveLength(5);
  const [, main, accent, thud, struck] = all;
  expect(main.start).toHaveBeenCalledWith(2, ...sections.ines.heavyCounter[0]);
  expect(accent.start).toHaveBeenCalledWith(2.064, ...sections.ines.counter[0]);
  expect(accent.playbackRate.value).toBeCloseTo(1.12);
  expect(thud.start).toHaveBeenCalledWith(2.008, ...sections.core.hit[0]);
  expect(struck.start).toHaveBeenCalledWith(2, ...sections.core['struck.BELL'][0]);
  effects.stop();
  for (const source of all) {
    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(source.disconnect).toHaveBeenCalledTimes(1);
  }
});

it('gives the light sword counter its own onset before the metallic ring', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare('hero');
  effects.play('counter', 1, { fighter: 'hero', mastery: true });
  effects.play('heavyCounter', 2, { fighter: 'hero', mastery: true });
  const all = sources(ctx);
  expect(all[0].start).toHaveBeenCalledWith(1, ...sections.hero.counter[0]);
  expect(all[1].start).toHaveBeenCalledWith(1.087, ...sections.core.guard[0]);
  expect(all[2].start).toHaveBeenCalledWith(1.052, ...sections.hero.parry[0]);
  expect(all[5].start).toHaveBeenCalledWith(2.028, ...sections.hero.parry[1]);
});

it("uses only the axe accent for Karna's body impact", async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare('karna');
  effects.play('heavyCounter', 2, { fighter: 'karna', mastery: true });
  const hits = sources(ctx).filter((s) => bankOf(s) === 'combat' && sections.core.hit.some(([at]) => at === s.start.mock.calls[0][1]));
  expect(hits.map((s) => s.start.mock.calls[0][0])).toEqual([2.013]);
  effects.stop();
});

it.each([['hero', .004, .143], ['liv', .021, .232], ['karna', .003, .286], ['ines', .006, .112]])(
  '%s ties the low attack to the same clock as its sample and cuts both on skip',
  async (fighter, delay, span) => {
    vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
    const { effects, ctx } = mixer();
    const param = () => ({ setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
    ctx.createOscillator = vi.fn(() => ({
      frequency: param(), connect: (node) => node, start: vi.fn(), stop: vi.fn(), disconnect: vi.fn(),
    }));
    ctx.createGain = () => ({ gain: param(), connect: vi.fn(), disconnect: vi.fn() });
    await effects.prepare(fighter);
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
    for (const source of sources(ctx)) expect(source.stop).toHaveBeenCalledTimes(1);
  },
);

it("plays Ines's shadow landing as her own blade slip and a light step without an enemy hit", async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  await effects.prepare('ines');
  effects.play('guard', 4, { fighter: 'ines', mastery: true, step: true, family: 'BELL' });
  const [slip, land, ...rest] = sources(ctx);
  expect(rest).toHaveLength(0);
  expect(slip.start).toHaveBeenCalledWith(4, ...sections.ines.slash[0]);
  expect(slip.playbackRate.value).toBe(1);
  expect(land.start).toHaveBeenCalledWith(4.052, ...sections.core.guard[0]);
  effects.stop();
});

it("adds the enemy family's material to its shots and to counters, never to guards", async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx, gains } = mixer();
  await effects.prepare('hero');
  effects.play('loose', 1, { family: 'GLASS' });
  effects.play('guard', 2, { family: 'GLASS' });
  effects.play('counter', 3, { fighter: 'hero', family: 'GLASS' });
  effects.play('counter', 4, { fighter: 'hero', family: 'UNKNOWN' });
  const all = sources(ctx);
  expect(all).toHaveLength(6);
  const [loose, shot, guard, counter, struck, plain] = all;
  expect(loose.start).toHaveBeenCalledWith(1, ...sections.core.loose[0]);
  expect(shot.start).toHaveBeenCalledWith(1.012, ...sections.core['shot.GLASS'][0]);
  expect(guard.start).toHaveBeenCalledWith(2, ...sections.core.guard[0]);
  expect(bankOf(counter)).toBe('fighter-hero');
  expect(struck.start).toHaveBeenCalledWith(3, ...sections.core['struck.GLASS'][0]);
  expect(plain.start.mock.calls[0][0]).toBe(4);
  expect(gains.map((g) => g.gain.value).filter(level => level !== 1)).toEqual([.62, .55]);
});

it.each(['hero', 'liv'])('leaves space for the next %s contact in a rapid exchange', async fighter => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, gains, ctx } = mixer();
  await effects.prepare(fighter);
  const opts = { fighter, family: 'BELL' };
  effects.play('looseHeavy', 1, opts);
  effects.play('ui', 1.09);
  effects.play('parryPrecise', 1.13, opts);
  const [launch, material, ring] = gains;
  expect(launch.gain.value).toBe(1);
  expect(launch.gain.setTargetAtTime).toHaveBeenNthCalledWith(1, .48, 1.035, .01);
  expect(material.gain.setTargetAtTime).toHaveBeenCalledTimes(1);
  for (const layer of [launch, material]) {
    const [target, start, decay] = layer.gain.setTargetAtTime.mock.calls.at(-1);
    expect(target).toBeGreaterThan(0);
    expect(target).toBeLessThan(layer.gain.value * .35);
    expect(start).toBeGreaterThanOrEqual(1.12);
    expect(start).toBeLessThanOrEqual(1.13);
    expect(decay).toBeGreaterThan(0);
    expect(decay).toBeLessThan(.015);
  }
  // A second release is not an impact and must not cut off the ring.
  effects.play('loose', 1.14, opts);
  expect(ring.gain.setTargetAtTime).not.toHaveBeenCalled();
  ctx.currentTime = 1.26;
  effects.play('heavyCounter', 1.26, { ...opts, mastery: true });
  expect(ring.gain.setTargetAtTime).toHaveBeenCalledWith(expect.any(Number), 1.26, expect.any(Number));
  expect(ring.gain.setTargetAtTime.mock.calls[0][0]).toBeLessThan(.55);
  expect(launch.gain.setTargetAtTime).toHaveBeenCalledTimes(2);
  for (const node of gains.slice(5)) expect(node.gain.setTargetAtTime).not.toHaveBeenCalled();
  effects.stop();
  expect(gains.every(g => g.disconnect.mock.calls.length === 1)).toBe(true);
});

it.each(['hero', 'liv'])('separates a precise %s catch, swish and counter in the middle of a volley', async fighter => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, gains } = mixer();
  await effects.prepare(fighter);
  const beat = { order: 2, last: false };
  effects.play('parry', .5, { fighter, beat });
  effects.play('parryPrecise', 1, { fighter, beat });
  effects.play('slash', 1.16, { fighter });
  effects.play('counterCrit', 1.22, { fighter });
  effects.play('slash', 1.23, { fighter });
  const [plain, precise, swish, counter, standalone] = gains.map(g => g.gain);
  expect(plain.value).toBe(.69);
  expect(precise.value).toBe(1);
  expect(precise.setTargetAtTime).toHaveBeenNthCalledWith(1, plain.value, 1.035, .01);
  expect(swish.value).toBeLessThan(plain.value);
  expect(counter.value).toBe(1);
  expect(standalone.value).toBe(1);
});

it('leaves mastery, late and post-skip slashes at their original level', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, gains } = mixer();
  const opts = { fighter: 'hero' };
  await effects.prepare('hero');
  effects.play('parry', 1, opts);
  effects.play('slash', 1.08, { ...opts, mastery: true });
  effects.play('slash', 1.3, opts);
  effects.play('parry', 2, opts);
  effects.stop();
  effects.play('slash', 2.08, opts);
  expect(gains.map(g => g.gain.value)).toEqual([1, 1, 1, 1, 1]);
});

it('preserves simultaneous impacts and forgets tails on natural end and skip', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, gains, ctx } = mixer();
  await effects.prepare('hero');
  effects.play('guard', 1);
  effects.play('counter', 1.01, { fighter: 'hero' });
  sources(ctx)[0].onended();
  effects.stop();
  effects.play('hit', 1.1);
  for (const node of gains) expect(node.gain.setTargetAtTime).not.toHaveBeenCalled();
});

it('can leave during decoding or use the fallback after an unsuccessful download', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  const { effects, ctx } = mixer();
  let done;
  ctx.decodeAudioData.mockImplementation(() => new Promise((resolve) => { done = resolve; }));
  const pending = effects.prepare();
  await vi.waitFor(() => expect(ctx.decodeAudioData).toHaveBeenCalled());
  effects.close();
  done({});
  await pending;
  expect(effects.play('finisher', 1)).toBe(false);
  expect(effects.prepare('hero')).toBeUndefined();
  expect(ctx.createBufferSource).not.toHaveBeenCalled();

  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
  const failed = mixer();
  await failed.effects.prepare('sera');
  expect(failed.effects.play('parry', 1, { fighter: 'sera' })).toBe(false);
  expect(failed.ctx.decodeAudioData).not.toHaveBeenCalled();
});

it('cancels synth landings on skip, preserves UI sounds and silences all voices on mute', () => {
  const nodes = [];
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
  const node = () => ({ connect: (dest) => dest, disconnect: vi.fn(), gain: param(), frequency: param(), Q: {} });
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

it('keeps every recorded layer within two semitones above the dark-voiced banks', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url) => load(url)));
  for (const fighter of ['hero', 'karna', 'sera', 'ines', 'liv']) {
    const { effects, ctx } = mixer();
    await effects.prepare(fighter);
    let at = 1;
    for (const id of ['slash', 'parry', 'guard', 'counter', 'counterCrit', 'heavyCounter', 'finisher']) {
      effects.play(id, at++, { fighter, mastery: true, family: 'TIDE' });
    }
    effects.play('slash', at++, { fighter, step: true });
    const rates = sources(ctx).map((s) => s.playbackRate.value);
    expect(rates.length, fighter).toBeGreaterThan(7);
    expect(Math.max(...rates), fighter).toBeLessThanOrEqual(2 ** (2 / 12));
  }
});
