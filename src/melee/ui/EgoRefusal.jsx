// Preload just the current fighter as she thinks. The cue is deliberately
// independent of the battle clock, image decoding and WebGL stage.
import React, { useLayoutEffect, useRef } from 'react';
import hero from '../../../assets/melee/ego-refusal/hero.webp';
import liv from '../../../assets/melee/ego-refusal/liv.webp';
import { drawRift, RIFT_MS } from './refusal-rift.js';
import './ego-refusal.css';

const faces = { hero, liv };

export default function EgoRefusal({ fighter, bubble }) {
  const face = useRef(null);
  const surface = useRef(null);
  useLayoutEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const img = face.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const started = performance.now();
    let request, frame = -1;
    function paint() {
      cancelAnimationFrame(request);
      const elapsed = performance.now() - started;
      if (elapsed >= RIFT_MS) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      const key = motion.matches ? 6 : Math.floor(elapsed / 40);
      if (key !== frame) {
        frame = key;
        drawRift(ctx, img.naturalWidth && img.complete ? img : null, fighter, key);
      }
      request = motion.matches ? null : requestAnimationFrame(paint);
    }
    function refresh() { frame = -1; paint(); }
    img.addEventListener('load', refresh);
    motion.addEventListener?.('change', refresh);
    paint();
    return () => {
      cancelAnimationFrame(request);
      motion.removeEventListener?.('change', refresh);
      img.removeEventListener('load', refresh);
    };
  }, [bubble, fighter]);

  return <>
    <img hidden ref={face} src={faces[fighter]} alt="" decoding="async" />
    {bubble && <div key={bubble.id} className="ego-rupture" data-reason={bubble.refusal.reason}
      style={{ '--rift-time': RIFT_MS + 'ms' }}>
      <div className="ego-rift-art" aria-hidden="true">
        <canvas ref={surface} width="400" height="198" />
      </div>
      <p className="ego-bubble" role="status" data-tone="refuse" data-fighter={fighter}>{bubble.text}</p>
    </div>}
  </>;
}
