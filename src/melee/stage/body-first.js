// 맞닿는 순간에는 몸이 먼저다 (작가 2026-12-26). 한꺼번에 터지던 번쩍임, 확대, 글자, 숫자를 자세보다 한 박자 늦춘다.
// 소리, 진동, 흔들림, 불꽃은 그대로 맞닿는 순간에 남긴다: 손맛은 늦추지 않는다. 원래 대본은 고치지 않는다.
export const AFTER_BODY = .06; // 대본의 초. 이 구간은 느리게 흘러 화면에서는 0.12초쯤이다 (turn-clock.js)
const LATE = new Set(['flash', 'whiteout', 'bloom', 'zoom', 'label', 'number']);

export function bodyFirst(script) {
  const hits = script.cues.filter(c => c.type === 'contact').map(c => c.t);
  if (!hits.length) return script;
  const cues = script.cues.map(c => ((LATE.has(c.type) || (c.type === 'accent' && c.kind !== 'finisher')) && hits.some(t => Math.abs(c.t - t) < .02)
    ? { ...c, t: Math.min(script.duration, Math.round((c.t + AFTER_BODY) * 1000) / 1000) } : c));
  // 같은 시각의 순서는 그대로 둔다
  return { ...script, cues: cues.map((c, i) => [c, i]).sort((a, b) => a[0].t - b[0].t || a[1] - b[1]).map(([c]) => c) };
}
