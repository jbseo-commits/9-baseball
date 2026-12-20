import React from 'react';
import { ROLE_GLYPH, glyphPaths } from './glyphs.js';
import { RoadMark } from './RoadMark.jsx';

const roleStamps = {
  베기:'cut', 위험:'price', 뽑기:'draw', 기력:'power', 축:'stack', 소모:'spent',
  방어:'guard', 정밀:'point', 전용기:'vow', 강화:'forge', 이동:'step', 마무리:'final', 회피:'leap',
};
const stampFor = Object.fromEntries(Object.entries(roleStamps).map(([role,stamp]) => [ROLE_GLYPH[role],stamp]));

/** Role stamps are shared by the hand and rule text. Relic engravings keep their own marks. */
export function Glyph({ name, className = 'ui-glyph' }) {
  const paths = glyphPaths(name);
  if (!paths.length) return null;
  const monochrome = <svg className={className} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
    {paths.map((d, index) => <path key={index} d={d} fill="currentColor" />)}
  </svg>;
  return <RoadMark className={className} name={stampFor[name]}>{monochrome}</RoadMark>;
}

/** Role words (베기 · 뽑기 …) each led by its mark. */
export function RoleTags({ roles, className }) {
  if (!roles?.length) return null;
  return <span className={className}>
    {roles.map((role, index) => <React.Fragment key={role}>{index > 0 && ' '}<span className="role-tag"><Glyph name={ROLE_GLYPH[role]} />{role}</span></React.Fragment>)}
  </span>;
}
