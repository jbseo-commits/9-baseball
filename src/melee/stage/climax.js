// 한 턴을 전부 막아 냈을 때 (작가 확정 2026-12-25): 화살 세 발 이상을 하나도 맞지 않고, 밀착에서 마지막 한 발을 패링하면
// 그 받아치기가 도약 찌르기로 나온다. 피해와 순서는 그대로이고, 뛰어오르는 시간만큼 받아치기부터 뒤가 함께 밀린다.
const round = x => Math.round(x * 1000) / 1000;
const SWAT = .3, WIND = .56; // 쳐 내는 동작이 보이는 시간, 뛰어올라 찌르기까지

export function climax({ cues, freezes, slows }, { shots, tone }) {
  const contacts = cues.filter(c => c.type === 'contact').sort((a, b) => a.t - b.t), last = contacts.at(-1);
  if (contacts.length < 3 || contacts.length < shots || !contacts.every(c => ['guard', 'parry'].includes(c.kind) && !c.ground && !c.playerDamage)) return 0;
  if (last.kind !== 'parry' || last.finisher || last.pierceGuard) return 0;
  const strike = cues.filter(c => c.type === 'outline' && c.t > last.t && c.t < last.t + .6).sort((a, b) => a.t - b.t)[0];
  if (!strike || cues.some(c => (c.type === 'cutPass' || c.type === 'dash') && c.t > last.t && c.t <= strike.t)) return 0;
  const from = last.t + .001, hit = strike.t, up = round(last.t + SWAT), land = round(up + WIND), wait = round(land - hit);
  for (let i = cues.length - 1; i >= 0; i--) {
    const c = cues[i];
    if (c.t <= from || c.t > hit + .5) continue;
    if (c.type === 'pose' && c.actor === 'hero' && c.t < hit + .34 && !/^hero-(down|victory|dash|step-back)/.test(c.pose)) cues.splice(i, 1);
    else if (c.t <= hit + .01 && (c.type === 'lunge' && c.actor === 'hero' || c.type === 'exchangeCut' || /^(counterSlash|heavyCounterSlash)$/.test(c.fx ?? '') || c.type === 'cardEdge' || c.type === 'sfx' && c.id === 'slash')) cues.splice(i, 1);
  }
  for (const c of cues) if (c.t >= hit - .001) c.t = round(c.t + wait);
  for (const f of [...freezes, ...slows]) if (f.t >= hit - .001) f.t = round(f.t + wait);
  for (const c of cues) if (c.type === 'outline' && c.t === land) c.drawnArc = tone;
  cues.push(
    { t: up, type: 'pose', actor: 'hero', pose: 'hero-finisher-ready', reel: 'climax', beat: 'wind', fit: WIND },
    { t: up, type: 'fx', fx: 'landDust', at: 'heroFeet' },
    { t: up, type: 'sfx', id: 'finisherCharge' },
    { t: round(land - .12), type: 'sfx', id: 'slash' },
    { t: round(land - .1), type: 'lunge', actor: 'hero', dx: 22, dur: .5 },
    { t: land, type: 'pose', actor: 'hero', pose: 'hero-finisher-cut', reel: 'climax', beat: 'cut', fit: .62 },
    { t: land, type: 'impactFrame', dur: .06 },
    { t: land, type: 'fx', fx: 'landDust', at: 'heroFeet' },
    { t: land, type: 'shake', amp: 7, dur: .34, dir: 1 },
    { t: round(land + .62), type: 'pose', actor: 'hero', pose: 'hero-ready' },
  );
  slows.push({ t: up, d: WIND, k: 1 }, { t: land, d: .5, k: .95 });
  return wait;
}
