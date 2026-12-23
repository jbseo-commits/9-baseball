// 연속 베기 (가안): 베기 카드를 두 장 이상 내면 기를 모은 뒤 카드 한 장마다 한 번씩 벤다.
// 그 턴에 패링했다면 한 장만 내도 기를 모아 바로 뛰어오른다.
// 마지막 한 장은 언제나 뛰어올라 내려찍고 바닥이 갈라진다. 피해는 규칙대로 마지막 타에 한 번만 낸다.
// 이어 그린 동작(art/reel.js)이 있는 인물에게만 쓴다. 나머지 화면은 cutScore의 한 번 베기를 그대로 그린다.
const sat = x => Math.max(0, Math.min(1, x));
const smooth = x => sat(x) ** 2 * (3 - 2 * sat(x));
const round = x => Math.round(x * 1000) / 1000;

// 카드 -> 이어 그린 베기. 제 동작이 없는 카드는 결이 가까운 것을 빌린다.
const MOVES = {
  hero: { quickCut: 'quickCut', heroLunge: 'heroLunge', edgeBurst: 'edgeBurst', cleave: 'cleave',
    woundCut: 'heroLunge', heroRelease: 'edgeBurst', heroOath: 'cleave' },
  liv: { quickCut: 'quickCut', livSweep: 'livSweep', edgeBurst: 'edgeBurst', cleave: 'cleave',
    woundCut: 'livSweep', livReap: 'edgeBurst', livHarvest: 'cleave' },
};
export const SLAM = 'chainSlam';
// 작가가 준 빠른 GIF의 박자: 타 사이 0.2초, 내려찍기까지 0.3초 (화면에서 보는 시간)
const BEAT = Object.freeze({ gather: .44, ready: .3, wind: .12, leap: .23, follow: .08, hold: .035, slamHold: .12, rise: .54, lethal: .4 });
// 그림을 건너뛰지 않고 정해진 시간 안에 다 보여 준다: 벤 뒤의 휘두름, 내려찍은 뒤의 일어섬
const FIT = Object.freeze({ cut: .2, slam: .3, rise: .3, crouch: .12 });

/** 연속 베기의 악보. 쓸 수 없는 턴이면 null. at·from은 멈춤을 뺀 배우 시계, t는 멈춤을 더한 장면 시계다. */
export function chainScore(id, event, { parried = false } = {}) {
  const { kinds = [], enemyDamage } = event;
  const book = MOVES[id];
  if (!book || kinds.length < (parried ? 1 : 2) || !(enemyDamage > 0)) return null;
  const count = kinds.length;
  const steps = [];
  let at = 0, held = 0;
  kinds.forEach((kind, i) => {
    const last = i === count - 1;
    const slam = last;
    let move = slam ? SLAM : book[kind] ?? 'quickCut';
    // 같은 동작이 바로 이어지면 다른 베기로 바꿔 한 장마다 자세가 달라지게 한다
    if (move === steps.at(-1)?.move) move = Object.keys(book).find(k => book[k] === k && k !== move && !steps.some(s => s.move === k)) ?? move;
    // 한 장뿐이면 그 카드의 준비 자세로 기를 모은 뒤 뛰어오른다
    const ready = i === 0 && slam ? { move: book[kind] ?? 'quickCut', span: BEAT.ready } : null;
    const lead = ready ? BEAT.ready + BEAT.leap : i === 0 ? BEAT.gather : slam ? BEAT.leap : BEAT.wind;
    const begin = i === 0 ? 0 : at + BEAT.follow;
    at = begin + lead;
    const hold = last ? BEAT.slamHold : BEAT.hold;
    steps.push({ kind, move, slam, last, lead, ...(ready && { ready }), impact: `hero-reel-${move}-cut`,
      begin: round(begin), from: round(at - Math.min(lead, slam ? .3 : .17)), at: round(at),
      windT: round(begin + held), t: round(at + held), hold });
    held += hold;
  });
  // 내려찍은 뒤에는 일어선 다음 물러난다. 적이 쓰러지면 바로 승리 장면으로 넘긴다
  const settle = event.enemyHp === 0 ? BEAT.lethal : BEAT.rise;
  return { steps, land: round(at), leave: round(at + settle - .2), end: round(at + settle), span: round(at + held + settle) };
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

export function chainBeats(cue, freeze, shake, t, e, score, { trained, struck, defenseFlow }) {
  const names = chainNames(e);
  const final = score.steps.at(-1);
  cue(t, 'cutPass', { steps: score.steps.map(({ impact, move, slam, begin, from, at }) => ({ impact, move, slam, begin, from, at })),
    impact: final.impact, move: final.move, power: 3, linked: true, count: score.steps.length, chain: true,
    wind: score.steps[0].from, land: score.land, leave: score.leave, end: score.end, span: score.span,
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
    cue(hit - .08, 'sfx', { id: 'slash' });
    cue(hit, 'pose', { actor: 'hero', pose: 'hero-finisher-cut', reel: step.move, beat: 'cut', fit: step.slam ? FIT.slam : FIT.cut });
    cue(hit, 'fx', { fx: 'chainHit', index: i, last: step.last, slam: step.slam });
    freeze(hit, step.hold);
    if (!step.last) {
      cue(hit, 'pose', { actor: 'archer', pose: 'archer-hit' });
      cue(hit, 'whiteout', { actor: 'archer', color: 0xffffff, dur: .06, alpha: .16 });
      cue(hit, 'knock', { actor: 'archer', dx: 8, dur: .26, shape: 'recoil' });
      cue(hit, 'sfx', { id: 'counter' });
      shake(hit, 2.4, .14);
      return;
    }
    cue(hit, 'impactFrame', { dur: .06 });
    if (step.slam) {
      cue(hit, 'fx', { fx: 'chainCrack' });
      cue(hit, 'fx', { fx: 'landDust', at: 'archerFeet' });
    }
    cue(hit, 'fx', { fx: 'cutContact', power: 3 });
    struck(hit);
    if (step.slam) cue(hit + step.hold + FIT.crouch, 'pose', { actor: 'hero', pose: 'hero-finisher-after', reel: SLAM, beat: 'after', fit: FIT.rise });
  });
  if (defenseFlow) cue(t + score.span, 'cutReceiptEnd');
  cue(t + score.span, 'pose', { actor: 'hero', pose: 'hero-ready' });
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
    const goal = Math.max(-12, target.x - root.x - reach - 2);
    const go = smooth((elapsed - step.from) / (step.at - step.from));
    // 첫 타는 기를 모으며 뒷발에 싣고, 다음 타부터는 짧게만 뺀다
    const pull = (i ? 5 : 12) * smooth((elapsed - step.begin) / Math.max(.01, step.from - step.begin)) * (1 - go);
    dx += (goal - dx) * go - pull;
    if (!i) weight = go;
  });
  const back = smooth((elapsed - cut.leave) / (cut.end - cut.leave));
  const dy = Math.max(-18, Math.min(3, target.feetY - root.y));
  weight -= back;
  return { dx: dx * (1 - back), dy: dy * weight, weight, lift: 0, step: current };
}
