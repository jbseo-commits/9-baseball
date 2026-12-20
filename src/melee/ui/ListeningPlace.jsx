import React, { useLayoutEffect, useRef, useState } from 'react';
import { recallLayout } from '../art/listening-place.js';
import map from '../../../assets/melee/prologue/listening-place.json';
import art from '../../../assets/melee/prologue/listening-place.png';
import './listening-place.css';

function Plate({ name, at: [left, top] }) {
  const [x, y, w, h] = map.frames[name];
  return <span className={'recall-' + name} style={{
    left, top, width: w, height: h, '--stride': (w + 2) + 'px',
    backgroundImage: 'url(' + art + ')', '--start': -x + 'px', backgroundPositionY: -y,
  }} />;
}

// The first response can be read before either map or drawing has loaded.
// Only one gate memory is mounted. It owns no input, timer or battle state.
export function ListeningPlace({ liv, fallback, onSound }) {
  const host = useRef(null);
  const sounded = useRef(false);
  const [image, setImage] = useState('pending');
  const [layout, setLayout] = useState(null);
  const full = image === 'loaded' && !!layout;
  const waiting = !full && image !== 'failed';
  useLayoutEffect(() => {
    if (waiting || sounded.current) return;
    sounded.current = true;
    onSound?.(liv ? 'water' : 'doorKnock');
  }, [waiting, liv, onSound]);
  useLayoutEffect(() => {
    const el = host.current;
    const measure = () => {
      if (el.clientWidth && el.clientHeight) setLayout(recallLayout(el.clientWidth, el.clientHeight));
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(el);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return <div ref={host} className="order-recall" data-waiting={waiting || undefined}
    data-sight={full ? (liv ? 'skiff' : 'answer') : undefined} aria-hidden="true">
    <img src={art} hidden alt="" decoding="sync" onLoad={() => setImage('loaded')} onError={() => setImage('failed')} />
    {!full ? fallback : <div className="recall-stage" style={{ transform: 'scale(' + layout.scale + ')' }}>
      {liv ? <>
        <Plate name="water" at={layout.water} />
        <Plate name="empty" at={layout.empty} />
        <Plate name="liv" at={layout.listener} />
        <Plate name="jetty" at={layout.jetty} />
      </> : <>
        <Plate name="wall" at={layout.wall} />
        <Plate name="ring" at={layout.ring} />
        <Plate name="hero" at={layout.listener} />
        <Plate name="hand" at={layout.hand} />
      </>}
    </div>}
  </div>;
}

export function PrepareMemory() {
  return <img hidden src={art} alt="" />;
}
