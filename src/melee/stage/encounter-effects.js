import { Graphics } from 'pixi.js';
import { drawChain, drawReflectionGuide, drawShot, pathAt, shotMaterial } from './projectile-art.js';
import { contactPose } from './timeline.js';
import { aimAtBody, interceptShot } from './interception.js';
import { WARD_DEFLECT } from '../art/wards.js';
import { liveShots } from '../ui/zone-forecast.js';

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

const groundSeals = {
  ring: ['......####......', '...###....###...', '.##..######..##.', '#..##......##..#',
    '#..##......##..#', '.##..######..##.', '...###....###...', '......####......'],
  cross: ['.##..........##.', '...##......##...', '.....##..##.....', '.......##.......',
    '.......##.......', '.....##..##.....', '...##......##...', '.##..........##.'],
  ridge: ['............##..', '..##.......##...', '.##.##....##....', '##....##.##.....',
    '........##......', '................', '................', '................'],
  stamp: ['.......##.......', '.....##..##.....', '...##..##..##...', '.##..#....#..##.',
    '.##..#....#..##.', '...##..##..##...', '.....##..##.....', '.......##.......'],
};

function drawGround(g, x, y, pattern, strength, active, covered = false) {
  const color = covered ? 0x70e2ca : active ? 0xffeaba : 0xffab5c;
  const alpha = strength * (active ? 1 : 0.8);
  const seal = groundSeals[pattern.travel] ?? groundSeals.stamp;
  for (const zone of pattern.zones) {
    const px = Math.round(x + (zone % 3 - 1) * 14);
    const py = Math.round(y);
    seal.forEach((row, dy) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') g.rect(px - 16 + i * 2, py - 4 + dy, 2, 1);
    });
    g.fill({ color, alpha });
    // A narrow lit lip in front of each marked column keeps a low warning
    // visible between the feet on the foundry and at the dark bell gate.
    for (let dx = -16; dx <= 16; dx += 2) {
      const edge = py + 3 + Math.round(4 * (1 - (dx / 16) ** 2));
      g.rect(px + dx, edge, 2, 3);
    }
    g.fill({ color: 0x321022, alpha: .94 });
    for (let dx = -16; dx <= 16; dx += 2) {
      const edge = py + 3 + Math.round(4 * (1 - (dx / 16) ** 2));
      g.rect(px + dx, edge + 1, 2, 1);
    }
    g.fill({ color: covered ? 0xa2ffe7 : active ? 0xfffae3 : 0xffcc72, alpha: .7 + .3 * strength });
    if (active) {
      for (const [dx, height] of [[-9, 5], [-6, 9], [-3, 17], [0, 7], [3, 4], [6, 11]]) {
        const h = Math.max(1, Math.round(height * strength));
        g.rect(px + dx, py + 1 - h, 2, h);
      }
      g.fill({ color, alpha: alpha * 0.75 });
    }
  }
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
    this.air = new Graphics();
    this.behind = new Graphics();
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
    this.air.clear();
    this.behind.clear();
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
    this.arms.push({ cue, pattern, t, from, target, retract, intercept });
  }

  contact(cue, t) {
    const arm = this.arms.find(({ cue: launch }) => !launch.back && launch.shot === cue.shot);
    if (!arm) return;
    const point = arm.intercept?.point ?? arm.target(t);
    arm.impact = point;
    this.impacts.set(cue.shot, point);
    this.lastImpact = point;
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
    this.air.clear();
    this.behind.clear();
    if (this.marked) {
      const m = this.marked;
      const k = (t - m.t) / m.dur;
      if (k > 1) this.marked = null;
      else drawGround(this.ground, m.x, m.y, m.pattern, m.active ? 1 - k * 0.8 : 0.4 + k * 0.6, m.active);
    } else if (!this.stage.script && this.stage.state?.phase === 'plan') {
      const ground = liveShots(this.stage.state.intent, this.stage.plan).find((shot) => shot.ground);
      if (ground) drawGround(this.ground, this.stage.hero.x, this.stage.hero.y + 1, ground.visual.pattern, 0.75, false, this.stage.plan?.evade);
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
    this.arms = this.arms.filter((arm) => {
      const { cue, pattern, t: start, from, target, retract, impact, deflect } = arm;
      const to = impact ?? arm.intercept?.point ?? target(t);
      const u = Math.max(0, (t - start) / cue.dur);
      const layer = !arm.intercept && !cue.ground && cue.kind !== 'hit' && this.stage.wardRear(cue.zone) ? this.behind : this.air;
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
      const travel = cue.ground ? 'slide' : cue.back ? 'straight' : pattern.travel;
      const tether = retract || cue.more ? this.stage.archerPoint('tether') : null;
      const along = arm.intercept
        ? v => pathAt(from, arm.intercept.aim, Math.min(1, v) * arm.intercept.stop, travel)
        : v => pathAt(from, to, v, travel);
      let front = along(u);
      let back = along(u - 0.06);
      if (cue.visual.returning && u < 1) front = { x: front.x + 19 * Math.sin(Math.PI * u), y: front.y - 8 * Math.sin(Math.PI * u) };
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
        if (!tether && !pattern.choreography && !cue.visual.returning) materialWake(layer, along, u, cue, ink);
      }
      this.ink(layer, front, u === 0 ? { x: front.x + 1, y: front.y } : back, pattern, cue.red && !cue.back, cue.back);
      return true;
    });
  }

  ink(layer, front, back, pattern, red, reflected) {
    if (pattern.choreography && !this.stage.reducedMotion) {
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
    const art = reflected && pattern.choreography
      ? { ...pattern, displayShot: { ...pattern.displayShot, ink: '#9be7d7' } } : pattern;
    drawShot(layer, front, back, art, red);
  }
}
