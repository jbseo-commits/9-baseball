import React, { useLayoutEffect, useRef, useState } from 'react';
import { traceLayout } from '../art/gate-traces.js';
import atlas from '../../../assets/melee/prologue/gate-traces.json';
import night from '../../../assets/melee/prologue/gate-traces-night.png';
import sunset from '../../../assets/melee/prologue/gate-traces-dusk.png';

function Plate({ shot, art, at: [left, top] }) {
  const [x, y, width, height] = atlas.frames[shot];
  const [fx, fy, fw, fh] = atlas.frames.flame;
  const sheet = 'url(' + art + ')';
  return <span data-object={shot} style={{ left, top, width, height, backgroundImage: sheet, backgroundPosition: `${-x}px ${-y}px` }}>
    {shot === 'arrows' && atlas.flames.map(([l, t], i) => <i key={i} className="gate-trace-flame"
      style={{ left: l, top: t, width: fw, height: fh, backgroundImage: sheet, backgroundPositionY: -fy,
        '--first': -fx + 'px', '--advance': -(fw + 2) + 'px', animationDelay: -i * 170 + 'ms' }} />)}
  </span>;
}

// The two close shots sit inside the same reserved space as the stage.
// A missing sheet never hides the original courtyard, clues or controls.
export function GateInspection({ shot, fighter, dusk = false, busy, onReady }) {
  const traces = dusk ? sunset : night; // the same hour as the courtyard behind it
  const view = useRef(null);
  const [size, setSize] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    const resize = () => {
      if (el.clientWidth && el.clientHeight) setSize([el.clientWidth, el.clientHeight]);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(el);
    window.addEventListener('resize', resize);
    resize();
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [fighter]);
  useLayoutEffect(() => {
    onReady(loaded && !!size);
  }, [loaded, size, onReady]);
  // Unreleased travellers keep their own world in author previews.
  if (!['hero', 'liv'].includes(fighter)) return null;
  const shown = shot === 'arrows' || shot === 'marks';
  const layout = shown && size ? traceLayout(shot, ...size) : null;
  return <div ref={view} className="gate-inspection" data-art={loaded && shown ? shot : undefined}
    data-moving={busy && shown || undefined} aria-hidden="true">
    <img src={traces} alt="" hidden onLoad={() => setLoaded(true)} onError={() => setLoaded(false)} />
    {shown && loaded && layout && <div key={shot} className="gate-inspection-frame"
      style={{ width: layout.w, height: layout.h, transform: 'scale(' + layout.scale + ')' }}>
      <Plate shot={shot} art={traces} at={layout.plate} />
    </div>}
  </div>;
}
