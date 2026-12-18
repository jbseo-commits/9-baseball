// Draw in arena pixels, on the existing layer under both actors. The four
// warning signs describe the move. The burst describes the attacker: e.g.
// the ash kiln and the root keeper share an identical ribbon/ridge pattern.
const seals = {
  ring: ['......####......', '...###....###...', '.##..######..##.', '#..##......##..#',
    '#..##......##..#', '.##..######..##.', '...###....###...', '......####......'],
  cross: ['.##..........##.', '...##......##...', '.....##..##.....', '.......##.......',
    '.......##.......', '.....##..##.....', '...##......##...', '.##..........##.'],
  ridge: ['............##..', '..##.......##...', '.##.##....##....', '##....##.##.....',
    '........##......', '................', '................', '................'],
  stamp: ['.......##.......', '.....##..##.....', '...##..##..##...', '.##..#....#..##.',
    '.##..#....#..##.', '...##..##..##...', '.....##..##.....', '.......##.......'],
};

const pigments = {
  BELL: [0xbf6634, 0xffe498], KITE: [0x398997, 0xc5ffe2], REEL: [0xad5935, 0xffd59b],
  KILN: [0xf13b23, 0xffdc78], SCRIPT: [0x63175e, 0xf69ee8], GLASS: [0x248599, 0xdffffc],
  ROOT: [0x497037, 0xc2eb72], ASH: [0x99504e, 0xffba59], TIDE: [0x267ac0, 0x97fff4],
  NAIL: [0x715774, 0xffd393],
};
const fallback = { ring: 'BELL', cross: 'REEL', ridge: 'NAIL', stamp: 'SCRIPT' };
const round = Math.round;

// The 220ms ground burst loses 80% of its strength. Use that same clock,
// so a freeze holds the drawing and skipping needs no particle cleanup.
function erupt(g, x, y, family, strength) {
  const t = Math.min(1, Math.max(0, (1 - strength) / .8));
  const rise = 1 - (1 - t) ** 3;
  const height = (.36 + .64 * rise) * Math.min(1, (1 - t) * 3);
  if (!height) return;
  const [base, glint] = pigments[family];
  // Two batched passes for the dark body and its narrow illuminated edge.
  for (const lit of [false, true]) {
    const dot = (dx, up, w = 2, h = 2) => {
      g.rect(x + round(dx), y - round(up), lit ? 1 : w, lit ? 1 : h);
    };
    for (const sign of [-1, 1]) {
      if (family === 'BELL') {
        for (const scale of [.58, 1]) {
          const r = (9 + rise * 15) * scale;
          for (let i = 0; i <= 16; i++) {
            const a = i * Math.PI / 16;
            dot(r * Math.cos(a), (sign * 6 * Math.sin(a) + t * 7) * scale, 4);
          }
        }
      } else if (family === 'REEL') {
        // Two squared chains cross and cinch around the stamped spot.
        for (let i = 0; i < 5; i++) {
          const dx = sign * (15 - i * (1 + rise * 5));
          const up = (2 + i * 5) * height;
          dot(dx - 2, up, 5, 1);
          dot(dx - 2, up - 1, 1, 2);
          dot(dx + 2, up - 1, 1, 2);
          dot(dx - 2, up - 3, 5, 1);
        }
      } else if (family === 'SCRIPT') {
        // Seal lifts, breaks into strokes, then drips back to ground.
        const top = height * 18;
        for (let i = 0; i < 6; i++) {
          dot(sign * (10 + t * 4), top - i * 2, 3, 3);
          dot(sign * i * 2, top, 3);
          dot(sign * (3 + i), top - 4 - i, 2);
        }
        if (top > 11) dot(sign * 9, top - 12 - t * 4);
      } else if (family === 'KITE' || family === 'TIDE') {
        // Wind cuts across the floor. Breakers curl out from the centre.
        for (let i = 0; i < 12; i++) {
          const u = i / 11;
          if (family === 'KITE') dot(sign * (9 + t * 4) - 7 + u * 14, u * height * 23, 3, 3);
          else dot(sign * (3 + rise * 4 + u * 13), Math.sin(u * 2.55) * height * 17, 3, 4);
        }
        dot(sign * (17 + t * 5), height * 13 + 6);
      } else if (family === 'KILN' || family === 'ASH') {
        for (let i = 0; i < 7; i++) {
          const v = (i + 1) / 7;
          if (family === 'ASH') {
            const dx = sign * (4 + 10 * Math.sin(6 * v - 5 * t));
            const up = v * (10 + 16 * t);
            dot(dx, up, 4, 3);
            dot(dx + sign * 2, up + 2);
          } else {
            const age = .13 + t * .84;
            const up = (12 + (i * 3 + sign + 6) % 6 * 3) * 4 * age * (1 - age);
            const dx = sign * v * (10 + t * 13);
            for (let j = 0; j < 4; j++) dot(dx * (1 - j * .06), up - j * 2, j + 1, 3);
          }
        }
      } else {
        // Rivets rise straight up. Splinters fan out. Roots fork in mid-air.
        for (const stem of [0, 1]) {
          const h = round((stem ? 13 : 22) * height);
          for (let i = 0; i <= h; i += 2) {
            const bend = family === 'GLASS' ? i * .52 : family === 'ROOT' ? 3 * Math.sin(i * .32) : 0;
            const dx = sign * (4 + 7 * stem + bend);
            dot(dx, i, i > h - 4 ? 2 : 4, 3);
            if (family === 'ROOT' && i === 8) {
              for (let k = 1; k < 5; k++) dot(dx - sign * k, i + k);
            }
          }
        }
      }
    }
    g.fill({ color: lit ? glint : base, alpha: 1 - t * t });
  }
}

export function drawGround(g, x, y, pattern, strength, active, covered = false, reduced = false, enemyId, foreground = g) {
  const faction = enemyId?.split('-')[0];
  const family = Object.hasOwn(pigments, faction) ? faction : fallback[pattern.travel] ?? 'NAIL';
  const seal = seals[pattern.travel] ?? seals.stamp;
  const warmFloor = family === 'KILN' || family === 'ASH';
  const color = covered ? 0x70e2ca : active ? (warmFloor ? 0xfff6dc : 0xffeaba) : (warmFloor ? 0x7ce6ff : 0xffab5c);
  const alpha = strength * (active ? 1 : .8);
  for (const zone of pattern.zones) {
    const px = round(x + (zone % 3 - 1) * 14);
    const py = round(y);
    // Keep the seal under the boots. A crouching hit pose otherwise
    // hides the entire burst, particularly the two central rivets.
    if (active && !reduced) erupt(foreground, px, py, family, strength);
    seal.forEach((row, dy) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') g.rect(px - 16 + i * 2, py - 4 + dy, 2, 1);
    });
    g.fill({ color, alpha });
    // Keep the danger/evade lip visible below the feet. A pair of
    // material-coloured sparks closes in without shifting the footprint.
    if (!reduced && !active && !covered) {
      const inset = round(14 - 8 * strength);
      for (const sign of [-1, 1]) g.rect(px + sign * inset - 1, py - 6, 3, 2);
      g.fill({ color: pigments[family][1], alpha: strength });
    }
    for (const rim of [false, true]) {
      for (let dx = -16; dx <= 16; dx += 2) {
        const edge = py + 3 + round(4 * (1 - (dx / 16) ** 2));
        g.rect(px + dx, edge + Number(rim), 2, rim ? 1 : 3);
      }
      g.fill(rim ? { color: covered ? 0xa2ffe7 : active ? 0xfffae3 : (warmFloor ? 0x9cf0ff : 0xffcc72), alpha: .78 + .22 * strength }
        : { color: warmFloor ? 0x120e1e : 0x321022, alpha: warmFloor ? .97 : .94 });
    }
  }
}
