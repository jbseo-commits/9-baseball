import React from 'react';
import { RoadMark } from './RoadMark.jsx';

const paths = {
  deck: 'M8 2h10l2 2v13H8z M4 6v14h12 M12 9l2-3 2 3-2 3z',
  leave: 'M12 4H5v16h7 M9 12h12 M16 7l5 5-5 5',
  heart: 'M12 20 3 11V6l2-2h5l2 3 2-3h5l2 2v5z M7 8h2',
  turn: 'M12 2l8 10-8 10-8-10z M12 9l2 3-2 3-2-3z',
  scroll: 'M2 5l3-1 7 3 7-3 3 1v14l-3-1-7 3-7-3-3 1z M12 7v14',
  link: 'M11 5l2-2h5l3 3v5l-4 4h-3 M13 19l-2 2H6l-3-3v-5l4-4h3 M8 16l8-8',
  rest: 'M12 2c3 3 5 7 2 10l4-3c7 7 0 13-6 13S1 16 5 10l1 3c0-5 5-5 6-11z M11 21l1-5 2 4',
  skip: 'M4 5l7 7-7 7 M11 5l7 7-7 7 M21 5v14',
  close: 'M5 5l14 14M5 19 19 5',
};

export function RunMark({ name, low }) {
  return <RoadMark className={'run-mark mark-'+name} name={name === 'heart' && low ? 'wound' : name}>
    <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[name]} />
    </svg>
  </RoadMark>;
}

// The newer relics use the same stepped highlights and outline as the original atlas.
const seals = {
  'first-edge': [
    'M5 15h3v-3h3V9h3V6h3V4h6v6h-3v3h-3v3h-3v3h-3v2H8v3H4v-4h3v-2H5z',
    'M8 15h3v-3h3V9h3V6h3V5h2v2h-2v2h-2v2h-2v2h-2v2h-2v2H8z',
    'M3 13h3v2h2v2h2v2h2v2H9v-1H7v-2H5v-2H3zM3 21h3v3H3z',
  ],
  'light-pack': [
    'M5 5h6V3h5v2h5v5h-1v3h2v8h-3v2H6v-2H3v-8h2V9H3V6h2z',
    'M7 10h12v2H7zM5 15h3v5H5zM12 5V4h3v1zM5 7h14v2H5z',
    'M5 6h3v14H5zM17 6h3v14h-3zM11 10h4v5h-4z',
  ],
  'ember-keeper': [
    'M8 19v-3H5v-6h2V7h2v4h2V6h2V2h2v3h2v4h2v3h2v4h-3v3zM7 21h12v2H7z',
    'M10 17v-4h2v-2h2V8h1v5h2v4z',
    'M5 16h4v2h8v-2h4v3h-3v2H8v-2H5zM12 15h2v3h-2z',
  ],
  'deep-grain': [
    'M3 10h3V7h3V4h8v3h3v3h3v6h-3v3h-3v3H9v-3H6v-3H3z',
    'M5 10h3V8h3V6h4v2h-4v2H9v6h2v2H8v-2H5zM13 11h3v4h-3z',
    'M12 9h5v2h2v5h-2v2h-6v-2h6v-5h-5zM10 20h7v2h-7z',
  ],
  'rage-reversal': [
    'M3 4h4v3h3v3h3V7h3V4h7v8h-2v5h-3v3h-3v2h-4v-2H8v-3H5v-5H3z',
    'M5 7h2v3h3v3h3v3h-3v-2H7v-3H5zM14 13h2v-3h2V7h3v4h-2v3h-2v2h-3z',
    'M10 12h2v-2h2v2h2v3h-2v4h-2v-4h-2zM3 4h4v2H3zM18 4h5v2h-5z',
  ],
};

export function RelicSeal({ id }) {
  const [base, light, gilding] = seals[id] ?? seals['deep-grain'];
  return <svg className="deck-relic-icon relic-seal" viewBox="0 0 26 26" aria-hidden="true" shapeRendering="crispEdges">
    <path d={base} stroke="#130e1e" strokeWidth="3" fill="#77445c" />
    <path d={light} fill={id === 'ember-keeper' ? '#ff8154' : '#9cdae1'} />
    <path d={gilding} fill="#dda15b" />
    <path d={gilding} fill="#ffe6a2" transform="translate(0 -1)" />
  </svg>;
}
