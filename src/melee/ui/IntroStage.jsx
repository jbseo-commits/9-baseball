import React, { useLayoutEffect, useRef } from 'react';
import GateRain from './GateRain.jsx';
import { openingGrid, openingSheet, openingSounds, paintOpening, posterTime, sentrySheet } from '../art/opening-story.js';

function imageFor(url) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

// Layout measures the space left by Korean captions, font changes and the
// skip buttons. Never step the scene forward because a phone rotated.
export default function IntroStage({ art, sound, ego = false }) {
  const surface = useRef(null);
  useLayoutEffect(() => {
    const canvas = surface.current;
    const g = canvas?.getContext('2d');
    if (!g) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let stopped = false, frame, observer, last = -1;
    let lastSound = -1;
    // The voice begins on mount. Loading a sheet must not move the cue.
    const begin = performance.now();
    const end = Math.max(3200, posterTime[art]);
    const draw = async () => {
      const [objects, archer] = await Promise.all([imageFor(openingSheet), art==='road' && imageFor(sentrySheet)]);
      if (stopped) return;
      const resize = () => {
        const [w,h] = openingGrid(art, canvas.clientWidth, canvas.clientHeight);
        if (canvas.width!==w || canvas.height!==h) {
          canvas.width=w; canvas.height=h;
          last=-1;
        }
      };
      const paint = now => {
        if(stopped) return;
        const poster = art==='gate' && !ego ? 2300 : posterTime[art];
        const t = reduced?.matches ? poster : Math.min(end,Math.max(0,now-begin));
        if (last<0 || t-last>=1000/30 || t>=end) {
          canvas.dataset.phase = paintOpening(g,art,objects,archer,t,ego);
          last=t;
          for(const [at, cue] of openingSounds[art]) {
            if(at>t || at<=lastSound) continue;
            lastSound=at;
            if(document.hidden || t-at>180 && !reduced?.matches || reduced?.matches && at!==openingSounds[art][0][0]) continue;
            try { sound.current?.play(cue); } catch { /* Captions and motion remain available. */ }
          }
        }
        if(!reduced?.matches && t<end) frame=requestAnimationFrame(paint);
      };
      const redraw = () => {
        cancelAnimationFrame(frame);
        resize();
        last=-1;
        paint(performance.now());
      };
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(redraw);
        observer.observe(canvas);
      }
      reduced?.addEventListener?.('change',redraw);
      stopMotion = () => reduced?.removeEventListener?.('change',redraw);
      redraw();
    };
    let stopMotion;
    draw();
    return () => { stopped=true; cancelAnimationFrame(frame); observer?.disconnect(); stopMotion?.(); };
  }, [art, ego, sound]);
  if (art==='map') return null;
  return <>
    <canvas ref={surface} className="intro-stage" data-beat={art} aria-hidden="true" />
    {art==='gate' && <GateRain />}
  </>;
}
