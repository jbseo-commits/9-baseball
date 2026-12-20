import { Rectangle, Sprite, Texture } from 'pixi.js';
import sheet from '../../../../assets/melee/prologue/gate-iron.json';
import { CLEAT } from './rope.js';

// Centres of the forward boot on the original 160×160 archer cels, row 133.
// These are attachment points, not changes to the actor pivot or the bow.
export const BOOT_X = {
  idle: [58, 59, 58, 58],
  aim: [57, 57, 59, 59, 60, 63],
  attack: [57, 58, 58, 57, 58, 57],
  heavy: [58, 51, 49, 53, 55, 58],
  retreat: [56, 67, 57, 59, 71, 62],
  retreat_attack: [61, 57, 56, 55, 56, 61],
  hurt: [54, 57, 54, 55],
  defeat: [55, 70, 66, 54, 52, 48],
};

export function gateAnkle(archer, time) {
  const { row, i } = archer.cur ?? { row: 'idle', i: 0 };
  const x = BOOT_X[row]?.[i] ?? BOOT_X.idle[0];
  const boot = archer.world(x, 133, time);
  return [Math.round(boot.x), Math.round(boot.y)];
}

// Stable subtextures. A projectile, its embedded counterpart, and the spent
// shafts on the stones share an engraved head, red feathers and an exact tip.
export function gateMetal(source, detailTexture = null) {
  source.scaleMode = 'nearest';
  const frames = Object.fromEntries(Object.entries(sheet.frames).map(([id, cell]) =>
    [id, new Texture({ source, frame: new Rectangle(...cell.frame) })]));
  function make(id, x, y, sx = 1, sy = sx) {
    const s = new Sprite(frames[id]);
    s.pivot.set(...sheet.frames[id].pivot);
    s.position.set(x, y);
    s.scale.set(sx, sy);
    return s;
  }
  const stone = make('stone', 5, 109);
  const doorFace = make('door', 0, 0);
  const doorBrace = make('brace', 1, 49);
  const yoke = make('yoke', 278, 27);
  const nearBell = detailTexture && new Sprite(detailTexture);
  if (nearBell) {
    detailTexture.source.scaleMode = 'nearest';
    nearBell.pivot.set(60, 87);
    nearBell.scale.set(.283);
    nearBell.position.set(278, 63);
    nearBell.visible = false;
  }
  const post = make('post', ...CLEAT);
  const wrap = make('wrap', ...CLEAT);
  const bell = make('bell', 278, 63);
  const clapper = make('clapper', 278, 64);
  const cuff = make('cuff', 0, 0);
  const water = make('water', 110, 218, .72);
  const flight = make('arrow', 0, 0, -.76, -.76);
  const embedded = make('arrow', 0, 0, -.76, -.76);
  const spent = [[166,244,.68],[183,237,.56],[141,242,.54]]
    .map(([x,y,k]) => make('arrow', x, y, k));
  for (const arrow of spent) arrow.tint = 0xb7b6ac;

  function present({ flags, ankle, time, waterAmount, focusBell = false }) {
    if (nearBell) nearBell.visible = focusBell;
    bell.visible = clapper.visible = !nearBell?.visible;
    const taut = flags.tension && !flags.secured;
    clapper.x = 278 + (taut ? Math.round(Math.sin(time * 9)) : 0);
    wrap.visible = !!flags.secured;
    cuff.visible = !flags.cut;
    cuff.position.set(...ankle);
    cuff.tint = taut ? 0xffe6cf : 0xc5d2da;
    water.x = Math.round(110 - 22 * waterAmount);
    water.visible = !flags.open && (!flags.water || waterAmount < .98);
    // The red thread goes behind the small brass loop, eight pixels
    // towards the gate from the centre of the leg.
    return [ankle[0] - 8, ankle[1] + 1];
  }

  return {
    back: [post, yoke, bell, clapper, ...(nearBell ? [nearBell] : []), ...spent],
    front: [cuff, water, flight],
    doorFace, doorBrace, stone, bell, clapper, nearBell,
    embedded, flight, wrap, cuff, water, present,
    release: () => { for (const frame of Object.values(frames)) frame.destroy(false); },
  };
}
