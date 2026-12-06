// Roster enemy art (GPT's enemy-roster production atlases, ingested by scripts/melee-roster-ingest.mjs) behind the
// same interface as the archer's: the timeline keeps its enemy pose vocabulary (archer-idle, archer-draw-*,
// archer-loose*, archer-hit …) and this adapter answers each pose with the enemy's own drawn rows. Frames are the
// artist's; nothing here moves or redraws them. The art is a review candidate (manifest status art-review-candidate).

import { PIVOT } from './assets.js';

const DATA = import.meta.glob('../../../assets/melee/roster/*.json', { import: 'default' });
const URLS = import.meta.glob('../../../assets/melee/roster/*.png', { eager: true, query: '?url', import: 'default' });
const key = (id, ext) => `../../../assets/melee/roster/${id}.${ext}`;

export const hasEnemyArt = (id) => key(id, 'json') in DATA;

/** Load one enemy's frame data and atlas URL. */
export async function loadEnemyArt(id) {
  const loader = DATA[key(id, 'json')];
  if (!loader) throw new Error(`no art for ${id}`);
  return makeEnemyArt(await loader(), URLS[key(id, 'png')]);
}

/**
 * Build the adapter from ingested data. Rows: idle, idle2 (phase 2), transition, hurt, defeat, and per attack style
 * k a tell row (the tell plus the release frames before the release-marked one) and a loose row (from the frame
 * that lets go, through the recovery), so 'archer-loose' starts on the frame the shot leaves.
 */
export function makeEnemyArt(data, url) {
  const A = data.animations;
  const rows = {};
  const addRow = (name, frames, loop = false) => {
    if (frames?.length) rows[name] = { frames: frames.map((f) => ({ x: f.rect[0], y: f.rect[1], ms: f.ms, contact: f.contact, bbox: f.bbox, release: f.release ?? null })), loop };
  };
  addRow('idle', A.idle, true);
  addRow('idle2', A.phase2Idle, true);
  addRow('transition', A.transition);
  addRow('hurt', A.hurt);
  addRow('defeat', A.defeat);
  const styles = data.styles.map((s, k) => {
    const rel = A[s.release] ?? [];
    let first = rel.findIndex((f) => f.release);
    if (first < 0) first = 0;
    addRow(`tell${k}`, [...(A[s.tell] ?? []), ...rel.slice(0, first)]);
    addRow(`loose${k}`, [...rel.slice(first), ...(A[s.recovery] ?? [])]);
    const releases = rel.filter((f) => f.release).map((f) => f.release);
    return { ...s, index: k, origin: releases[0] ?? rel[first]?.contact ?? [40, 100], origins: releases };
  });

  const art = {
    id: data.id, url, styles, phase: 1, style: null, roster: true,
    frames: Object.entries(rows).flatMap(([row, r]) => r.frames.map((f, i) => ({ key: `${row}:${i}`, x: f.x, y: f.y }))),
  };
  const styleNow = () => {
    if (art.style != null && styles[art.style]) return art.style;
    return (styles.find((s) => s.phase === art.phase) ?? styles[0]).index;
  };
  const SPEC = {
    'archer-idle': () => ({ row: art.phase === 2 && rows.idle2 ? 'idle2' : 'idle' }),
    'archer-ready': () => SPEC['archer-idle'](),
    'archer-nock': (k) => ({ row: `tell${k}`, frames: [0] }),
    'archer-draw': (k) => ({ row: `tell${k}` }),
    'archer-draw-high': (k) => ({ row: `tell${k}` }),
    'archer-draw-mid': (k) => ({ row: `tell${k}` }),
    'archer-draw-low': (k) => ({ row: `tell${k}` }),
    'archer-draw-heavy': (k) => ({ row: `tell${k}`, speed: 0.85 }),
    'archer-draw-retreat': (k) => ({ row: `tell${k}`, speed: 1.3 }),
    'archer-loose': (k) => ({ row: `loose${k}`, next: 'archer-idle' }),
    'archer-loose-heavy': (k) => ({ row: `loose${k}`, next: 'archer-idle' }),
    'archer-loose-retreat': (k) => ({ row: `loose${k}`, next: 'archer-idle', speed: 1.3 }),
    'archer-backstep': () => ({ ...SPEC['archer-idle'](), loop: false, next: 'archer-idle', hold: 0.4 }),
    'archer-hit': () => ({ row: 'hurt', speed: 1.2, next: 'archer-idle' }),
    'archer-stagger': () => ({ row: 'hurt', next: 'archer-idle' }),
    'archer-knockback': () => ({ row: 'hurt' }),
    'archer-down': () => ({ row: 'defeat' }),
    'archer-transition': () => (rows.transition ? { row: 'transition', next: 'archer-idle' } : { row: 'hurt', next: 'archer-idle' }),
  };
  const cache = new Map();
  art.clip = (name) => {
    const k = styleNow();
    const id = `${name}|${k}|${art.phase}`;
    if (!cache.has(id)) {
      const spec = (SPEC[name] ?? SPEC['archer-idle'])(k);
      const row = rows[spec.row] ?? rows.idle;
      const rowName = rows[spec.row] ? spec.row : 'idle';
      const idx = spec.frames ?? row.frames.map((_, i) => i);
      const speed = spec.speed ?? 1;
      let frames = idx.map((i) => ({ i, x: row.frames[i].x, y: row.frames[i].y, d: row.frames[i].ms / 1000 / speed }));
      if (spec.hold) frames = [{ ...frames[0], d: spec.hold }];
      cache.set(id, {
        name, row: rowName, loop: spec.loop ?? (row.loop && !spec.frames), next: spec.next ?? null,
        frames, total: frames.reduce((sum, f) => sum + f.d, 0),
      });
    }
    return cache.get(id);
  };
  art.frameAt = (c, elapsed) => {
    let t = Math.max(0, elapsed);
    if (c.loop && c.total > 0) t %= c.total;
    for (const f of c.frames) {
      if (t < f.d) return f;
      t -= f.d;
    }
    return c.frames.at(-1);
  };
  art.known = (name) => name in SPEC;
  /** head / chest / launch point of one drawn frame (cell coords); the launch point is the frame's own release mark. */
  art.pointsAt = (row, i) => {
    const f = rows[row]?.frames[i] ?? rows.idle.frames[0];
    const s = styles[styleNow()];
    const bow = f.release ?? s.origin;
    return {
      head: { x: f.contact[0], y: f.bbox[1] + 6 },
      chest: { x: f.contact[0], y: f.contact[1] },
      bow: { x: bow[0], y: bow[1] },
      feet: { x: PIVOT[0], y: PIVOT[1] },
    };
  };
  /** The attack style a shot uses (travel, projectile kind and ink). */
  art.styleOf = (k) => styles[k ?? styleNow()] ?? styles[0];
  art.rows = rows;
  return art;
}
