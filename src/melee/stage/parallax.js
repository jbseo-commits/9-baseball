// The arena's depth bands in Pixi: the layer plan's midground props, tile-scrolled atmosphere and foreground
// framing around the combat plane, each band following the camera by its own z (see parallax-model.js).
// Everything here is scenery: no band takes pointer input, and all art samples nearest so pixels stay square.
import { Assets, Container, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import { BANDS, bodyBox, overlaps, veilAlpha, bandTransform, stageRecipe } from './parallax-model.js';

const urls = import.meta.glob(['../../../assets/melee/stages/layers/*.webp', '../../../assets/melee/stages/prop-*.webp'],
  { eager: true, import: 'default', query: '?url' });
const urlOf = (file) => urls[`../../../${file}`];

const PROP_FPS = 8;

// These masonry paintings end on a straight cut. Only the last plain stone rows are safe
// to continue (the pillar's chain ends at y=168, the gargoyle's carved lip at y=85).
const STONE_ROWS = { 'fg-arch-pillar': 40, 'fg-gargoyle': 24, 'fg-castle-battlement': 32 };

function band() {
  const c = new Container();
  c.eventMode = 'none';
  c.interactiveChildren = false;
  return c;
}

async function texture(file) {
  const url = urlOf(file);
  if (!url) throw new Error(`no layer art for ${file}`);
  const t = await Assets.load(url);
  t.source.scaleMode = 'nearest';
  return t;
}

export class ParallaxStage {
  /** Load one backdrop's layers. far: the painted backdrop and what is drawn on it (keeps its place in the world). */
  static async create(backdropKey, opts) {
    const recipe = stageRecipe(backdropKey);
    const load = (list) => Promise.all(list.map((l) => texture(l.file)));
    const [mid, fg, fx, props] = await Promise.all([load(recipe.mid), load(recipe.fg), load(recipe.fx), load(recipe.props)]);
    return new ParallaxStage(recipe, { mid, fg, fx, props }, opts);
  }

  constructor(recipe, tex, { W = 480, H = 270, reducedMotion = false } = {}) {
    this.recipe = recipe;
    this.W = W; this.H = H;
    this.reducedMotion = reducedMotion;
    this.far = band();
    // Props light the painting's own lamps and fires, so they ride the far band and sit over the painted ones.
    this.farProps = new Container();
    this.farProps.eventMode = 'none';
    this.mid = band();
    this.atmos = band();
    this.front = band();
    this.textures = [];
    const sprite = (t, x, y, parent) => { const s = new Sprite(t); s.position.set(Math.round(x), Math.round(y)); parent.addChild(s); return s; };
    // cloth and chains hang from their top edge and stir in the wind (a skew of a fraction of a px at the hem)
    this.swayers = [];
    recipe.mid.forEach((l, i) => {
      const s = sprite(tex.mid[i], l.x, l.y, l.grounded ? this.farProps : this.mid);
      if (!l.grounded && /banner|chain|cage|lantern/.test(l.id)) {
        s.anchor.set(0.5, 0); s.position.set(Math.round(l.x + s.width / 2), Math.round(l.y));
        this.swayers.push({ s, phase: i * 2.1, amp: /banner/.test(l.id) ? 0.022 : 0.012 });
      }
    });
    this.props = recipe.props.map((p, i) => {
      const sheet = tex.props[i];
      const fw = sheet.width / 4;
      const frames = [0, 1, 2, 3].map((f) => new Texture({ source: sheet.source, frame: new Rectangle(f * fw, 0, fw, sheet.height) }));
      this.textures.push(...frames);
      const s = sprite(frames[0], p.x, p.y, this.farProps);
      // The lantern sheet is a flat glow card: added over the painted lantern it reads as its flame breathing.
      if (p.prop === 'ashLantern') { s.blendMode = 'add'; s.alpha = 0.55; }
      return { s, frames, phase: i * 1.7 };
    });
    this.fx = recipe.fx.map((l, i) => {
      const t = tex.fx[i];
      if (l.kind === 'rays') {
        const s = sprite(t, 0, 0, this.atmos);
        s.blendMode = 'add';
        return { kind: l.kind, s };
      }
      // fog hugs the floor and drifts sideways; the rain sheet covers the view and falls
      const s = new TilingSprite({ texture: t, width: W + 64, height: t.height });
      s.position.set(-32, l.kind === 'fog' ? recipe.groundY - t.height + 18 : 0);
      s.alpha = l.kind === 'fog' ? 0.55 : 0.42;
      this.atmos.addChild(s);
      return { kind: l.kind, s, sx: 0, sy: 0 };
    });
    this.fgSprites = recipe.fg.map(({ id, x, y }, i) => {
      const art = tex.fg[i], rows = STONE_ROWS[id];
      if (!rows) return sprite(art, x, y, this.front);
      // One tint, veil and transform for the whole column. Alternate the cut edge at native
      // pixel size so adjoining rows match through the camera dip and the raised desktop stage.
      const column = this.front.addChild(band());
      column.position.set(x, y);
      sprite(art, 0, 0, column);
      const frame = new Rectangle(art.frame.x, art.frame.y + art.height - rows, art.width, rows);
      const foot = new Texture({ source: art.source, frame });
      this.textures.push(foot);
      for (let top = art.height; y + top < H + 64; top += rows * 2) {
        sprite(foot, 0, top + rows, column).scale.y = -1;
        sprite(foot, 0, top + rows, column);
      }
      return column;
    });
  }

  /** Veils each foreground piece that stands in front of a fighter, so framing never hides a body or a blow. */
  occlude(fighterBounds, dt) {
    const bodies = fighterBounds.map(bodyBox);
    for (const s of this.fgSprites) {
      if (s.destroyed) continue;
      const b = s.getBounds();
      s.alpha = veilAlpha(s.alpha, bodies.some((body) => overlaps(b, body)), dt);
    }
  }

  /** Bands that sit below the combat plane, back to front, and the one above it. */
  get behind() { return [this.mid, this.atmos]; }

  update(t, realDt, cam, sx = 0, sy = 0) {
    const time = this.reducedMotion ? 0 : t;
    for (const w of this.swayers) w.s.skew.x = this.reducedMotion ? 0 : w.amp * Math.sin(t * 1.1 + w.phase) + w.amp * 0.35 * Math.sin(t * 2.9 + w.phase);
    for (const p of this.props) p.s.texture = p.frames[Math.floor(time * PROP_FPS + p.phase) % 4];
    for (const f of this.fx) {
      if (this.reducedMotion) continue;
      if (f.kind === 'fog') {
        f.sx = (f.sx ?? 0) - 9 * realDt;
        f.s.tilePosition.x = Math.round(f.sx);
      } else if (f.kind === 'rain') {
        f.sy = (f.sy ?? 0) + 210 * realDt;
        f.sx = (f.sx ?? 0) - 36 * realDt;
        f.s.tilePosition.set(Math.round(f.sx), Math.round(f.sy));
      }
      else if (f.kind === 'rays') f.s.alpha = 0.55 + 0.12 * Math.sin(t * 0.7);
    }
    // the painted backdrop carries the floor the fighters stand on: it keeps the combat plane's pan and zoom,
    // and only its shake is damped by the far band's z
    this.place(this.far, bandTransform(cam, BANDS.farBase, sx, sy, this.W, this.H, false));
    this.place(this.mid, bandTransform(cam, BANDS.midgroundProps, sx, sy, this.W, this.H));
    this.place(this.atmos, bandTransform(cam, BANDS.atmosphericFx, sx, sy, this.W, this.H));
    this.place(this.front, bandTransform(cam, BANDS.foregroundFraming, sx, sy, this.W, this.H));
  }

  place(c, { scale, x, y }) {
    c.scale.set(scale);
    c.position.set(Math.round(x), Math.round(y));
  }

  destroy() {
    // the stage's app may have destroyed the bands already (they hang under its root)
    for (const c of [this.far, this.mid, this.atmos, this.front]) if (!c.destroyed) c.destroy({ children: true });
    for (const t of this.textures) t.destroy();
    this.textures = [];
  }
}
