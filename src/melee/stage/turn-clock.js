// The script is the single source of pose, impact, travel and HP times.
// Map scene seconds to elapsed seconds once per turn. Integrating across
// boundaries keeps the first frame of a stop from inheriting a fast wind-up.
// 공방이 읽히는 시간 (작가 2026-12-26: "너무 빨라서 공방이 잘 안 보인다"). 1배속에서 눈에 보이는 초다.
export const READ = {
  flight: .28, // 화살이 날아오는 시간. 어디로 오는지 눈으로 따라간다
  back: .2, // 되돌려 보낸 화살
  hold: .2, // 막은 자세가 보이는 시간
};
const pace = (dur, seconds) => Math.max(.45, Math.min(1.2, dur / seconds));

export function turnClock({ cues, duration, freezes, slows }) {
  const windows = [];
  const keep = (start, end, rate) => {
    const a = Math.max(start, 0), b = Math.min(end, duration);
    if (b > a) windows.push({ a, b, rate });
  };

  const lastHit = cues.findLast(c => c.type === 'pose' && c.pose?.startsWith('hero-hit-'));
  for (const c of cues) {
    const t = c.t;
    // 맞는 자세가 읽힐 만큼만 늦춘다. 연달아 맞으면 마지막 한 번만 일어설 때까지 보여 턴이 늘어지지 않는다
    if (c === lastHit) keep(t, t + (c.brace ? .36 : .2), c.brace ? 1.2 : 1.45);
    else if (c.type === 'pose' && c.brace) keep(t, t + .2, 2);
    switch (c.type) {
      case 'arrow':
      case 'ordnance': {
        // Preserve the last-moment catch. Long lobs speed up in flight,
        // but the final approach and any overlapping release still read.
        if (!c.back) keep(t - (c.red ? .50 : .21), t, 1.4);
        keep(t, t + c.dur, pace(c.dur, c.back ? READ.back : READ.flight));
        break;
      }
      case 'contact':
        // 받은 영상으로 막을 때는 휘두르는 과정이 보이게 한 발마다 조금 늦춘다 (작가 확정)
        // 한 발에 0.2초쯤. 휘두르는 준비와 쳐 낸 뒤를 늦추고, 패링을 더 오래 보인다
        if (c.film) { keep(t - .2, t, .66); keep(t, t + (c.kind === 'parry' ? .34 : .2), .66); }
        keep(t - .098, t, c.ground ? 1.5 : 1);
        keep(t, t + .1, .1 / READ.hold); // 막은 자세를 먼저 보인다. 번쩍임과 숫자는 그 사이에 뒤따른다 (body-first.js)
        keep(t + .1, t + .18, 1.1);
        break;
      case 'ground':
        keep(t, t + c.dur, 1.9);
        break;
      case 'groundBurst':
        keep(t, t + c.dur, 1.35);
        break;
      case 'dash':
        keep(t, t + c.dur, 1.55);
        break;
      case 'cutPass':
        // 연속 베기는 타마다 자세가 읽히도록 거의 제 속도로 본다
        if (c.chain) { keep(t, t + c.span, 1.12); break; }
        keep(t, t + c.wind, 1.9);
        keep(t + c.wind, t + c.land, 1.35);
        keep(t + c.land, t + c.end, 1.7);
        break;
      case 'gather':
        keep(t, t + c.wind, 1.45);
        break;
      case 'outline':
        // Leave the wind-up and the first recoil drawing on either side
        // of a damaging cut. The remainder flows into the next action.
        keep(t - .12, t + .18, 1.05);
        break;
      case 'knock':
        // 미끄러지는 동안은 빨리 감지 않는다. 돌아오는 걸음은 다음 준비와 겹쳐도 된다
        if (c.shape === 'slip') keep(t, t + c.dur * .75, 1.4);
        break;
      case 'enemyPhase':
        keep(t, t + .78, 1.5);
        break;
      case 'pose':
        if (c.pose === 'archer-down' || c.pose === 'hero-down') keep(t, t + .86, 1.42);
        break;
    }
  }
  // Keep big impacts planted. A normal block has a shorter metal tick.
  for (const f of freezes) keep(f.t, f.t + f.d, f.d < .08 ? 1.18 : 1);
  for (const s of slows) keep(s.t, s.t + s.d, s.k);

  // Shorten only open spaces between shots and the hand-off to planning.
  // Never borrow time from a live projectile, charge, strike or hit-stop.
  const firstCatch = cues.find(c => c.type === 'contact');
  const lastCut = cues.findLast(c => c.type === 'exchangeCut' && !c.reflected);
  const plan = cues.findLast(c => c.type === 'camera' && c.mode === 'plan');
  const edges = [...new Set([0, duration, ...windows.flatMap(w => [w.a, w.b])])].sort((a, b) => a - b);
  const spans = [];
  let elapsed = 0;
  for (let i = 1; i < edges.length; i++) {
    const t = edges[i - 1], end = edges[i];
    // Only the planning camera, recocking and unoccupied recovery get
    // full acceleration. If two moves overlap the slower one wins.
    const exchange = t >= firstCatch?.t && t < lastCut?.t;
    let rate = exchange ? 3.6 : t >= plan?.t ? 4.2 : 3;
    for (const w of windows) if (w.a < end && t < w.b) rate = Math.min(rate, w.rate);
    if (spans.at(-1)?.rate !== rate) spans.push({ t, elapsed, rate });
    elapsed += (end - t) / rate;
  }

  function time(t) {
    const span = spans.findLast(s => s.t <= t);
    return span.elapsed + (t - span.t) / span.rate;
  }
  function advance(t, seconds) {
    const target = time(t) + seconds;
    const span = spans.findLast(s => s.elapsed <= target);
    return span.t + (target - span.elapsed) * span.rate;
  }
  return { time, advance };
}
