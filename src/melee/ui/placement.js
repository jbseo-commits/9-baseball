import { touchGain } from '../engine/touch-text.js';
import { forecastVolleyDamage } from '../engine/content.js';
import { ZONES } from '../engine/zones.js';
import { approachSkill } from '../engine/tech-combat.js';
import { analysePlan, cardDefOf, nextCoverCost } from '../engine/plan.js';
import { liveShots } from './zone-forecast.js';

const liveOdds = (battle, a) => a.shots.slice(0, liveShots(battle.intent, a).length);
const pct = n => Math.round(100 * n);
const name = z => ZONES[z]?.short;
const targets = shot => shot.ground ? [] : shot.red != null ? [shot.red]
  : Object.keys(shot.weights).map(Number).filter(z => shot.weights[z] > 0);

// Difference of prefixes charges a ward only on the first actual hit. Never inspect the roll.
function perShot(battle, a) {
  let last = 0;
  const odds = liveOdds(battle, a);
  return odds.map((o, i) => {
    const total = forecastVolleyDamage(battle, odds.slice(0, i + 1), a.depth?.shield ?? 0);
    const damage = Math.round((total - last) * 10) / 10;
    last = total;
    return { damage, parry: pct(o.parry), hinge: o.conceptPierce };
  });
}

export function placementChange(battle, before, after, source) {
  if (!after.valid) return { text: after.errors[0] };
  const prev = perShot(battle, before), next = perShot(battle, after);
  const hinge = after.concept.hinge?.some(c => c.source === source);
  const changes = [];
  for (const [i, shot] of battle.intent.shots.entries()) {
    const a = prev[i], b = next[i];
    if (!a && !b) continue;
    const zones = targets(shot);
    const zone = zones.length === 1 ? zones[0] : null;
    const where = shot.ground ? '바닥' : name(zone) ?? '가변';
    const prefix = (i + 1) + '타 ' + where + ' · ';
    let what, priority = 0;
    if (!b) { what = '차단'; priority = 2; }
    else if (!a) { what = '다시 노림'; priority = 5; }
    else if (a.damage !== b.damage) {
      what = (shot.red != null ? '관통 ' : '예상 ') + a.damage + ' → ' + b.damage;
      priority = b.damage > a.damage ? 5 : 3;
    } else if (a.parry !== b.parry) {
      what = '패링 ' + a.parry + ' → ' + b.parry + '%';
      priority = b.parry > a.parry ? 1 : 4;
    }
    if (b?.hinge && hinge) {
      what = '걸쇠 적용 · 피해 ' + b.damage;
      priority = 4;
    }
    if (what) changes.push({ zone, order: i + 1, text: prefix + what, priority });
  }
  const best = changes.sort((a, b) => b.priority - a.priority)[0];
  if (hinge && !next.some(o => o.hinge) && !(best?.priority >= 5)) {
    const i = liveOdds(battle, after).findIndex(o => o.red && !o.parry);
    return i < 0 ? { text: '걸쇠 보존' } : { zone: after.shots[i].target, order: i + 1,
      text: name(after.shots[i].target) + ' 관통 · 걸쇠 범위 밖' };
  }
  const cells = after.covers.find(c => c.source === source)?.cells ?? [];
  if (!best && !after.evade && liveShots(battle.intent, after).some(s => s.ground &&
    (s.visual?.pattern?.zones ?? [s.zone]).some(z => cells.includes(z)))) return { text: '바닥 · 회피 필요' };
  return best;
}

export function normalOdds(battle, a) {
  return liveShots(battle.intent, a).flatMap((s, i) => s.ground || s.red != null || s.weights[a.preciseZone] === 1 || !a.shots[i]?.guard
    ? [] : [pct(a.shots[i].parry)]);
}

const shapeNames = { point: '한 곳', row: '가로', cross: '십자' };
export function echoText(e) {
  if (e.lock) return e.lock.map(name).join('·') + ' 일반탄 확정';
  if (e.row != null) return ['상단', '중단', '하단'][e.row] + ' 일반탄 확정';
  if (e.bonus) return '첫 십자 반격 +' + touchGain(e.bonus);
  if (e.free) return '첫 ' + shapeNames[e.free] + ' 무료' + (e.pin ? ' · 중심 일반탄 확정' : '');
  if (e.discounts) return '가로·십자 각 −1';
  if (e.mobility) return '이동·일섬 −1';
  if (e.dodge) return '바닥 자동 회피';
  if (e.pierce) return '관통 가드 −' + e.pierce;
  if (e.pair) return '첫 연결 반격 +' + touchGain(e.pair);
  if (e.slip) return '중심 ' + e.slip + '곳 일반탄 확정';
  if (e.counter) return '반격 +' + e.counter;
  return '';
}

export function carryPreview(battle, plan, a) {
  const pilot = battle.pilot;
  const echo = pilot?.echo;
  const odds = liveOdds(battle, a);
  const hinge = Object.hasOwn(pilot?.conceptMarks ?? {}, 'hinge-hook');
  const red = odds.find(o => o.conceptPierce) ?? odds.find(o => o.red && !o.parry);
  const hasHinge = hinge && red != null;
  const zones = new Set();
  if (hasHinge) zones.add(red.target);
  const base = echo && analysePlan({ ...battle, pilot: { ...pilot, echo: undefined } }, plan);
  if (echo) liveShots(battle.intent, a).forEach((s, i) => {
    const o = odds[i];
    for (const z of targets(s)) {
      if (o.artPierce || (s.red == null && (echo.lock?.includes(z) || echo.row === Math.floor(z / 3)
        || a.parryChance[z] > base.parryChance[z] || (echo.counter && a.parryChance[z] > 0)))) zones.add(z);
    }
  });
  function token(def) {
    if (def.kind === 'advance' && approachSkill(battle)) {
      if (battle.player.fighter === 'liv') return '밀착';
      return battle.deck.some(uid => cardDefOf(battle, uid).precise) ? '정밀' : '';
    }
    if (def.kind === 'hingeRing' && hasHinge) return '걸쇠';
    if (!echo) return '';
    if (echo.mobility && ['advance', 'finisher'].includes(def.kind)) return '−1';
    if (echo.dodge && def.kind === 'evade') return '자동';
    if (def.role !== 'cover') return '';
    const saved = nextCoverCost(base, def) - nextCoverCost(a, def);
    if (saved > 0) return '−' + saved;
    if (echo.bonus && def.shape === echo.shape && !a.covers.some(c => c.def.shape === def.shape)) return '+' + pct(echo.bonus);
    return '';
  }
  return { zones, token, hinge: hasHinge ? name(red.target) + (red.conceptPierce && a.valid ? ' −5' : ' 관통') : '' };
}
