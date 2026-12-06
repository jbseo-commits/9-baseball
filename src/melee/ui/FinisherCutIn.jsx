import React from 'react';
import { fighterPortrait } from '../art/premiere.js';
import './finisher-cut-in.css';

export function FinisherCutIn({ fighter, phase, speed }) {
  return (
    <div className="melee-cut-in" hidden={!phase} aria-hidden="true" data-phase={phase}
      style={{ '--cut-in-speed': speed }}>
      <div className="melee-cut-in-plate">
        <img className="melee-cut-in-portrait" src={fighterPortrait(fighter)} alt="" />
        <span className="melee-cut-in-title">일섬</span>
      </div>
      {phase === 'slash' && <div className="melee-cut-in-blade" />}
    </div>
  );
}
