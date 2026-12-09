import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [root] = process.argv.slice(2);
const runtime = pathToFileURL(resolve(root, 'src/melee/stage/projectile-art.js')).href;

// The game's bundler imports JSON modules directly. This export runs in Node.
registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (url !== runtime) return result;
    return {
      ...result,
      source: String(result.source).replace(
        /^(import cels from '[^']+')\s*;/m,
        '$1 with { type: "json" };',
      ),
    };
  },
});

const { drawShot, shotMaterial } = await import(runtime);
const pixelcore = resolve(root, '.agents/skills/pixelcore/assets/engine/gfx/pixelbuf.js');
const { PixelBuf } = await import(pathToFileURL(pixelcore).href);
const { shots, palette } = JSON.parse(readFileSync(0, 'utf8'));

function distance(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

const materialCache = new Map();
function match(color) {
  if (!materialCache.has(color)) {
    const rgb = [(color >> 16) & 255, (color >> 8) & 255, color & 255];
    const nearest = palette.reduce((a, b) => distance(rgb, a) <= distance(rgb, b) ? a : b);
    materialCache.set(color, (nearest[0] << 16) | (nearest[1] << 8) | nearest[2]);
  }
  return materialCache.get(color);
}

const sprites = [];
for (const {point, pattern} of shots) {
  const {kind} = shotMaterial(pattern);
  const origin = {x: 80, y: 80};
  const rects = [];
  const pixels = [];
  const trace = {
    rect(x, y, width, height) {
      rects.push({x, y, width, height});
      return trace;
    },
    fill(color) {
      const ink = match(color);
      for (const rect of rects) pixels.push({...rect, ink});
      rects.length = 0;
      return trace;
    },
  };
  drawShot(trace, origin, {x: origin.x + 1, y: origin.y}, pattern, false);
  const minX = Math.min(...pixels.map((p) => p.x));
  const minY = Math.min(...pixels.map((p) => p.y));
  const maxX = Math.max(...pixels.map((p) => p.x + p.width - 1));
  const maxY = Math.max(...pixels.map((p) => p.y + p.height - 1));
  const offset = (at, origin, min, max) => Math.max(1 - min, Math.min(at - origin, 158 - max));
  const dx = offset(point[0], origin.x, minX, maxX);
  const dy = offset(point[1], origin.y, minY, maxY);
  const grid = new PixelBuf(160, 160);
  grid.brush({occ: 255, ztest: false});
  for (const {x, y, width, height, ink} of pixels) grid.rect(x + dx, y + dy, width, height, ink);
  const tip = pixels.filter((pixel) => pixel.x === minX)
    .reduce((a, b) => Math.abs(a.y - origin.y) < Math.abs(b.y - origin.y) ? a : b);
  sprites.push({
    kind, grip: [origin.x + dx, origin.y + dy], tip: [tip.x + dx, tip.y + dy],
    rgba: Buffer.from(grid.albedo).toString('base64'),
  });
}
process.stdout.write(JSON.stringify(sprites));
