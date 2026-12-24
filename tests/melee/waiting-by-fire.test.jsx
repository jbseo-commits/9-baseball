// @vitest-environment happy-dom
import React from 'react';
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { decodePNG } from '../../scripts/lib/png.mjs';
import spec from '../../assets/melee/prologue/yeon-by-fire.json';
import { returnMoment } from '../../src/melee/campaign/return-stories.js';
import { Homecoming } from '../../src/melee/ui/ReturnBook.jsx';

afterEach(cleanup);
const record = (index, falls = 1, parries = 0, wound = 1) => {
  const enemy = ({3:'BELL-B01',6:'KILN-B01',9:'ASH-B01'})[index] ?? null;
  return { returns:falls, kept:[], last:{ index, enemy, won:false, wound, parries },
    traces:[{at:falls, falls, enemy, best:parries, wound}] };
};

it('puts Yeon within reach of the fallen fighter and keeps the reply outside the saved story', () => {
  for (const [fighter,care] of [['hero','brow'],['liv','cloth']]) {
    const memory = record(0);
    const { container, unmount } = render(<Homecoming fighter={fighter} memory={memory} companion={{returns:0}} failed muted />);
    const scene = container.querySelector('[data-care]');
    expect(scene?.getAttribute('data-care')).toBe(care);
    expect(scene.querySelector('.return-yeon')).toBeNull();
    expect(scene.querySelectorAll('.return-body')).toHaveLength(1);
    expect(scene.querySelectorAll('.fire-keeper')).toHaveLength(1);
    expect(container.querySelector('.fire-answer')?.textContent).toMatch(/^연/);
    expect(memory).toEqual(record(0));
    unmount();
  }
});

it('binds each prop to an observed event and never stages a fall on a win or empty save', () => {
  for (const f of ['hero','liv']) {
    expect(returnMoment(f, { returns:0 })).toBeNull();
    expect(returnMoment(f, { last:{won:true} })).toBeNull();
    const scenes = new Set();
    for (const visit of [1,2,3,4,5,6,7]) {
      for (const i of [0,3,6,9]) for (const wound of [null,0,1,2,3,4,5,6,7,8]) {
        const {care,detail,answer} = returnMoment(f,record(i,visit,0,wound));
        expect(spec.actions).toContain(care);
        expect(detail + answer).not.toMatch(/undefined|null|NaN/);
        expect(answer.length).toBeGreaterThan(2);
        scenes.add(care);
      }
    }
    expect(scenes.has('palm') && scenes.has('wick') && scenes.has('route')).toBe(true);
    for (const [n,spoken] of [[1,'한 번'],[2,'두 번'],[7,'일곱 번'],[20,'스무 번'],[24,'스물네 번'],[100,'100번']]) {
      expect(returnMoment(f,record(0,3,n)).answer).toContain(spoken);
    }
  }
  expect(returnMoment('hero',record(9)).care).toBe('wick');
  expect(returnMoment('liv',record(9)).care).toBe('route');
});

it('keeps 30 unique integer drawings, with a stationary boot, a shared ground line and clean alpha', () => {
  const { width, height, data } = decodePNG(readFileSync('assets/melee/prologue/yeon-by-fire.png'));
  const { cell:[w,h], actions, frames } = spec;
  expect([width,height]).toEqual([w*frames,h*actions.length]);
  const hues = new Set(), cells = new Set();
  for (let y=0;y<height;y+=h) for(let x=0;x<width;x+=w) {
    const cell = [];
    let low = 0;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const p=((y+j)*width+x+i)*4;
      if(!data[p+3]) continue;
      if(data[p+3]!==255) throw Error('soft edge');
      const color=data[p]*65536+data[p+1]*256+data[p+2];
      hues.add(color);
      cell.push(j*w+i, color);
      low=Math.max(low,j);
    }
    expect(low).toBe(93);
    expect(data[((y+90)*width+x+33)*4+3]).toBe(255);
    cells.add(cell.join(','));
  }
  expect(cells.size).toBe(actions.length*frames);
  expect(hues.size).toBeLessThanOrEqual(48);
});

it.each(['hero','liv'])('separates the %s fire conversation about the last fight from the book unlock', fighter => {
  const memory = record(4,1,4);
  memory.last.enemy = memory.traces[0].enemy = 'SCRIPT-N01';
  const {container,getByRole} = render(<Homecoming fighter={fighter} memory={memory} companion={{returns:0}} failed muted />);
  const scene = returnMoment(fighter,memory);
  expect(getByRole('heading').textContent).toBe(scene.title);
  expect(scene.detail).toContain('접지 서기');
  expect(scene.answer).toMatch(/네 번이나 받아/);
  expect(getByRole('button',{name:'기억 펼치기'})).toBeTruthy();
  expect(container.querySelector('.fire-record').textContent).toMatch(/새 기억 1 \/ 9/);
  if (fighter==='hero') expect(container.querySelector('.fire-record').textContent).toContain('젖은 칼집');
  expect(container.querySelector('.story-plate').getAttribute('src')).toContain(fighter+'-fire');
  memory.traces[0].best = 8;
  expect(returnMoment(fighter,memory).answer).not.toMatch(/네 번|여덟 번/);
});

it.each([['hero','brow'],['liv','cloth']])('uses the matching %s treatment and keeps map and lamp actions visible', (fighter, care) => {
  const props = {fighter,companion:{returns:0},failed:true,muted:true};
  const {container,rerender} = render(<Homecoming {...props} memory={record(0)} />);
  expect(container.querySelector('.story-plate').getAttribute('src')).toContain(fighter+'-'+care);
  for (const falls of [fighter === 'hero' ? 3 : 2,4]) {
    rerender(<Homecoming {...props} memory={record(0,falls)} />);
    expect(container.querySelector('[data-care]').dataset.care).toMatch(/route|wick/);
    expect(container.querySelector('.story-plate')).toBeNull();
  }
});
