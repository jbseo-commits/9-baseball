import React, { useEffect, useMemo, useRef, useState } from 'react';
import { paintReel, starterReel } from '../art/starter-showcase.js';
import { ChoiceArt } from './DeckChoice.jsx';
import DoctrineCel from './DoctrineCel.jsx';

// One performance per choice. The real contact pose remains in the frame
// afterwards. No permanently running animation on the deck selection page.
export function StarterArt({ fighter, kind, ground, selected, replay, onSound }) {
  const reel = useMemo(() => starterReel(fighter,kind), [fighter,kind]);
  const canvas = useRef(null);
  const cue = useRef(onSound);
  cue.current = onSound;
  const [ready,setReady] = useState(false);
  useEffect(() => {
    if (!reel) return undefined;
    const surface = canvas.current;
    const ctx = surface?.getContext('2d');
    if (!ctx) return undefined;
    let active = true;
    let handle;
    const sheet = new Image();
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const still = () => {
      if (!active || !sheet.naturalWidth) return;
      cancelAnimationFrame(handle);
      paintReel(ctx, sheet, reel, reel.duration, selected);
      surface.dataset.frame = selected ? 'poster' : 'idle';
    };
    sheet.onload = () => {
      if (!active) return;
      const start = performance.now();
      const sounds = [
        ...reel.guards.map(({ t }) => [t, 'parry']),
        [reel.strike, kind === 'hookBind' ? 'guardHeavy' : 'slash'],
      ];
      let previous = -1;
      const paint = now => {
        if (!active) return;
        const t = (now-start)/1000;
        const tick = Math.round(t*60);
        // Never play a burst of late contacts after a tab or dialogue closes.
        while (sounds.length && sounds[0][0] <= t) {
          const [at, id] = sounds.shift();
          if (replay && t-at < .1 && !document.hidden && !document.querySelector('dialog[open]')) cue.current?.(id);
        }
        if (tick!==previous) {
          paintReel(ctx,sheet,reel,t);
          surface.dataset.frame = t >= reel.strike ? 'contact' : 'catch';
          previous=tick;
        }
        if (t<reel.strike+.41) handle=requestAnimationFrame(paint);
        else surface.dataset.frame='held';
      };
      if (!selected || motion?.matches) still();
      else paint(start);
      setReady(true);
    };
    // Only stop an exchange when reducing motion. Re-enabling it must
    // never repaint the poster over a newly requested performance.
    const reduce = () => { if (motion.matches) still(); };
    motion?.addEventListener?.('change',reduce);
    sheet.src = reel.url;
    return () => {
      active=false;
      cancelAnimationFrame(handle);
      sheet.onload=null;
      motion?.removeEventListener?.('change',reduce);
    };
  }, [reel,selected,replay,kind]);
  if (!reel) return <ChoiceArt {...{fighter,kind,ground}} />;
  return <span className="deck-choice-art starter-action" data-portrait="true" aria-hidden="true">
    {!ready && <DoctrineCel fighter={fighter} kind={kind} />}
    <canvas ref={canvas} width={248} height={144} />
  </span>;
}
