import React, { useEffect, useState } from 'react';
import { finisherArtFor } from '../art/finisher.js';
import './finisher-cut-in.css';

export function useFinisherArt(fighter, enabled) {
  const url = enabled ? finisherArtFor(fighter) : undefined;
  const [decoded, setDecoded] = useState(null);
  useEffect(() => {
    if (!url) return;
    let active = true;
    const image = new Image();
    image.src = url;
    image.decode().then(() => {
      if (active) setDecoded(url);
    }, () => { /* The turn uses the in-battle title until the artwork is available. */ });
    return () => { active = false; };
  }, [url]);
  return decoded === url ? decoded : null;
}

export function FinisherCutIn({ art, phase, speed }) {
  if (!art) return null;
  return (
    <div className="melee-cut-in" hidden={!phase} aria-hidden="true" data-phase={phase}
      style={{ '--cut-in-speed': speed }}>
      <div className="melee-cut-in-shot">
        <img className="melee-cut-in-art" src={art} alt="" />
        {phase === 'focus' && <span className="melee-cut-in-title">일섬</span>}
      </div>
    </div>
  );
}
