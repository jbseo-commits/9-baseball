import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { BOOT_X, gateAnkle } from '../../src/melee/stage/prologue/fasteners.js';
import archer from '../../assets/melee/v1/archer.json';
import rig from '../../assets/melee/prologue/gate-iron.json';

describe('attachments in the gate prologue', () => {
  it('fastens the cuff to the drawn leg, including both low aims and the backstep', () => {
    const source = decodePNG(readFileSync('assets/melee/v1/archer.png'));
    const actor = { world: (x,y) => ({ x, y }) };
    for (const [row, data] of Object.entries(archer.rows)) {
      expect(BOOT_X[row]).toHaveLength(data.frames.length);
      data.frames.forEach(([x,y], i) => {
        actor.cur = { row, i };
        const [u,v] = gateAnkle(actor, 0);
        const alpha = offset => source.data[4 * ((v+y)*source.width + u+x+offset) + 3];
        expect(Math.min(alpha(-1), alpha(0), alpha(1)), row + '-' + i).toBeGreaterThan(127);
      });
    }
  });
  it('keeps the exact projectile tip, bell, cuff and post within their own rectangles', () => {
    const pic = decodePNG(readFileSync('assets/melee/prologue/gate-iron.png'));
    const rgba = Buffer.from(pic.data);
    expect([pic.width, pic.height]).toEqual([rig.width, rig.height]);
    const colours = new Set(), alphas = new Set(), claimed = new Set();
    for (const [id, { frame: [x,y,w,h], pivot: [u,v] }] of Object.entries(rig.frames)) {
      expect(x+w <= pic.width && y+h <= pic.height && u >= 0 && u < w && v >= 0 && v < h, id).toBe(true);
      for (let j=y; j<y+h; j++) for (let i=x; i<x+w; i++) {
        const k = (j*pic.width+i)*4;
        if (claimed.has(k)) throw new Error('hardware cells overlap at ' + id);
        claimed.add(k);
        colours.add(rgba.readUInt32BE(k));
        alphas.add(rgba[k+3]);
      }
    }
    expect(colours.size).toBeLessThanOrEqual(40);
    expect(alphas).toEqual(new Set([0,255]));
  });
});
