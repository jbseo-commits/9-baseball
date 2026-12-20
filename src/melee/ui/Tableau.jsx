import React from 'react';
import { backdrops } from '../art/encounter-assets.js';
import { fighterPortrait } from '../art/premiere.js';
import hero from '../../../assets/melee/travel/hero.png';
import liv from '../../../assets/melee/travel/liv.png';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import keeper from '../../../assets/melee/prologue/yeon-by-fire.png';
import rig from '../../../assets/melee/prologue/yeon-by-fire.json';
import sunset from '../../../assets/melee/bg-gate-sunset.webp';
import './return-book.css';

const skies = { ...backdrops, sunset };

// The tableaux share a 480×270 plane. At the fire Yeon reaches for an
// existing fallen pose. Do not run the map animation over her hand.
export function Tableau({ fighter, place, pose, closeup = false, shared = false, companion = true, care, children }) {
  const row = rig.actions.indexOf(care);
  return <div className="return-tableau" data-care={row >= 0 ? care : undefined} data-place={place} data-pose={pose} data-shared={shared} aria-hidden="true">
    <div className="return-shot">
      <img className="return-horizon" src={skies[place] ?? skies.camp} alt="" />
      {place === 'camp' && <div className="return-coals"><i /><i /><i /><i /><i /></div>}
      <i className="return-body" style={{ backgroundImage: 'url(' + (!shared && fighter === 'liv' ? liv : hero) + ')' }} />
      {shared && <i className="return-body return-guest" style={{ backgroundImage: 'url(' + liv + ')' }} />}
      {row >= 0 ? <i className="fire-keeper" style={{
        backgroundImage: 'url(' + keeper + ')',
        backgroundSize: rig.frames * 100 + '% ' + rig.actions.length * 100 + '%',
        backgroundPositionY: row * 100 / (rig.actions.length - 1) + '%',
      }} /> : companion && <i className="return-yeon" style={{ backgroundImage: 'url(' + yeon + ')' }} />}
      {children}
    </div>
    {closeup && <img className="return-profile" src={fighterPortrait(fighter, 'face')} alt="" />}
  </div>;
}
