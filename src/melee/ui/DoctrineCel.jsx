import React from 'react';
import { skillPicture } from '../art/repertoire.js';

export default function DoctrineCel({ fighter, kind, mastery = false, className = '' }) {
  const cel = skillPicture(fighter, kind, mastery);
  if (!cel) return null;
  const { url, x, y, cell, columns, rows } = cel;
  return <span className={`doctrine-cel ${className}`} aria-hidden="true" style={{
    backgroundImage: `url(${url})`, backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${columns === 1 ? 0 : x / (cell * (columns - 1)) * 100}% ${rows === 1 ? 0 : y / (cell * (rows - 1)) * 100}%`,
  }} />;
}
