import { placeLayer, ROOT_LAYER } from './stage-layers.js';
import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { MovingProps } from './moving-props.js';
import skyUrl from '../../../assets/melee/stages/layers/sunset-sky.webp';
import nearUrl from '../../../assets/melee/stages/layers/sunset-near.webp';

const limit = (v, a, b) => Math.max(a, Math.min(b, v));

// In the court's local coordinates, undo most of the pan and snap. The
// retained movement keeps the horizon behind the breach on both phones and
// ultrawide monitors. Neither the lamp on the wall nor the paving moves.
export function vistaTransform({ x, y, z }, sx, sy, still) {
  if (still) return { x: 0, y: 0, scale: 1 };
  const scale = limit((1 + .26 * (z - 1)) / z, .81, 1.03);
  return {
    x: 220 * (1 - scale) + limit((x - 240) * .72 - .4 * sx, -38, 38),
    y: 112 * (1 - scale) + limit((y - 150) * .49 - .4 * sy, -12, 14),
    scale,
  };
}

// Four independent crops, pinned to the outer sides of the visible stage.
// The hand and letterbox margins are not part of the camera's travel.
const corners = [
  [0, 0, 160, 58], [389, 0, 91, 120],
  [0, 169, 120, 101], [360, 177, 120, 93],
];

export class SunsetLayers {
  static async load() {
    return Promise.all([Assets.load(skyUrl), Assets.load(nearUrl)]);
  }

  constructor(stage, [sky, near]) {
    this.still = stage.reducedMotion;
    this.vista = new Container();
    this.frame = new Container();
    this.vista.eventMode = this.frame.eventMode = 'none';
    this.vista.label = 'Distant valley';
    this.frame.label = 'Roadside foreground';
    sky.source.scaleMode = near.source.scaleMode = 'nearest';
    // Overscan at the top and sides is never sampled outside the opening
    // in the court. The 191 px paving line always covers the bottom.
    for (const i of [-1, 0, 1]) for (const j of [-1, 0]) {
      const tile = new Sprite(sky);
      tile.scale.set(i ? -1 : 1, j ? -1 : 1);
      tile.position.set(i > 0 ? 2 * sky.width : 0, 0);
      this.vista.addChild(tile);
    }
    // The sun's halo travels with the landscape. Its broken reflection
    // belongs to the wet stones and stays in the court's streak layer.
    this.vista.addChild(stage.ambient.glows[0]);
    // Only the opening in the transparent wall can show the distant sky.
    // Tall phones can see past the top edge of the overscan texture.
    this.aperture = new Graphics().rect(0, 0, 480, 191).fill(0xffffff);
    this.aperture.eventMode = 'none';
    stage.parallax.far.addChildAt(this.aperture, 0);
    stage.parallax.far.addChildAt(this.vista, 0);
    this.vista.mask = this.aperture;
    this.crops = corners.map(rect => new Texture({ source: near.source, frame: new Rectangle(...rect) }));
    this.pieces = this.crops.map((map, i) => {
      const s = new Sprite(map);
      s.anchor.set(i % 2, i < 2 ? 0 : 1);
      this.frame.addChild(s);
      return s;
    });
    placeLayer(stage.root, this.frame, ROOT_LAYER.SUNSET_FRAME);
    if (!this.still && sky.source.resource && near.source.resource) {
      this.props = new MovingProps(stage, this, sky.source.resource, near.source.resource);
    }
  }

  update(stage, cam, sx, sy) {
    this.props?.update(stage.realT);
    const v = vistaTransform(cam, sx, sy, this.still);
    this.vista.position.set(v.x, v.y);
    this.vista.scale.set(v.scale);
    const box = stage.accentBounds;
    if (!box) return;
    const { x, y, w, h } = box;
    const portrait = w < h;
    const travel = this.still ? 0 : limit((240 - cam.x) * .96 + .5 * sx, -31, 31);
    const push = this.still ? 0 : limit((cam.z - 1.3) * 105, -6, 55);
    const lift = this.still ? 0 : limit((cam.y - 150) * .42 - .4 * sy, -9, 11);
    const top = y, bottom = y + h;
    // Never put a decorative object on top of a moving fighter, weapon,
    // target or telegraph. Retreat below the edge on a contact close-up.
    const hx = stage.world.x + stage.hero.view.x * cam.z;
    const ax = stage.world.x + stage.archer.view.x * cam.z;
    const scale = Math.min(1.17, w / (portrait ? 425 : 585));
    for (let i = 0; i < 4; i++) {
      const s = this.pieces[i], side = i % 2 ? 1 : -1, low = i > 1;
      // Keep a little of the hanging chain inside the frame on a normal
      // approach. Release the edge again for a close-up, as for the hilt.
      const crop = i === 1 && this.props
        ? Math.max(1, 4 + .16 * travel + push)
        : Math.max(1, (low ? 9 : 14) + push + travel * side);
      const edge = side < 0 ? x : x + w;
      const clearance = side < 0 ? hx - edge : edge - ax;
      // The exposed hilt is only 24 px wide, the trailing grass at the
      // bottom is much wider. Fade on overlap instead of sliding with a foot.
      // A tall phone has extra framing above and below the combat lane.
      // Keep these corners attached to the physical edge, never the floor.
      const inMargin = low ? bottom - s.texture.height * scale > 260 : top + s.texture.height * scale < 20;
      const reach = inMargin ? 24 : clearance - cam.z * (low ? 62 : 50) - (low ? 28 : 39) * scale + crop;
      s.visible = reach > 1;
      s.position.set(Math.round(edge + side * crop), Math.round(low
        ? bottom + Math.max(1, 9 + push - lift)
        : top - Math.max(1, 6 + push + lift)));
      s.scale.set(scale);
      s.alpha = (low ? .96 : .84) * limit(reach / 24, 0, 1);
    }
  }

  destroy() {
    for (const group of [this.vista, this.frame, this.aperture]) if (!group.destroyed) group.destroy({ children: true });
    this.props?.destroy();
    // The shared atlas source and sky belong to the Assets cache.
    for (const map of this.crops) map.destroy();
  }
}
