import React, { useLayoutEffect, useRef, useState } from 'react';
import { listeningDoorLayout } from '../art/listening-door.js';
import map from '../../../assets/melee/prologue/listening-door.json';
import art from '../../../assets/melee/prologue/listening-door.png';
import { lastBoatLayout } from '../art/last-boat.js';
import boatMap from '../../../assets/melee/prologue/last-boat.json';
import boatArt from '../../../assets/melee/prologue/last-boat.png';
import './listening-place.css';

function Plate({ name, at: [left, top] }) {
  const [x, y, w, h] = map.frames[name];
  return <span className={'recall-' + name} style={{
    left, top, width: w, height: h, '--stride': (w + 2) + 'px',
    backgroundImage: 'url(' + art + ')', '--start': -x + 'px', backgroundPositionY: -y,
  }} />;
}

// Same idea on the second sheet. The tide is stacked downwards, every other
// moving piece sideways.
function BoatPlate({ name, at: [left, top], stacked = false }) {
  const [x, y, w, h] = boatMap.frames[name];
  return <span className={'boat-' + name} style={{
    left, top, width: w, height: h, backgroundImage: 'url(' + boatArt + ')',
    '--start': -x + 'px', '--first-row': -y + 'px',
    [stacked ? '--drop' : '--stride']: (stacked ? h : w) + 2 + 'px',
  }} />;
}

function LastBoat({ layout: { place: [x, y], seat } }) {
  const over = name => [x + boatMap.at[name][0], y + boatMap.at[name][1]];
  return <>
    <BoatPlate name="place" at={[x, y]} />
    <BoatPlate name="tide" at={over('tide')} stacked />
    <BoatPlate name="lamp" at={over('lamp')} />
    <span className="boat-seat" style={{ left: seat[0], top: seat[1] }}>
      <BoatPlate name="liv" at={[0, 0]} />
      <BoatPlate name="tear" at={boatMap.at.tear} />
      <BoatPlate name="lids" at={boatMap.at.lids} />
    </span>
  </>;
}

// The same crossing of light and face at any size: the lit edge of the door
// falls on her profile, the ring hangs beside it.
function Door({ layout: { place: [x, y], seat } }) {
  return <>
    <Plate name="door" at={[x, y]} />
    <Plate name="ring" at={[x + map.at.ring[0], y + map.at.ring[1]]} />
    <Plate name="hero" at={seat} />
  </>;
}

// The first response can be read before either map or drawing has loaded.
// Only one gate memory is mounted. It owns no input, timer or battle state.
export function ListeningPlace({ liv, fallback, onSound }) {
  const host = useRef(null);
  const sounded = useRef(false);
  const [image, setImage] = useState('pending');
  const [layout, setLayout] = useState(null);
  const picture = liv ? boatArt : art;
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
      if (el.clientWidth && el.clientHeight) setLayout((liv ? lastBoatLayout : listeningDoorLayout)(el.clientWidth, el.clientHeight));
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(el);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [liv]);
  return <div ref={host} className="order-recall" data-waiting={waiting || undefined}
    data-sight={full ? (liv ? 'skiff' : 'answer') : undefined} aria-hidden="true">
    <img src={picture} hidden alt="" decoding="sync" onLoad={() => setImage('loaded')} onError={() => setImage('failed')} />
    {!full ? fallback : <div className="recall-stage" style={{ transform: 'scale(' + layout.scale + ')' }}>
      {liv ? <LastBoat layout={layout} /> : <Door layout={layout} />}
    </div>}
  </div>;
}

export function PrepareMemory({ liv }) {
  return <img hidden src={liv ? boatArt : art} alt="" />;
}
