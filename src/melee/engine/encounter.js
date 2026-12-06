const tierHp = { normal: 28, elite: 64, boss: 110 };
const groundTravel = new Set(['cross', 'ridge', 'ring', 'stamp']);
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
  return {
    id: enemy.id, name: enemy.name, tier: enemy.tier, hp: tierHp[enemy.tier], patterns,
    transitionSeconds: (manifest.animations.transition ?? []).reduce((sum, frame) => sum + frame.ms, 0) / 1000,
    retreat: (manifest.combat?.setback ?? 0) > 0,
    pressure: pressureEnemies.has(enemy.id),
  };
}

export function encounterIntent(state) {
  const { encounter, enemy, distance, turn } = state;
  let patterns = encounter.patterns.filter((pattern) => pattern.phase === enemy.phase);
  if (encounter.id === 'TIDE-E01') patterns = [patterns[distance === 'far' ? 0 : 1]];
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
    distance, aim: enemy.aim, shots,
    retreat: encounter.retreat && distance === 'close' && state.closeTurns % 2 === 1,
  };
}
