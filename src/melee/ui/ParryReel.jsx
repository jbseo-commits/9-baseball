import React, { useEffect, useRef } from 'react';
import { ARCHER_ART, CELL, PIVOT, bgGateUrl } from '../art/assets.js';
import { castCell } from '../art/cast.js';
import { ZONES } from '../engine/zones.js';

// A slow-motion insert. The bow release, the fighter's weapon and the return
// target come from the same cells as the battle. This never advances a turn.
const release = 810, impact = 1390, rebound = 1620, hit = 2020, loop = 3200;
const bowX = 174, top = -16;
function cell(art, pose, ms) {
  const clip = art.clip(pose);
  const frame = art.frameAt(clip, ms / 1000);
  return { ...frame, row: clip.row };
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export function parryFrame(art, zone, ms, piercing = false) {
  const phases = art.liveDefense[zone];
  const pose = ms < 750 || ms >= 2430 ? 'hero-ready'
    : ms < impact - 50 ? phases.prepare : ms < rebound + 90 ? phases.contact : phases.recover;
  const actor = castCell(art, pose, pose === phases.recover ? ms - rebound - 90 : ms - 750);
  const aim = zone < 3 ? 'high' : zone >= 6 ? 'low' : 'mid';
  const loose = piercing ? 'archer-loose-heavy' : 'archer-loose';
  const enemy = ms < release ? cell(ARCHER_ART, 'archer-draw-' + aim, ms)
    : ms < hit ? cell(ARCHER_ART, loose, ms - release)
    : ms < 2550 ? cell(ARCHER_ART, 'archer-hit', ms - hit) : cell(ARCHER_ART, 'archer-idle', ms - 2550);
  const bow = cell(ARCHER_ART, loose, 0);
  const start = ARCHER_ART.pointsAt(bow.row, bow.i).release;
  const target = ARCHER_ART.pointsAt(bow.row, ARCHER_ART.clip(loose).frames.at(-1).i).chest;
  const point = art.wards[zone].contact;
  const from = [bowX + start.x, start.y], to = [bowX + target.x, target.y];
  const returning = ms >= rebound;
  const tip = ms < release || ms > hit ? null : returning
    ? mix(point, to, (ms - rebound) / (hit - rebound))
    : mix(from, point, Math.min(1, (ms - release) / (impact - release)));
  return { actor, enemy, point, tip, returning, piercing, flash: ms - impact, from, to };
}

/** 이 장면에 나오는 주인공의 동작. 시트를 미리 읽을 때 쓴다. */
export const parryPoses = (art, zones) => ['hero-ready', ...zones.flatMap(z => {
  const { prepare, contact, recover } = art.liveDefense[z];
  return [prepare, contact, recover];
})];

/** hero: 시트 이름별 그림 (cast.js castSheets) */
export function paintParry(ctx, frame, hero, archer) {
  const { actor, enemy, point, tip, returning, piercing, flash, from, to } = frame;
  ctx.clearRect(0, 0, 334, 144);
  ctx.drawImage(hero[actor.sheet], actor.x, actor.y, actor.cell, actor.cell,
    PIVOT[0] - actor.pivot[0], PIVOT[1] - actor.pivot[1] + top, actor.cell, actor.cell);
  ctx.drawImage(archer, enemy.x, enemy.y, CELL, CELL, bowX, top, CELL, CELL);
  const dot = (x, y, size, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y) + top, size, size);
  };
  if (tip) {
    const slope = ((returning ? to : from)[1] - point[1]) / ((returning ? to : from)[0] - point[0]);
    const dir = returning ? -1 : 1;
    for (const outline of [true, false]) for (let i = 31; i >= 0; i--) {
      const x = tip[0] + i * dir, y = tip[1] + i * dir * slope;
      const w = piercing && !returning && i > 2 && i < 9 ? 5 : (i > 2 && i < 6) || i > 25 ? 3 : 1;
      if (outline) dot(x - 1, y - (w + 1) / 2, w + 2, '#1a1218');
      else dot(x, y - (w - 1) / 2, w, returning ? '#99fff0' : piercing ? '#ff493e' : i < 7 ? '#fff0c6' : '#efa262');
    }
  }
  if (flash >= 0 && flash < 430) {
    const u = flash / 430;
    for (let k = 0; k < 9; k++) {
      const angle = k * 2.4;
      for (let i = 0; i < 12 * (1 - u); i++) {
        const r = (i + 33 * u) * (k % 2 ? .65 : 1.4);
        dot(point[0] + Math.cos(angle) * r, point[1] + Math.sin(angle) * r + 11 * u * u, i < 4 ? 3 : 2,
          i < 5 ? '#fff8dd' : k % 2 ? '#67e3da' : '#f9b54a');
      }
    }
  }
}

export default function ParryReel({ fighter, zone, piercing }) {
  const canvas = useRef(null);
  useEffect(() => {
    const screen = canvas.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let stopped = false, frame;
    const load = async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    };
    async function start() {
      const { castArt, castSheets } = await import('../art/cast.js');
      const art = castArt(fighter);
      if (!art?.liveDefense) return;
      const [hero, archer] = await Promise.all([castSheets(art, parryPoses(art, [zone])), load(ARCHER_ART.url)]);
      if (stopped) return;
      const ctx = screen.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      let last = -100;
      const begin = performance.now();
      const tick = now => {
        if (now - last >= 32) {
          const ms = reduce ? impact + 115 : (now - begin) % loop;
          paintParry(ctx, parryFrame(art, zone, ms, piercing), hero, archer);
          last = now;
        }
        if (!reduce) frame = requestAnimationFrame(tick);
      };
      tick(begin);
    }
    start().catch(() => { /* The written example remains available offline. */ });
    return () => { stopped = true; cancelAnimationFrame(frame); };
  }, [fighter, zone, piercing]);
  return <figure className="parry-reel">
    <canvas ref={canvas} width="334" height="144" style={{ backgroundImage: 'url(' + bgGateUrl + ')' }} aria-hidden="true" />
    <figcaption><b>{ZONES[zone].name}</b>에 정밀 받기 → 화살을 사수에게 되돌린다</figcaption>
  </figure>;
}
