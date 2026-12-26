import { StoryVoice, Resonance } from './StoryVoice.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { ARCHER_ART } from '../art/assets.js';
import { enemyAtlasUrl } from '../art/encounter-assets.js';
import { EnemyStill } from './WorldLore.jsx';
import { Tableau } from './Tableau.jsx';
import FirstBell, { BellReply } from './FirstBell.jsx';
import GateRain from './GateRain.jsx';
import { touchTimings } from '../art/first-touch.js';
import { FirstTouch } from './FirstTouch.jsx';
import { ListeningPlace } from './ListeningPlace.jsx';
import { DuskScene } from './KeyArt.jsx';
import './journey-cuts.css';

// Match the original narrative beats, including a possible independent bond prelude.
// The detail of the first bell is never revealed before the corresponding clear.
export function journeyShots({ failed, clears, fighter, bond }) {
  if (failed) return ['fall', 'wake'];
  const intro = bond ? ['promise'] : [];
  if (clears > 3) return [...intro, 'distant', 'map'];
  if (clears === 3) return [...intro, 'advance', 'reply', ...(fighter === 'hero' ? ['dusk'] : []), fighter === 'liv' ? 'landing' : 'hand', 'bread', 'together', ...(fighter === 'liv' ? ['dusk', 'forget'] : [])];
  return [...intro, 'bridge', clears === 2 ? 'knock' : 'name', 'wake'];
}

const direction = {
  fall: ['field', 'fallen', 'defeat'], wake: ['gate', 'stand', 'breath'],
  promise: ['camp', 'speak', 'cloth'], distant: ['causeway', 'stand', 'rope'],
  map: ['camp', 'speak', 'cloth'], advance: ['causeway', 'stand', 'cloth'],
  knock: ['causeway', 'stand', 'doorKnock'], reply: ['causeway', 'stand', 'doorKnock'],
  forget: ['sunset', 'stand', 'water'], dusk: ['sunset', 'stand', 'cloth'], landing: ['causeway', 'rise', 'water'], bread: ['sunset', 'speak', 'cloth'],
  hand: ['sunset', 'stand', 'cloth'], together: ['sunset', 'wait', 'doorOpen'],
  bridge: ['causeway', 'stand', 'rope'], name: ['causeway', 'stand', 'breath'],
};

// Naru speaks as the boat comes in. The answer waits until the hands meet.
function replyAt(shot, i) {
  if (shot === 'landing' && !i) return 240;
  return touchTimings[shot]?.contact ?? 300;
}

export function Opponent({ enemy }) {
  if (enemy && enemyAtlasUrl(enemy)) return <EnemyStill enemy={enemy} className="cut-opponent" />;
  // The gate's original archer has its own atlas, outside the regional roster.
  const idle = ARCHER_ART.clip('archer-idle').frames[0];
  return <i className="cut-opponent" style={{ backgroundImage: 'url(' + ARCHER_ART.url + ')',
    backgroundPosition: -idle.x + 'px ' + -idle.y + 'px' }} />;
}

function Scene({ id, fighter, field, enemy, onSound, gesture }) {
  const [place, pose] = direction[id];
  if (['reply','hand','landing','bread','together'].includes(id) && (fighter === 'hero' || fighter === 'liv')) {
    return <FirstTouch gesture={gesture} shot={id} fighter={fighter} onSound={onSound} />;
  }
  if (id === 'dusk') return <DuskScene fighter={fighter} />;
  // The same empty boat she once kept looking back at.
  if (id === 'forget') return <div className="cut-last-boat"><ListeningPlace liv fallback={null} /></div>;
  const together = ['map', 'together', 'promise'].includes(id);
  return <Tableau fighter={fighter} place={place === 'field' ? field : place} pose={pose} companion={together}
    closeup={id === 'name'}>
    {id === 'fall' && <Opponent enemy={enemy} />}
    {id === 'reply' && <BellReply fighter={fighter} />}
    {['bridge', 'knock', 'advance'].includes(id) && <FirstBell />}
    {['wake', 'distant'].includes(id) && <GateRain />}
    {['knock', 'distant', 'wake'].includes(id) && <div className="cut-pulse"><i /><i /><i /></div>}
  </Tableau>;
}

export function JourneyCuts({ tale, fighter, enemy, field, failed, clears, bond, onSound, onHome, archived = false }) {
  const [at, setAt] = useState(0);
  const panel = useRef(null);
  const shots = journeyShots({ failed, clears, fighter, bond });
  const id = shots[at];
  const last = at === tale.lines.length - 1;
  const firstCue = useRef(null);
  const play = useRef(onSound);
  play.current = onSound;
  useEffect(() => {
    const node = panel.current;
    if (!onHome) return undefined;
    if (!node.closest('main')?.querySelector('.deck-save-warning')) {
      node.focus({ preventScroll:true });
      if (!archived) node.scrollIntoView?.({ block:'nearest' });
    }
    const cue = failed ? 'firstToll' : direction[id][2];
    firstCue.current = setTimeout(() => { if (!document.hidden) play.current?.(cue); }, 110);
    return () => clearTimeout(firstCue.current);
  }, []);
  const go = page => {
    clearTimeout(firstCue.current);
    setAt(page);
    onSound?.(direction[shots[page]][2]);
  };
  const home = onHome ?? (() => {
    const camp = panel.current.closest('main').querySelector('.homecoming');
    camp?.focus({ preventScroll: true });
    camp?.scrollIntoView?.({ block: 'start' });
  });
  return <section className="journey-cut" tabIndex={-1} ref={panel} data-shot={id} data-gesture={tale.gesture} data-last={last} data-archive={archived} aria-label={tale.title}>
    <Scene key={at} gesture={tale.gesture} id={id} fighter={fighter} field={field} enemy={enemy} onSound={onSound} />
    <div className="cut-lines" data-recital="" aria-live="polite">
      <h2 key={id} className="story-heading">{tale.title} <small>{at + 1} / {tale.lines.length}</small></h2>
      <p key={at}><Resonance>{tale.lines[at]}</Resonance></p>
      {id === 'wake' && tale.wake && <StoryVoice className="wake-line" who={tale.wake.who} portrait delay={430}>{tale.wake.line}</StoryVoice>}
      {tale.voices?.[id]?.map(([who,line], i) =>
        <StoryVoice key={i} className="wake-line" who={who} delay={replyAt(id, i)}>“{line}”</StoryVoice>)}
    </div>
    <nav aria-label="귀환 장면">
      <button type="button" disabled={!at} aria-label="이전 장면" onClick={() => go(at - 1)}>‹</button>
      <button type="button" onClick={() => go(last ? 0 : at + 1)}>{last ? '처음부터' : '다음 장면'}</button>
      <button type="button" className="cut-camp" onClick={home}>{archived ? '목차' : '모닥불로'}</button>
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
