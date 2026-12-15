// Fit the release into the existing recovery window. Do not advance a strike,
// move a contact, or interrupt the counter, even if the next strike is fatal.
export function joinDefense(cues, start, defense, liveDefense) {
  const beat = [...cues].reverse().find(c => c.type === 'contact');
  if (!beat) return;
  const zone = beat.zone;
  const caught = beat.kind === 'parry' || beat.kind === 'guard';
  const motion = caught && defense?.shot === beat.shot ? defense : null;
  const release = liveDefense?.[zone]?.recover;
  const preceding = cues.filter(c => c.actor === 'hero' && c.type === 'pose'
    && c.t >= beat.t && c.t <= start + .001).sort((a, b) => a.t - b.t);
  const last = preceding.at(-1);
  const side = motion?.direction ?? (zone % 3 === 0 ? -1 : 1);
  const height = Math.floor((zone ?? 4) / 3);
  const into = motion?.linked || motion?.modifiers?.length || motion?.trained;
  // Change the loaded side of a linked technique. The artist's first pivot,
  // boot registrations and edge anchors still follow this bridge intact.
  const pivot = height * 3 + (side < 0 ? 0 : 2);
  const prep = liveDefense?.[into ? pivot : zone]?.prepare;
  const take = caught ? release : liveDefense?.[height * 3 + 1]?.prepare;
  if (!take) return;
  if (last?.pose === 'hero-ready') last.pose = take;
  const free = start - Math.max(last?.t ?? 0, beat.t);
  if (free < .145) return;
  const frame = caught && prep && (into || motion?.change) ? prep : take;
  const dur = Math.min(free - .055, into ? .135 : .097);
  const at = Math.round((start - dur) * 1000) / 1000;
  // A cancelled volley can leave a long wait before the rotation. Shift
  // weight once, then settle back on the actual side that defended.
  if (free > .36) {
    const pose = ['hero-transfer-high', 'hero-transfer-pivot', 'hero-transfer-low'][height];
    if (pose) cues.push({ t: Math.round((start - .307) * 1000) / 1000, type: 'pose', actor: 'hero', pose });
  }
  if (free > .36 || frame !== last?.pose) cues.push({ t: at, type: 'pose', actor: 'hero', pose: frame });
  cues.push({ t: at, type: 'wardWeight', dur, dx: -side * (into ? 4 : 2),
    rot: -side * .025, dip: [.025, .047, .065][height] ?? .04 });
}

export function holdVictory(cues) {
  const down = cues.find(c => c.pose === 'archer-down');
  if (!down) return;
  const last = cues.filter(c => c.actor === 'hero' && c.type === 'pose' && c.t <= down.t)
    .sort((a, b) => a.t - b.t);
  while (last.length > 1 && last.at(-1).pose === 'hero-ready') {
    cues.splice(cues.indexOf(last.pop()), 1);
  }
}
