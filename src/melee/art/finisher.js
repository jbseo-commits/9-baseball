const scenes = import.meta.glob('../../../assets/melee/finisher-cinematic-v1/*.webp', {
  eager: true, import: 'default', query: '?url',
});

export function finisherArtFor(fighter) {
  return scenes[`../../../assets/melee/finisher-cinematic-v1/${fighter}.webp`];
}
