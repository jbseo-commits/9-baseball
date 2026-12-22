import React from 'react';
import bell from '../../../assets/melee/finisher-bell-v1/bell.webp';
import './bell-cut.css';

export const isBellCut = phase => phase === 'bell' || phase === 'split';

/** 일섬 상징 컷 (가안). 전장도 이름도 치우고 종 하나만 남긴다. 누르면 그대로 아래 화면이 받는다. */
export function BellCut({ phase, speed = 1 }) {
  return (
    <div className="bell-cut" hidden={!isBellCut(phase)} aria-hidden="true" data-phase={phase ?? undefined}
      style={{ '--bell-speed': speed }}>
      <div className="bell-cut-shot">
        <div className="bell-cut-half is-upper"><img src={bell} alt="" /></div>
        <div className="bell-cut-half is-lower"><img src={bell} alt="" /></div>
        <i className="bell-cut-line" />
      </div>
    </div>
  );
}
