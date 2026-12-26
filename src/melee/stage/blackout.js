// 암전 연출 (작가 요청 2026-12-26 "이대로 아트를 자연스럽게 살릴 방법"): 받은 영상을 오려 내지 않고 그대로 튼다.
// 영상의 배경은 처음부터 끝까지 한 색이다. 무대를 그 색으로 덮으면 이음매가 없고, 빛과 연기와 꽃잎이 원본대로 남는다.
// 적은 그 위에 서고, 피해와 숫자와 흔들림은 게임이 그린다. 시각은 stage/climax.js가 정한다.
import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import soar from '../../../assets/melee/reel/hero-soar-dark.webp';
import soarGlare from '../../../assets/melee/reel/hero-soar-glare.webp';
import { WORLD_LAYER, placeLayer } from './stage-layers.js';

const SIZE = 360, COLS = 8, CELL = 180, FOOT = [83, 162], FPS = 24;
const NIGHT = 0x151520;
// 영상의 바닥이 밝아지는 띠, 위에서 128번째 줄부터 발 높이까지
const FLOOR = ["#141421", "#141422", "#151423", "#151525", "#161525", "#161526", "#161526", "#151626", "#141626", "#151727", "#171727", "#191a2a", "#1a1c2c", "#1a1c2c", "#1a1c2c", "#1a1c2c", "#1a1c2c", "#1a1c2c", "#1b1d2d", "#1b1d2d", "#1b1c2e", "#1c1e2e", "#1e1d2f", "#1f1e30", "#1f1e30", "#1f1f30", "#1f1f31", "#1f2132", "#1f1f32", "#1f1f32", "#212235", "#212235", "#212335", "#212335", "#212335"];
/** first..last: 원본의 장 번호, hit: 찌르는 장, end: 이 장부터 싸움 자세와 이어진다 */
export const DARK_FILMS = { hero: { url: soar, glare: soarGlare, first: 137, hit: 151, end: 184, last: 191 } };
export const darkSpan = film => ({ wind: (film.hit - film.first) / FPS, cut: (film.end - film.hit) / FPS, out: .28 });
const GLARE = { size: 180, cols: 5, count: 20 }; // 적의 앞에서 번지는 빛 (scripts/melee-dark-film.py)
const clamp = v => Math.max(0, Math.min(1, v));

/** 찌르기(hit)를 기준으로 지금 보일 장. 뛰어오르는 동안은 그 시간에 맞추고, 닿은 뒤는 원본 속도다 */
export function darkFrame(film, age, wind) {
  const n = age < 0 ? film.hit + age / wind * (film.hit - film.first) : film.hit + age * FPS;
  return Math.max(film.first, Math.min(film.last, Math.floor(n + 1e-6)));
}

/** 막이 덮인 정도 0..1. 뛰어오르기 직전에 덮고, 자세가 돌아오면 걷는다 */
export function darkness(film, age, wind) {
  const { cut, out } = darkSpan(film);
  return Math.min(clamp((age + wind + .1) / .16), clamp((cut + out - age) / out));
}

export class Blackout {
  constructor(stage, film, texture, glare) {
    Object.assign(this, { stage, film });
    this.frames = Array.from({ length: film.last - film.first + 1 }, (_, i) => new Texture({ source: texture.source,
      frame: new Rectangle(i % COLS * SIZE, Math.floor(i / COLS) * SIZE, SIZE, SIZE) }));
    this.glares = Array.from({ length: GLARE.count }, (_, i) => new Texture({ source: glare.source,
      frame: new Rectangle(i % GLARE.cols * GLARE.size, Math.floor(i / GLARE.cols) * GLARE.size, GLARE.size, GLARE.size) }));
    this.cover = new Container();
    const g = new Graphics().rect(-900, -900, 1800, 1800).fill(NIGHT);
    FLOOR.forEach((c, i) => g.rect(-900, 128 + i - FOOT[1], 1800, 1.2).fill(c));
    g.rect(-900, 0, 1800, 900).fill(FLOOR.at(-1));
    this.cover.addChild(g);
    this.picture = new Sprite(this.frames[0]);
    this.picture.anchor.set(FOOT[0] / CELL, FOOT[1] / CELL);
    this.glare = new Sprite(this.glares[0]); // 찌르는 빛은 적의 앞에서도 번진다
    this.glare.anchor.set(FOOT[0] / CELL, FOOT[1] / CELL);
    this.glare.blendMode = 'add';
    this.shade = new Graphics().ellipse(0, 0, 21, 3.4).fill({ color: 0x07070d, alpha: .7 });
    this.layer = new Container();
    this.layer.addChild(this.picture, this.shade);
    placeLayer(stage.world, this.cover, WORLD_LAYER.FX_BACK_LIGHT + 1);
    placeLayer(stage.world, this.layer, WORLD_LAYER.ENEMY - 1);
    placeLayer(stage.world, this.glare, WORLD_LAYER.ENEMY + 1);
    this.reset();
  }

  /** at: 찌르는 시각(배우 시계), wind: 뛰어오르는 데 쓰는 시간 */
  start(at, wind) { this.play = { at, wind }; }

  reset() {
    this.play = null;
    this.cover.visible = this.layer.visible = this.glare.visible = false;
    this.veil(0);
  }

  /** 무대 앞쪽 층과 주인공 그림을 막만큼 거둔다 */
  veil(k) {
    const { parallax, depth, hero, actionStage, gateLayers } = this.stage;
    for (const front of [gateLayers?.frame, parallax?.front, depth?.near, actionStage?.front, this.stage.fogFront, this.stage.ghostLayer]) {
      if (!front) continue;
      if (k > 0) { front.darkAlpha ??= front.alpha; front.alpha = front.darkAlpha * (1 - k); }
      else if (front.darkAlpha != null) { front.alpha = front.darkAlpha; front.darkAlpha = null; }
    }
    if (hero?.view) hero.view.alpha = 1;
  }

  update(t) {
    if (!this.play) return;
    const { hero, archer } = this.stage, { at, wind } = this.play, age = t - at, { cut, out } = darkSpan(this.film);
    if (age > cut + out) { this.reset(); return; }
    const k = darkness(this.film, age, wind);
    this.cover.visible = this.layer.visible = k > 0;
    this.veil(k);
    if (!k) return;
    const s = hero.k, x = hero.x + (hero.hold?.dx ?? 0) + this.slide(age);
    // 막이 거의 덮인 뒤에 영상으로 바꾸고, 걷히기 전에 되돌린다. 함께 옅어지면 영상의 네모난 가장자리가 보인다
    const shown = clamp((k - .7) / .3);
    this.cover.alpha = k;
    this.layer.alpha = shown;
    this.cover.position.set(x, hero.y);
    this.cover.scale.set(s);
    this.picture.texture = this.frames[darkFrame(this.film, age, wind) - this.film.first];
    this.picture.position.set(x, hero.y);
    this.picture.scale.set(s * CELL / SIZE);
    const beat = Math.floor(age * FPS);
    this.glare.visible = age >= 0 && beat < this.glares.length;
    if (this.glare.visible) {
      this.glare.texture = this.glares[beat];
      this.glare.position.copyFrom(this.picture.position);
      this.glare.scale.set(s * CELL / GLARE.size);
      this.glare.alpha = .9 * Math.min(1, (this.glares.length / FPS - age) / .35);
    }
    this.shade.position.set(archer.laneX, archer.y);
    hero.view.alpha = 1 - shown;
  }

  /** 찌르는 순간 적에게 파고들고, 자세를 되찾으며 제자리로 온다 */
  slide(age) {
    const { cut } = darkSpan(this.film);
    return 10 * Math.min(clamp((age + .1) / .1), clamp((cut - age) / .5));
  }
}
