import React, { useEffect, useRef } from 'react';
import GateRain from './GateRain.jsx';
import { ARCHER_ART, CELL } from '../art/assets.js';

const ink = '#1a1218';
const ease = p => (1 - Math.cos(Math.PI * Math.min(1, p))) / 2;
function block(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

// Two objects travel in opposite directions. Both pulley centres sample the
// same sag as their rope. The second spool is tied to a coin purse.
const cable = (x, near) => (near ? 22 : 8) + (near ? x : 480 - x) * .07 + 19 * Math.sin(x * Math.PI / 480);
function market(g, ms) {
  for (const near of [false, true]) {
    for (let x = 0; x < 480; x++) {
      const y = cable(x, near);
      block(g, x, y, 1, 3, ink);
      block(g, x, y, 1, 1, x % 4 === 1 ? '#61432e' : '#bd8e55');
    }
    const x = Math.round(near ? 118 + ease(ms / 2900) * 236 : 415 - ease(ms / 2900) * 193);
    const y = Math.round(cable(x, near));
    block(g, x - 5, y - 6, 11, 11, ink);
    block(g, x - 3, y - 4, 7, 7, '#b78348');
    block(g, x - 1, y - 2, 3, 3, '#47322c');
    block(g, x - 1, y + 4, 3, 14, ink);
    block(g, x, y + 5, 1, 13, '#edc07a');
    const bag = [
      '    *..*.*    ', '    *ogoo*    ', '     *oo*     ', '    *tttt*    ',
      '     *to*     ', '    *tgoo*    ', '   *tggoo.*   ', '  *tggoooo.*  ',
      ' *tggooo.o..* ', ' *tgoooo.o..* ', ' *goooo.oo..* ', ' *ooo..oo...* ',
      '  *..ooo...*  ', '   ********   ',
    ];
    const colors = near ? [ink,'#53242b','#ae4835','#d97142','#ffcf70'] : [ink,'#483233','#795239','#b99161','#ffe0a4'];
    const scale = near ? 2 : 1;
    bag.forEach((row, j) => [...row].forEach((key, i) => {
      if (key !== ' ') block(g, x + (i - 7) * scale, y + 16 + j * scale, scale, scale, colors['*.ogt'.indexOf(key)]);
    }));
    if (near) {
      block(g, x - 3, y + 33, 7, 7, '#634323');
      block(g, x - 2, y + 33, 5, 5, '#ffcd5e');
      block(g, x - 1, y + 34, 3, 3, '#c38035');
    }
  }
}

const release = 1180;
function sentry(g, image, ms) {
  const position = 305;
  const [pose, start] = ms < 340 ? ['archer-nock', 0] : ms < release ? ['archer-draw-mid', 340]
    : ms < 1680 ? ['archer-loose', release] : ['archer-idle', 1680];
  const frame = ARCHER_ART.frameAt(ARCHER_ART.clip(pose), (ms - start) / 1000);
  g.drawImage(image, frame.x, frame.y, CELL, CELL, position, 0, CELL, CELL);
  // The tether goes taut as the string releases and then falls slack again.
  const slack = 10 - 8 * Math.max(0, 1 - Math.abs(ms - release) / 420);
  for (let i = 0; i < 78; i++) {
    const y = 134 - i * .06 + slack * Math.sin(i / 78 * Math.PI);
    block(g, 402 + i, y, 1, 4, ink);
    block(g, 402 + i, y + 1, 1, 2, i % 5 ? '#b57e4b' : '#f3c470');
  }
  block(g, 400, 130, 12, 5, ink);
  block(g, 401, 131, 10, 2, '#e7ad64');
  if (ms < release || ms > release + 440) return;
  const port = ARCHER_ART.pointsAt('attack', ARCHER_ART.data.events.attack).release;
  const x = position + port.x - (ms - release);
  block(g, x + 1, port.y - 1, 74, 3, ink);
  block(g, x, port.y, 74, 1, '#f9c77e');
  block(g, x + 3, port.y - 2, 5, 5, '#fff0bd');
  block(g, x + 63, port.y - 2, 11, 5, '#c96938');
}

export default function IntroStage({ art, sound }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!g) return;
    g.imageSmoothingEnabled = false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let stopped = false, frame;
    function start(image) {
      if (stopped) return;
      const begin = performance.now();
      let last = -40;
      const paint = now => {
        const t = reduced ? (art === 'road' ? 980 : 2900) : now - begin;
        if (t - last >= 30) {
          g.clearRect(0, 0, 480, 160);
          if (art === 'road') {
            sentry(g, image, t);
            if (!reduced && t >= release && last < release) {
              try { sound.current?.play('loose'); } catch { /* Continue the silent shot. */ }
            }
          } else market(g, t);
          last = t;
        }
        if (!reduced && last < 3000) frame = requestAnimationFrame(paint);
      };
      paint(begin);
    }
    const image = new Image();
    if (art === 'road') {
      image.onload = () => start(image);
      image.src = ARCHER_ART.url;
    } else start();
    return () => { stopped = true; image.onload = null; cancelAnimationFrame(frame); };
  }, [art, sound]);
  if (art === 'gate') return <GateRain />;
  if (art !== 'kiln' && art !== 'road') return null;
  return <canvas ref={ref} className="intro-stage" data-beat={art} width="480" height="160" aria-hidden="true" />;
}
