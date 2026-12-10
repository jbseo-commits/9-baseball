import { beforeAll, expect, it, vi } from 'vitest';
import { Container, Texture, TextureSource } from 'pixi.js';
import { PIVOT } from '../../src/melee/art/assets.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { EncounterEffects } from '../../src/melee/stage/encounter-effects.js';
import { Actor, MeleeStage } from '../../src/melee/stage/stage.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

let assets;
beforeAll(async () => { assets = await loadEncounter('ASH-B01', 'grave'); });

const texture = new Texture({ source: new TextureSource({ width: 2240, height: 2240 }) });
const playback = [[20, 2], [60, 1]];
const cases = Object.keys(FIGHTER_ART).flatMap((fighter) => ['far', 'mid', 'close'].flatMap((distance) =>
  playback.map(([hz, speed]) => ({ fighter, distance, hz, speed }))));
const geometryCues = new Set(['ordnance', 'contact', 'wardWeight', 'lean', 'squash', 'knock']);
const noop = () => {};

function fixture(fighter, distance) {
  const art = FIGHTER_ART[fighter];
  const battle = createBattle(6, { fighter, startDistance: distance, encounter: assets.encounter,
    expeditionDeck: ['wide+8', 'precise', 'stance'], run: { pressure: 2 } });
  battle.enemy.phase = 2;
  battle.enemy.hp = Math.floor(battle.enemy.maxHp / 2);
  battle.turn = 8;
  battle.intent = { draws: { lastSpecialTurn: 7, lastSpecialPhase: 2 } };
  battle.intent = encounterIntent(battle);
  const { events, analysis } = commitTurn(battle, {
    ...emptyPlan(), covers: [{ source: 'c1', zone: 4 }, { source: 'c2', zone: 3 }],
  });
  expect(analysis.valid).toBe(true);
  expect(events.filter(({ type }) => type === 'shot').map(({ zone }) => zone)).toEqual([3, 5, 8, 4, 8, 3]);

  const stage = new MeleeStage(null, { heroArt: art, encounterAssets: assets });
  stage.root = new Container();
  stage.world = stage.root.addChild(new Container());
  stage.ghostLayer = stage.world.addChild(new Container());
  stage.ghostBack = stage.world.addChild(new Container());
  stage.hero = new Actor(art, texture, texture, 0xffffff);
  stage.archer = new Actor(assets.art, texture, texture, 0xffffff);
  stage.world.addChild(stage.hero.view, stage.archer.view);
  stage.ordnance = new EncounterEffects(stage);
  stage.enemyPhase = 2;
  stage.placeActors(distance, true);
  stage.hero.phase = .39;
  stage.archer.phase = 2.2;
  stage.hero.setPose('hero-ready');
  stage.archer.setPose('phase2Idle');

  // Preserve the ticker, actor transforms and projectile Graphics without mounting a GPU or audio.
  for (const name of ['setCamera', 'drawShadows', 'updateGhosts', 'updateAmbient', 'updateCamera', 'updateScreen', 'drawOverlay']) stage[name] = noop;
  for (const pool of ['fx', 'fxBack', 'screenFx', 'impactFx']) stage[pool] = { update: noop, stopAll: noop };
  const show = stage.runShow.bind(stage);
  stage.runShow = (cue, ...times) => { if (geometryCues.has(cue.type)) show(cue, ...times); };
  return { stage, art, script: compileTurn(events, { exchangeMoves: art.exchangeMoves }) };
}

it.each(cases)('$fighter shows the incoming head on the active ward at $distance ($hz Hz, ×$speed)', async ({ fighter, distance, hz, speed }) => {
  const { stage, art, script } = fixture(fighter, distance);
  const shots = new WeakMap();
  // Identify only incoming projectiles in the Graphics spy without changing their flight data.
  const cues = script.cues.map((cue) => {
    if (cue.type !== 'ordnance' || cue.back) return cue;
    const pattern = { ...cue.visual.pattern };
    shots.set(pattern, cue.shot);
    return { ...cue, visual: { ...cue.visual, pattern } };
  });
  const ink = vi.spyOn(stage.ordnance, 'ink');
  const expected = cues.filter(({ type }) => type === 'contact');
  let contacts = 0;
  const settled = stage.play({ ...script, cues }, { speed });
  try {
    for (let frame = 0; stage.script && frame < hz * (script.duration + 2); frame++) {
      const firstCue = stage.cueIndex;
      ink.mockClear();
      stage.tick(1 / hz);
      const contactsThisFrame = cues.slice(firstCue, stage.cueIndex).filter(({ type }) => type === 'contact');
      expect(contactsThisFrame.length).toBeLessThanOrEqual(1);
      if (!contactsThisFrame.length) continue;
      const { shot, zone, t } = contactsThisFrame[0];
      expect(contactsThisFrame[0]).toBe(expected[contacts++]);
      expect(stage.sceneT).toBe(t);
      const pose = `hero-ward-${zone}`;
      expect(stage.hero.pose).toBe(pose);
      const [x, y] = art.wards[zone].contact;
      const weapon = stage.world.toLocal(stage.hero.sprite.toGlobal({ x: x - PIVOT[0], y: y - PIVOT[1] }));
      const impact = stage.ordnance.impacts.get(shot);
      expect(Math.hypot(weapon.x - impact.x, weapon.y - impact.y)).toBeLessThan(0.001);
      const heads = ink.mock.calls.filter(([, , , pattern]) => shots.get(pattern) === shot);
      expect(heads).toHaveLength(1);
      expect(heads[0][1]).toEqual({ x: Math.round(impact.x), y: Math.round(impact.y) });
    }
    expect(contacts).toBe(6);
    expect(stage.script).toBeNull();
    await settled;
  } finally {
    stage.root.destroy({ children: true });
  }
});

it('skips a painted Ash contact and starts the next turn without carrying elapsed time or projectiles', async () => {
  const { stage, script } = fixture('sera', 'far');
  const firstContact = script.cues.find(({ type }) => type === 'contact').t;
  const settled = stage.play(script, { speed: 2 });
  try {
    for (let frame = 0; stage.sceneT < firstContact && frame < 60; frame++) stage.tick(1 / 20);
    expect(stage.sceneT).toBe(firstContact);
    expect(stage.ordnance.impacts.size).toBe(1);
    stage.skip();
    await settled;
    expect(stage.ordnance.arms).toHaveLength(0);
    expect(stage.ordnance.impacts.size).toBe(0);
    const replay = stage.play(script);
    stage.tick(1 / 60);
    expect(stage.sceneT).toBeCloseTo(1 / 60, 10);
    stage.skip();
    await replay;
  } finally {
    stage.root.destroy({ children: true });
  }
});
