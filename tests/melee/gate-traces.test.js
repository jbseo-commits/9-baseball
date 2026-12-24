import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import traces from '../../assets/melee/prologue/gate-traces.json';
import { traceEvidence, traceLayout } from '../../src/melee/art/gate-traces.js';
import { placeSpeech } from '../../src/melee/ui/gate-speech.js';
import { gateShot, gateSubject, gateZoom } from '../../src/melee/stage/prologue/direction.js';


describe('the two pieces of evidence in the gate courtyard', () => {
  it.each(['night', 'dusk'])('paints both %s plates solid and four different torch flames', hour => {
    const source = decodePNG(readFileSync('assets/melee/prologue/gate-traces-' + hour + '.png'));
    const rgba = Buffer.from(source.data);
    const ink = (x, y) => rgba.readUInt32BE((y*source.width + x)*4);
    expect([source.width, source.height]).toEqual([traces.width, traces.height]);
    for (const shot of ['arrows', 'marks']) {
      const [left, top, w, h] = traces.frames[shot];
      expect([w, h]).toEqual([640, 440]);
      for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
        if ((ink(left + x, top + y) & 255) !== 255) throw Error(shot + ' has a hole');
      }
    }
    const [left, top, w, h, count] = traces.frames.flame;
    const drawings = new Set();
    for (let n = 0; n < count; n++) {
      let cel = '';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const color = ink(left + n * (w + 2) + x, top + y);
        expect([0, 255]).toContain(color & 255);
        cel += color + ' ';
      }
      drawings.add(cel);
    }
    expect(drawings.size).toBe(4);
  });
  it('keeps the inscription and the line in view in tall or wide compositions', () => {
    // The point with its three characters, and the chalk line with the nicks under it.
    const evidence = { arrows: [[205, 226], [428, 300]], marks: [[222, 200], [420, 300]] };
    for (const [width, height] of [[280,236],[320,314],[390,571],[375,692],[530,294],[940,360],[1280,432],[1640,480]]) {
      for (const shot of ['arrows', 'marks']) {
        const { scale, w, h, plate: [px, py] } = traceLayout(shot, width, height);
        expect(w * scale).toBeGreaterThanOrEqual(width - .01);
        expect(h * scale).toBeGreaterThanOrEqual(height - .01);
        expect(px <= 0 && py <= 0 && px + 640 >= w && py + 440 >= h, shot + width).toBe(true);
        for (const [x, y] of evidence[shot]) expect(x + px >= 0 && x + px <= w && y + py >= 0 && y + py <= h, shot + ' ' + width).toBe(true);
      }
    }
  });
});

describe('story framing, independent of planning coordinates', () => {
  it('includes both speakers when wide enough and keeps the archer framed in portrait', () => {
    const shot = gateShot('ankle').events.filter(c=>c.type==='camera').at(-1).value;
    for (const [w,h,extents] of [[342,273,[75,363]], [390,530,[213,363]], [1280,429,[75,363]]]) {
      const scale = Math.max(w/480,h/270);
      const subject = gateSubject('ankle',shot,w,scale);
      const z = gateZoom('ankle',subject,w,h,scale);
      for (const x of extents) expect(Math.abs(x-subject.x)*z*scale).toBeLessThan(w/2);
    }
  });
  it.each(['door','water','knock','ankle'])('keeps the key physical detail in %s outside the conversation', id => {
    const camera = gateShot(id).events.filter(c=>c.type==='camera').at(-1).value;
    const points = id === 'ankle' ? [[216,211],[290,218],[297,128]] : [[82,156],[102,169],[172,100],[174,232]];
    for(const [w,h] of [[276,273],[320,247],[390,530],[340,273],[1280,429],[1440,650]]) {
      const scale = Math.max(w/480,h/270);
      const z = gateZoom(id,camera,w,h,scale);
      for (const [x,y] of points) {
        expect(Math.abs(x-camera.x)*z*scale).toBeLessThan(w/2);
        expect(Math.abs(y-camera.y)*z*scale).toBeLessThan(h/2);
      }
    }
  });
});

it('keeps a wide-screen voice off the inscription and the nicks', () => {
  for (const [width, height] of [[844, 287], [568, 222], [1280, 560], [390, 571], [320, 400]]) {
    for (const shot of ['arrows', 'marks']) {
      const box = traceEvidence(shot, width, height);
      const caption = width > height ? { x: 30, y: height * .25, w: 230 * width / 844, h: height * .5, weight: 8 }
        : { x: 40, y: 20, w: width - 80, h: 110, weight: 8 };
      const [w, h] = [Math.min(250, width * .38 + (width < 500 ? 110 : 0)), 82];
      const at = placeSpeech({ width, height, w, h, mouth: { x: -1, y: height * .72, radius: 0 }, avoid: [caption, { ...box, weight: 8 }] });
      const cover = Math.max(0, Math.min(at.x + w, box.x + box.w) - Math.max(at.x, box.x)) * Math.max(0, Math.min(at.y + h, box.y + box.h) - Math.max(at.y, box.y));
      expect(cover / (box.w * box.h), shot + ' ' + width).toBeLessThan(.12);
    }
  }
});
