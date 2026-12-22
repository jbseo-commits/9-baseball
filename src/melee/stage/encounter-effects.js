import { returnPath } from './echo-steps.js';
import { Graphics } from 'pixi.js';
import { drawChain, drawReflectionGuide, drawShot, pathAt, shotMaterial } from './projectile-art.js';
import { drawGround } from './ground-art.js';
import { materialBreak, materialFlight, materialStyle } from './projectile-trails.js';
import { contactPose } from './timeline.js';
import { aimAtBody, interceptShot } from './interception.js';
import { WARD_DEFLECT } from '../art/wards.js';
import { liveShots } from '../ui/zone-forecast.js';
import { resolveOrdnanceLayer } from './stage-layers.js';

// The release light points at the exposed body even when the extended
// guard would be on the far side of the launch socket.
export function flightTarget(stage, cue) {
  const body = stage.hero;
  if (cue.back) return () => stage.archerPoint('chest');
  if (cue.ground) return () => ({ x: stage.ordnance?.marked?.x ?? body.x, y: body.y + 1 });
  if (cue.kind === 'hit') {
    const point = body.art.socketsStart(contactPose('hit', cue.zone))[cue.zone];
    return time => body.world(point.x, point.y, time);
  }
  if (cue.type === 'releaseTell' || stage.heroArt?.liveDefense?.[cue.zone]?.guard) {
    return time => aimAtBody(stage, cue.zone, time) ?? stage.wardPoint(cue.zone, time, cue.contactPose);
  }
  return time => stage.wardPoint(cue.zone, time, cue.contactPose ?? null);
}

// One path for the stamp, its tangent and the coloured trail. A hook's
// second strike bows away from the first impact before coming back in.
export function materialPath(arm, to) {
  const { cue, from, intercept, pattern } = arm;
  const travel = cue.ground ? 'slide' : cue.back ? 'straight' : pattern.travel;
  return v => {
    const u = Math.min(1, Math.max(0, v));
    const point = intercept ? pathAt(from, intercept.aim, u * intercept.stop, travel) : pathAt(from, to, u, travel);
    if (cue.back && cue.echo) return returnPath(point, u, cue.echo);
    if (!cue.visual.returning || u === 0 || u === 1) return point;
    const bend = Math.sin(Math.PI * u);
    return { x: point.x + 19 * bend, y: point.y - 8 * bend };
  };
}

// A segmented taper follows the material's own path. The leading stamp
// stays opaque, even for fast curved shots crossing a bright background.
function materialWake(layer, along, u, cue, ink) {
  const color = cue.back ? 0x5af2db : cue.red ? 0xff2850 : ink;
  const span = Math.min(u, cue.red ? .39 : .29);
  if (span <= 0) return;
  const points = Array.from({ length: 8 }, (_, i) => along(u - span * i / 7));
  const length = Math.hypot(points[0].x - points[7].x, points[0].y - points[7].y);
  if (length < 5) return;
  const size = Math.min(1, length / 44) * (cue.red && !cue.back ? 1.45 : 1);
  for (const [count, width, tone, alpha] of [
    [7, 1, color, .64], [5, 5, color, .24], [3, 3, color, .76], [3, 1, 0xfff5db, .92],
  ]) {
    layer.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= count; i++) layer.lineTo(points[i].x, points[i].y);
    layer.stroke({ color: tone, width: Math.max(1, size * width), alpha });
  }
  if (length < 22) return;
  for (const side of [-1, 1]) {
    const i = 2 + (Math.floor(u * 21) + side) % 4;
    const d = side * Math.round(4 + size * 2);
    layer.moveTo(points[i].x, points[i].y + d)
      .lineTo(points[i + 1].x, points[i + 1].y + d + side)
      .stroke({ color, width: 1, alpha: .84 });
  }
}

export class EncounterEffects {
  constructor(stage) {
    this.stage = stage;
    this.ground = new Graphics();
    this.burstLayer = new Graphics();
    this.air = new Graphics();
    this.behind = new Graphics();
    this.guideLayer = new Graphics();
    this.clear();
  }

  clear() {
    this.arms = [];
    this.marked = null;
    this.impacts = new Map();
    this.lastImpact = null;
    this.guide = null;
    this.fixture = null;
    this.ground.clear();
    this.burstLayer?.clear();
    this.air.clear();
    this.behind.clear();
    this.guideLayer?.clear();
  }

  launch(cue, t) {
    const { pattern, socket, returning } = cue.visual;
    let from = this.stage.archer.world(...socket.point, t);
    if (cue.back) from = this.impacts.get(cue.shot) ?? this.stage.wardPoint(cue.zone, t);
    else if (returning && this.lastImpact) from = this.lastImpact;
    const target = flightTarget(this.stage, cue);
    const contactMs = returning ? pattern.secondContactMs : pattern.flightMs;
    const retract = !cue.more && !cue.back ? Math.max(0, ((pattern.reattachMs ?? 0) - contactMs) / 1000) : 0;
    const intercept = interceptShot(this.stage, cue, from, t, (a, b, u) => pathAt(a, b, u, pattern.travel));
    const style = this.stage.reducedMotion ? null : materialStyle(pattern, this.stage.encounterAssets?.encounter?.id, cue);
    const arm = { cue, pattern, t, from, target, retract, intercept, style };
    this.arms.push(arm);
    if (style) {
      const rear = resolveOrdnanceLayer({ intercept: !!intercept, ground: !!cue.ground, kind: cue.kind, rear: this.stage.wardRear(cue.zone) }) === 'behind';
      const layer = rear ? this.stage.fxBack : this.stage.fx;
      // Use the same clock as the missile, even on the tick it launches.
      arm.light = layer?.spawn(materialFlight, { style, tight: this.stage.distance === 'close' }, {
        elapsed: () => this.stage.actorT - t, until: cue.dur,
        follow: (o, age) => {
          o.u = Math.min(1, age / cue.dur);
          o.along = materialPath(arm, arm.impact ?? intercept?.point ?? target(this.stage.actorT));
        },
      });
    }
  }

  contact(cue, t) {
    const arm = this.arms.find(({ cue: launch }) => !launch.back && launch.shot === cue.shot);
    if (!arm) return;
    const point = arm.intercept?.point ?? arm.target(t);
    arm.impact = point;
    this.impacts.set(cue.shot, point);
    this.lastImpact = point;
    if (arm.light) arm.light.until = 0;
    if (arm.style && !arm.cue.ground && cue.kind !== 'evade') {
      this.stage.fx?.spawn(materialBreak, {
        ...point, style: arm.style, kind: cue.kind, tight: this.stage.distance === 'close',
      }, { elapsed: () => this.stage.actorT - t });
    }
    if (arm.cue.ground || arm.cue.more || arm.pattern.reattachMs || !cue.deflect) return;
    const [dx, dy] = WARD_DEFLECT[cue.zone];
    const k = cue.kind === 'parry' ? 1.25 : 1;
    arm.deflect = { t, to: { x: point.x + dx * k, y: Math.min(248, point.y + dy * k) } };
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
    this.burstLayer?.clear();
    this.air.clear();
    this.behind.clear();
    this.guideLayer?.clear();
    if (this.marked) {
      const m = this.marked;
      const k = (t - m.t) / m.dur;
      if (k > 1) this.marked = null;
      else drawGround(this.ground, m.x, m.y, m.pattern, m.active ? 1 - k * 0.8 : 0.4 + k * 0.6, m.active,
        false, this.stage.reducedMotion, this.stage.encounterAssets?.encounter?.id, this.burstLayer ?? this.air);
    } else if (!this.stage.script && this.stage.state?.phase === 'plan') {
      const ground = liveShots(this.stage.state.intent, this.stage.plan).find((shot) => shot.ground);
      if (ground) drawGround(this.ground, this.stage.hero.x, this.stage.hero.y + 1, ground.visual.pattern, 0.75, false,
        this.stage.plan?.evade, this.stage.reducedMotion, this.stage.encounterAssets?.encounter?.id);
    }
    if (this.guide && t <= this.guide.end) {
      const { pattern } = this.guide;
      const origin = this.stage.archer.world(...pattern.releases[0].point, t);
      drawReflectionGuide(this.guideLayer ?? this.air, origin, this.stage.zonePoint(pattern.zones[0]), pattern.displayShot.ink ?? pattern.ink);
    }
    if (this.fixture && t <= this.fixture.end) {
      const { pattern, press } = this.fixture;
      const { x, y } = this.stage.archer.world(...pattern.releases[0].point, t);
      const down = t >= press && t < press + 0.19;
      this.ground.poly([x - 7, y + 2, x - 5, y - 2, x + 5, y - 2, x + 7, y + 2]).fill(0x302628);
      this.ground.rect(x - 4, y - 2, 8, 2).fill(down ? 0xefb56e : 0x876b56);
      if (!down) this.ground.rect(x - 2, y - 4, 4, 2).fill(0xbda68b);
    }
    this.arms = this.arms.filter((arm) => {
      const { cue, pattern, t: start, from, target, retract, impact, deflect } = arm;
      const to = impact ?? arm.intercept?.point ?? target(t);
      const u = Math.max(0, (t - start) / cue.dur);
      const layer = this[resolveOrdnanceLayer({ intercept: !!arm.intercept, ground: !!cue.ground, kind: cue.kind, rear: this.stage.wardRear(cue.zone) })];
      if (deflect) {
        const p = (t - deflect.t) / 0.24;
        if (p >= 1) return false;
        const travel = cue.zone >= 6 ? 'slide' : 'straight';
        const front = pathAt(impact, deflect.to, p, travel);
        const back = pathAt(impact, deflect.to, p - 0.14, travel);
        this.ink(layer, front, back, pattern, false, cue.kind === 'parry');
        return true;
      }
      if (u >= 1 && t - start >= cue.dur + retract) return false;
      const tether = retract || cue.more ? this.stage.archerPoint('tether') : null;
      const along = materialPath(arm, to);
      let front = along(u);
      let back = along(u - .06);
      if (u >= 1 && tether && retract) {
        front = pathAt(to, tether, (t - start - cue.dur) / retract, 'return');
        back = to;
      }
      if (tether) drawChain(layer, tether, front, u);
      if (!this.stage.reducedMotion && !cue.ground && u < 1) {
        const { ink } = shotMaterial(pattern);
        if (u * cue.dur < 0.095 && !cue.back && !cue.visual.returning) {
          const glow = 1 - u * cue.dur / 0.095;
          for (const [x, y, w] of [[-4, -3, 2], [2, -4, 1], [-2, 3, 2], [3, 2, 1]]) {
            layer.rect(Math.round(from.x + x), Math.round(from.y + y), w, 1);
          }
          layer.fill({ color: ink, alpha: glow * 0.85 });
        }
        if (!arm.style && !tether && !pattern.choreography && !cue.visual.returning) materialWake(layer, along, u, cue, ink);
      }
      this.ink(layer, front, u === 0 ? { x: front.x + 1, y: front.y } : back, pattern, cue.red && !cue.back, cue.back);
      return true;
    });
  }

  ink(layer, front, back, pattern, red, reflected) {
    if (pattern.choreography && !this.stage.reducedMotion && shotMaterial(pattern).kind === 'arrow') {
      const x = front.x - back.x, y = front.y - back.y;
      const length = Math.hypot(x, y);
      if (length > 0.1) {
        const dx = x * 19 / length, dy = y * 19 / length;
        const color = reflected ? 0x95e5d5 : 0xf1a567;
        layer.moveTo(front.x, front.y).lineTo(front.x - dx, front.y - dy)
          .stroke({ color, width: 1.4, alpha: 0.67 });
        layer.moveTo(front.x - dx * 0.55, front.y - dy * 0.55).lineTo(front.x - dx * 1.43, front.y - dy * 1.43)
          .stroke({ color, width: 1, alpha: 0.33 });
      }
    }
    const art = reflected
      ? { ...pattern, displayShot: { ...pattern.displayShot, ink: '#9be7d7' } } : pattern;
    drawShot(layer, front, back, art, red);
  }
}
