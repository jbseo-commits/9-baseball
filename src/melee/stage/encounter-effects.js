import { Graphics } from 'pixi.js';
import { drawChain, drawReflectionGuide, drawShot, pathAt } from './projectile-art.js';
import { contactPose } from './timeline.js';

function diamond(g, x, y, w, h) {
  return g.moveTo(x, y - h).lineTo(x + w, y).lineTo(x, y + h).lineTo(x - w, y).closePath();
}

function drawGround(g, x, y, pattern, strength, active) {
  const color = active ? 0xffd2ad : 0xe8ae90;
  const alpha = strength * (active ? 1 : 0.8);
  for (const zone of pattern.zones) {
    const px = x + (zone % 3 - 1) * 14;
    if (pattern.travel === 'ring') {
      g.ellipse(px, y, 15, 6).stroke({ color, width: 1.5, alpha });
      g.ellipse(px, y, 9, 4).stroke({ color, width: 1, alpha });
    } else if (pattern.travel === 'cross') {
      g.moveTo(px - 11, y - 6).lineTo(px + 11, y + 6).moveTo(px - 11, y + 6).lineTo(px + 11, y - 6).stroke({ color, width: 2, alpha });
    } else if (pattern.travel === 'ridge') {
      g.moveTo(px - 14, y + 4).lineTo(px - 4, y - 4).lineTo(px + 4, y + 2).lineTo(px + 14, y - 5).stroke({ color, width: 2, alpha });
    } else {
      diamond(g, px, y, 14, 7).stroke({ color, width: 2, alpha });
    }
    if (active) {
      g.moveTo(px - 10, y + 1).lineTo(px - 2, y - 17 * strength).lineTo(px + 1, y - 6).lineTo(px + 9, y - 12 * strength)
        .lineTo(px + 7, y + 2).closePath().fill({ color, alpha: alpha * 0.8 });
    }
  }
}

export class EncounterEffects {
  constructor(stage) {
    this.stage = stage;
    this.ground = new Graphics();
    this.air = new Graphics();
    this.behind = new Graphics();
    this.clear();
  }

  clear() {
    this.arms = [];
    this.marked = null;
    this.previousTarget = null;
    this.guide = null;
    this.fixture = null;
    this.ground.clear();
    this.air.clear();
    this.behind.clear();
  }

  launch(cue, t) {
    const { pattern, socket, returning } = cue.visual;
    const origin = this.stage.archer.world(...socket.point, t);
    const body = this.stage.hero;
    let from = origin;
    if (cue.back) from = this.stage.wardPoint(cue.zone, t);
    else if (returning && this.previousTarget) from = this.previousTarget(t);
    let target;
    if (cue.back) target = () => this.stage.archerPoint('chest');
    else if (cue.ground) target = () => ({ x: this.marked?.x ?? body.x, y: body.y + 1 });
    else {
      if (cue.kind === 'hit') {
        const point = body.art.socketsStart(contactPose('hit', cue.zone))[cue.zone];
        target = (time) => body.world(point.x, point.y, time);
      } else target = (time) => this.stage.wardPoint(cue.zone, time);
      this.previousTarget = target;
    }
    const contactMs = returning ? pattern.secondContactMs : pattern.flightMs;
    const retract = !cue.more && !cue.back ? Math.max(0, ((pattern.reattachMs ?? 0) - contactMs) / 1000) : 0;
    this.arms.push({ cue, pattern, t, from, target, retract });
  }

  prepare(cue, t) {
    const { pattern, dur } = cue;
    if (cue.type === 'aimGuide') this.guide = { pattern, end: t + dur };
    else this.fixture = { pattern, end: t + dur, press: t + pattern.tellSeconds + pattern.releases[0].at };
  }

  mark(cue, t) {
    this.marked = { x: this.stage.hero.x, y: this.stage.hero.y + 1, pattern: cue.pattern, t, dur: cue.dur };
  }

  burst(cue, t) {
    if (this.marked) Object.assign(this.marked, { t, dur: cue.dur, active: true });
  }

  draw(t) {
    this.ground.clear();
    this.air.clear();
    this.behind.clear();
    if (this.marked) {
      const m = this.marked;
      const k = (t - m.t) / m.dur;
      if (k > 1) this.marked = null;
      else drawGround(this.ground, m.x, m.y, m.pattern, m.active ? 1 - k * 0.8 : 0.4 + k * 0.6, m.active);
    } else if (!this.stage.script && this.stage.state?.phase === 'plan') {
      const ground = this.stage.state.intent.shots.find((shot) => shot.ground);
      if (ground) drawGround(this.ground, this.stage.hero.x, this.stage.hero.y + 1, ground.visual.pattern, 0.75, false);
    }
    if (this.guide && t <= this.guide.end) {
      const { pattern } = this.guide;
      const origin = this.stage.archer.world(...pattern.releases[0].point, t);
      drawReflectionGuide(this.air, origin, this.stage.zonePoint(pattern.zones[0]), pattern.displayShot.ink ?? pattern.ink);
    }
    if (this.fixture && t <= this.fixture.end) {
      const { pattern, press } = this.fixture;
      const { x, y } = this.stage.archer.world(...pattern.releases[0].point, t);
      const down = t >= press && t < press + 0.19;
      this.ground.poly([x - 7, y + 2, x - 5, y - 2, x + 5, y - 2, x + 7, y + 2]).fill(0x302628);
      this.ground.rect(x - 4, y - 2, 8, 2).fill(down ? 0xefb56e : 0x876b56);
      if (!down) this.ground.rect(x - 2, y - 4, 4, 2).fill(0xbda68b);
    }
    this.arms = this.arms.filter(({ cue, pattern, t: start, from, target, retract }) => {
      const to = target(t);
      const u = Math.max(0, (t - start) / cue.dur);
      if (u >= 1 && t - start >= cue.dur + retract) return false;
      const travel = cue.ground ? 'slide' : cue.back ? 'straight' : pattern.travel;
      const tether = retract || cue.more ? this.stage.archerPoint('tether') : null;
      let front = pathAt(from, to, travel, u);
      let back = pathAt(from, to, travel, u - 0.06);
      if (cue.visual.returning && u < 1) front = { x: front.x + 19 * Math.sin(Math.PI * u), y: front.y - 8 * Math.sin(Math.PI * u) };
      if (u >= 1 && tether) {
        front = pathAt(to, tether, 'return', (t - start - cue.dur) / retract);
        back = to;
      }
      const layer = !cue.ground && cue.kind !== 'hit' && this.stage.wardRear(cue.zone) ? this.behind : this.air;
      if (tether) drawChain(layer, tether, front, u);
      drawShot(layer, front, u === 0 ? { x: front.x + 1, y: front.y } : back, pattern, cue.red && !cue.back);
      return true;
    });
  }
}
