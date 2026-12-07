import React from 'react';
import { doctrineCel } from '../art/doctrines.js';

export default function DoctrineCel({ fighter, kind, mastery = false, className = '' }) {
  const cel = doctrineCel(fighter, kind, undefined, mastery);
  if (!cel) return null;
  const { url, x, y, columns, rows } = cel;
  return <span className={`doctrine-cel ${className}`} aria-hidden="true" style={{
    backgroundImage: `url(${url})`, backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${columns === 1 ? 0 : x / (160 * (columns - 1)) * 100}% ${rows === 1 ? 0 : y / (160 * (rows - 1)) * 100}%`,
  }} />;
}
