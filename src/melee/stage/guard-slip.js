// 막으면서 빠지기 (작가 확정 2026-12-25): 패링한 뒤와 마지막 한 발을 막은 뒤, 받은 충격을 타고 뒤로 미끄러졌다가 돌아온다.
// 이미 있는 빈 시간에만 넣는다. 접촉, 피해, 다음 준비 자세, 턴의 길이는 그대로다. 가드는 지금처럼 짧게 버틴다.
const round = x => Math.round(x * 1000) / 1000;
const SLIP = Object.freeze({ least: .22, most: .46, pose: .36, parry: 34, last: 40 });
const REST = /^hero-(ready|reel-(swat|brace|charm)-|ward-\d|parry|reel-guard-\d-(press|exit)|guard-set|guard)/;

export function slipAway(cues) {
  const contacts = cues.filter(c => c.type === 'contact').sort((a, b) => a.t - b.t);
  const caught = c => ['guard', 'parry'].includes(c.kind) && !c.ground && !c.pierceGuard && !c.finisher;
  const added = [];
  contacts.forEach((c, i) => {
    const next = contacts[i + 1];
    if (!caught(c) || (next && c.kind !== 'parry')) return;
    const poses = cues.filter(x => x.type === 'pose' && x.actor === 'hero' && x.t > c.t && !(next && x.t >= next.t)).sort((a, b) => a.t - b.t);
    const reach = next ? SLIP.parry : SLIP.last;
    // 마지막 회전은 그대로 두고, 몸을 뒤로 빼며 돈다
    const whirl = !next && poses.find(x => x.pose.startsWith('hero-reel-whirl-out'));
    if (whirl) {
      const stop = cues.find(x => x.type === 'camera' && x.mode === 'plan' && x.t > whirl.t)?.t ?? whirl.t + SLIP.most;
      added.push(...glide(c.t + .09, round(Math.min(.62, stop - c.t - .09)), reach));
      return;
    }
    // 바로 받아친 뒤라면 벤 다음에 빠진다
    const acts = poses.filter(x => !REST.test(x.pose));
    const strike = cues.filter(x => x.type === 'outline' && x.t > c.t && !(next && x.t >= next.t) && acts[0] && acts[0].t < x.t && x.t - acts[0].t < .3).at(-1);
    // 벤 손을 거두는 자세는 미끄러지는 자세로 바뀐다
    const busy = acts.filter(x => !(strike && x.t > strike.t && x.t < strike.t + .3 && x.pose.startsWith('hero-technique-')));
    const start = round(strike ? strike.t + .15 : c.t + (c.film ? c.kind === 'parry' ? .3 : .16 : .1));
    const stop = Math.min(busy.find(x => x.t > start)?.t ?? Infinity, next ? next.t - .16 : Infinity,
      ...cues.filter(x => x.t > start && (['dash', 'cutPass', 'result', 'cinema'].includes(x.type) || x.type === 'camera' && x.mode === 'plan')).map(x => x.type === 'camera' ? x.t + .12 : x.t)); // 돌아오는 걸음은 계획 화면으로 조금 넘어가도 된다
    if (busy.find(x => x.t > start)?.pose === 'hero-step-back') return; // 이미 물러날 참이다
    const room = Math.min(SLIP.most, stop - start);
    if (busy.some(x => x.t <= start && !(strike && x.t <= strike.t)) || room < SLIP.least) return;
    const fit = round(Math.min(SLIP.pose, room - .02, (poses.find(x => x.pose.startsWith('hero-idle'))?.t ?? Infinity) - start));
    for (let k = cues.length - 1; k >= 0; k--) if (poses.includes(cues[k]) && cues[k].t >= start && cues[k].t < start + fit) cues.splice(k, 1);
    added.push({ t: start, type: 'pose', actor: 'hero', pose: 'hero-slip', fit }, ...glide(start, round(room), reach));
    if (stop - start - fit > .03) added.push({ t: round(start + fit), type: 'pose', actor: 'hero', pose: 'hero-ready' });
  });
  cues.push(...added);
  return added.length > 0;
}

const glide = (t, dur, reach) => [
  { t: round(t), type: 'knock', actor: 'hero', dx: -reach, dur, shape: 'slip' },
  { t: round(t), type: 'afterimage', actor: 'hero', count: 3, shade: true },
  { t: round(t), type: 'fx', fx: 'guardSkid', at: 'heroFeet', heavy: true },
];
