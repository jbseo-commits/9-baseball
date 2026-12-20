import React, { useEffect, useRef } from 'react';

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

// On the third crossing the reply comes from the player. Show the pommel or
// the butt of the polearm, cut to the grip and keep the gold cap at x=77.
export function WeaponGrip({ fighter, className }) {
  const canvas = useRef(null);
  useEffect(() => {
    const g = canvas.current.getContext('2d');
    if (!g) return;
    const liv = fighter === 'liv';
    const ink = '#1a1218';
    const glove = liv ? ['#332525', '#563a2d', '#955f3b', '#d69c5b'] : ['#292031', '#493243', '#85534c', '#d89168'];
    const plate = liv ? ['#272725', '#494736', '#777345', '#c2ae6c'] : ['#2a2537', '#493e57', '#817689', '#d2c7b9'];
    const trim = liv ? '#a9984e' : '#c23936';
    g.clearRect(0, 0, 80, 48);
    function bar(x, y, w, h, color) {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    }
    // Forearm in three overlapping plates, the accent binding and palm.
    for (let x = 0; x < 45; x++) {
      const edge = Math.round(25 - x * .4);
      const fold = x % 11;
      bar(x, edge, 1, 31, ink);
      bar(x, edge + 1, 1, 28, plate[0]);
      bar(x, edge + 1, 1, 12 - (fold >> 2), plate[1]);
      bar(x, edge + 1, 1, fold > 7 ? 2 : 5, plate[2]);
      if (fold > 2) bar(x, edge + 1, 1, 1, plate[3]);
      if (fold < 2) bar(x, edge + 2, 1, 25, fold ? plate[3] : ink);
      if (x > 23 && x < 30) bar(x, edge + 1, 1, 21, x === 25 ? '#ec9d65' : trim);
    }
    bar(32, 8, 24, 23, ink);
    bar(35, 9, 19, 21, glove[1]);
    // The long shaft continues out of frame. The saber hilt ends in a guard.
    bar(0, 13, 76, 12, ink);
    bar(0, 14, 74, 9, '#663d32');
    bar(0, 15, 74, 2, '#d29563');
    bar(0, 20, 74, 3, '#412832');
    for (let x = 12; x <= 66; x += 6) for (let j = 0; j < 10; j++) {
      bar(x - (j >> 1), 14 + j, 2, 1, j < 4 ? '#8c6141' : '#341e22');
    }
    if (!liv) {
      bar(0, 11, 14, 14, ink);
      bar(0, 12, 13, 10, plate[2]);
      bar(0, 13, 13, 2, '#fff2cc');
      bar(0, 22, 13, 2, plate[0]);
      bar(11, 1, 6, 34, ink);
      bar(12, 2, 4, 32, '#ad653f');
      bar(12, 3, 1, 25, '#ffde8d');
    }
    bar(67, 11, 9, 16, ink);
    bar(66, 14, 12, 10, ink);
    bar(68, 12, 6, 13, '#9f603d');
    bar(69, 13, 5, 3, '#ffd67a');
    bar(74, 15, 3, 8, '#d2964c');
    bar(71, 17, 3, 4, trim);
    bar(68, 23, 6, 2, '#613735');
    // Four curled fingers break the upper edge of the wrap. The thumb crosses them.
    for (let i = 3; i >= 0; i--) {
      const x = 28 + i * 8, y = [6, 4, 5, 8][i];
      bar(x, y, 9, 17, ink);
      bar(x + 1, y + 1, 7, 15, glove[0]);
      bar(x + 1, y + 1, 6, 10, glove[1]);
      bar(x + 1, y + 2, 7, 4, plate[2]);
      bar(x + 2, y + 1, 5, 2, plate[3]);
      bar(x + 2, y + 7, 3, 3, glove[2]);
      bar(x + 1, y + 12, 5, 2, glove[2]);
    }
    for (let i = 0; i < 18; i++) {
      const y = 26 - (i >> 1);
      bar(39 + i, y, 1, 11, ink);
      bar(39 + i, y + 1, 1, 8, glove[0]);
      bar(39 + i, y + 1, 1, 5, glove[1]);
      bar(39 + i, y + 1, 1, 2, i > 11 ? glove[3] : glove[2]);
    }
  }, [fighter]);
  return <canvas ref={canvas} width={80} height={48} className={className} />;
}

export function BellReply({ fighter }) {
  return <div className="bell-answer">
    <FirstBell />
    <WeaponGrip fighter={fighter} className="bell-grip" />
    <div className="cut-pulse"><i /><i /><i /></div>
  </div>;
}
