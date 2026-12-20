// @vitest-environment happy-dom
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodePNG } from '../../scripts/lib/png.mjs';
import { RoleTags } from '../../src/melee/ui/Glyph.jsx';
import { RuleText } from '../../src/melee/ui/RuleText.jsx';
import { RunMark } from '../../src/melee/ui/RunMark.jsx';
import { ROLE_GLYPH } from '../../src/melee/ui/glyphs.js';

afterEach(cleanup);
it('pairs all roles with the same pixels in a rule and in the hand, leaving the words accessible', () => {
  const roles = Object.keys(ROLE_GLYPH);
  const {container} = render(<><RoleTags roles={roles} className="hand" />
    <RuleText text="기력 +1 · 뽑기 더미의 정밀 받기" /></>);
  const stamps = [...container.querySelectorAll('.hand [data-stamp]')];
  expect(stamps.map(n => n.parentElement.textContent)).toEqual(roles);
  expect(stamps.every(n => n.getAttribute('aria-hidden') === 'true')).toBe(true);
  expect(new Set(stamps.map(n => n.dataset.stamp)).size).toBe(roles.length);
  const marks = [...container.querySelectorAll('.rule-icon [data-stamp]')];
  expect(marks.map(n => n.dataset.stamp)).toEqual(['기력','뽑기','정밀'].map(role =>
    stamps[roles.indexOf(role)].dataset.stamp));
  expect(container.textContent).toContain('기력 +1 · 뽑기 더미의 정밀 받기');
});

it('distinguishes a wounded heart and reuses the deck mark without changing any button names', () => {
  const items = ['turn','heart','scroll','rest','leave','skip','link','deck'];
  const {container} = render(<>{items.map(name => <RunMark name={name} key={name} />)}
    <RunMark name="heart" low /></>);
  const marks = [...container.querySelectorAll('.run-mark[data-stamp]')];
  expect(new Set(marks.map(n => n.dataset.stamp)).size).toBe(items.length+1);
  expect(marks.at(-1).dataset.stamp).toBe('wound');
  expect(marks.every(n => n.getAttribute('aria-hidden') === 'true')).toBe(true);
  expect(container.textContent).toBe('');
});

it('keeps a hard edge and a distinct silhouette in all twenty native tiles', () => {
  const dest = 'assets/melee/ui-fx/road/';
  const {width,height,data} = decodePNG(readFileSync(dest+'marks.png'));
  const {tiles} = JSON.parse(readFileSync(dest+'marks.json','utf8'));
  expect([width,height,Object.keys(tiles).length]).toEqual([80,64,20]);
  const silhouettes = new Set();
  for (const [id,[col,row]] of Object.entries(tiles)) {
    const colors = new Set();
    let mask = '';
    for (let y=0;y<16;y++) for (let x=0;x<16;x++) {
      const p = ((row*16+y)*width+col*16+x)*4;
      const a = data[p+3];
      expect([0,255],id).toContain(a);
      if (a) colors.add(data.slice(p,p+3).join(','));
      mask += a ? '#' : '.';
    }
    expect(colors.size,id).toBeGreaterThanOrEqual(4);
    expect(colors.size,id).toBeLessThanOrEqual(24);
    expect(colors.has('26,18,24'),id).toBe(true);
    expect(mask.includes('...'),id).toBe(true);
    silhouettes.add(mask);
  }
  expect(silhouettes.size).toBe(20);
});
