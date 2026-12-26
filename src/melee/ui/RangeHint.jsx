import React from 'react';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import { nightRounds } from '../campaign/camp-night.js';
import { ARCHER_NAME, rangeLine, TAP_LINE } from '../campaign/camp-night-story.js';

/** 과녁에서 사수가 한마디씩 한다. 겪을 일 하나만 말하고, 받는 동안에는 물러난다. */
export function RangeHint({ scene, at, was, fighter, watch, touch, playing }) {
  const rounds = nightRounds(scene), { id } = rounds[at];
  return <aside className="range-hint" role="status" data-playing={playing || undefined} data-watch={watch || undefined} key={id}>
    <img src={archer} alt="" />
    <p><b>{ARCHER_NAME}<small>{at + 1}/{rounds.length}</small></b>{rangeLine(id, { was, fighter, watch })}
      {touch && scene === 'range' && !at && <em>{TAP_LINE}</em>}</p>
  </aside>;
}
