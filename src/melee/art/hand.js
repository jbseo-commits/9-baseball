const files = import.meta.glob('../../../assets/melee/art-pass/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function handImage(type, id) {
  return files[`../../../assets/melee/art-pass/${type}-${id}.png`];
}
