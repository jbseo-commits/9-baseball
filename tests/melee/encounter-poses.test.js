import { describe, expect, it, vi } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { createBattle, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { encounterIntent } from '../../src/melee/engine/encounter.js';
import { shotMaterial } from '../../src/melee/stage/projectile-art.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

// The Pages build drops authoring fields including id. Test a real stripped
// manifest so both the renderer and the intent use the encounter's lookup key.
vi.mock('../../docs/melee/enemy-roster/production/NAIL-E01/manifest.json', async (original) => {
  const { animations, loop, combat, patterns } = (await original()).default;
  return { default: { animations, loop, combat, patterns } };
});

// These seeds naturally draw the bosses' double shots or the elites' turn-two signature.
// Only the pose and its socket change. The target, projectile, flight and impact stay intact.
const attacks = [
  ['KITE-B01', 5, '상승풍 쌍침', [[1, 1, 2, 'hook', 390]]],
  ['SCRIPT-B01', 11, '접지 낙점', [[1, 1, 3, 'ink', 350]]],
  ['TIDE-B01', 3, '조수의 포말', [[1, 1, 4, 'saltCrystal', 390]]],
  ['NAIL-B01', 5, '첫째 침목', [[1, 1, 4, 'spike', 320]]],
  ['NAIL-E01', 1, '못줄 관통', [[0, 2, 1, 'spike', 400], [1, 3, 7, 'spike', 400]]],
  ['NAIL-E03', 1, '망치와 쐐기', [[0, 1, 6, 'spike', 340]]],
];

describe('dedicated expedition attack poses', () => {
  it.each([
    ['KITE-B01', [[62, 62], [55, 96]]],
    ['TIDE-B01', [[25, 59], [25, 116]]],
    ['NAIL-B01', [[69, 39], [60, 91]]],
    ['NAIL-E01', [[86, 45], [89, 103], [27, 67], [80, 104]]],
  ])('%s aligns every first-phase shot with its loaded drawing', async (id, ports) => {
    const { encounter, art } = await loadEncounter(id, 'gate');
    const phase = encounter.patterns.filter((pattern) => pattern.phase === 1);
    expect(phase.map((pattern) => pattern.releases[0].point)).toEqual(ports);
    expect(phase.map((pattern) => {
      const { bow } = art.pointsAt(pattern.release, 0);
      return [bow.x, bow.y];
    })).toEqual(ports);
  });

  it.each(attacks)('%s plays its authored windup, launch and recovery', async (id, seed, name, shots) => {
    const { encounter, art } = await loadEncounter(id, 'gate');
    const battle = createBattle(seed, { encounter });
    const boss = encounter.tier === 'boss';
    const state = boss ? battle : commitTurn(battle, emptyPlan()).state;
    expect(state.intent.label).toBe(name);
    const { events } = commitTurn(state, emptyPlan());
    const impacts = events.filter((e) => e.type === 'shot');
    expect(impacts.map((e) => e.playerDamage)).toEqual(boss ? [6, 6] : [10, 6, 10]);
    const { cues } = compileTurn(events);
    const poses = cues.filter((c) => c.type === 'pose' && c.actor === 'archer');
    for (const [index, source, zone, kind, flightMs] of shots) {
      const { visual: { pattern, socket }, ground, profile } = impacts[index];
      const original = encounter.patterns[source];
      const rows = [original.tell, original.release, original.recovery];
      expect(poses.slice(index * 3, index * 3 + 3).map((cue) => cue.pose)).toEqual(rows);
      expect(pattern.flightMs).toBe(flightMs);
      expect(shotMaterial(pattern).kind).toBe(kind);
      expect(profile).toBe(original.ground ? 'stamp' : 'straight');
      expect(ground).toBe(original.ground);
      expect(impacts[index].zone).toBe(zone);
      expect(original.zones).toEqual(pattern.zones);
      expect(socket).toEqual(original.releases[0]);
      const frame = art.frameAt(art.clip(original.release), socket.at);
      const { bow } = art.pointsAt(original.release, frame.i);
      expect(socket.point).toEqual([bow.x, bow.y]);
      if (ground) expect(cues.some((c) => c.type === 'ground' && c.pattern.release === original.release)).toBe(true);
      else expect(cues.find((c) => c.type === 'ordnance' && c.shot === index).visual.socket).toEqual(socket);
    }
    if (boss) {
      const phase2 = encounterIntent({ ...state, intent: null, enemy: { ...state.enemy, phase: 2 } });
      expect(phase2.label).toBe(name);
      expect(phase2.shots.every((shot) => shot.visual.pattern.release === 'release3')).toBe(true);
    }
  });
});
