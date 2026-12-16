import { describe, expect, it } from 'vitest';
import { STAGE_IDS } from '../../src/melee/stage/parallax-model.js';
import { BACKDROP_FX } from '../../src/melee/stage/ambient-model.js';
import { STAGE_WEATHER, weatherFor } from '../../src/melee/stage/stage-weather-model.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';

const drySkies = ['kiln', 'grave', 'ash', 'camp', 'cinder', 'ashroad', 'causeway', 'quarry', 'flats', 'ironmile'];

describe('stage weather follows each painting', () => {
  it('names the weather of every backdrop and falls back to the gate storm', () => {
    expect(Object.keys(STAGE_WEATHER).sort()).toEqual(Object.keys(STAGE_IDS).sort());
    expect(weatherFor('nowhere')).toBe(STAGE_WEATHER.gate);
  });

  it('keeps the storm on the gate and the painted rain on the escarpment', () => {
    expect(STAGE_WEATHER.gate).toMatchObject({ rain: true, thunder: true });
    expect(STAGE_WEATHER.high).toMatchObject({ rain: true, thunder: false });
  });

  it('leaves the clear moonlit and eclipse skies without rain or lightning', () => {
    for (const key of drySkies) expect(STAGE_WEATHER[key]).toEqual({ rain: false, thunder: false });
  });

  it('only rains where the floor already ripples with rain', () => {
    for (const [key, weather] of Object.entries(STAGE_WEATHER)) {
      if (weather.rain) expect(BACKDROP_FX[key].ripples.count, key).toBeGreaterThan(0);
    }
    expect(BACKDROP_FX.camp.ripples.count).toBe(0);
  });
});

function fakeGraphics() {
  const calls = { stroke: 0, fill: 0, rect: 0, moveTo: 0 };
  const g = {
    calls,
    clear() { return g; },
    moveTo() { calls.moveTo += 1; return g; },
    lineTo() { return g; },
    rect() { calls.rect += 1; return g; },
    stroke() { calls.stroke += 1; return g; },
    fill() { calls.fill += 1; return g; },
  };
  return g;
}

function ambientStage(key) {
  const stage = Object.create(MeleeStage.prototype);
  const played = [];
  Object.assign(stage, {
    weather: weatherFor(key),
    rain: fakeGraphics(),
    bgFlash: { alpha: 0 },
    fogBack: { tilePosition: { x: 0 }, speed: 1 },
    fogFront: { tilePosition: { x: 0 }, speed: 1 },
    sound: { play: (id) => played.push(id) },
    realT: 0,
    reducedMotion: false,
  });
  stage.initRain();
  return { stage, played };
}

function run(stage, seconds) {
  let lit = 0;
  for (let t = 0; t < seconds; t += 0.05) {
    stage.realT = t;
    stage.updateAmbient(0.05, 0.05);
    lit = Math.max(lit, stage.bgFlash.alpha);
  }
  return lit;
}

describe('the arena draws only its own weather', () => {
  it('rains and thunders over the gate', () => {
    const { stage, played } = ambientStage('gate');
    expect(stage.drops.length).toBeGreaterThan(0);
    const flash = run(stage, 40);
    expect(stage.rain.calls.moveTo).toBeGreaterThan(0);
    expect(played).toContain('thunder');
    expect(flash).toBeGreaterThan(0);
  });

  it.each(drySkies)('keeps rain, lightning and thunder off the %s', (key) => {
    const { stage, played } = ambientStage(key);
    expect(stage.drops).toEqual([]);
    const flash = run(stage, 40);
    expect(stage.rain.calls.moveTo).toBe(0);
    expect(played).not.toContain('thunder');
    expect(flash).toBe(0);
  });

  it('leaves the sparks to the painted flames instead of fixed points above the lane', () => {
    // The ambient light throws embers from each painted flame; the old interim-gate points are gone.
    expect(MeleeStage.prototype.initEmbers).toBeUndefined();
    const { stage } = ambientStage('gate');
    expect(() => run(stage, 5)).not.toThrow();
    expect(stage.sparks).toBeUndefined();
  });
});
