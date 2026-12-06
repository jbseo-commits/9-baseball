import { HERO, makeHeroArt } from '../../src/melee/art/assets.js';
import { wardPose } from '../../src/melee/art/wards.js';

const bases = import.meta.glob('../../assets/melee/fighters-v1/*.json', { eager: true, import: 'default' });
const manifests = import.meta.glob('../../assets/melee/fighters-wards-v1/*.json', { eager: true, import: 'default' });
const textures = import.meta.glob('../../assets/melee/fighters-wards-v1/*.png', { eager: true, import: 'default', query: '?url' });

function fighter(id) {
  const base = bases[`../../assets/melee/fighters-v1/${id}.json`];
  const name = `../../assets/melee/fighters-wards-v1/${id}`;
  const added = manifests[`${name}.json`];
  const wardSockets = added.heads.map(([x, y], zone) => {
    const row = Math.floor(zone / 3);
    // In the review the blade contacts are sampled from the new cels. These body locators are only for labels.
    const locators = HERO.data.sockets.wards[row * 3 + 1].map((point) => [...point]);
    locators[1][0] = x;
    locators[1][1] = y;
    return locators;
  });
  const data = {
    ...base,
    rows: { idle: base.rows.idle, wards: added.row },
    bbox: { idle: [base.cels.idle.bbox], wards: added.bbox },
    sockets: { idle: [HERO.data.sockets.idle[0]], wards: wardSockets },
    wardPalette: added.wardPalette,
  };
  const clips = {
    'hero-idle-a': { row: 'idle' },
    'hero-ready': { row: 'idle' },
    'hero-guard-high': { row: 'wards', frames: [1] },
    'hero-guard-mid': { row: 'wards', frames: [4] },
    'hero-guard-low': { row: 'wards', frames: [7] },
    ...Object.fromEntries(added.row.frames.map((_, zone) => [wardPose(zone), { row: 'wards', frames: [zone] }])),
  };
  return makeHeroArt(id, textures[`${name}.png`], data, clips, added.blades);
}

export const WARD_FIGHTERS = {
  karna: fighter('karna'), sera: fighter('sera'), ines: fighter('ines'), liv: fighter('liv'), hero: HERO,
};
