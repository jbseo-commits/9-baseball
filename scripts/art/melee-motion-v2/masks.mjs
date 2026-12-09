import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Paint integer-grid masks. Colors and contours inside the masks come from the
// approved cel. The RGB byte is coverage and alpha remains a separate channel.
const [skill, recipes] = process.argv.slice(2);
const { PixelBuf } = await import(pathToFileURL(resolve(skill, 'assets/engine/gfx/pixelbuf.js')));
const { splits } = JSON.parse(readFileSync(recipes, 'utf8'));
for (const split of Object.values(splits)) {
  for (const part of Object.values(split)) {
    const grid = new PixelBuf(160, 160);
    if (part.polygons) {
      grid.brush({occ: 255, ztest: false});
      for (const {points, color} of part.polygons) grid.poly(points, Number.parseInt(color, 16));
      process.stdout.write(grid.albedo);
      continue;
    }
    grid.poly(part.contour, 0xffffff);
    for (const contour of part.additional_contours ?? []) {
      if (contour.length === 1) grid.put(...contour[0], 0xffffff);
      else if (contour.length === 2) grid.line(...contour[0], ...contour[1], 0xffffff);
      else grid.poly(contour, 0xffffff);
    }
    const exclusion = part.exclude_contours ? new PixelBuf(160, 160) : null;
    for (const contour of part.exclude_contours ?? []) exclusion.poly(contour, 0xffffff);
    const coverage = new Uint8Array(160 * 160);
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 160; x++) {
        coverage[y * 160 + x] = grid.has(x, y) && !exclusion?.has(x, y) ? 255 : 0;
      }
    }
    process.stdout.write(coverage);
  }
}
