// Actor atlases, pose fallbacks and the nine body-zone sockets per pose.
// Atlases come from scripts/melee-sprite-ingest.py (160x160 cells, feet pivot 80,150). When GPT's pixel art
// lands under the contract names (docs/melee/ASSET-CONTRACT.md) it replaces the interim frames by name.

import heroAtlasUrl from '../../../assets/melee/hero-atlas.png';
import heroAtlas from '../../../assets/melee/hero-atlas.json';
import archerAtlasUrl from '../../../assets/melee/archer-atlas.png';
import archerAtlas from '../../../assets/melee/archer-atlas.json';
import bgGateUrl from '../../../assets/melee/bg-gate.png';

export const CELL = 160;
export const PIVOT = [80, 150];
export { bgGateUrl };

// Contract pose → interim frames to try in order. The first one present in the atlas is drawn.
const HERO_FALLBACK = {
  'hero-idle-a': [],
  'hero-idle-b': ['hero-idle-a'],
  'hero-ready': ['hero-idle-a'],
  'hero-guard-high': ['hero-ready'],
  'hero-guard-mid': ['hero-ready'],
  'hero-guard-low': ['hero-ready'],
  'hero-parry-high': ['hero-guard-high'],
  'hero-parry-mid': ['hero-guard-mid'],
  'hero-parry-low': ['hero-guard-low'],
  'hero-hit-high': ['hero-guard-high'],
  'hero-hit-mid': ['hero-hit-low', 'hero-hit-high'],
  'hero-hit-low': ['hero-guard-low'],
  'hero-dash': ['hero-counter'],
  'hero-counter': ['hero-parry-mid'],
  'hero-finisher-ready': ['hero-guard-low', 'hero-ready'],
  'hero-finisher-cut': ['hero-counter'],
  'hero-finisher-after': ['hero-parry-low', 'hero-idle-b'],
  'hero-down': ['hero-hit-low'],
  'hero-victory': ['hero-idle-b'],
  'hero-step-back': ['hero-hit-mid', 'hero-hit-low'],
};
const ARCHER_FALLBACK = {
  'archer-idle': [],
  'archer-nock': ['archer-idle'],
  'archer-draw': ['archer-idle'],
  'archer-loose': ['archer-draw'],
  'archer-draw-heavy': ['archer-draw'],
  'archer-loose-heavy': ['archer-loose'],
  'archer-hit': ['archer-idle'],
  'archer-stagger': ['archer-hit'],
  'archer-backstep': ['archer-hit'],
  'archer-knockback': ['archer-stagger', 'archer-hit'],
  'archer-down': ['archer-stagger', 'archer-hit'],
};

function resolver(atlas, fallback) {
  const cache = new Map();
  const find = (name, seen = new Set()) => {
    if (atlas.frames[name]) return name;
    if (seen.has(name)) return null;
    seen.add(name);
    for (const alt of fallback[name] ?? []) {
      const hit = find(alt, seen);
      if (hit) return hit;
    }
    return null;
  };
  return (name) => {
    if (!cache.has(name)) cache.set(name, find(name) ?? Object.keys(atlas.frames)[0]);
    return cache.get(name);
  };
}

// Interim v2 heroine: the prototype's nine zone centres and radii per source frame (source cell 362 px),
// moved into the 160-cell by each frame's recorded scale/offset. GPT frames without a source map get the
// generic body layout below until sockets are placed for them.
const PROTO_INDEX = {
  'hero-idle-a': 0, 'hero-parry-high': 1, 'hero-guard-high': 2, 'hero-hit-high': 3, 'hero-idle-b': 4, 'hero-guard-mid': 5,
  'hero-parry-mid': 6, 'hero-counter': 7, 'hero-ready': 8, 'hero-hit-low': 9, 'hero-guard-low': 10, 'hero-parry-low': 11,
};
const PROTO_CENTERS = [
  [[153, 112], [205, 69], [233, 114], [148, 157], [194, 136], [222, 162], [125, 271], [190, 196], [287, 281]],
  [[166, 111], [211, 86], [240, 112], [173, 82], [196, 139], [236, 75], [129, 270], [188, 193], [283, 278]],
  [[139, 119], [184, 94], [231, 131], [145, 66], [174, 147], [224, 63], [114, 272], [178, 195], [287, 283]],
  [[159, 125], [198, 99], [251, 127], [170, 67], [202, 151], [263, 79], [143, 282], [203, 199], [303, 278]],
  [[154, 111], [208, 75], [233, 117], [150, 156], [194, 138], [224, 160], [125, 271], [190, 196], [287, 281]],
  [[154, 107], [208, 79], [241, 108], [160, 150], [194, 132], [235, 151], [130, 273], [193, 190], [289, 278]],
  [[168, 104], [205, 78], [228, 109], [205, 124], [191, 145], [258, 124], [121, 276], [190, 185], [279, 279]],
  [[171, 104], [209, 77], [235, 108], [217, 121], [193, 146], [271, 121], [125, 274], [192, 185], [285, 280]],
  [[184, 109], [220, 78], [239, 114], [214, 130], [201, 144], [250, 130], [139, 277], [196, 192], [302, 282]],
  [[159, 128], [207, 102], [245, 134], [184, 158], [200, 161], [231, 148], [123, 282], [194, 215], [286, 268]],
  [[163, 142], [219, 119], [247, 148], [184, 166], [204, 174], [234, 157], [126, 285], [198, 221], [286, 280]],
  [[153, 112], [205, 69], [233, 114], [148, 157], [194, 136], [222, 162], [125, 271], [190, 196], [287, 281]],
];
const PROTO_RADIUS = [[25, 20], [28, 31], [25, 20], [21, 27], [28, 29], [25, 24], [31, 49], [27, 27], [30, 48]];

function genericSockets(bbox) {
  const [l, t, r, b] = bbox ?? [40, 22, 120, 150];
  const w = r - l, h = b - t;
  const col = (c) => l + w * (0.3 + c * 0.2);
  const row = [t + h * 0.22, t + h * 0.4, t + h * 0.72];
  return Array.from({ length: 9 }, (_, z) => ({ x: col(z % 3), y: row[Math.floor(z / 3)], rx: w * 0.12, ry: h * (z >= 6 ? 0.16 : 0.09) }));
}

function heroSockets(name) {
  const f = heroAtlas.frames[name];
  const i = PROTO_INDEX[name];
  if (i == null || !f?.scale) return genericSockets(f?.bbox);
  return PROTO_CENTERS[i].map(([x, y], z) => ({
    x: x * f.scale + f.offset[0],
    y: y * f.scale + f.offset[1],
    rx: PROTO_RADIUS[z][0] * f.scale,
    ry: PROTO_RADIUS[z][1] * f.scale,
  }));
}

function archerPoints(name) {
  const [l, t, r, b] = archerAtlas.frames[name]?.bbox ?? [40, 26, 120, 150];
  const w = r - l, h = b - t;
  // The archer faces left: the bow hand is the left edge, the chest a little right of centre.
  return { chest: { x: l + w * 0.55, y: t + h * 0.36 }, head: { x: l + w * 0.6, y: t + h * 0.12 }, bow: { x: l + w * 0.08, y: t + h * 0.3 }, feet: { x: PIVOT[0], y: PIVOT[1] } };
}

export const HERO = { id: 'hero', url: heroAtlasUrl, atlas: heroAtlas, pose: resolver(heroAtlas, HERO_FALLBACK), sockets: heroSockets };
export const ARCHER_ART = { id: 'archer', url: archerAtlasUrl, atlas: archerAtlas, pose: resolver(archerAtlas, ARCHER_FALLBACK), points: archerPoints };

/** Contract poses that have no frame of their own yet (shown in the dev overlay). */
export function missingPoses() {
  return [
    ...Object.keys(HERO_FALLBACK).filter((n) => !heroAtlas.frames[n]),
    ...Object.keys(ARCHER_FALLBACK).filter((n) => !archerAtlas.frames[n]),
  ];
}
