// 화살 쳐 내기 (작가 확정 2026-12-25): 날아오는 높이(위, 가운데, 아래)에 맞춰 받은 영상의 동작으로 막는다.
// 정밀 패링은 가시와 사슬을 두르고(작가 확정), 패링은 크게 베어 쳐 내고, 가드는 같은 높이의 버티는 장면만 짧게 쓴다.
// 언제 어느 부위를 막는지는 timeline.js가 정한 그대로다. 여기서는 그 순간의 자세만 바꾼다.
const round = x => Math.round(x * 1000) / 1000;
const ROWS = ['high', 'mid', 'low'];
const SPAN = { precise: .6, parry: .52, guard: .34 };
// 막기의 준비와 회수, 그리고 가볍게 받아치는 예전 자세. 쳐 내는 동작이 곧 받아치기다
const OLD = /^hero-(ready|counter$|parry|ward-\d|guard|reel-guard-|reel-wide-|turn-|plant-|transfer-|cross|exchange|technique-)/;

/** catches: art/film-moves.js의 { high, mid, low } = { parry: [{ name, a, b }], guard: [...] } */
export function filmGuards(cues, catches) {
  const contacts = cues.filter(c => c.type === 'contact').sort((a, b) => a.t - b.t);
  const taken = {};
  let free = 0; // 앞 동작이 끝나는 시각
  contacts.forEach((c, i) => {
    const next = contacts[i + 1];
    if (!['guard', 'parry'].includes(c.kind) || c.ground || c.pierceGuard) { free = c.t + .2; return; }
    const row = ROWS[Math.floor(c.zone / 3)], tier = c.kind === 'parry' && c.precise && catches[row]?.precise?.length ? 'precise' : c.kind, list = catches[row]?.[tier];
    if (!list?.length) { free = c.t; return; }
    const key = row + tier, move = list[(taken[key] = (taken[key] ?? -1) + 1) % list.length];
    const shot = cues.find(x => (x.type === 'arrow' || x.type === 'ordnance') && !x.back && x.shot === c.shot);
    const hero = () => cues.filter(x => x.type === 'pose' && x.actor === 'hero').sort((a, b) => a.t - b.t);
    // 앞에서 하던 큰 동작(베기, 맞는 자세, 돌진)은 끊지 않는다
    const before = hero().filter(x => x.t < c.t && !OLD.test(x.pose) && !x.film && !/whirl/.test(x.pose)).at(-1);
    const start = round(Math.min(c.t, Math.max(free, before ? before.t + .12 : 0, Math.min(c.t - .2, (shot?.t ?? c.t) - .1))));
    const after = hero().filter(x => x.t > c.t && !(next && x.t >= next.t));
    const act = after.find(x => !OLD.test(x.pose));
    const stop = Math.min(act?.t ?? Infinity, ...cues.filter(x => x.t > c.t && (['dash', 'cutPass', 'result'].includes(x.type) || x.type === 'camera' && x.mode === 'plan')).map(x => x.t),
      next ? Math.max(c.t + .08, next.t - .24) : Infinity);
    const span = round(Math.min(SPAN[tier], stop - c.t));
    for (let k = cues.length - 1; k >= 0; k--) {
      const x = cues[k];
      if (x.type === 'pose' && x.actor === 'hero' && !x.film && OLD.test(x.pose) && ((x.t >= start && x.t <= c.t) || (x.t > c.t && x.t < stop && !(x.pose === 'hero-ready' && x.t >= c.t + span)))) cues.splice(k, 1);
      else if (x.type === 'bladeTurn' && x.t === c.t || x.type === 'wardSweep' && x.t >= start && x.t <= c.t || x.type === 'cardEdge' && x.t > c.t && x.t < stop) cues.splice(k, 1);
      else if (x.t > c.t && x.t < stop && (x.type === 'exchangeCut' && !x.heavy || x.fx === 'counterSlash')) x.drawn = true; // 자취가 그림에 있다
    }
    const pose = `hero-reel-${move.name}-cut`;
    if (c.t - start > .04) cues.push({ t: start, type: 'pose', actor: 'hero', pose: `hero-reel-${move.name}-wind`, fit: round(c.t - start), film: true });
    cues.push({ t: c.t, type: 'pose', actor: 'hero', pose, fit: round(Math.max(.08, span)), catchShot: c.shot, film: true });
    if (stop - c.t - span > .05 && !after.some(x => x.pose === 'hero-ready' && x.t >= c.t + span && x.t < stop)) cues.push({ t: round(c.t + span), type: 'pose', actor: 'hero', pose: 'hero-ready' });
    for (const x of [c, shot]) if (x) { x.contactPose = pose; x.film = { contact: pose, guard: { a: move.a, b: move.b } }; }
    free = round(c.t + Math.min(span, .3));
  });
}
