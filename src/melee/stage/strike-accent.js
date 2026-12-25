// Logical screen pixels. The centre tracks the contact as the camera moves during a stop.
// Keep the fighters over the spread. Only the narrow core crosses the silhouette.
const mastery = { hero: 0xff4951, liv: 0xffc65a, ines: 0xff68c5, karna: 0xff9427, sera: 0x88bfff };
export function strikeInk(kind, fighter) {
  if (kind === 'mastery') return mastery[fighter] ?? 0xffdc9b;
  return kind === 'heavy' ? 0xff982e : kind === 'finisher' ? 0x37ffe1 : 0x98e8ff;
}

export function drawAccent(back, front, kind, x, y, age, w, h) {
  back.clear();
  front.clear();
  x = Math.round(x);
  y = Math.round(y);
  const frame = Math.floor(age * 60);
  if (kind === 'precise') {
    if (frame >= 6) return false;
    for (let i = 0; i < 22; i++) {
      const a = (i + .19 * Math.sin(i * 7)) * Math.PI / 11;
      const c = Math.cos(a), s = Math.sin(a);
      const r = 38 + (i * 37 % 65) - frame * 2.5;
      const edge = Math.min((c > 0 ? w - x : -x) / c, (s > 0 ? h - y : -y) / s);
      if (edge < r + 12) continue;
      const d = i % 3 ? 2 : 4;
      const ex = Math.round(x + edge * c), ey = Math.round(y + edge * s);
      back.poly([Math.round(x + r * c), Math.round(y + r * s), ex - s*d, ey + c*d, ex + s*d, ey - c*d])
        .fill({ color: i % 3 ? 0x89e4ff : 0xfff6cd, alpha: Math.max(.1, .78 - frame * .12) });
    }
    return true;
  }
  if (kind === 'finisher') {
    if (frame >= 7) return false;
    const alpha = 1 - frame / 7;
    front.rect(x - 3, 0, 7, h).fill({ color: 0x37ffe1, alpha: alpha * .4 });
    front.rect(x - 1, 0, frame < 3 ? 3 : 1, h).fill({ color: 0xe3fff5, alpha });
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? -1 : 1;
      front.rect(x + side * (5 + (i*7 % 13)), y + side * (i * 14 + 8 * frame), 1, side * (3 + i))
        .fill({ color: 0x83ffec, alpha });
    }
    return true;
  }
  if (kind !== 'heavy' || age >= .2) return false;
  if (frame < 2) {
    const left = Math.round(y + .18*x), right = Math.round(y - .18*(w-x));
    front.moveTo(0, left).lineTo(w, right).stroke({ width: 3, color: 0xff7526, alpha: .8 });
    front.moveTo(0, left).lineTo(w, right).stroke({ width: 1, color: 0xfffed1 });
  }
  const u = age / .2, radius = w * .2 * (1 - .34 * (1 - u) ** 3);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3 + .36 * u;
    back.arc(x, y, radius, a, a + .81 - .41 * u)
      .stroke({ width: frame < 4 ? 2 : 1, color: i % 2 ? 0xffde88 : 0xff9021, alpha: .91 * (1 - u) });
  }
  return true;
}

// Reuse the current white atlas frame and the actor's parent transform. No filters,
// readback or extra texture uploads, including on the frames where the enemy recoils.
export function makeOutline(actor, Sprite) {
  return [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => {
    const s = new Sprite(actor.white.texture);
    s.anchor.copyFrom(actor.sprite.anchor);
    s.position.set(dx, dy);
    s.visible = false;
    actor.view.addChildAt(s, actor.view.getChildIndex(actor.sprite));
    return s;
  });
}

export function showOutline(sprites, actor, ink, age) {
  const visible = age < .10;
  for (const s of sprites) {
    s.visible = visible;
    if (!visible) continue;
    s.texture = actor.white.texture;
    s.scale.copyFrom(actor.sprite.scale);
    s.rotation = actor.sprite.rotation;
    s.skew.copyFrom(actor.sprite.skew);
    s.tint = ink;
    s.alpha = age < 2 / 60 ? 1 : age < 4 / 60 ? .72 : .42;
  }
  return visible;
}
