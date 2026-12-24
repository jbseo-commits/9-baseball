// 전투 밖 장면(첫 장면, 받아치기 설명, 보스 등장)도 전투와 같은 그림을 쓴다.
// 예전 시트를 바로 읽으면 이야기에서만 다른 사람이 서 있게 된다. 무대(stage.js)와 같은 순서로 그림을 얹는다.
import { CELL, PIVOT } from './assets.js';
import { FIGHTER_ART } from './fighters.js';
import { battleArt } from './repertoire.js';
import { withReel } from './reel.js';

const book = new Map();
export function castArt(id) {
  const key = FIGHTER_ART[id] ? id : 'hero';
  if (!book.has(key)) book.set(key, withReel(battleArt(FIGHTER_ART[key])));
  return book.get(key);
}

/** 지금 보여 줄 칸: 시트 이름, 자리, 칸 크기, 발 기준점. ms는 그 동작이 시작된 뒤의 시간. */
export function castCell(art, pose, ms) {
  const clip = art.clip(pose), at = art.frameAt(clip, ms / 1000);
  const { x, y, sheet = 'body', cell = CELL, pivot = PIVOT } = art.frames.find(f => f.key === clip.row + ':' + at.i) ?? at;
  return { x, y, i: at.i, row: clip.row, sheet, cell, pivot };
}

const urls = art => ({ body: art.url, reel: art.reelUrl, guard: art.guardUrl, travel: art.travelUrl, ready: art.readyUrl });

/** 동작들이 쓰는 시트만 읽는다. { 시트 이름: Image } */
export async function castSheets(art, poses) {
  const names = [...new Set(poses.flatMap(pose => {
    const clip = art.clip(pose);
    return clip.frames.map(f => art.frames.find(g => g.key === clip.row + ':' + f.i)?.sheet ?? 'body');
  }))];
  return Object.fromEntries(await Promise.all(names.map(async name => {
    const image = new Image();
    image.src = urls(art)[name];
    await image.decode();
    return [name, image];
  })));
}
