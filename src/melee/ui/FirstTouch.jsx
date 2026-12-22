import React from 'react';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import sheet from '../../../assets/melee/prologue/first-touch.png';
import bread from '../../../assets/melee/prologue/bread-at-gate.png';
import sunset from '../../../assets/melee/bg-gate-sunset.webp';
import water from '../../../assets/melee/bg-causeway.webp';
import { paintTouch, touchTimings } from '../art/first-touch.js';
import { usePaintedCut } from './painted-cut.js';

export function FirstTouch({ shot, fighter, onSound, gesture }) {
  const { end, sounds } = touchTimings[shot];
  const ref = usePaintedCut({
    source:shot==='bread'?bread:shot==='together'?yeon:sheet,
    plate:shot==='landing'?water:sunset, foreground:shot==='together'?sheet:undefined,
    end, poster:end, sounds, onSound,
    paint:(g,image,plate,t,detail)=>paintTouch(g,image,plate,shot,t,detail,fighter,gesture),
  });
  return <div className="first-touch" aria-hidden="true">
    <canvas ref={ref} width={256} height={180} data-touch={shot} />
  </div>;
}
