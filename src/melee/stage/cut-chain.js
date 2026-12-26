// 연속 베기 (가안): 베기 카드를 두 장 이상 내면 기를 모은 뒤 카드 한 장마다 한 번씩 벤다.
// 그 턴에 패링했다면 한 장만 내도 기를 모아 벤다.
// 마지막 한 장은 그 카드의 동작으로 끝나고, 세 장째나 적을 쓰러뜨릴 때만 뛰어올라 내려찍는다. 피해는 규칙대로 마지막 타에 한 번만 낸다.
// 이어 그린 동작(art/reel.js)이 있는 인물에게만 쓴다. 나머지 화면은 cutScore의 한 번 베기를 그대로 그린다.
import { holdGround } from './cut-motion.js';

const sat = x => Math.max(0, Math.min(1, x));
const smooth = x => sat(x) ** 2 * (3 - 2 * sat(x));
const round = x => Math.round(x * 1000) / 1000;

// 카드마다 제 동작, 무게, 맞는 쪽의 반응이 있다 (작가 확정 2026-12-24: 모션 반복감, 리듬 대비).
const M = (weight, react) => ({ weight, react: 'archer-' + react });
const MOVES = {
  hero: { quickCut: M('light', 'hit'), heroLunge: M('mid', 'fold'), woundCut: M('mid', 'fold'), edgeBurst: M('mid', 'sway'),
    heroRelease: M('mid', 'sway'), heroMoon: M('mid', 'fold'), cleave: M('heavy', 'stumble'), heroOath: M('heavy', 'stumble') },
  liv: { quickCut: M('light', 'hit'), livSweep: M('mid', 'buckle'), woundCut: M('mid', 'buckle'), edgeBurst: M('mid', 'stumble'),
    livReap: M('mid', 'sway'), cleave: M('heavy', 'stumble'), livHarvest: M('heavy', 'fold'), livStorm: M('heavy', 'sway') },
};
export const SLAM = 'chainSlam';
// 박자(배우 시계의 초). 짧은 베기는 몰아치고 큰 베기는 준비를 길게 끈다. 가운데가 작가가 준 빠른 GIF의 박자다.
const WEIGHTS = Object.freeze({
  light: { gather: .34, wind: .085, follow: .06, hold: .03, last: .06, cut: .17, rest: .4 },
  mid: { gather: .42, wind: .14, follow: .09, hold: .045, last: .09, cut: .24, rest: .48 },
  heavy: { gather: .54, wind: .27, follow: .15, hold: .08, last: .12, cut: .38, rest: .62 },
});
const LEAP = Object.freeze({ wind: .23, ready: .3, last: .12, cut: .3, rise: .3, crouch: .12, rest: .54, lethal: .4 });

/** 연속 베기의 악보. 쓸 수 없는 턴이면 null. at·from은 멈춤을 뺀 배우 시계, t는 멈춤을 더한 장면 시계다. */
export function chainScore(id, event, { parried = false, spin } = {}) {
  const { kinds = [], enemyDamage } = event;
  const book = MOVES[id], count = kinds.length, lethal = event.enemyHp === 0;
  if (!book || !count || !(enemyDamage > 0) || (count < 2 && !parried && !lethal)) return null;
  // 도약 내려찍기는 아껴 쓴다: 세 장을 모두 베기로 냈거나 적을 쓰러뜨리는 마지막 타
  const finale = count >= 3 || lethal;
  const steps = [];
  let at = 0, held = 0, before;
  const leap = spin ? { ...LEAP, wind: spin.wind, ready: .2, last: .14, cut: .54, rest: .6, lethal: .5 } : LEAP; // 크게 도는 마무리 (작가 확정 2026-12-25)
  kinds.forEach((kind, i) => {
    const last = i === count - 1, slam = last && finale;
    const own = book[kind] ? kind : 'quickCut';
    let move = slam ? spin?.name ?? SLAM : own;
    // 같은 카드를 이어 내면 다른 베기로 바꿔 한 장마다 자세가 달라지게 한다
    if (move === steps.at(-1)?.move) move = Object.keys(book).find(k => book[k].weight === book[own].weight && k !== move && !steps.some(s => s.move === k))
      ?? Object.keys(book).find(k => k !== move);
    const { react, weight } = slam ? { react: 'archer-sway', weight: 'heavy' } : book[move];
    const w = WEIGHTS[weight];
    // 한 장뿐인 도약은 그 카드의 준비 자세로 기를 모은 뒤 뛰어오른다
    const ready = i === 0 && slam ? { move: own, span: leap.ready } : null;
    const lead = ready ? leap.ready + leap.wind : slam ? leap.wind : i === 0 ? w.gather : w.wind;
    const begin = i === 0 ? 0 : at + before.follow;
    at = begin + lead;
    const hold = slam ? leap.last : last ? w.last : w.hold;
    steps.push({ kind, move, slam, last, lead, weight, react, cut: slam ? leap.cut : w.cut, ...(ready && { ready }), ...(slam && spin && { spin }), ...(id === 'hero' && move === 'woundCut' && { pierce: true }), impact: `hero-reel-${move}-cut`,
      begin: round(begin), from: round(at - Math.min(lead, slam ? .3 : .17)), at: round(at),
      windT: round(begin + held), t: round(at + held), hold });
    held += hold;
    before = w;
  });
  // 내려찍은 뒤에는 일어선 다음 물러난다. 적이 쓰러지면 바로 승리 장면으로 넘긴다
  const settle = lethal ? leap.lethal : finale ? leap.rest : before.rest;
  // 처치한 타는 제자리로 돌아오지 않는다. 벤 자리에서 멈춘 채 승리 장면을 맞는다 (stage.js가 자리를 이어받는다)
  return { steps, stay: lethal, land: round(at), leave: round(at + settle - (lethal ? 0 : .2)), end: round(at + settle), span: round(at + held + settle) };
}

/** 카드 이름을 타마다 하나씩 나눈다. 기록에 이름이 모자라면 전체 이름을 쓴다. */
export function chainNames({ name = '', kinds, wounds }) {
  const names = name.split(' · ');
  return kinds.map((_, i) => (names.length === kinds.length ? names[i] : name)
    + (wounds && i === kinds.length - 1 ? ` · 상처 ${wounds}` : ''));
}

/** 한 번 베기로 그리는 화면(다른 인물, 동작 줄이기)의 이름. 세 장이면 화면 밖으로 넘쳐 줄여 쓴다. */
export function strikeLabel({ name = '', wounds }) {
  const names = name.split(' · ');
  return (names.length > 2 ? `${names[0]} 외 ${names.length - 1}장` : name) + (wounds ? ` · 상처 ${wounds}` : '');
}

export function chainBeats(cue, freeze, shake, t, e, score, { trained, struck, defenseFlow, drawnArc = () => false }) {
  const names = chainNames(e);
  const final = score.steps.at(-1);
  cue(t, 'cutPass', { steps: score.steps.map(({ impact, move, slam, begin, from, at }) => ({ impact, move, slam, begin, from, at })),
    impact: final.impact, move: final.move, power: 3, linked: true, count: score.steps.length, chain: true,
    wind: score.steps[0].from, land: score.land, stay: score.stay, leave: score.leave, end: score.end, span: score.span,
    miss: false, trained: !!trained, wounds: e.wounds ?? 0 });
  cue(t, 'sfx', { id: 'charge' });
  cue(t, 'fx', { fx: 'chainCharge', dur: score.steps[0].ready?.span ?? score.steps[0].at });
  cue(t, 'fx', { fx: 'chainFloor', dur: score.span });
  score.steps.forEach((step, i) => {
    const wind = t + step.windT, hit = t + step.t;
    // 뛰어오를 때는 머리 위를 비우고, 내려찍는 순간 이름을 띄운다
    if (step.slam && defenseFlow) cue(wind, 'cutReceiptEnd', { windup: true });
    cue(step.slam ? hit : wind, 'label', { text: names[i], tone: 'gold', at: defenseFlow ? 'mastery' : 'hero', ...(defenseFlow && { cut: true }) });
    const leap = wind + (step.ready?.span ?? 0);
    if (step.ready) cue(wind, 'pose', { actor: 'hero', pose: 'hero-finisher-ready', reel: step.ready.move, beat: 'wind', fit: step.ready.span });
    cue(leap, 'pose', { actor: 'hero', pose: 'hero-finisher-ready', reel: step.move, beat: 'wind', fit: step.lead - (step.ready?.span ?? 0) });
    cue(hit - Math.min(step.lead, .19), 'afterimage', { actor: 'hero', count: step.last ? 4 : 3, tone: true });
    if (step.slam) cue(leap, 'fx', { fx: 'landDust', at: 'heroFeet' });
    if (step.spin) for (const u of [.3, .62]) cue(leap + step.spin.wind * u, 'sfx', { id: 'whoosh' });
    if (step.spin?.moon) cue(leap, 'fx', { fx: 'moonRise', dur: step.spin.wind + .6 });
    cue(hit - .08, 'sfx', { id: 'slash' });
    if (step.pierce) { // 한 점을 꿰는 찌르기 (작가가 준 GIF의 연출)
      cue(leap, 'fx', { fx: 'pierceCharge', dur: Math.max(.12, step.lead) });
      cue(hit, 'fx', { fx: 'pierceRings' });
    }
    cue(hit, 'pose', { actor: 'hero', pose: 'hero-finisher-cut', reel: step.move, beat: 'cut', fit: step.cut });
    const drawn = !!drawnArc(step.move); // 자취가 그림에 있으면 궤적을 겹쳐 긋지 않는다
    if (drawn && step.move === 'heroOath') cue(hit, 'fx', { fx: 'plungeRing' });
    if (step.move === 'heroMoon') cue(hit, 'fx', { fx: 'moonBeam' });
    if (!step.pierce && !drawn) cue(hit, 'fx', { fx: 'chainHit', index: i, last: step.last, slam: step.slam });
    freeze(hit, step.hold);
    if (!step.last) {
      cue(hit, 'pose', { actor: 'archer', pose: step.react });
      cue(hit, 'whiteout', { actor: 'archer', color: 0xffffff, dur: .06, alpha: .16 });
      cue(hit, 'knock', { actor: 'archer', dx: { light: 5, mid: 9, heavy: 15 }[step.weight], dur: .26, shape: 'recoil' });
      cue(hit, 'sfx', { id: 'counter' });
      shake(hit, { light: 1.6, mid: 2.6, heavy: 4 }[step.weight], .14);
      return;
    }
    if (step.slam) cue(hit, 'impactFrame', { dur: .06 });
    if (step.slam) {
      cue(hit, 'fx', { fx: 'chainCrack' });
      cue(hit, 'fx', { fx: 'landDust', at: 'archerFeet' });
    }
    if (!step.pierce) cue(hit, 'fx', { fx: 'cutContact', power: { light: 1, mid: 2, heavy: 3 }[step.weight], ...(drawn && { drawn }) });
    struck(hit);
    if (step.slam && !step.spin && !score.stay) cue(hit + step.hold + LEAP.crouch, 'pose', { actor: 'hero', pose: 'hero-finisher-after', reel: SLAM, beat: 'after', fit: LEAP.rise });
  });
  if (defenseFlow) cue(t + score.span, 'cutReceiptEnd');
  if (!score.stay) cue(t + score.span, 'pose', { actor: 'hero', pose: 'hero-ready' });
  return t + score.span + .04;
}

// Actor time stops at contact. Ease the lens out before the leap and hold
// enough room for the crest and the floor until the blade has landed.
export function slamFrame(age) {
  return smooth((age + .36) / .21) * (1 - smooth((age - .09) / .23));
}

/** 타마다 무기 끝이 같은 적에게 닿도록 발을 옮긴다. 서 있던 칸은 끝에서 그대로 돌아온다. */
export function chainOffset(cut, elapsed, root, marks, target, pivot) {
  if (elapsed < 0 || elapsed >= cut.end) return null;
  let dx = 0, weight = 0, current = cut.steps[0];
  cut.steps.forEach((step, i) => {
    if (i && elapsed < step.begin) return;
    current = step;
    const mark = marks[step.impact];
    const reach = (mark.track - pivot + mark.edges[0][0] - mark.sole[0]) * root.k;
    const goal = holdGround(step.move, Math.max(-12, target.x - root.x - reach - 2));
    const go = smooth((elapsed - step.from) / (step.at - step.from));
    // 첫 타는 기를 모으며 뒷발에 싣고, 다음 타부터는 짧게만 뺀다
    const pull = (i ? 5 : 12) * smooth((elapsed - step.begin) / Math.max(.01, step.from - step.begin)) * (1 - go);
    dx += (goal - dx) * go - pull;
    if (!i) weight = go;
  });
  const back = cut.stay ? 0 : smooth((elapsed - cut.leave) / (cut.end - cut.leave));
  const dy = Math.max(-18, Math.min(3, target.feetY - root.y));
  weight -= back;
  return { dx: dx * (1 - back), dy: dy * weight, weight, lift: 0, step: current };
}
