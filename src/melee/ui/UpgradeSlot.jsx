import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ZONES, deckEntryDef, deckEntryExtra } from '../engine/index.js';
import { createSlotSound } from './slot-sound.js';
import './upgrade-slot.css';

// The 단련 reveal (가안): a cover card's slot roll is already decided by the run (upgradeRoll), this only plays it.
// Anticipation (the card charges) → the reel (a cursor runs over the nine body tiles, fast then slowing, near misses
// at the end) → 땅! (flash, shake, burst, stamp) → the result and the confirm button. A tap during the reel skips to
// the landing. Cards without a roll get the charge and the hit on the card itself. Reduced motion shows the result.

const CHARGE_MS = 450;
const STEPS = 24;
const LAST_GAP_MS = 300;
const FIRST_GAP_MS = 42;

/** The cursor's tiles: random walk with no repeats in a row, the last three circling the landing tile. */
export function reelPath(landing, steps = STEPS, random = Math.random) {
  const path = [];
  let at = Math.floor(random() * 9);
  for (let i = 0; i < steps - 1; i++) {
    let next = Math.floor(random() * 8);
    if (next >= at) next += 1;
    path.push(next);
    at = next;
  }
  const last = path.length - 1;
  if (path[last] === landing) {
    let swap = (landing + 4) % 9;
    while (swap === landing || swap === path[last - 1]) swap = (swap + 1) % 9;
    path[last] = swap;
  }
  path.push(landing);
  return path;
}

/** Gap before step i: exponential ease from FIRST_GAP_MS to LAST_GAP_MS, like a reel losing speed. */
export const reelGap = (i, steps = STEPS) => FIRST_GAP_MS * (LAST_GAP_MS / FIRST_GAP_MS) ** ((i / (steps - 1)) ** 2.2);

const SHARDS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2) * 0.17;
  const reach = 70 + (i * 37) % 60;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, r: (i * 53) % 360, d: (i % 3) * 40 };
});

export default function UpgradeSlot({ entry, result, muted = false, onDone }) {
  const before = deckEntryDef(entry);
  const after = deckEntryDef(result);
  const roll = deckEntryExtra(result);
  const reduced = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [phase, setPhase] = useState(reduced ? 'done' : 'charge');
  const [cursor, setCursor] = useState(null);
  const path = useMemo(() => (roll == null ? [] : reelPath(roll)), [roll]);
  const sound = useRef(null);
  const timers = useRef([]);
  const confirm = useRef(null);
  const dialog = useRef(null);
  const committed = useRef(false);

  // The browser makes the rest of the page inert, including the header and other rewards.
  useLayoutEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement;
    node.showModal();
    node.focus();
    return () => {
      node.close();
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        if (opener?.isConnected && opener !== document.body) opener.focus();
        else document.querySelector('.deck-run-heading h1')?.focus();
      });
    };
  }, []);

  const cue = (name, argument) => {
    try { sound.current?.[name](argument); } catch { /* audio may be unavailable */ }
  };

  const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const land = () => {
    clear();
    setCursor(roll);
    setPhase('land');
    later(700, () => setPhase('done'));
    cue('land');
    try { navigator.vibrate?.([24, 40, 90]); } catch { /* optional haptic */ }
  };

  useEffect(() => {
    if (reduced) return undefined;
    try { sound.current = createSlotSound(muted); } catch { /* optional audio */ }
    cue('charge', CHARGE_MS / 1000);
    if (roll == null) {
      later(CHARGE_MS, land);
    } else {
      later(CHARGE_MS, () => {
        setPhase('spin');
        let t = 0;
        path.forEach((zone, i) => {
          if (i === path.length - 1) { later(t + reelGap(i), land); return; }
          t += reelGap(i);
          later(t, () => { setCursor(zone); cue('tick', i / path.length); });
        });
      });
    }
    return () => { clear(); cue('close'); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (phase === 'done') confirm.current?.focus(); }, [phase]);

  const skip = () => { if (phase === 'spin' || phase === 'charge') land(); };
  const landed = phase === 'land' || phase === 'done';

  const commit = () => {
    if (committed.current) return;
    committed.current = true;
    onDone();
  };

  return <dialog ref={dialog} tabIndex={-1} className={`upgrade-slot is-${phase}${roll == null ? ' is-plain' : ''}`} role="dialog" aria-modal="true"
    aria-label="단련" onPointerDown={skip}
    onCancel={(event) => { event.preventDefault(); skip(); }}
    onKeyDown={(event) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        (confirm.current ?? dialog.current).focus();
      } else if (event.key === 'Escape' || (event.key === 'Enter' && phase !== 'done')) {
        event.preventDefault();
        if (!event.repeat) skip();
      }
    }}>
    <div className="upgrade-slot-flash" aria-hidden="true" />
    <div className="upgrade-slot-stage">
      <div className="upgrade-slot-rays" aria-hidden="true" />
      {roll != null && <div className="upgrade-slot-grid" role="img"
        aria-label={landed ? `추가 방어 ${ZONES[roll].name}` : '추가 방어 부위를 고르는 중'}>
        {ZONES.map((zone) => {
          const lit = cursor === zone.id;
          const won = landed && zone.id === roll;
          return <span key={zone.id} className={`upgrade-slot-tile${lit ? ' is-lit' : ''}${won ? ' is-won' : ''}`}>
            <small>{zone.short}</small>
            {won && <i className="upgrade-slot-burst" aria-hidden="true">
              {SHARDS.map((s, i) => <b key={i} style={{ '--x': `${s.x}px`, '--y': `${s.y}px`, '--r': `${s.r}deg`, '--d': `${s.d}ms` }} />)}
            </i>}
          </span>;
        })}
      </div>}
      <div className="upgrade-slot-side">
      <div className="upgrade-slot-card">
        <span className="upgrade-slot-kicker">단련</span>
        <strong>{landed ? after.name : before.name}</strong>
      </div>
      {landed && <p className="upgrade-slot-callout">
        {roll != null ? <><em>{ZONES[roll].name}</em> 추가 방어!</> : <em>단련 완료!</em>}
      </p>}
      {phase === 'done' && <div className="upgrade-slot-result">
        <p>{after.text}</p>
        {roll != null && <small>이 카드를 어디에 놓아도 {ZONES[roll].name}까지 막습니다.</small>}
        <button type="button" ref={confirm} className="deck-run-primary" onClick={commit}>확인</button>
      </div>}
      {phase === 'spin' && <small className="upgrade-slot-skip">눌러서 바로 멈추기</small>}
      </div>
    </div>
  </dialog>;
}
