// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { Texture, TextureSource } from 'pixi.js';
import { ParallaxStage } from '../../src/melee/stage/parallax.js';
import { BANDS, COMBAT_LANE, STAGE_IDS, bandTransform, bodyBox, clearLane, overlaps, stageRecipe, veilAlpha } from '../../src/melee/stage/parallax-model.js';
import { BACKDROP_FX, BACKDROP_LIGHTS } from '../../src/melee/stage/ambient-model.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { DOCTRINE_MOTION } from '../../src/melee/stage/technique-motion.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

import { REGIONS } from '../../src/melee/campaign/route.js';
import { soundScene } from '../../src/melee/sound-scene.js';
import manifest from '../../assets/melee/stages/stage-manifest.json';
import { backdrops, encounterBackdrop, loadEncounter } from '../../src/melee/art/encounter-assets.js';
import plan from '../../assets/melee/stages/layers/layer-plan.json';

describe('depth bands', () => {
  it('reads the five bands of the layer plan', () => {
    expect(BANDS).toEqual({ farBase: 0.25, midgroundProps: 0.72, atmosphericFx: 0.85, combatPlane: 1, foregroundFraming: 1.35 });
  });

  it('puts the combat plane exactly where the world transform is', () => {
    const cam = { z: 1.17, x: 210, y: 154 };
    const t = bandTransform(cam, 1, 3, -2);
    expect(t.scale).toBeCloseTo(1.17);
    expect(t.x).toBeCloseTo(240 - 210 * 1.17 + 3);
    expect(t.y).toBeCloseTo(135 - 154 * 1.17 - 2);
  });

  it('holds still at rest and moves less behind, more in front, as the camera pans and shakes', () => {
    expect(bandTransform({ z: 1, x: 240, y: 135 }, 0.72)).toEqual({ scale: 1, x: 0, y: 0 });
    const pan = (k) => bandTransform({ z: 1, x: 280, y: 135 }, k, 4, 0).x;
    expect(Math.abs(pan(0.72))).toBeLessThan(Math.abs(pan(1)));
    expect(Math.abs(pan(1.35))).toBeGreaterThan(Math.abs(pan(1)));
  });

  it('never shows past the painted edge for bands behind the combat plane', () => {
    for (const z of [1, 1.09, 1.3]) for (const k of [0.25, 0.72, 0.85]) {
      const hw = 480 / (2 * z);
      for (const x of [hw, 480 - hw]) {
        const t = bandTransform({ z, x, y: 135 }, k);
        expect(t.x).toBeLessThanOrEqual(0.0001);
        expect(t.x + 480 * t.scale).toBeGreaterThanOrEqual(479.999);
      }
    }
  });

  it('keeps the painted floor locked to the fighters when a band does not pan', () => {
    const cam = { z: 1.16, x: 250, y: 153 };
    const far = bandTransform(cam, 0.25, 0, 0, 480, 270, false);
    const world = bandTransform(cam, 1);
    expect(far).toEqual(world);
  });
});

describe('stage recipes', () => {
  it.each(['ash', 'gate', 'high'])('continues the %s masonry past the frame without stretching the painting', (key) => {
    const fg = stageRecipe(key).fg;
    const art = fg.map(({ w, h }) => new Texture({ source: new TextureSource({ width: w, height: h }) }));
    const stage = new ParallaxStage({ mid: [], props: [], fx: [], fg }, { fg: art });
    stage.update(0, 0, { x: 228, y: 164, z: 1.15 }, 0, -5);
    stage.fgSprites.forEach((piece, i) => {
      const { id, x, y, w, h } = fg[i];
      if (!['fg-arch-pillar', 'fg-gargoyle', 'fg-castle-battlement'].includes(id)) {
        expect(piece.texture).toBe(art[i]);
        return;
      }
      expect([piece.x, piece.y, piece.width]).toEqual([x, y, w]);
      const [original, ...feet] = piece.children;
      expect(original.texture).toBe(art[i]);
      expect(original.height).toBe(h);
      let bottom = h;
      for (const [index, part] of feet.entries()) {
        expect(part.texture.source).toBe(art[i].source);
        expect(part.texture.frame.bottom).toBe(h);
        expect(part.scale.y).toBe(index % 2 ? 1 : -1);
        expect(part.y + Math.min(0, part.scale.y * part.height)).toBe(bottom);
        bottom += part.height;
      }
      const bounds = piece.getBounds();
      expect(bounds.y + bounds.height).toBeGreaterThan(270 + 17);
      stage.occlude([{ x: bounds.x, y: bounds.y + h * stage.front.scale.y, width: 20, height: 16 }], 1);
      expect(piece.alpha).toBeLessThan(0.31);
    });
    stage.destroy();
    for (const texture of art) {
      expect(texture.destroyed).toBe(false);
      texture.destroy(true);
    }
  });

  it('stacks every route backdrop and ships every layer it names', () => {
    expect(Object.keys(STAGE_IDS).sort()).toEqual(Object.keys(backdrops).sort());
    for (const key of Object.keys(STAGE_IDS)) {
      const r = stageRecipe(key);
      expect(plan.stageRecipes[r.id]).toBeTruthy();
      for (const layer of [...r.mid, ...r.fg, ...r.fx, ...r.props]) expect(existsSync(layer.file), layer.file).toBe(true);
    }
  });

  it('gives the new stages their animated props and own lamps', () => {
    expect(stageRecipe('ash').props.map((p) => p.prop)).toContain('ashLantern');
    expect(stageRecipe('camp').props.map((p) => p.prop)).toEqual(['campfire']);
    expect(stageRecipe('high').props.map((p) => p.prop)).toEqual(['brazierFlame', 'brazierFlame']);
    for (const key of ['ash', 'camp']) { expect(BACKDROP_LIGHTS[key]).toBeTruthy(); expect(BACKDROP_FX[key]).toBeTruthy(); }
  });

  it('assigns ten distinct roads and keeps the former shared paintings at their own landmarks', () => {
    expect(Object.fromEntries(REGIONS.map(region => [region.id, region.backdrop]))).toEqual({
      BELL: 'gate', KITE: 'high', REEL: 'kiln', KILN: 'cinder', SCRIPT: 'causeway',
      GLASS: 'quarry', ROOT: 'grave', ASH: 'ashroad', TIDE: 'flats', NAIL: 'ironmile',
    });
    expect(new Set(REGIONS.map(region => backdrops[region.backdrop])).size).toBe(10);
  });

  it.each([
    ['KILN-E02', 'cinder', 'kiln'], ['ASH-N03', 'ashroad', 'grave'],
    ['SCRIPT-N01', 'causeway', 'high'], ['GLASS-E01', 'quarry', 'high'],
    ['TIDE-N01', 'flats', 'grave'], ['NAIL-N03', 'ironmile', 'high'],
  ])('loads the same painting for %s in the title, region and fight', async (enemy, key, bed) => {
    const region = REGIONS.find(r => r.rows.flat().includes(enemy));
    const encounter = await loadEncounter(enemy, region.backdrop);
    expect((await loadEncounter(enemy)).backdrop).toBe(encounter.backdrop);
    expect(encounter.backdropKey).toBe(key);
    const stage = manifest.stages.find(s => s.id === stageRecipe(key).id);
    expect(encounter.backdrop).toContain(stage.asset);
    expect(existsSync(stage.asset)).toBe(true);
    expect(BACKDROP_LIGHTS[key].length).toBeGreaterThan(0);
    expect(BACKDROP_FX[key]).toBeDefined();
    expect(soundScene({ arena: key, enemy })).toEqual(soundScene({ arena: bed, enemy }));
  });

  it('sends the Act 3 boss to the lantern courtyard', async () => {
    expect(encounterBackdrop('ASH-B01', 'ashroad')).toBe('ash');
    expect((await loadEncounter('ASH-E02')).backdropKey).toBe('ashroad');
    expect((await loadEncounter('ASH-B01', 'grave')).backdropKey).toBe('ash');
    expect((await loadEncounter('ASH-E02', 'camp')).backdropKey).toBe('camp');
  });
});

describe('one character style on the stage', () => {
  it('plays techniques from the same sheets as the body: no separate 8-frame strip pack', () => {
    for (const art of Object.values(FIGHTER_ART)) {
      expect(art.frames.some((f) => f.sheet === 'strip8'), art.id).toBe(false);
      expect(art.doctrineMotion, art.id).toBeUndefined();
    }
    const e = { type: 'followup', kind: 'ironPoint', name: '철야 찌르기', enemyDamage: 12, playerHp: 100, enemyHp: 88 };
    const poses = compileTurn([e], { doctrineArt: true }).cues.filter((c) => c.type === 'pose' && c.actor === 'hero').map((c) => c.pose);
    expect(poses.filter((p) => p.startsWith('hero-technique-ironPoint-')).length).toBe(DOCTRINE_MOTION.ironPoint.frames.length);
  });

  it('keeps every foreground piece out of the fighters\' lane', () => {
    for (const key of Object.keys(STAGE_IDS)) for (const l of stageRecipe(key).fg) {
      const hit = l.x < COMBAT_LANE.x1 && l.x + l.w > COMBAT_LANE.x0 && l.y < COMBAT_LANE.y1 && l.y + l.h > COMBAT_LANE.y0;
      expect(hit, `${key} ${l.id}`).toBe(false);
    }
    expect(clearLane({ x: 174, y: -10, w: 80, h: 96 })).toEqual({ x: 174, y: -26 });
    expect(clearLane({ x: -24, y: 0, w: 169, h: 210 })).toEqual({ x: -49, y: 0 });
  });

  it('veils a foreground piece only while a fighter\'s body is behind it', () => {
    const body = bodyBox({ x: 100, y: 0, width: 100, height: 100 });
    expect(overlaps({ x: 0, y: 0, width: 120, height: 100 }, body)).toBe(false); // the empty margin of the cell
    expect(overlaps({ x: 0, y: 0, width: 140, height: 100 }, body)).toBe(true);
    let a = 1;
    for (let i = 0; i < 30; i++) a = veilAlpha(a, true, 1 / 60);
    expect(a).toBeLessThan(0.45);
    for (let i = 0; i < 60; i++) a = veilAlpha(a, false, 1 / 60);
    expect(a).toBeGreaterThan(0.98);
  });

  it('pins floor-standing midground pieces to the painted floor and drops the misplaced ones', () => {
    const camp = stageRecipe('camp').mid;
    expect(camp.every((l) => l.grounded)).toBe(true);
    expect(stageRecipe('grave').mid.find((l) => l.id === 'mid-gibbet-cage').grounded).toBe(false);
    expect(stageRecipe('gate').fg.map((l) => l.id)).not.toContain('fg-portcullis-gate');
    expect(stageRecipe('gate').mid.map((l) => l.id)).not.toContain('mid-torch-pillar');
    expect(stageRecipe('high').mid.map((l) => l.id)).not.toContain('mid-brazier');
    for (const key of Object.keys(STAGE_IDS)) expect(stageRecipe(key).fx.map((f) => f.kind)).not.toContain('rain');
  });

  it('snaps band positions and fog tile scroll to integer pixels during fractional camera motion', () => {
    const fogTex = new Texture({ source: new TextureSource({ width: 32, height: 16 }) });
    const stage = new ParallaxStage(
      { mid: [], props: [], fx: [{ kind: 'fog' }], fg: [], groundY: 238 },
      { mid: [], props: [], fx: [fogTex], fg: [] },
    );
    stage.update(0.3, 1 / 60, { x: 243.37, y: 141.62, z: 1.13 }, 1.7, -2.3);
    for (const band of [stage.far, stage.mid, stage.atmos, stage.front]) {
      expect(Number.isInteger(band.x)).toBe(true);
      expect(Number.isInteger(band.y)).toBe(true);
    }
    for (let i = 0; i < 30; i++) {
      stage.update(0.3 + i / 60, 1 / 60, { x: 243.37, y: 141.62, z: 1.13 }, 0.4, -0.6);
      expect(Number.isInteger(stage.fx[0].s.tilePosition.x)).toBe(true);
    }
    expect(stage.fx[0].s.tilePosition.x).toBeLessThan(0);
    stage.destroy();
    fogTex.destroy(true);
  });
});

