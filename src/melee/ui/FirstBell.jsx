import React, { useEffect, useRef } from 'react';
import gripAtlas from '../../../assets/melee/prologue/voice-grip.png';

// Native 64 × 112 prop. Each band is a row on the same cast profile. The
// changing radius keeps the reflected light and the broken gilt edge aligned.
function castBell(g) {
  const metal = ['#1a1218', '#29212a', '#423136', '#735042', '#af7343', '#dc9b57', '#ffe3a1'];
  const rect = (x, y, w, h, c) => {
    g.fillStyle = metal[c];
    g.fillRect(x, y, w, h);
  };
  const ring = (y, r) => {
    rect(31 - r, y - 1, r * 2 + 2, 5, 0);
    rect(32 - r, y, r * 2, 3, 2);
    rect(32 - r, y, r * 2 - 2, 1, 4);
    rect(33 - r, y, r, 2, 5);
    rect(35 - r, y, 3, 2, 6);
    rect(29, y, 6, 1, 3);
  };
  for (let y = -4; y < 38; y += 10) {
    rect(27, y, 10, 12, 0);
    rect(28, y + 1, 8, 10, 3);
    rect(30, y + 2, 4, 8, 0);
    rect(28, y + 1, 2, 6, 5);
    rect(31, y - 3, 2, 7, 2);
  }
  rect(22, 33, 20, 13, 0);
  rect(24, 34, 16, 11, 4);
  rect(26, 36, 12, 9, 0);
  rect(23, 35, 2, 7, 5);
  rect(30, 91, 4, 19, 0);
  rect(27, 103, 10, 6, 0);
  rect(28, 103, 8, 5, 2);
  rect(29, 104, 3, 3, 4);
  for (let y = 43; y <= 98; y++) {
    const r = y < 55 ? 20 - Math.ceil((55 - y) ** 2 / 17) :
      20 + Math.floor((y - 55) / 12) + Math.max(0, Math.floor((y - 86) / 2));
    rect(31 - r, y, 2 + 2 * r, 1, 0);
    for (let x = -r; x < r; x++) {
      const u = (x + r) / (r * 2);
      let c = u < .04 ? 3 : u < .12 ? 4 : u < .19 ? 5 : u < .28 ? 4 :
        u < .45 ? 3 : u < .6 ? 2 : u < .92 ? 1 : 3;
      if (y > 57 && y < 64 || y > 86 && y < 90) c--;
      if ((x * 17 + y * 23) % 37 === 0 && c > 1) c--;
      rect(32 + x, y, 1, 1, c);
    }
  }
  ring(43, 11); ring(54, 22); ring(58, 21); ring(85, 24); ring(94, 29); ring(98, 31);
  for (let x = 14; x < 52; x += 6) {
    rect(x, 61, 4, 4, 1);
    rect(x, 61, 3, 3, x < 30 ? 4 : 2);
    rect(x, 61, 1, 1, x < 30 ? 6 : 4);
  }
  // Seal and an old split, with a lit edge facing the gate.
  for (let y = 0; y < 17; y++) {
    const w = 8 - Math.abs(y - 8);
    rect(28 - w, 66 + y, 2 * w + 1, 1, 1);
    rect(28 - w, 66 + y, 1, 1, 5);
    rect(28 + w, 66 + y, 1, 1, 3);
    if (w > 4) rect(28, 66 + y, 1, 1, 6);
  }
  for (let y = 0; y < 18; y++) {
    const x = 39 + Math.floor(y * .48) + Math.round(Math.sin(y * .76) * 2);
    rect(x, y + 83, 2, 1, 0);
    rect(x + 2, y + 83, 1, 1, 4);
  }
}

export default function FirstBell() {
  const canvas = useRef(null);
  useEffect(() => {
    const context = canvas.current.getContext('2d');
    if (context) castBell(context);
  }, []);
  return <canvas ref={canvas} className="first-bell" width={64} height={112} aria-hidden="true" />;
}

// Same grip at the first warning, the next order and the third reply.
// The tip of the cap meets the bell at art x=77 in every drawing.
export function WeaponGrip({ fighter, className }) {
  return <span className={className} aria-hidden="true" style={{
    display: 'block', aspectRatio: '80 / 48', imageRendering: 'pixelated',
    backgroundImage: 'url(' + gripAtlas + ')', backgroundRepeat: 'no-repeat',
    backgroundSize: '600% 200%', backgroundPositionX: '100%',
    backgroundPositionY: fighter === 'liv' ? '100%' : '0%',
  }} />;
}

export function BellReply({ fighter }) {
  return <div className="bell-answer">
    <FirstBell />
    <WeaponGrip fighter={fighter} className="bell-grip" />
    <div className="cut-pulse"><i /><i /><i /></div>
  </div>;
}
