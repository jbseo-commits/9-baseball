// @vitest-environment happy-dom
import React from 'react';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Roster } from '../../src/melee/ui/Premiere.jsx';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { keyFigure } from '../../src/melee/art/key-art.js';
import { fighterPortrait } from '../../src/melee/art/premiere.js';
import { FIGHTERS } from '../../src/melee/engine/fighters.js';

afterEach(cleanup);

it.each(FIGHTERS)('$id has separate full, close and thumbnail art without changing the selected deck', fighter => {
  const onSelect = vi.fn();
  const old = fighter.startDeck.slice();
  render(<Roster fighter={fighter} onSelect={onSelect} />);
  const current = () => document.querySelector('.premiere-portrait img').getAttribute('src');
  const view = name => screen.getByRole('button', { name });
  // 새 원화가 있는 전사는 선 모습을 먼저 보이고, 돋보기로 큰 그림을 본다
  const stand = keyFigure(fighter.id, 'stand'), first = stand ?? fighterPortrait(fighter.id, 'full'), close = fighterPortrait(fighter.id, stand ? 'full' : 'face');
  expect(current()).toBe(first);
  const selected = document.querySelector('.premiere-options [aria-pressed=true] img');
  expect(selected.getAttribute('src')).toBe(fighterPortrait(fighter.id));
  fireEvent.click(view(stand ? '큰 그림 보기' : '초상 보기'));
  expect(current()).toBe(close);
  fireEvent.click(view('전신 보기'));
  expect(current()).toBe(first);
  expect(new Set([current(), selected.getAttribute('src'), close]).size).toBe(3);
  expect(onSelect).not.toHaveBeenCalled();
  expect(fighter.startDeck).toEqual(old);
});

it.each(['liv', 'karna', 'sera', 'ines'])('%s pins nine separate targets to the painted stance on arrival and after recovery', id => {
  const art = FIGHTER_ART[id];
  const png = readFileSync('assets/melee/portraits/' + id + '-ready.png');
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([160, 160, 6]);
  const bytes = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  const stride = 641;
  const alpha = (x, y) => bytes[y * stride + 1 + x * 4 + 3];
  expect(art.readyUrl).toBeTruthy();
  const points = art.socketsStart('hero-ready');
  expect(new Set(points.map(p => [p.x, p.y].join(','))).size).toBe(9);
  for (const { x, y } of points) {
    expect(bytes[y * stride]).toBe(0);
    expect(alpha(x, y)).toBe(255);
  }
  // The rear foot is the ground anchor. The other sole can sit one row higher in perspective.
  const floor = [0, 0];
  for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
    if (alpha(x, y)) floor[Number(x >= 80)] = y;
  }
  expect(floor).toEqual([143, id === 'karna' ? 143 : 142]);
  for (const name of ['hero-idle-a', 'hero-ready', 'hero-land', 'hero-counter']) {
    const { row, frames } = art.clip(name);
    const i = frames.at(-1).i;
    expect(art.frames.find(f => f.key === row + ':' + i)?.sheet).toBe('ready');
    expect(art.socketsAt(row, i)).toEqual(points);
  }
  for (const { contact } of art.liveDefense) {
    const clip = art.clip(contact);
    expect(art.frames.find(f => f.key === clip.row + ':' + clip.frames[0].i)?.sheet).not.toBe('ready');
  }
});
