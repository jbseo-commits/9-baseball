// Pure model of the arena's depth bands: which layer art each backdrop stacks (assets/melee/stages/layers/
// layer-plan.json) and how a band follows the camera. No Pixi here, so every transform is deterministic and testable.
import plan from '../../../assets/melee/stages/layers/layer-plan.json';
import manifest from '../../../assets/melee/stages/stage-manifest.json';

/** Route backdrop keys → the stage ids the layer plan and the stage manifest use. */
export const STAGE_IDS = {
  gate: 'bg-gate', kiln: 'bg-foundry', high: 'bg-escarpment', grave: 'bg-salt-road',
  ash: 'bg-ash-procession', camp: 'bg-campfire-rest',
  cinder: 'bg-cinder', ashroad: 'bg-ashroad', causeway: 'bg-causeway',
  quarry: 'bg-quarry', flats: 'bg-flats', ironmile: 'bg-ironmile',
};

export const BANDS = Object.fromEntries(Object.entries(plan.depthBands).map(([name, { z }]) => [name, z]));

// The plan names its atmosphere by kind; embers are already the stage's own spark system.
// The rain sheet is left out: the stage's own rain falls in three depths, freezes on hit-stop and catches the
// lamps' colour, and a second tiled sheet over it read as a double downpour.
const FX_LAYERS = { rays: 'fx-moonlight-shafts', fog: 'fx-ground-fog-tile' };

// Layer-plan pieces dropped after looking at each stage: the portcullis hung in open sky on the gate and the
// foundry, the gate's torch pillar sat on the painted gargoyle and pillar in the fighters' lane, and the
// escarpment's brazier stood dead centre between the fighters (its two painted braziers carry the fire).
const DROPPED = {
  'bg-gate': ['fg-portcullis-gate', 'mid-torch-pillar'],
  'bg-foundry': ['fg-portcullis-gate'],
  'bg-escarpment': ['mid-brazier'],
};
/** A midground piece standing on the painted floor rides with it, or its foot would slide across the stone. */
const GROUND_MARGIN = 30;

// The stage manifest lists the animated props without a home: each sits on a piece of its stage (4 frames, 8 fps).
// Top-left of each 4-frame prop, measured on the painting so the animated flame or lantern covers a painted one:
// the escarpment's two braziers (flames at x 60-68 and 412-420, bowls at y 184), four of the courtyard's hanging
// lanterns (glow cores at y 155-162; the ones the ambient lamps light), and the sanctuary's campfire (base y 200).
const PROP_PLACES = {
  'bg-escarpment': [['brazierFlame', 48, 153], ['brazierFlame', 400, 153]],
  'bg-ash-procession': [['ashLantern', 116, 135], ['ashLantern', 192, 135], ['ashLantern', 289, 135], ['ashLantern', 364, 135]],
  'bg-campfire-rest': [['campfire', 140, 158]],
};

const files = Object.fromEntries(plan.assets.map((a) => [a.id, a.file]));
const sizes = Object.fromEntries(plan.assets.map((a) => [a.id, String(a.size).split(',').map(Number)]));

/** The lane the fighters stand and swing in (480x270 px). Foreground framing stays out of it. */
export const COMBAT_LANE = { x0: 120, x1: 360, y0: 70, y1: 242 };

/**
 * Keeps a foreground piece off the fighters: one hanging over the middle rises until it clears the heads, one at
 * a side slides out to the lane's edge. The band leads pans and zooms outward from the centre, so what clears the
 * lane at rest clears it in motion too.
 */
export function clearLane({ x, y, w, h }, lane = COMBAT_LANE) {
  const overlaps = x < lane.x1 && x + w > lane.x0 && y < lane.y1 && y + h > lane.y0;
  if (!overlaps) return { x, y };
  const mid = x + w / 2;
  if (mid > lane.x0 && mid < lane.x1) return { x, y: lane.y0 - h };
  return mid <= lane.x0 ? { x: lane.x0 - w, y } : { x: lane.x1, y };
}

/** The layers one backdrop stacks: [{ file, x, y }] per band, the fx kinds, and its animated props. */
export function stageRecipe(key) {
  const id = STAGE_IDS[key] ?? STAGE_IDS.gate;
  const recipe = plan.stageRecipes[id];
  const groundY = manifest.stages.find((s) => s.id === id)?.groundY ?? 238;
  const kept = ([asset]) => !(DROPPED[id] ?? []).includes(asset);
  const place = ([asset, x, y]) => ({ id: asset, file: files[asset], x, y });
  return {
    id,
    groundY,
    mid: recipe.mid.filter(kept).map(place).map((l) => ({ ...l, grounded: l.y + sizes[l.id][1] >= groundY - GROUND_MARGIN })),
    fg: recipe.fg.filter(kept).map(place).map((l) => {
      const [w, h] = sizes[l.id];
      return { ...l, w, h, ...clearLane({ x: l.x, y: l.y, w, h }) };
    }),
    fx: recipe.fx.filter((kind) => FX_LAYERS[kind]).map((kind) => ({ kind, file: files[FX_LAYERS[kind]] })),
    props: (PROP_PLACES[id] ?? []).map(([prop, x, y]) => ({ prop, file: manifest.props[prop], x, y })),
  };
}

/**
 * Where a band sits for the camera {z, x, y} (centre in world px) and the shake offset (sx, sy).
 * k = 1 is the combat plane (the world transform itself); k < 1 lags behind pans, zooms and shakes, k > 1 leads.
 * `pan` false keeps a band locked to the combat plane's pan and zoom and lets only the shake differ.
 */
export function bandTransform({ z, x, y }, k, sx = 0, sy = 0, W = 480, H = 270, pan = true) {
  if (!pan) return { scale: z, x: W / 2 - x * z + sx * k, y: H / 2 - y * z + sy * k };
  const scale = 1 + (z - 1) * k;
  const cx = W / 2 + (x - W / 2) * k, cy = H / 2 + (y - H / 2) * k;
  return { scale, x: W / 2 - cx * scale + sx * k, y: H / 2 - cy * scale + sy * k };
}

/** A fighter's body inside its sprite's bounds: the cell is mostly empty margin around the figure. */
export function bodyBox(b) {
  return { x: b.x + b.width * 0.28, y: b.y + b.height * 0.12, width: b.width * 0.44, height: b.height * 0.84 };
}

export const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** A foreground piece in front of a fighter thins to a veil, then fills back in once the fighter steps clear. */
export function veilAlpha(current, covering, dt, { veil = 0.3, rate = 7 } = {}) {
  const target = covering ? veil : 1;
  return target + (current - target) * Math.exp(-rate * dt);
}

