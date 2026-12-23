// 첫 전투의 실행 무대 (가안). 계획이 끝나 합이 오가는 동안만 배경을 어둠으로 눌러 두 사람과 검광만 남기고,
// 카메라를 한 걸음 물려 몸보다 큰 궤적이 화면을 가로지르게 한다. 규칙도 시간도 읽기만 하고 바꾸지 않는다.
// 계획 화면에서는 mix가 0이라 이전 그림과 같다. QA: ?stagecut=0 이면 만들지 않는다.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { makeCanvas } from './pixel-layer.js';
import { ROOT_LAYER, placeLayer } from './stage-layers.js';
import { BLOWS, blowsFor, cutShape, easeMix, pullback, sceneTint, shardAt, SHARD_LIFE } from './action-stage-model.js';

const W = 480, H = 270;
const FLOOR = 205; // 어둠이 짙어지기 시작하는 바닥선. 발은 이보다 아래에 놓인다
const COLUMN = 256, GLOW = 128;

function glowCanvas() {
  const c = makeCanvas(GLOW, GLOW), ctx = c.getContext('2d'), r = GLOW / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GLOW, GLOW);
  return c;
}

export class ActionStage {
  constructor(stage) {
    this.stage = stage;
    this.mix = 0;
    this.blows = [];
    this.group = new Container();
    this.shade = new Graphics();
    this.shade.blendMode = 'multiply';
    this.column = makeCanvas(1, COLUMN);
    this.nightMap = Texture.from(this.column, true);
    this.night = new Sprite(this.nightMap);
    // 큰 원을 겹치면 테가 보인다. 부드러운 빛 한 장을 두 사람 뒤에 늘여 쓴다
    this.glowMap = Texture.from(glowCanvas(), true);
    this.halo = new Container();
    this.halos = [[0xff8a3c, .5], [0x7fa6ff, .2]].map(([tint, alpha]) => {
      const s = this.halo.addChild(new Sprite(this.glowMap));
      s.anchor.set(.5); s.tint = tint; s.alpha = alpha; s.blendMode = 'add';
      return s;
    });
    this.back = new Graphics();
    this.front = new Graphics();
    for (const layer of [this.group, this.shade, this.night, this.halo, this.back, this.front]) layer.eventMode = 'none';
    this.group.addChild(this.shade, this.night, this.halo);
    placeLayer(stage.root, this.group, ROOT_LAYER.ACTION_SHADE);
    placeLayer(stage.root, this.back, ROOT_LAYER.ACTION_BACK);
    placeLayer(stage.root, this.front, ROOT_LAYER.ACTION_FRONT);
    this.group.visible = false;
  }

  layout({ x, y, w, h }) {
    this.box = { x, y, w, h };
    // 해가 걸린 지평선만 붉게 남기고 하늘과 바닥은 가라앉힌다. 한 장면에는 빛 색 하나만 둔다.
    this.shade.clear().rect(x, y, w, h).fill(0xb06a70);
    this.night.position.set(x, y);
    this.night.scale.set(w, h / COLUMN);
    const ctx = this.column.getContext('2d');
    const span = ctx.createLinearGradient(0, 0, 0, COLUMN);
    const stop = (at, alpha) => span.addColorStop(Math.min(1, Math.max(0, (at - y) / h)), `rgba(5,4,11,${alpha})`);
    stop(y, .74); stop(Math.max(y, 92), 0); stop(FLOOR - 18, 0); stop(FLOOR + 14, .42); stop(y + h, .92);
    ctx.clearRect(0, 0, 1, COLUMN);
    ctx.fillStyle = span;
    ctx.fillRect(0, 0, 1, COLUMN);
    this.nightMap.source.update();
  }

  reset() {
    this.blows.length = 0;
    this.back.clear();
    this.front.clear();
  }

  /** 카메라가 정한 그림을 바닥선 쪽으로 축소한다. 화면 좌표로만 옮기므로 앞 단계의 초점 계산은 그대로다. */
  frame({ z, x, y }) {
    return pullback({ z, x, y }, this.stage.reducedMotion ? 0 : this.mix, !!this.stage.portraitWidth);
  }

  /** 보이는 접촉 한 번을 큰 궤적 하나로 바꾼다. */
  cue(c, points) {
    if (this.stage.reducedMotion || !this.stage.script) return;
    for (const blow of blowsFor(c, points)) this.blows.push({ ...blow, seed: this.stage.seed % 997, t0: this.stage.realT });
    if (this.blows.length > 10) this.blows.splice(0, this.blows.length - 10);
  }

  update(realDt) {
    const { stage } = this;
    const on = !!stage.script && stage.camera.mode === 'action';
    this.mix = easeMix(this.mix, on, realDt, stage.reducedMotion);
    this.group.visible = this.mix > .002;
    this.group.alpha = this.mix;
    const near = sceneTint(this.mix);
    if (near !== this.near) {
      this.near = near;
      if (stage.gateLayers) stage.gateLayers.frame.tint = near;
      stage.parallax.front.tint = near;
      stage.ambient.reflections.alpha = 1 - .62 * this.mix;
    }
    this.drawHalo();
    this.drawBlows();
  }

  // 적의 어두운 옷이 성벽에 묻히지 않도록 몸 뒤에만 노을 한 줌을 둔다
  drawHalo() {
    const { world, archer, hero } = this.stage;
    if (!this.group.visible || !archer) return;
    [archer, hero].forEach((a, i) => {
      const s = this.halos[i], size = 210 * a.k * world.scale.x / GLOW;
      s.position.set(world.x + a.view.x * world.scale.x, world.y + (a.y - 58 * a.k) * world.scale.y);
      s.scale.set(size, size * 1.1);
    });
  }

  drawBlows() {
    this.back.clear();
    this.front.clear();
    if (!this.blows.length) return;
    const { world } = this.stage;
    const speed = Math.max(1, this.stage.speed ?? 1);
    const now = this.stage.realT;
    this.blows = this.blows.filter(b => (now - b.t0) * speed < SHARD_LIFE);
    for (const b of this.blows) {
      const kind = BLOWS[b.kind];
      const age = (now - b.t0) * speed;
      const px = world.x + b.x * world.scale.x, py = world.y + b.y * world.scale.y;
      for (const cut of kind.cuts) {
        const g = cut.over ? this.front : this.back;
        const shape = cutShape(cut, age, b.dir ?? 1);
        if (!shape) continue;
        const at = pts => pts.map((v, i) => Math.round(v + (i % 2 ? py : px)));
        g.poly(at(shape.edge)).fill({ color: kind.ink, alpha: shape.alpha * .92 });
        g.poly(at(shape.body)).fill({ color: kind.color, alpha: shape.alpha });
        if (shape.core) g.poly(at(shape.core)).fill({ color: kind.core, alpha: shape.alpha });
      }
      for (let i = 0; i < kind.shards; i++) {
        const s = shardAt(kind, i, age, b.seed, b.dir ?? 1);
        if (!s) continue;
        this.front.poly(s.points.map((v, k) => Math.round(v + (k % 2 ? py : px)))).fill({ color: i % 3 ? kind.color : kind.core, alpha: s.alpha });
      }
    }
  }

  destroy() {
    for (const layer of [this.group, this.back, this.front]) if (!layer.destroyed) layer.destroy({ children: true });
    this.nightMap.destroy(true);
    this.glowMap.destroy(true);
  }
}

export const stageBox = { x: 0, y: 0, w: W, h: H };
