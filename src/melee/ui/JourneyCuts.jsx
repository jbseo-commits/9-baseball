import React, { useRef, useState } from 'react';
import { ARCHER_ART } from '../art/assets.js';
import { enemyAtlasUrl } from '../art/encounter-assets.js';
import { EnemyStill } from './WorldLore.jsx';
import { Tableau } from './ReturnBook.jsx';
import FirstBell, { BellReply } from './FirstBell.jsx';
import GateRain from './GateRain.jsx';
import './journey-cuts.css';

// Match the original narrative beats, including a possible independent bond prelude.
// The detail of the first bell is never revealed before the corresponding clear.
export function journeyShots({ failed, clears, fighter, bond }) {
  if (failed) return ['fall', 'wake'];
  const intro = bond ? ['promise'] : [];
  if (clears > 3) return [...intro, 'distant', 'map'];
  if (clears === 3) return [...intro, 'advance', 'reply', fighter === 'liv' ? 'landing' : 'hand', 'together'];
  return [...intro, 'bridge', clears === 2 ? 'knock' : 'name', 'wake'];
}

const direction = {
  fall: ['field', 'fallen', 'defeat'], wake: ['gate', 'stand', 'breath'],
  promise: ['camp', 'speak', 'cloth'], distant: ['causeway', 'stand', 'rope'],
  map: ['camp', 'speak', 'cloth'], advance: ['causeway', 'stand', 'cloth'],
  knock: ['causeway', 'stand', 'doorKnock'], reply: ['causeway', 'stand', 'doorKnock'],
  landing: ['causeway', 'rise', 'water'],
  hand: ['sunset', 'stand', 'cloth'], together: ['sunset', 'wait', 'doorOpen'],
  bridge: ['causeway', 'stand', 'rope'], name: ['causeway', 'stand', 'breath'],
};

function Opponent({ enemy }) {
  if (enemy && enemyAtlasUrl(enemy)) return <EnemyStill enemy={enemy} className="cut-opponent" />;
  // The gate's original archer has its own atlas, outside the regional roster.
  const idle = ARCHER_ART.clip('archer-idle').frames[0];
  return <i className="cut-opponent" style={{ backgroundImage: 'url(' + ARCHER_ART.url + ')',
    backgroundPosition: -idle.x + 'px ' + -idle.y + 'px' }} />;
}

function Scene({ id, fighter, field, enemy }) {
  const [place, pose] = direction[id];
  const together = ['map', 'together', 'promise', 'hand'].includes(id);
  return <Tableau fighter={fighter} place={place === 'field' ? field : place} pose={pose} companion={together}
    closeup={id === 'name'}>
    {id === 'fall' && <Opponent enemy={enemy} />}
    {id === 'reply' && <BellReply fighter={fighter} />}
    {['bridge', 'knock', 'advance'].includes(id) && <FirstBell />}
    {['wake', 'distant'].includes(id) && <GateRain />}
    {['knock', 'distant', 'wake'].includes(id) && <div className="cut-pulse"><i /><i /><i /></div>}
  </Tableau>;
}

export function JourneyCuts({ tale, fighter, enemy, field, failed, clears, bond, onSound }) {
  const [at, setAt] = useState(0);
  const panel = useRef(null);
  const shots = journeyShots({ failed, clears, fighter, bond });
  const id = shots[at];
  const last = at === tale.lines.length - 1;
  const go = page => {
    setAt(page);
    onSound?.(direction[shots[page]][2]);
  };
  const home = () => {
    const camp = panel.current.closest('main').querySelector('.homecoming');
    camp?.focus({ preventScroll: true });
    camp?.scrollIntoView?.({ block: 'start' });
  };
  return <section className="journey-cut" ref={panel} data-shot={id} aria-label={tale.title}>
    <Scene key={at} id={id} fighter={fighter} field={field} enemy={enemy} />
    <div className="cut-lines" aria-live="polite">
      <h2>{tale.title} <small>{at + 1} / {tale.lines.length}</small></h2>
      <p key={at}>{tale.lines[at]}</p>
    </div>
    <nav aria-label="귀환 장면">
      <button type="button" disabled={!at} aria-label="이전 장면" onClick={() => go(at - 1)}>‹</button>
      <button type="button" onClick={() => go(last ? 0 : at + 1)}>{last ? '처음부터' : '다음 장면'}</button>
      <button type="button" className="cut-camp" onClick={home}>모닥불로</button>
    </nav>
  </section>;
}

export function Rematch({ fighter, enemy, field, resolved, children }) {
  return <section className="cut-rematch" data-resolved={resolved} role="status">
    <Tableau fighter={fighter} place={resolved ? 'sunset' : field}
      pose={resolved ? 'speak' : 'stand'} companion={resolved}>
      {!resolved && <Opponent enemy={enemy} />}
    </Tableau>
    <p className="return-rematch">{children}</p>
  </section>;
}
