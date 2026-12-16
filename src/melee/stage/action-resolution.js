import { ART_SCALE } from '../art/assets.js';

// Preserve CSS size, hit targets, UI text and the number of drawings. Only
// reduce redundant canvas pixels when the renderer cannot keep actor time.
export function trackActionResolution(stage, elapsed) {
  if (!stage.script || stage.planResolution != null) return;
  const late = elapsed > 50 && elapsed < 200;
  stage.latePaints = late ? (stage.latePaints ?? 0) + 1 : 0;
  if (stage.latePaints < 4 || !(stage.fitScale > 0)) return;
  const renderer = stage.app.renderer;
  const native = renderer.resolution;
  // Keep one sample per fighter pixel before the camera zoom. Limit the drop
  // on large displays, and leave small canvases alone.
  const next = Math.max(.55, 1 / (stage.fitScale * ART_SCALE));
  if (next > native * .86) return;
  stage.planResolution = native;
  renderer.resolution = next;
}

export function restorePlanResolution(stage) {
  stage.latePaints = 0;
  if (stage.planResolution == null) return;
  stage.app.renderer.resolution = stage.planResolution;
  stage.planResolution = null;
}
