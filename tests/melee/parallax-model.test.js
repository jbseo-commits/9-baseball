// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { BANDS, COMBAT_LANE, STAGE_IDS, bandTransform, bodyBox, clearLane, overlaps, stageRecipe, veilAlpha } from '../../src/melee/stage/parallax-model.js';
import { BACKDROP_FX, BACKDROP_LIGHTS } from '../../src/melee/stage/ambient-model.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { STRIPS_8F } from '../../src/melee/art/doctrines.js';
import { DOCTRINE_MOTION, doctrinePose, stripPose } from '../../src/melee/stage/technique-motion.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const DOCTRINE_ART_ACTIVE = { ironPoint: 3, shieldHold: 2 };
import { backdrops, loadEncounter } from '../../src/melee/art/encounter-assets.js';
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

  it('sends the Act 3 boss to the lantern courtyard', async () => {
    expect((await loadEncounter('ASH-B01', 'grave')).backdropKey).toBe('ash');
    expect((await loadEncounter('ASH-E02', 'camp')).backdropKey).toBe('camp');
  });
});

describe('8-frame technique strips', () => {
  it('plays eight cells for iron point and the shield just guard on the stage, on the base beats', () => {
    for (const [fighter, { kind, url }] of Object.entries(STRIPS_8F)) {
      const art = FIGHTER_ART[fighter];
      expect(url).toBeTruthy();
      expect(art.strip8Url).toBe(url);
      const motion = art.doctrineMotion[kind];
      expect(motion.frames).toHaveLength(8);
      expect(motion.strike).toBeCloseTo(DOCTRINE_MOTION[kind].strike, 9);
      expect(motion.duration).toBeCloseTo(DOCTRINE_MOTION[kind].duration, 9);
      expect(art.doctrineContacts[stripPose(kind, 4)]).toBeTruthy();
      const strip = art.frames.filter((f) => f.sheet === 'strip8');
      expect(strip.map((f) => f.x)).toEqual([0, 160, 320, 480, 640, 800, 960, 1120]);
      expect(art.clip(stripPose(kind, 7)).row).toBe(`technique-strip8-${kind}`);
      // the 4-frame cels and the masteries are untouched
      expect(art.masteryMotion[kind].beats).toHaveLength(4);
      expect(art.doctrineContacts[doctrinePose(kind, DOCTRINE_ART_ACTIVE[kind])]).toBeTruthy();
    }
    expect(FIGHTER_ART.liv.strip8Url).toBeUndefined();
  });

  it('cues the strip when the technique fires, and the 4-cel motion without the strip', () => {
    const e = { type: 'followup', kind: 'ironPoint', name: '철야 찌르기', enemyDamage: 12, playerHp: 100, enemyHp: 88 };
    const poses = (opts) => compileTurn([e], { doctrineArt: true, ...opts }).cues.filter((c) => c.type === 'pose' && c.actor === 'hero').map((c) => c.pose);
    const dense = poses({ doctrineMotion: FIGHTER_ART.hero.doctrineMotion });
    expect(dense.filter((p) => p.startsWith('hero-strip-ironPoint-'))).toHaveLength(8);
    expect(poses({}).some((p) => p.startsWith('hero-strip-'))).toBe(false);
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
});

