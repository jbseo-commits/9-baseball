import React from 'react';
import { ROLE_GLYPH, glyphPaths } from './glyphs.js';

/** A game-icons mark drawn in the text colour; decorative, so screen readers read the word beside it. */
export function Glyph({ name, className = 'ui-glyph' }) {
  const paths = glyphPaths(name);
  if (!paths.length) return null;
  return <svg className={className} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
    {paths.map((d, index) => <path key={index} d={d} fill="currentColor" />)}
  </svg>;
}

/** Role words (베기 · 뽑기 …) each led by its mark. */
export function RoleTags({ roles, className }) {
  if (!roles?.length) return null;
  return <span className={className}>
    {roles.map((role, index) => <React.Fragment key={role}>{index > 0 && ' '}<span className="role-tag"><Glyph name={ROLE_GLYPH[role]} />{role}</span></React.Fragment>)}
  </span>;
}
