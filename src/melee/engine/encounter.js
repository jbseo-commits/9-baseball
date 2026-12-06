import { createCursor, seedFrom } from './rng.js';

const tierHp = { normal: 28, elite: 64, boss: 110 };
const groundTravel = new Set(['cross', 'ridge', 'ring', 'stamp']);
const lowTravel = new Set(['skip', 'slide', 'return', 'reel']);
const pressureEnemies = new Set(['BELL-E02', 'GLASS-E02', 'KITE-E02', 'NAIL-E02', 'ROOT-E02', 'TIDE-E01']);
const travelLabel = {
  arc: '포물선 탄', bead: '흔들리는 불씨', beam: '굴절 사격', bell: '종설 사격', cone: '파편 사격',
  cross: '교차 장판', glass: '유리 파편', kite: '하강 추침', reel: '회수 궤도', return: '되돌이 탄',
  ridge: '균열 장판', ring: '고리 장판', skip: '도탄', slide: '미끄럼 탄', stamp: '낙인 장판', straight: '직사',
};

export function createEncounter(enemy, manifest, displayShots = {}) {
  const boss = enemy.tier === 'boss';
  const patterns = manifest.patterns.map((pattern, index) => {
    const seconds = (clip) => manifest.animations[clip].reduce((sum, frame) => sum + frame.ms, 0) / 1000;
    let elapsed = 0;
    const releases = [];
    for (const frame of manifest.animations[pattern.release]) {
      if (frame.release) releases.push({ at: elapsed / 1000, point: frame.release });
      elapsed += frame.ms;
    }
    if (!releases.length) throw new Error(`${enemy.id}/${pattern.release} has no release socket`);
    return {
      ...pattern, index, label: travelLabel[pattern.travel], ground: groundTravel.has(pattern.travel), releases,
      displayShot: displayShots[pattern.release],
      phase: pattern.phase ?? (boss && index > 0 ? 2 : 1),
      tellSeconds: seconds(pattern.tell), releaseSeconds: seconds(pattern.release), recoverSeconds: seconds(pattern.recovery),
    };
  });
  const secondPhase = patterns.filter((pattern) => pattern.phase === 2);
  const shot = patterns.find((pattern) => !pattern.ground && pattern.phase === 1);
  const groundFollowUp = boss && shot && secondPhase.length && secondPhase.every((pattern) => pattern.ground)
    ? {
      ...secondPhase[0], index: patterns.length, zones: [shot.zones[0]],
      label: '후속 직사', ground: false, travel: 'straight', flightMs: shot.flightMs,
      displayShot: { kind: shot.displayShot?.kind ?? shot.shot ?? 'shard', ink: shot.displayShot?.ink ?? shot.ink },
    }
    : null;
  return {
    id: enemy.id, name: enemy.name, tier: enemy.tier, hp: tierHp[enemy.tier], patterns,
    groundFollowUp,
    transitionSeconds: (manifest.animations.transition ?? []).reduce((sum, frame) => sum + frame.ms, 0) / 1000,
    retreat: (manifest.combat?.setback ?? 0) > 0,
    pressure: pressureEnemies.has(enemy.id),
  };
}

function aimVariants(pattern, keepHeight) {
  const shifts = [[0, 0], [-1, 0], [1, 0]];
  if (!keepHeight && !pattern.ground && !lowTravel.has(pattern.travel)) shifts.push([0, -1], [0, 1]);
  const variants = shifts.flatMap(([dx, dy]) => {
    const targets = pattern.zones.map((zone) => {
      const col = zone % 3 + dx;
      const row = Math.floor(zone / 3) + dy;
      return col < 0 || col > 2 || row < 0 || row > 2 ? -1 : row * 3 + col;
    });
    return targets.includes(-1) ? [] : [targets];
  });
  if (variants.length === 1 && pattern.zones.length > 1) {
    if (pattern.ground && pattern.zones.length === 2) {
      const left = Math.min(...pattern.zones);
      const right = Math.max(...pattern.zones);
      variants.push([left, left + 1], [right - 1, right]);
    } else {
      variants.push(pattern.zones.map((zone) => zone - zone % 3 + (2 - zone % 3)));
    }
  }
  return variants;
}

export function encounterIntent(state) {
  const { encounter, enemy, distance, turn } = state;
  const previous = state.intent;
  const opening = previous?.enemyPhase !== enemy.phase;
  let patterns = encounter.patterns.filter((pattern) => pattern.phase === enemy.phase);
  const rangeAims = encounter.id === 'TIDE-E01';
  if (rangeAims) patterns = [patterns[distance === 'far' ? 0 : 1]];
  if (!opening && enemy.phase === 2 && encounter.groundFollowUp && previous.shots.some((shot) => shot.ground)) {
    patterns = [encounter.groundFollowUp];
  }
  if (!opening) {
    const rng = createCursor(seedFrom(`${state.seed}:${encounter.id}:${enemy.phase}:${turn}`));
    patterns = patterns.map((pattern) => {
      const lastAim = previous.shots.find((shot) => shot.visual?.pattern.index === pattern.index)?.visual.pattern.zones.join();
      const nextAims = aimVariants(pattern, rangeAims).filter((zones) => zones.join() !== lastAim);
      return nextAims.length ? { ...pattern, zones: nextAims[rng.int(nextAims.length)] } : pattern;
    });
  }
  const shots = patterns.flatMap((pattern) => {
    const volley = pattern.releases.map((socket, index) => ({ socket, zone: pattern.zones[index] ?? pattern.zones[0] }));
    if (pattern.secondContactMs) volley.push({ returning: true, zone: pattern.zones[1], socket: pattern.releases[0] });
    return volley.map(({ socket, returning, zone }, index) => ({
      weights: { [zone]: 1 }, zone, profile: pattern.travel, red: null, ground: pattern.ground,
      visual: { pattern, socket, returning, first: index === 0 },
    }));
  });
  if ((encounter.pressure || encounter.tier === 'boss') && turn % 3 === 0) {
    const strong = shots.findLast((shot) => !shot.ground && !shot.visual.returning);
    if (strong) strong.red = strong.zone;
  }
  return {
    patternId: `${encounter.id}:${patterns.map((pattern) => pattern.index).join('-')}`,
    label: [...new Set(patterns.map((pattern) => pattern.label))].join(' · '),
    distance, aim: enemy.aim, enemyPhase: enemy.phase, shots,
    retreat: encounter.retreat && distance === 'close' && state.closeTurns % 2 === 1,
  };
}
