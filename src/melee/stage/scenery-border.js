import { Sprite, Texture } from 'pixi.js';
import { makeCanvas } from './pixel-layer.js';
import { massAt, massPresetFor } from './value-mass-model.js';
import { reflectionRow } from './battle-frame.js';

// The centre remains the live painted stage, including its animated props.
// Only extend the backdrop. The extra pixels live in the same camera band
// as the floor and are made once, never from a screenshot of the actors.
export const SIDE = 240;
const SKY = 96, BELOW = 180;
const ink = color => '#' + color.toString(16).padStart(6, '0');

// On the western edge the wheel is only 24 px from the seam. Extend
// the tree's bark and the eastern masonry, never a mirrored cart or arch.
// At pavement height the painted stones can continue all the way across.
function gateWings(g, source, W, floor) {
  g.save();
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? 0 : W;
    // The last sliver of the wall and bark is enough to connect the
    // painting to the shadow. Vary the course and depth of the edge.
    g.fillStyle = '#0c101c';
    g.fillRect(x, 0, sign * SIDE, floor);
    for (let y = 0; y < floor; y++) {
      const reach = sign < 0
        ? Math.round(15 + 5 * Math.sin(y * .11) + 2 * Math.sin(y * .43))
        : 13 + Math.floor(y / 14) % 3;
      const part = sign < 0 ? 0 : W - reach;
      g.save();
      g.translate(x, 0);
      g.scale(-1, 1);
      g.drawImage(source, part, y, reach, 1, sign < 0 ? 0 : -reach, y, reach, 1);
      g.restore();
    }
    // Extend the canopy and let a dark silhouette of ivy spill over the
    // base of the shadow. The wheel and hanging standard stay unique.
    if (sign < 0) {
      g.drawImage(source, 18, 0, 114, 51, -126, 0, 114, 51);
      g.drawImage(source, 0, 137, 21, 54, -34, floor - 54, 21, 54);
    }
    const shade = g.createLinearGradient(x, 0, x + sign * 80, 0);
    shade.addColorStop(0, '#0c0f1a00');
    shade.addColorStop(.17, '#0c0f1adb');
    shade.addColorStop(1, '#0c0f1aff');
    g.fillStyle = shade;
    g.fillRect(x, 0, sign * SIDE, floor);
  }
  g.restore();
}

export function sceneryBorder(texture, key, W, H, useMass, sunset = null, sky = null) {
  const source = texture.source.resource;
  const preset = massPresetFor(key);
  const color = ink(preset?.frame ?? 0x080d14);
  const width = W + 2 * SIDE;
  const canvas = makeCanvas(width, SKY + H + BELOW);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const strip = makeCanvas(width, H);
  const g = strip.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.translate(SIDE, 0);
  // Preserve sky colour in the feathered extension above a transparent
  // court. The centre is cleared below for the independently moving sky.
  if (sky) g.drawImage(sky.source.resource, 0, 0, W, H);
  g.drawImage(source, 0, 0, W, H);
  g.save();
  g.scale(-1, 1);
  g.drawImage(source, 0, 0, W, H);
  g.drawImage(source, -2 * W, 0, W, H);
  g.restore();

  if (sunset) gateWings(g, source, W, sunset.recipe.groundY);

  // Match the painted edge's own light level. The two sides are not
  // interchangeable (a furnace mouth and a moon have different falloffs).
  for (let y = 0; y < H; y++) {
    for (const right of [false, true]) {
      const x = right ? W - 1 : 0;
      const left = right ? W : -SIDE;
      const shade = useMass && preset ? massAt(preset, x, y, W) : { haze: 0, frame: 0 };
      g.globalAlpha = shade.haze;
      g.fillStyle = ink(preset?.haze ?? 0);
      g.fillRect(left, y, SIDE, 1);
      g.globalAlpha = shade.frame;
      g.fillStyle = color;
      g.fillRect(left, y, SIDE, 1);
    }
  }
  g.globalAlpha = 1;
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : W;
    const grad = g.createLinearGradient(x, 0, x + SIDE * side, 0);
    grad.addColorStop(0, color + '00');
    grad.addColorStop(.46, color + '80');
    grad.addColorStop(1, color);
    g.fillStyle = grad;
    g.fillRect(x, 0, SIDE * side, H);
  }

  // Carry the scene's own value treatment into the sky and the reflection.
  // Their first scanlines share the exact colours of the painted edge.
  if (useMass && preset) {
    g.fillStyle = color;
    for (let x = 0; x < W; x++) {
      g.globalAlpha = massAt(preset, x, 0, W).frame;
      g.fillRect(x, 0, 1, 3);
      g.globalAlpha = massAt(preset, x, H - 1, W).frame;
      g.fillRect(x, H - 3, 1, 3);
    }
  }
  ctx.drawImage(strip, 0, SKY);
  // A narrow, low-contrast canopy over the top of the board. Never
  // duplicate a moon or stage landmark above the health bars.
  for (let y = 0; y < SKY; y++) {
    ctx.globalAlpha = .86 * Math.max(0, 1 - y / 20) ** 2 + .14 * (1 - y / SKY) ** 2;
    ctx.drawImage(strip, 0, Math.min(2, Math.floor(y / 6)), width, 1, 0, SKY - 1 - y, width, 1);
  }
  for (let y = 0; y < BELOW; y++) {
    const { source: row, drift, opacity } = reflectionRow(y, H);
    ctx.globalAlpha = opacity + .72 * Math.max(0, 1 - y / 9) ** 2;
    ctx.drawImage(strip, 0, row, width, 1, drift, SKY + H + y, width, 1);
  }
  // Leave a one-pixel bleed under the art. Adjacent quads can otherwise
  // round apart during the camera's fractional translations.
  ctx.clearRect(SIDE + 1, SKY + 1, W - 2, H - 2);
  const map = Texture.from(canvas);
  map.source.scaleMode = 'nearest';
  const sprite = new Sprite(map);
  sprite.eventMode = 'none';
  sprite.position.set(-SIDE, -SKY);
  return sprite;
}
