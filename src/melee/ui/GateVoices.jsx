import { Speech } from './Speech.jsx';
import React, { useLayoutEffect, useRef } from 'react';
import { placeSpeech } from './gate-speech.js';
import { traceEvidence } from '../art/gate-traces.js';

export function GateCaption({ scene, heading, receipt, thought, waking, children }) {
  const aside = thought && <p className={'gate-thought speaker-' + thought.who} data-after={thought.after}>
    {thought.who === 'inner' && <b className="gate-unseen">나의 생각</b>}<Speech who={thought.who} delay={waking ? 1310 : 240}>{thought.text}</Speech>
  </p>;
  return <div className="gate-caption" data-recital="">
    <div className="gate-world-chapter"><span>{scene.chapter}</span>
      {receipt && <strong role="status">✓ {receipt}</strong>}
    </div>
    <h1 ref={heading} id="gate-scene-title" tabIndex={-1} aria-label={scene.title}>
      {waking ? <span aria-hidden="true" className="gate-first-breath">
        {Array.from(scene.title, (glyph, i) => <span key={i} style={{ '--letter': i }}>{glyph}</span>)}
      </span> : scene.title}
    </h1>
    {!thought?.after && aside}
    {children}
    {thought?.after && aside}
  </div>;
}

// Only mounted once the camera lands. Placement changes on reflow and
// rotation, not on every frame of an idle animation.
export function GateVoice({ stage, viewport, hotspot, turn, speaker, inspection, frameKey }) {
  const bubble = useRef(null);
  useLayoutEffect(() => {
    const el = bubble.current;
    const view = viewport.current;
    const st = stage.current;
    if (!st?.voicePoints || !el || !view) return;
    const caption = view.querySelector('.gate-caption');
    let frame;
    function layout() {
      const r = view.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h || !st.app || !r.width) return;
      const obstacles = [];
      function protect(box, margin, weight) {
        const b = box.getBoundingClientRect();
        obstacles.push({ x: b.left - r.left - margin, y: b.top - r.top - margin,
          w: b.width + margin*2, h: b.height + margin*2, weight });
      }
      protect(caption, 5, 8);
      if (hotspot.current?.style.visibility === 'visible') protect(hotspot.current, 0, 2);
      const points = st.voicePoints();
      for (const p of Object.values(points)) {
        p.x -= r.left;
        p.y -= r.top;
        if (!inspection) obstacles.push({ x: p.x-p.radius, y: p.y-p.radius,
          w: p.radius*2, h: p.radius*2, weight: 12 });
      }
      const evidence = inspection && traceEvidence(inspection, r.width, r.height);
      if (evidence) obstacles.push({ ...evidence, weight: 8 });
      const mouth = inspection ? { x: -1, y: r.height*.72, radius: 0 }
        : points[turn.who === 'voice' ? 'yeon' : turn.who];
      const place = placeSpeech({ width: r.width, height: r.height, w, h, mouth, avoid: obstacles });
      el.dataset.side = place.side;
      el.toggleAttribute('data-offscreen', place.off);
      el.style.setProperty('--pin', place.pin + 'px');
      el.style.left = place.x + 'px';
      el.style.top = place.y + 'px';
    }
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    };
    layout();
    // A frozen camera applies its new transform on the next paint.
    const renderer = st.app?.renderer;
    renderer?.once('postrender', resize);
    resize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    for (const target of [view, el, caption]) observer?.observe(target);
    return () => {
      renderer?.off('postrender', resize);
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [stage, viewport, hotspot, turn.who, inspection, frameKey]);
  return <div ref={bubble} className={'gate-voice speaker-' + turn.who}>
    <div className="gate-ink">
      <b>{speaker}</b>
      <Speech as="p" who={speaker} delay={90}>{turn.text}</Speech>
    </div>
    <i aria-hidden="true" />
  </div>;
}
