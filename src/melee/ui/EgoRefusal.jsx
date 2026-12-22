import { Speech } from './Speech.jsx';
// A refusal is an expression, even when she has nothing left to say.
// Load the one predicted face during the tell. A cancelled plan spends no
// expression and never holds the battle clock for an image or animation.
import React, { useLayoutEffect, useRef } from 'react';
import { drawRift, RIFT_MS, ECHO_MS } from './refusal-rift.js';
import './ego-refusal.css';

const faces = import.meta.glob('../../../assets/melee/ego-refusal/*-*.webp',
  { eager: true, query: '?url', import: 'default' });

export function prepareRefusal(fighter, reason, seen) {
  const first = seen === 0;
  const face = fighter + '-' + reason + (seen % 2 ? '-echo' : '');
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = 'high';
  image.src = faces['../../../assets/melee/ego-refusal/' + face + '.webp'];
  return {
    face, image, reason, first, count: seen + 1,
    artMs: first ? RIFT_MS : ECHO_MS,
  };
}

export default function EgoRefusal({ fighter, bubble }) {
  const surface = useRef(null);
  const { refusal, text, duration } = bubble;
  const { image, face, first, reason, artMs } = refusal;
  useLayoutEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const started = performance.now();
    let request, frame = -1;
    function paint() {
      const elapsed = performance.now() - started;
      if (elapsed >= artMs) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      const key = motion.matches ? 6 : Math.floor(elapsed / 40);
      if (key !== frame) {
        frame = key;
        drawRift(ctx, refusal, key);
      }
      if (!motion.matches) request = requestAnimationFrame(paint);
    }
    function refresh() { cancelAnimationFrame(request); frame = -1; paint(); }
    image.addEventListener('load', refresh);
    motion.addEventListener?.('change', refresh);
    paint();
    return () => {
      cancelAnimationFrame(request);
      motion.removeEventListener?.('change', refresh);
      image.removeEventListener('load', refresh);
    };
  }, [refusal, image, artMs]);

  return <div className="ego-rupture" data-reason={reason} data-face={face} data-echo={!first || undefined}
    style={{ '--rift-time': artMs + 'ms', '--voice-time': duration + 'ms' }}>
    <div className="ego-rift-art" aria-hidden="true">
      <canvas ref={surface} width="400" height="198" />
    </div>
    {text && <p className="ego-bubble" role="status" data-tone="refuse" data-fighter={fighter}
      data-long={text.length > 7 || undefined}><Speech compact live={bubble.fast} who="refuse" delay={130}>{text}</Speech></p>}
  </div>;
}
