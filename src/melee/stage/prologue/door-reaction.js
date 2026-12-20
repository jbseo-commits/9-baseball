import { Container, Graphics, Sprite, Texture, Rectangle } from 'pixi.js';
import sheet from '../../../../assets/melee/prologue/yeon-at-door.json';
import { WARNING } from './direction.js';

// Durations are sec from the shot's start. The loose, the tip and the wood
// sound use StoryClock time, including on a device that misses a frame.
export function doorMoment(time) {
  if (!(time >= WARNING.close && time < WARNING.end)) return null;
  const t = time - WARNING.hit;
  const pose = t < -.09 ? 0 : t < 0 ? 1 : t < .07 ? 2 : t < .18 ? 3 :
    t < .32 ? 4 : t < .45 ? 5 : t < .61 ? 6 : 7;
  const flex = t < .035 ? 0 : t < .085 ? 1 : t < .135 ? 2 : t < .19 ? 3 :
    t < .245 ? 4 : t < .31 ? 5 : t < .41 ? 6 : 7;
  const chips = t < 0 ? null : t < .045 ? 0 : t < .11 ? 1 : t < .21 ? 2 :
    t < .34 ? 3 : t < .47 ? 4 : t < .645 ? 5 : t < .825 ? 6 : 7;
  const dx = Math.max(0, Math.round(-t * 1040));
  return { pose, flex, chips, x: sheet.impact[0] + dx, y: sheet.impact[1] - Math.round(dx * .21) };
}

export function doorScale(w, h) {
  // At the extremes, keep the complete iron block and the fingertips in
  // view. The outer arches are the only parts that may be cropped away.
  return Math.max(w/484, h/396, Math.min(w/168, h/138));
}

export function makeDoorReaction(source) {
  source.scaleMode = 'nearest';
  const textures = Object.fromEntries(Object.entries(sheet.frames).map(([id,[x,y,w,h,n]]) => [
    id, Array.from({ length: n }, (_,i) => new Texture({
      source, frame: new Rectangle(x+(w+2)*i, y, w, h),
    })),
  ]));
  const layer = new Container();
  layer.visible = false;
  layer.pivot.set(...sheet.centre);
  layer.eventMode = 'none';
  layer.addChild(new Graphics().rect(20, -3, 143, 148).fill(0x0d111d));
  const place = (name, point) => {
    const sprite = new Sprite(textures[name][0]);
    sprite.position.set(...point);
    layer.addChild(sprite);
    return sprite;
  };
  const yeon = place('yeon',[0,0]);
  place('door',sheet.door);
  const hand = place('hand',sheet.hand);
  const arrow = place('arrow',sheet.impact);
  const chips = place('chips',sheet.impact);
  arrow.pivot.set(...sheet.tip);
  chips.pivot.set(...sheet.shards);
  return {
    layer,
    draw(moment, w, h) {
      layer.visible = !!moment;
      if (!moment) return;
      layer.scale.set(doorScale(w,h));
      yeon.texture = textures.yeon[moment.pose];
      hand.texture = textures.hand[moment.pose];
      arrow.texture = textures.arrow[moment.flex];
      arrow.position.set(moment.x,moment.y);
      chips.visible = moment.chips != null;
      if (chips.visible) chips.texture = textures.chips[moment.chips];
    },
    release() {
      layer.destroy({ children: true });
      for (const row of Object.values(textures)) for (const frame of row) frame.destroy(false);
    },
  };
}
