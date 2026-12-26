import { ENEMIES, REGIONS } from '../campaign/route.js';
import { createEncounter } from '../engine/encounter.js';
import { bgGateUrl } from './assets.js';
import high from '../../../assets/melee/bg-escarpment.webp';
import kiln from '../../../assets/melee/bg-foundry.webp';
import grave from '../../../assets/melee/bg-salt-road.webp';
import ash from '../../../assets/melee/bg-ash-procession.webp';
import camp from '../../../assets/melee/bg-campfire-rest.webp';
import cinder from '../../../assets/melee/bg-cinder.webp';
import ashroad from '../../../assets/melee/bg-ashroad.webp';
import causeway from '../../../assets/melee/bg-causeway.webp';
import quarry from '../../../assets/melee/bg-quarry.webp';
import flats from '../../../assets/melee/bg-flats.webp';
import ironmile from '../../../assets/melee/bg-ironmile.webp';
import ashBurstUrl from '../../../assets/melee/ash-shield-burst/atlas.webp';
import displayShots from '../../../docs/melee/enemy-roster/production/projectiles.json';

const manifests = import.meta.glob(['../../../docs/melee/enemy-roster/production/*/manifest.json',
  '!../../../docs/melee/enemy-roster/production/ASH-E02/manifest.json'], { import: 'default' });
const atlases = import.meta.glob(['../../../docs/melee/enemy-roster/production/*/atlas.webp',
  '!../../../docs/melee/enemy-roster/production/ASH-E02/atlas.webp'], { query: '?url', import: 'default', eager: true });
const ashBurst = () => import('../../../assets/melee/ash-shield-burst/manifest.json').then((m) => m.default);
const root = '../../../docs/melee/enemy-roster/production';
// ash: the Act 3 boss's lantern courtyard; camp: the rest and drill sanctuary (stage-manifest.json)
export const backdrops = { gate: bgGateUrl, high, kiln, grave, ash, camp, cinder, ashroad, causeway, quarry, flats, ironmile };
const edgeLight = { BELL: 0xe8ba7a, KILN: 0xe7a87d, ASH: 0xe7b285, GLASS: 0x9adfd1,
  TIDE: 0x9ad8dc, NAIL: 0xc0c6cc, REEL: 0xd2bd9c, SCRIPT: 0xcbb0df, ROOT: 0xc5d3a4, KITE: 0xd7d7b6 };

// The Act 3 boss fights in its own courtyard whatever its region's painted road.
const BOSS_STAGES = { 'ASH-B01': 'ash' };

// Match the loaded cel to the first release cel in the shipped 160 px atlas.
// Keep the archived review sheets intact. Aim, flight and the actor's origin
// must all read the same points, including on later visits to this encounter.
const releasePorts = {
  'KITE-B01': { release2: [55, 96] }, // lower spar
  'TIDE-B01': { release2: [25, 116] }, // inside the lower claw
  'NAIL-B01': { release: [69, 39], release2: [60, 91] }, // upper and lower channels
  'NAIL-E01': { release2: [89, 103], release3: [27, 67], release4: [80, 104] }, // belt, hand, belt
};

function registerReleases(enemyId, manifest) {
  const ports = releasePorts[enemyId];
  if (!ports) return manifest;
  const animations = { ...manifest.animations };
  for (const [row, release] of Object.entries(ports)) {
    const [launch, ...rest] = animations[row];
    animations[row] = [{ ...launch, release }, ...rest];
  }
  return { ...manifest, animations };
}

// Stills, the title demo and a live fight share the same location. Drills can stage a fight elsewhere.
export function encounterBackdrop(enemyId, arena) {
  return BOSS_STAGES[enemyId] ?? arena ?? REGIONS.find(region => region.id === ENEMIES[enemyId]?.family)?.backdrop ?? 'gate';
}

export async function loadEncounter(enemyId, regionBackdrop) {
  const backdrop = encounterBackdrop(enemyId, regionBackdrop);
  const path = `${root}/${enemyId}`;
  const source = await (enemyId === 'ASH-E02' ? ashBurst : manifests[`${path}/manifest.json`])();
  const manifest = registerReleases(enemyId, source);
  const url = enemyId === 'ASH-E02' ? ashBurstUrl : atlases[`${path}/atlas.webp`];
  if (!url) throw new Error(`${enemyId} has no runtime atlas`);
  return {
    encounter: { ...createEncounter(ENEMIES[enemyId], manifest, displayShots[enemyId]), rule: true }, // 고유 기믹 (engine/rules)
    art: manifestArt(manifest, url, edgeLight[enemyId.split('-', 1)[0]]),
    backdrop: backdrops[backdrop],
    backdropKey: backdrops[backdrop] ? backdrop : 'gate',
  };
}

export function manifestArt(manifest, url, rim = 0xc9d0c8) {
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
  const idleBounds = animations.idle[0].bbox;
  const [left, top, right, bottom] = idleBounds;
  return {
    url, frames, rim, idleBounds, idleHeight: bottom - top, idleWidth: right - left,
    clearance: manifest.combat?.closeClearance ?? 0,
    clip: (name) => clips[name],
    frameAt(clip, t) {
      const local = clip.loop ? Math.max(0, t) % clip.total : Math.max(0, t);
      const i = clip.ends.findIndex((end) => local + 0.00001 < end);
      return { i: i < 0 ? clip.ends.length - 1 : i };
    },
    boundsAt: (row, i) => animations[row][i].bbox,
    pointsAt(row, i) {
      const frame = animations[row][i];
      const [x, y] = frame.contact;
      const [bx, by] = frame.release ?? frame.contact;
      const [tx, ty] = frame.tether ?? [bx, by];
      return { chest: { x, y }, bow: { x: bx, y: by }, tether: { x: tx, y: ty }, head: { x, y: frame.bbox[1] - 4 } };
    },
  };
}

/** An enemy's runtime atlas URL (its first idle frame sits at the atlas origin, 160×160) for still portraits. */
export function enemyAtlasUrl(enemyId) {
  return enemyId === 'ASH-E02' ? ashBurstUrl : atlases[`${root}/${enemyId}/atlas.webp`] ?? null;
}
