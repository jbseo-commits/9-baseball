import React, { useLayoutEffect, useRef, useState } from 'react';
import { traceLayout } from '../art/gate-traces.js';
import atlas from '../../../assets/melee/prologue/gate-traces.json';
import traces from '../../../assets/melee/prologue/gate-traces.png';

function Cel({ name, at: [left, top], live = false }) {
  const [x, y, width, height] = atlas.frames[name];
  return <span data-object={name} className={live ? 'gate-trace-hand' : undefined}
    style={{ left, top, width, height, backgroundImage: 'url(' + traces + ')',
      backgroundPositionY: -y, '--first': -x + 'px', '--advance': -(width + 2) + 'px' }} />;
}

// The two close shots sit inside the same reserved space as the stage.
// A missing sheet never hides the original courtyard, clues or controls.
export function GateInspection({ shot, fighter, busy, onReady }) {
  const view = useRef(null);
  const [layout, setLayout] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const resize = () => {
      if (el.clientWidth && el.clientHeight) setLayout(traceLayout(el.clientWidth, el.clientHeight));
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(el);
    window.addEventListener('resize', resize);
    resize();
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [fighter]);
  useLayoutEffect(() => {
    onReady(loaded && !!layout);
  }, [loaded, layout, onReady]);
  // Unreleased travellers keep their own world and hand. Do not put
  // a sword glove on a shield or dagger character in author previews.
  if (!['hero', 'liv'].includes(fighter)) return null;
  const shown = shot === 'arrows' || shot === 'marks';
  return <div ref={view} className="gate-inspection" data-art={loaded && shown ? shot : undefined}
    data-moving={busy && shown || undefined} aria-hidden="true">
    <img src={traces} alt="" hidden onLoad={() => setLoaded(true)} onError={() => setLoaded(false)} />
    {shown && loaded && layout && <div key={shot} className="gate-inspection-frame"
      style={{ width: layout.w, height: layout.h, transform: 'scale(' + layout.scale + ')' }}>
      <Cel name={shot === 'arrows' ? 'paving' : 'chalk'} at={layout.floor} />
      <Cel name={fighter + '-' + shot} at={layout.hand} live />
    </div>}
  </div>;
}
