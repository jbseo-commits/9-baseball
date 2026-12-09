// The nine body zones. The logical 3x3 grid (row-major 0..8) is the rules identity; art and input
// map onto it per pose. Names and left/right wording are provisional (design doc §7.1).

export const ZONES = Object.freeze([
  { id: 0, key: 'shoulderL', name: '왼 어깨', short: '왼어깨' },
  { id: 1, key: 'head', name: '머리', short: '머리' },
  { id: 2, key: 'shoulderR', name: '오른 어깨', short: '오른어깨' },
  { id: 3, key: 'armL', name: '왼 팔', short: '왼팔' },
  { id: 4, key: 'chest', name: '가슴', short: '가슴' },
  { id: 5, key: 'armR', name: '오른 팔', short: '오른팔' },
  { id: 6, key: 'legL', name: '왼 다리', short: '왼다리' },
  { id: 7, key: 'abdomen', name: '복부', short: '복부' },
  { id: 8, key: 'legR', name: '오른 다리', short: '오른다리' },
]);

export const ZONE_IDS = Object.freeze(ZONES.map((z) => z.id));

export const isZone = (z) => Number.isInteger(z) && z >= 0 && z <= 8;
const row = (z) => Math.floor(z / 3);
const col = (z) => z % 3;

/** Orthogonal neighbours only. Diagonals are not CONNECT links in this mode (doc §4.3). */
export function isOrthogonal(a, b) {
  return isZone(a) && isZone(b) && Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;
}

/** Zones a card shape covers when its centre is dropped on `center`; edges are clipped, not wrapped. */
export function shapeCells(shape, center) {
  if (!isZone(center)) return [];
  switch (shape) {
    case 'point':
      return [center];
    case 'row':
      return [0, 1, 2].map((c) => row(center) * 3 + c);
    case 'col':
      return [0, 1, 2].map((r) => r * 3 + col(center));
    case 'cross':
      return ZONE_IDS.filter((z) => Math.abs(row(z) - row(center)) + Math.abs(col(z) - col(center)) <= 1);
    default:
      return [];
  }
}

/** Zones a placed cover card guards: its shape's, plus the extra zone a 단련 slot roll added (가안), once each. */
export function coverCells(def, center) {
  const cells = shapeCells(def?.shape, center);
  const extra = def?.extraZone;
  return cells.length && isZone(extra) && !cells.includes(extra) ? [...cells, extra] : cells;
}
