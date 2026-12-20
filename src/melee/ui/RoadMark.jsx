import React from 'react';
import atlas from '../../../assets/melee/ui-fx/road/marks.png';
import sheet from '../../../assets/melee/ui-fx/road/marks.json';
import deck from '../../../assets/melee/ui-fx/battle/deck.png';
import leap from '../../../assets/melee/ui-fx/battle/leap.png';
import './road-mark.css';

// Keep the existing single-colour mark for forced-colour mode, where
// browsers suppress artwork and the OS chooses the foreground colour.
const stamps = { deck: { backgroundImage:`url(${deck})` }, leap: { backgroundImage:`url(${leap})` } };
for (const [name,[col,row]] of Object.entries(sheet.tiles)) {
  stamps[name] = {
    backgroundImage:`url(${atlas})`,
    backgroundSize:`${100*sheet.columns}% ${100*sheet.rows}%`,
    backgroundPosition:`${100*col/(sheet.columns-1)}% ${100*row/(sheet.rows-1)}%`,
  };
}

export function RoadMark({ name, className, children }) {
  if (!Object.hasOwn(stamps,name)) return children;
  return <span className={className+' road-mark'} data-stamp={name} aria-hidden="true" style={stamps[name]}>
    {children}
  </span>;
}
