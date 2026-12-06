// Pixel silhouettes and flight paths shared by the playable arena and the art review.

const n = Math.round;
const cap = (x) => Math.max(0, Math.min(1, x));
const shotAliases = { bell: 'shard', glass: 'shard', bead: 'ball', kite: 'dart', reel: 'hook' };
const shotPalette = { shard: 0xffcc9d, dart: 0xd7e6c8, ember: 0xeeac72, ball: 0xd3bfa3,
  hook: 0xf4dbb3, disc: 0xdac9aa, barb: 0xb7c791, spike: 0xffdfbc, spark: 0xffdeb7,
  ribbon: 0xebc9a9, water: 0xbce4db, ink: 0xcbbbd5 };

export function pathAt(source, target, u, travel) {
  const v = cap(u);
  const x = source.x + (target.x - source.x) * v;
  let y = source.y + (target.y - source.y) * v;
  if (travel === 'bead') {
    y -= (1 - v) * 16 * Math.abs(Math.sin(v * Math.PI * 3));
  } else if (travel === 'kite' || travel === 'arc') {
    y -= (travel === 'kite' ? 32 : 25) * Math.sin(Math.PI * v);
  } else if (travel === 'skip' || travel === 'slide') {
    y += 14 * Math.sin(Math.PI * v) - (travel === 'skip' ? 12 * Math.abs(Math.sin(Math.PI * 3 * v)) : 0);
  } else if (travel === 'beam') {
    y -= (v < .55 ? v/.55 : (1-v)/.45) * 23;
  }
  return { x: n(x), y: n(y) };
}

export function drawShot(trace, at, behind, pattern, strong = false) {
  const kind = pattern.displayShot?.kind ?? pattern.shot ?? shotAliases[pattern.travel];
  const color = pattern.displayShot?.ink ?? pattern.ink;
  const ink = color ? Number.parseInt(color.slice(1), 16) : shotPalette[kind];
  if (strong) trace.poly([at.x, at.y - 7, at.x + 9, at.y, at.x, at.y + 7, at.x - 9, at.y])
    .stroke({ color: 0xffe7b8, width: 1.35 });
  const angle = Math.atan2(behind.y - at.y, behind.x - at.x);
  const length = ['seedPod', 'ashRibbon', 'shellSpine'].includes(kind) ? 15 : ['dart', 'spike', 'barb'].includes(kind) ? 12 : 7;
  const tail = { x: n(at.x + Math.cos(angle) * length), y: n(at.y + Math.sin(angle) * length) };
  const side = { x: -Math.sin(angle) * 2, y: Math.cos(angle) * 2 };
  if (kind === 'ballast') {
    trace.poly([at.x-5,at.y-2,at.x-3,at.y-5,at.x+3,at.y-5,at.x+6,at.y-1,
      at.x+4,at.y+5,at.x-3,at.y+6,at.x-6,at.y+2]).fill(0x342d2d).stroke({ color: 0x19191c, width: 1 });
    trace.rect(at.x-3,at.y-3,4,2).fill(ink);
    trace.rect(at.x-4,at.y,1,2).fill(ink);
    trace.rect(at.x+1,at.y-6,3,2).fill(0xa78560);
  } else if (kind === 'woodenBall') {
    trace.poly([at.x-6,at.y-2,at.x-3,at.y-6,at.x+3,at.y-6,at.x+6,at.y-3,
      at.x+6,at.y+3,at.x+2,at.y+6,at.x-3,at.y+6,at.x-6,at.y+3])
      .fill(0x835137).stroke({ color: 0x2c2220, width: 1 });
    trace.ellipse(at.x-1,at.y-1,4,4).fill(ink);
    trace.ellipse(at.x-2,at.y-1,2.8,3.5).stroke({ color: 0xb67f58, width: 1 });
    trace.rect(at.x-3,at.y-4,3,1).fill(0xecd2a0);
  } else if (kind === 'emberCage') {
    trace.poly([at.x-8,at.y,at.x-5,at.y-6,at.x+1,at.y-7,at.x+7,at.y-4,
      at.x+8,at.y+2,at.x+3,at.y+7,at.x-4,at.y+6]).fill(0x55352e)
      .stroke({ color: 0x251c1d, width: 2 });
    trace.circle(at.x,at.y,4).fill(ink);
    trace.rect(at.x-2,at.y-2,3,2).fill(0xffd08e);
    trace.moveTo(at.x-4,at.y-5).lineTo(at.x-2,at.y+6).moveTo(at.x+4,at.y-5).lineTo(at.x+3,at.y+6)
      .stroke({ color: 0x936744, width: 1.5 });
  } else if (kind === 'ashPan') {
    trace.poly([at.x-11,at.y-4,at.x-6,at.y-1,at.x+4,at.y,at.x+10,at.y-4,
      at.x+7,at.y+3,at.x+1,at.y+5,at.x-6,at.y+3]).fill(0x57454a)
      .stroke({ color: 0x282228, width: 1 });
    trace.moveTo(at.x-10,at.y-3).lineTo(at.x-5,at.y).lineTo(at.x+4,at.y+1).lineTo(at.x+9,at.y-3)
      .stroke({ color: ink, width: 1.5 });
  } else if (kind === 'brineBubble') {
    trace.circle(at.x,at.y,6).fill({ color: 0x6b9fab, alpha: .48 })
      .stroke({ color: 0x283f4a, width: 2 });
    trace.circle(at.x,at.y,5).stroke({ color: ink, width: 1.25 });
    trace.rect(at.x-3,at.y-4,3,2).fill(0xe0f3ed);
    trace.rect(at.x+2,at.y+2,2,1).fill(0xaecbd0);
  } else if (kind === 'saltCrystal') {
    trace.poly([at.x-6,at.y,at.x-3,at.y-5,at.x+2,at.y-6,at.x+6,at.y-2,
      at.x+5,at.y+3,at.x,at.y+5,at.x-4,at.y+3])
      .fill(ink).stroke({ color: 0x455054, width: 1 });
    trace.poly([at.x-3,at.y-3,at.x+2,at.y-4,at.x+1,at.y,at.x-4,at.y+1]).fill(0xe2e2cb);
  } else if (kind === 'shellSpine') {
    trace.poly([at.x,at.y,tail.x+side.x*2,tail.y+side.y*2,tail.x-side.x*2,tail.y-side.y*2])
      .fill(ink).stroke({ color: 0x3d3536, width: 1 });
    trace.moveTo(tail.x+side.x,tail.y+side.y).lineTo(at.x+n((tail.x-at.x)*.48),at.y-2)
      .stroke({ color: 0xeaddc0, width: 1 });
  } else if (kind === 'magnet' || kind === 'clod') {
    const sideInk = kind === 'clod' ? 0x734b39 : 0x3c3937;
    trace.poly([at.x-4,at.y-4,at.x+3,at.y-5,at.x+5,at.y-2,at.x+4,at.y+4,
      at.x-3,at.y+5,at.x-5,at.y+2]).fill(sideInk).stroke({ color: 0x201d1e, width: 1 });
    trace.poly([at.x-3,at.y-3,at.x+2,at.y-4,at.x+3,at.y,at.x-3,at.y+1]).fill(ink);
    trace.rect(at.x-3,at.y-2,1,2).fill(0xe3d8c4);
  } else if (kind === 'hollowRing') {
    const outline = [at.x-5,at.y-2,at.x-2,at.y-5,at.x+2,at.y-5,at.x+5,at.y-2,
      at.x+5,at.y+2,at.x+2,at.y+5,at.x-2,at.y+5,at.x-5,at.y+2];
    trace.poly(outline).stroke({ color: 0x211b1e, width: 4 });
    trace.poly(outline).stroke({ color: ink, width: 2 });
    trace.moveTo(at.x-4,at.y-2).lineTo(at.x-2,at.y-4).lineTo(at.x+1,at.y-4)
      .stroke({ color: 0xefddbc, width: 1 });
  } else if (kind === 'spool') {
    trace.ellipse(at.x+3,at.y+1,5,4).fill(0x493728).stroke({ color: 0x231d1b, width: 1 });
    trace.ellipse(at.x,at.y,5,4).fill(ink).stroke({ color: 0x271f1d, width: 1 });
    trace.ellipse(at.x,at.y,2,1.6).fill(0x2b2324);
    trace.rect(at.x-3,at.y-2,3,1).fill(0xd7b88d);
  } else if (kind === 'seedPod') {
    const x = n((at.x + tail.x) / 2), y = n((at.y + tail.y) / 2);
    trace.poly([at.x,at.y,x+side.x*2,y+side.y*2,tail.x,tail.y,
      x-side.x*2,y-side.y*2]).fill(ink).stroke({ color: 0x362820, width: 1 });
    trace.rect(x-2,y-2,4,1).fill(0xffe8be);
  } else if (kind === 'tetherHook') {
    const points = [[6,1],[0,1],[-3,0],[-4,-2],[-2,-4],[1,-4]];
    const outline = points.flatMap(([along, across]) => [
      n(at.x + along*Math.cos(angle) - across*Math.sin(angle)),
      n(at.y + along*Math.sin(angle) + across*Math.cos(angle)),
    ]);
    trace.poly(outline, false).stroke({ color: 0x211a1d, width: 4 });
    trace.poly(outline, false).stroke({ color: ink, width: 2 });
  } else if (kind === 'inkCloud') {
    trace.poly([at.x-7,at.y,at.x-6,at.y-3,at.x-2,at.y-5,at.x+2,at.y-4,
      at.x+3,at.y-2,at.x+6,at.y-2,at.x+7,at.y+1,at.x+4,at.y+4,at.x-3,at.y+4])
      .fill(0x352638).stroke({ color: 0x211d29, width: 1 });
    trace.rect(at.x-4,at.y-3,4,2).fill(ink);
    trace.rect(at.x+1,at.y+1,3,1).fill(ink);
    trace.rect(tail.x+1,tail.y+1,2,2).fill(ink);
  } else if (kind === 'ashRibbon') {
    const x = n((at.x + tail.x) / 2), y = n((at.y + tail.y) / 2);
    trace.poly([at.x,at.y,x+side.x,y+side.y,tail.x+side.x*2,tail.y+side.y*2,
      tail.x,tail.y,x-side.x*2,y-side.y*2]).fill(ink).stroke({ color: 0x322831, width: 1 });
    trace.moveTo(at.x,at.y).lineTo(x,y).stroke({ color: 0xe0d5c5, width: 1 });
  } else if (kind === 'wax') {
    trace.poly([at.x-4,at.y,at.x-2,at.y-4,at.x+2,at.y-3,at.x+5,at.y-1,
      at.x+3,at.y+3,at.x-1,at.y+4]).fill(ink).stroke({ color: 0x302123, width: 1 });
    trace.moveTo(at.x-3, at.y).lineTo(at.x-2, at.y-3).lineTo(at.x+1, at.y-3)
      .stroke({ color: 0xffe0ad, width: 1 });
  } else if (kind === 'ball' || kind === 'ember' || kind === 'water') {
    trace.circle(at.x, at.y, kind === 'ball' ? 3 : 4).fill(0x282024);
    trace.circle(at.x, at.y - 1, 2.4).fill(ink);
    trace.rect(at.x - 1, at.y - 2, 2, 1).fill(0xffeed5);
    if (kind === 'ember') trace.rect(tail.x, tail.y, 3, 2).fill({ color: ink, alpha: .65 });
  } else if (kind === 'hook') {
    trace.moveTo(tail.x + side.x, tail.y + side.y).lineTo(at.x, at.y)
      .lineTo(at.x - side.x, at.y - side.y).lineTo(tail.x - side.x, tail.y - side.y)
      .stroke({ color: ink, width: 2 });
  } else if (kind === 'disc') {
    trace.ellipse(at.x, at.y, 5, 2.3).stroke({ color: ink, width: 2 });
    trace.rect(at.x - 2, at.y, 3, 1).fill(0x1f1921);
  } else if (kind === 'scrapPlate') {
    trace.ellipse(at.x,at.y+1,8,3).fill(0x423942).stroke({ color: 0x231c21, width: 1 });
    trace.ellipse(at.x,at.y-1,7.5,2.5).fill(ink);
    trace.rect(at.x-4,at.y-2,5,1).fill(0xe1d1b9);
  } else if (kind === 'spark' || kind === 'ribbon' || kind === 'ink') {
    trace.poly([at.x-3,at.y,at.x,at.y-3,tail.x+side.x*2,tail.y+side.y*2,
      tail.x,tail.y,tail.x-side.x*2,tail.y-side.y*2]).fill({ color: ink, alpha: .86 });
    trace.rect(at.x - 1, at.y, 3, 2).fill(0xffead2);
  } else {
    trace.poly([at.x, at.y, tail.x + side.x, tail.y + side.y,
      tail.x, tail.y, tail.x - side.x, tail.y - side.y]).fill(ink).stroke({ color: 0x252122, width: .9 });
  }
}

export function drawChain(trace, a, b, u) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const x = n(a.x + (b.x - a.x) * f);
    const y = n(a.y + (b.y - a.y) * f + 10 * Math.sin(Math.PI * f) * Math.sin(Math.PI * u));
    trace.rect(x, y, i % 2 ? 4 : 2, 2).fill(i % 2 ? 0x92765f : 0xc6ad86);
  }
}

export function drawReflectionGuide(trace, source, target, color) {
  const bend = pathAt(source, target, .55, 'beam');
  const ink = Number.parseInt(color.slice(1), 16);
  for (const [start, end] of [[source, bend], [bend, target]]) {
    const count = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 9));
    for (let index = 1; index < count; index++) {
      const x = n(start.x + (end.x - start.x) * index / count);
      const y = n(start.y + (end.y - start.y) * index / count);
      trace.rect(x, y, 2, 1).fill({ color: ink, alpha: .74 });
    }
  }
  trace.poly([bend.x-3,bend.y,bend.x,bend.y-3,bend.x+3,bend.y,bend.x,bend.y+3])
    .stroke({ color: ink, width: 1, alpha: .85 });
}
