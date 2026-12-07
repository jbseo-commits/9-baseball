import { ENEMIES } from '../campaign/route.js';
import { createEncounter } from '../engine/encounter.js';
import { bgGateUrl } from './assets.js';
import high from '../../../assets/melee/bg-escarpment.webp';
import kiln from '../../../assets/melee/bg-foundry.webp';
import grave from '../../../assets/melee/bg-salt-road.webp';
import ashBurstUrl from '../../../assets/melee/ash-shield-burst/atlas.webp';
import displayShots from '../../../docs/melee/enemy-roster/production/projectiles.json';

const manifests = import.meta.glob(['../../../docs/melee/enemy-roster/production/*/manifest.json',
  '!../../../docs/melee/enemy-roster/production/ASH-E02/manifest.json'], { import: 'default' });
const atlases = import.meta.glob(['../../../docs/melee/enemy-roster/production/*/atlas.webp',
  '!../../../docs/melee/enemy-roster/production/ASH-E02/atlas.webp'], { query: '?url', import: 'default', eager: true });
const ashBurst = () => import('../../../assets/melee/ash-shield-burst/manifest.json').then((m) => m.default);
const root = '../../../docs/melee/enemy-roster/production';
const backdrops = { gate: bgGateUrl, high, kiln, grave };

export async function loadEncounter(enemyId, backdrop) {
  const path = `${root}/${enemyId}`;
  const manifest = await (enemyId === 'ASH-E02' ? ashBurst : manifests[`${path}/manifest.json`])();
  const url = enemyId === 'ASH-E02' ? ashBurstUrl : atlases[`${path}/atlas.webp`];
  if (!url) throw new Error(`${enemyId} has no runtime atlas`);
  return {
    encounter: createEncounter(ENEMIES[enemyId], manifest, displayShots[enemyId]),
    art: manifestArt(manifest, url),
    backdrop: backdrops[backdrop],
  };
}

export function manifestArt(manifest, url) {
  const { animations, loop } = manifest;
  const clips = {};
  const frames = [];
  for (const [row, list] of Object.entries(animations)) {
    let total = 0;
    const ends = list.map(({ rect: [x, y], ms }, i) => {
      frames.push({ key: `${row}:${i}`, x, y });
      total += ms / 1000;
      return total;
    });
    clips[row] = { row, total, ends, loop: !!loop[row] };
  }
  return {
    url, frames, clearance: manifest.combat?.closeClearance ?? 0,
    clip: (name) => clips[name],
    frameAt(clip, t) {
      const local = clip.loop ? Math.max(0, t) % clip.total : Math.max(0, t);
      const i = clip.ends.findIndex((end) => local + 0.00001 < end);
      return { i: i < 0 ? clip.ends.length - 1 : i };
    },
    pointsAt(row, i) {
      const frame = animations[row][i];
      const [x, y] = frame.contact;
      const [bx, by] = frame.release ?? frame.contact;
      const [tx, ty] = frame.tether ?? [bx, by];
      return { chest: { x, y }, bow: { x: bx, y: by }, tether: { x: tx, y: ty }, head: { x, y: frame.bbox[1] - 4 } };
    },
  };
}
