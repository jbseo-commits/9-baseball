import React, { useState } from 'react';
import family from '../../../assets/melee/after-bell/gate.webp';
import heroFire from '../../../assets/melee/after-bell/hero-fire.webp';
import livFire from '../../../assets/melee/after-bell/liv-fire.webp';
import heroBrow from '../../../assets/melee/after-bell/hero-brow.webp';
import livCloth from '../../../assets/melee/after-bell/liv-cloth.webp';
import heroWake from '../../../assets/melee/after-bell/hero-wake.webp';
import livWake from '../../../assets/melee/after-bell/liv-wake.webp';
import scar from '../../../assets/melee/shore/scar.webp';
import knot from '../../../assets/melee/shore/knot.webp';
import heroEmber from '../../../assets/melee/shore/kiln-hero.webp';
import livEmber from '../../../assets/melee/shore/kiln-liv.webp';
import heroName from '../../../assets/melee/shore/name-hero.webp';
import livName from '../../../assets/melee/shore/name-liv.webp';
import hand from '../../../assets/melee/shore/hand.webp';
import landing from '../../../assets/melee/shore/landing.webp';
import bread from '../../../assets/melee/shore/bread.webp';
import together from '../../../assets/melee/shore/together.webp';
import map from '../../../assets/melee/shore/map.webp';
import loaf from '../../../assets/melee/shore/loaf.webp';
import wheel from '../../../assets/melee/shore/postern.webp';
import knock from '../../../assets/melee/shore/knock.webp';
import distant from '../../../assets/melee/shore/distant.webp';
import crossing from '../../../assets/melee/shore/crossing.webp';
import './story-plate.css';

const common = { gate: family, wheel, bridge: crossing, advance: crossing, knock, bread, together, distant, map };
const shots = {
  hero: { hand, name: heroName, threshold: scar, ember: heroEmber, ...common,
    fire: { palm: heroFire, brow: heroBrow }, wake: heroWake },
  liv: { landing, name: livName, threshold: knot, ember: livEmber, ...common,
    fire: { palm: livFire, cloth: livCloth }, wake: livWake },
};

// Keep the animated wide shot behind the insert. A late or failed download
// must never hide the actors or block advancing the conversation.
export function StoryPlate({ place, fighter, care }) {
  const [loaded, setLoaded] = useState(null);
  // Map and lantern beats keep their distinct moving props in the wide shot.
  const src = place === 'loaf' ? loaf : place === 'fire' ? shots[fighter]?.fire[care] : shots[fighter]?.[place];
  if (!src) return null;
  return <div className="story-insert" data-scene={place} data-ready={loaded === src} aria-hidden="true">
    <img className="story-plate" alt="" width="1672" height="941" src={src}
      onLoad={() => setLoaded(src)} onError={() => setLoaded(null)} />
  </div>;
}
