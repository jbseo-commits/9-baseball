// Which recorded sounds a battle uses: the fighter's weapon bank, the enemy family's
// material layer, the arena's ambience and the music track. Pure data, no audio nodes.

export const SOUND_FIGHTERS = ['hero', 'karna', 'sera', 'ines', 'liv'];
export const SOUND_FAMILIES = ['BELL', 'KITE', 'REEL', 'KILN', 'SCRIPT', 'GLASS', 'ROOT', 'ASH', 'TIDE', 'NAIL'];
export const SOUND_ARENAS = ['gate', 'high', 'kiln', 'grave', 'ash', 'camp'];
export const SOUND_TRACKS = ['arena', 'deep', 'boss', 'camp'];

// Share the recordings and music of each road's previous arena.
const REGION_BEDS = {
  cinder: 'kiln', ashroad: 'grave', causeway: 'high', quarry: 'high', flats: 'grave', ironmile: 'high',
};

const ARENA_TRACK = { gate: 'arena', high: 'arena', kiln: 'deep', grave: 'deep', ash: 'boss', camp: 'camp' };

/** Every region's B-rank enemy and the Act 3 courtyard take the boss track. */
export function soundScene({ fighter, arena, enemy } = {}) {
  const bed = REGION_BEDS[arena] ?? arena;
  const known = SOUND_ARENAS.includes(bed) ? bed : 'gate';
  const [family, rank = ''] = typeof enemy === 'string' ? enemy.split('-') : [];
  return {
    fighter: SOUND_FIGHTERS.includes(fighter) ? fighter : 'hero',
    arena: known,
    family: SOUND_FAMILIES.includes(family) ? family : null,
    track: /^B\d/.test(rank) ? 'boss' : ARENA_TRACK[known],
  };
}
