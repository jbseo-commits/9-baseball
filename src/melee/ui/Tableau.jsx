import React from 'react';
import { backdrops } from '../art/encounter-assets.js';
import { fighterPortrait } from '../art/premiere.js';
import hero from '../../../assets/melee/travel/hero.png';
import liv from '../../../assets/melee/travel/liv.png';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import sunset from '../../../assets/melee/bg-gate-sunset.webp';
import './return-book.css';

const skies = { ...backdrops, sunset };

// The two bodies use the same foot line within a 480×270 crop. Only the
// camera, particles and firelight move between the original pixel poses.
export function Tableau({ fighter, place, pose, closeup = false, shared = false, companion = true, children }) {
  return <div className="return-tableau" data-place={place} data-pose={pose} data-shared={shared} aria-hidden="true">
    <div className="return-shot">
      <img className="return-horizon" src={skies[place] ?? skies.camp} alt="" />
      {place === 'camp' && <div className="return-coals"><i /><i /><i /><i /><i /></div>}
      <i className="return-body" style={{ backgroundImage: 'url(' + (!shared && fighter === 'liv' ? liv : hero) + ')' }} />
      {shared && <i className="return-body return-guest" style={{ backgroundImage: 'url(' + liv + ')' }} />}
      {companion && <i className="return-yeon" style={{ backgroundImage: 'url(' + yeon + ')' }} />}
      {children}
    </div>
    {closeup && <img className="return-profile" src={fighterPortrait(fighter, 'face')} alt="" />}
  </div>;
}
