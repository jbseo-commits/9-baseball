import { afterEach, expect, it, vi } from 'vitest';
import { Texture } from 'pixi.js';
import { gradeFighterPixels } from '../../src/melee/stage/fighter-palette.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rgb = n => [n >> 16, (n >> 8) & 255, n & 255];

it.each([
  ['liv', 0xaf8572, 0x738350],
  ['karna', 0xb43f45, 0xe73c44],
  ['sera', 0x52466d, 0x4556ad],
  ['ines', 0x87325e, 0xdb267e],
])('%s changes the authored swatch without changing coverage or unknown paint', (id, before, after) => {
  const input = [...rgb(before), 0, ...rgb(before), 128, ...rgb(before), 255, 4, 5, 6, 255];
  const bytes = new Uint8ClampedArray(input);
  gradeFighterPixels(id, bytes);
  expect([...bytes]).toEqual([...rgb(before), 0, ...rgb(after), 128, ...rgb(after), 255, 4, 5, 6, 255]);
  for (const other of Object.keys(FIGHTER_ART).filter(name => name !== id)) {
    const unchanged = new Uint8ClampedArray(input);
    gradeFighterPixels(other, unchanged);
    expect([...unchanged]).toEqual(input);
  }
});

function setup(id) {
  const stage = new MeleeStage(null, { heroArt: FIGHTER_ART[id] });
  stage.fighterAtlases = [];
  const original = { width: 640, height: 800, source: { resource: {} }, destroy: vi.fn() };
  const privateCopy = { source: {}, destroy: vi.fn() };
  const ctx = {
    drawImage: vi.fn(), getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })), putImageData: vi.fn(),
  };
  const canvas = { getContext: () => ctx };
  vi.stubGlobal('document', { createElement: () => canvas });
  vi.spyOn(Texture, 'from').mockReturnValue(privateCopy);
  return { stage, original, privateCopy, ctx };
}

it.each(['turn', 'step'])('limits shared %s recolouring to the selected fighter row and disposes only the copy', sheet => {
  const { stage, original, privateCopy, ctx } = setup('karna');
  // Legacy shared sheets remain supported by the loader. The live stage
  // now loads a per-fighter atlas (exercised separately below).
  stage.heroArt = FIGHTER_ART.karna;
  expect(stage.fighterTexture(original, sheet)).toBe(privateCopy);
  expect(ctx.drawImage).toHaveBeenCalledWith(original.source.resource, 0, 0);
  expect(ctx.getImageData).toHaveBeenCalledWith(0, 160, 640, 160);
  expect(ctx.putImageData).toHaveBeenCalledWith(expect.anything(), 0, 160);
  expect(privateCopy.source.scaleMode).toBe('nearest');
  stage.destroy();
  expect(privateCopy.destroy).toHaveBeenCalledWith(true);
  expect(original.destroy).not.toHaveBeenCalled();
});

it('grades the whole private sheet without a shared turn or step texture', () => {
  const { stage, original, privateCopy, ctx } = setup('karna');
  expect(stage.heroArt.frames.some(f => ['step', 'turn'].includes(f.sheet))).toBe(false);
  expect(stage.fighterTexture(original)).toBe(privateCopy);
  expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, original.width, original.height);
  stage.destroy();
  expect(privateCopy.destroy).toHaveBeenCalledWith(true);
  expect(original.destroy).not.toHaveBeenCalled();
});

it('avoids readback for the swordswoman', () => {
  const { stage, original, ctx } = setup('hero');
  expect(stage.fighterTexture(original)).toBe(original);
  expect(ctx.drawImage).not.toHaveBeenCalled();
});

it('keeps the cached texture when the browser denies readback', () => {
  const { stage, original, ctx } = setup('liv');
  ctx.getImageData.mockImplementation(() => { throw new Error('Unavailable'); });
  expect(stage.fighterTexture(original, 'form')).toBe(original);
  expect(ctx.getImageData).toHaveBeenCalledWith(0, 0, original.width, original.height);
  expect(stage.fighterAtlases).toEqual([]);
});
