import React from 'react';
import liv from '../../../assets/melee/travel/liv.png';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import { openingSheet } from '../art/opening-story.js';
import { paintFerry } from '../art/ferry.js';
import { usePaintedCut } from './painted-cut.js';
import { backdrops } from '../art/encounter-assets.js';

export function FareStage({ beat, pick, onSound }) {
  const canvas = usePaintedCut({
    source:yeon, plate:liv, foreground:openingSheet, followVoice:true,
    end:beat===0 ? 5450 : beat===1 ? 6320 : 3100, poster:beat===0 ? 3400 : 2550,
    sounds:beat===1 && pick===0 ? [[935,'glass']] : [],
    onSound, paint:(...args) => paintFerry(...args,beat,pick),
  });
  return <div className="fare-stage" data-place="causeway" aria-hidden="true"
    style={{backgroundImage:'url(' + backdrops.causeway + ')'}}>
    <canvas ref={canvas} width="288" height="192" />
  </div>;
}
