import React, { useState } from 'react';
import family from '../../../assets/melee/after-bell/gate.webp';
import heroFire from '../../../assets/melee/after-bell/hero-fire.webp';
import livFire from '../../../assets/melee/after-bell/liv-fire.webp';
import heroBrow from '../../../assets/melee/after-bell/hero-brow.webp';
import livCloth from '../../../assets/melee/after-bell/liv-cloth.webp';
import heroWake from '../../../assets/melee/after-bell/hero-wake.webp';
import livWake from '../../../assets/melee/after-bell/liv-wake.webp';
import './story-plate.css';

const shots = {
  hero: { gate: family, fire: { palm: heroFire, brow: heroBrow }, wake: heroWake },
  liv: { gate: family, fire: { palm: livFire, cloth: livCloth }, wake: livWake },
};

// Keep the animated wide shot behind the insert. A late or failed download
// must never hide the actors or block advancing the conversation.
export function StoryPlate({ place, fighter, care }) {
  const [loaded, setLoaded] = useState(null);
  // Map and lantern beats keep their distinct moving props in the wide shot.
  const src = place === 'fire' ? shots[fighter]?.fire[care] : shots[fighter]?.[place];
  if (!src) return null;
  return <div className="story-insert" data-scene={place} data-ready={loaded === src} aria-hidden="true">
    <img className="story-plate" alt="" width="1672" height="941" src={src}
      onLoad={() => setLoaded(src)} onError={() => setLoaded(null)} />
  </div>;
}
