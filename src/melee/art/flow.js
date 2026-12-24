// 동작 잇기 자료를 읽는다. 전투가 먼저 뜨고, 자료가 도착하면 그때부터 이어진다 (stage/pose-flow.js).
import { PoseGraph } from '../stage/pose-flow.js';
import { withFilmMoves } from './film-moves.js';

const books = import.meta.glob('../../../assets/melee/reel/*-flow.json', { import: 'default' });
const sheets = import.meta.glob('../../../assets/melee/reel/*-flow.webp', { eager: true, import: 'default', query: '?url' });
const path = (id, end) => `../../../assets/melee/reel/${id}-flow.${end}`;
const CELL = 180, COLS = 8, FOOT = [83, 162];
const SHEETS = ['reel', 'guard', 'wide'];

export const flowUrl = art => art?.reelUrl ? sheets[path(art.id, 'webp')] ?? null : null;

/** 사이 그림의 프레임. 이미 있는 시트의 그림은 그 시트를 가리키고, 나머지는 몸 크기로 잘려 flow 시트에 있다. */
export function flowFrames(data) {
  return data.art.map((a, i) => a.length === 2
    ? { key: 'flow:' + i, sheet: SHEETS[a[0]], x: a[1] % COLS * CELL, y: Math.floor(a[1] / COLS) * CELL, cell: CELL, pivot: FOOT }
    : { key: 'flow:' + i, sheet: 'flow', x: a[0], y: a[1], cell: CELL, pivot: FOOT, trim: a.slice(2) });
}

/** 인물 그림의 프레임 이름 -> 영상의 몇 번째 장인가, 그리고 그 프레임의 발 기준점 */
export function flowKeys(art, data) {
  const keys = new Map(), pivots = new Map(), first = new Map();
  data.film.forEach((node, v) => { if (node >= 0 && !first.has(node)) first.set(node, v); });
  for (const f of art.frames) {
    const node = data.cells[f.sheet]?.[f.y / CELL * COLS + f.x / CELL];
    if (node == null) continue;
    keys.set(f.key, first.get(node));
    pivots.set(f.key, f.pivot[0]);
  }
  for (const [node, v] of first) { keys.set('flow:' + node, v); pivots.set('flow:' + node, FOOT[0]); }
  return { flowKeys: keys, flowPivots: pivots };
}

export async function loadFlow(art) {
  if (!flowUrl(art)) return null;
  const data = await books[path(art.id, 'json')]();
  return { url: flowUrl(art), art: withFilmMoves(art, data), frames: flowFrames(data), graph: new PoseGraph(data), ...flowKeys(art, data) };
}
