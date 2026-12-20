import React from 'react';
import marks from '../../../assets/melee/ui-fx/gate/marks.json';
import './gate-metal.css';

const lastMark = Math.max(...Object.values(marks));

export function GateMark({ name }) {
  return <i className="gate-mark" aria-hidden="true" style={{ '--x': (marks[name] * 100 / lastMark) + '%' }} />;
}

export function EntryArrow() {
  return <i className="entry-arrow" aria-hidden="true" />;
}
