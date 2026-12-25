// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { ARCHER_ART } from '../../src/melee/art/assets.js';
import { fallLines, journeyEnding } from '../../src/melee/campaign/journey.js';
import { gateLessons } from '../../src/melee/campaign/gate-prologue.js';
import { parryFrame } from '../../src/melee/ui/ParryReel.jsx';
import { WorldIntro } from '../../src/melee/ui/WorldLore.jsx';
import { firstPreciseLesson, preciseExample } from '../../src/melee/ui/GateGuide.jsx';
import { JourneyCuts, journeyShots, Rematch } from '../../src/melee/ui/JourneyCuts.jsx';
import { afterOrders, warningFor } from '../../src/melee/ui/order-dialogue.js';

afterEach(cleanup);

for (const [fighter, zone] of [['hero', 4], ['liv', 7]]) {
  it(fighter + ' demonstrates an actual arrow from the bow to the weapon and back', () => {
    const art = FIGHTER_ART[fighter];
    const at = ms => parryFrame(art, zone, ms);
    expect(at(809).tip).toBeNull();
    const launch = at(810);
    expect(launch.enemy.i).toBe(ARCHER_ART.data.events.attack);
    expect(launch.tip).toEqual(launch.from);
    expect(at(1100).tip[0]).toBeLessThan(launch.tip[0]);
    const contact = at(1390);
    expect(contact.actor.row).toBe(art.clip(art.liveDefense[zone].contact).row);
    expect(contact.tip).toEqual(art.wards[zone].contact);
    expect(at(1620).tip).toEqual(contact.tip);
    expect(at(1850).tip[0]).toBeGreaterThan(contact.tip[0]);
    expect(at(2020).tip).toEqual(contact.to);
    expect(at(2020).enemy.row).toBe('hurt');
    expect(at(2021).tip).toBeNull();
    expect(gateLessons(fighter)[firstPreciseLesson(fighter)].hand).toContain('precise');
  });

  it(fighter + ' replays this exchange’s target, aim and piercing tip', () => {
    const examples = gateLessons(fighter).filter(l => l.hand.some(c => c.startsWith('precise'))).map(preciseExample);
    expect(examples.map(e => e.zone)).toEqual(fighter === 'hero' ? [4, 2, 4, 7] : [7, 7, 4, 7]);
    expect(examples.map(e => e.piercing)).toEqual([false, true, false, false]);
    for (const { zone: z, piercing } of examples) {
      const art = FIGHTER_ART[fighter];
      expect(parryFrame(art, z, 750, piercing).enemy.i).toBe(z < 3 ? 1 : z < 6 ? 3 : 5);
      expect(parryFrame(art, z, 810, piercing).enemy.row).toBe(piercing ? 'heavy' : 'attack');
      expect(parryFrame(art, z, 1390, piercing).tip).toEqual(art.wards[z].contact);
    }
  });

  it(fighter + ' only voices a refusal if the decision actually refused the order', () => {
    const liv = fighter === 'liv';
    const active = liv ? 'hesitate' : 'bravado';
    const decision = { active: [active], held: [] };
    const order = liv ? 'press' : 'hold';
    const say = (action, said = order) => afterOrders(fighter, [{ order: said, decision: { ...decision, right: order, ...action } }]);
    const refusal = liv ? '지금은 못 가' : '이 정도는 한 장이면';
    const trust = liv ? '힘이 돌아왔어' : '가드를 굳혔다';
    expect(say({ refused: { reason: liv ? 'fear' : 'scorn' } })).toContain(refusal);
    expect(say({ held: [active], active: [] })).toContain(trust);
    expect(say({}, 'free')).not.toContain(trust);
    expect(say({}, 'free')).not.toContain(refusal);
  });

  it(fighter + ' keeps the bell and the personal ending in order with or without a river bond', () => {
    for (const clears of [0, 1, 2, 3, 4]) for (const bond of [null, { returnLine: '약속' }]) {
      const tale = journeyEnding(clears, fighter, bond);
      const shots = journeyShots({ clears, fighter, bond });
      expect(shots.length).toBe(tale.lines.length);
      expect(shots.includes('promise')).toBe(!!bond);
      expect(shots.includes('knock')).toBe(clears === 2);
      expect(shots.includes('reply')).toBe(clears === 3);
      expect(shots.includes('together')).toBe(clears === 3);
      const onSound = vi.fn();
      const { container, unmount } = render(<JourneyCuts {...{ fighter, clears, tale, bond, onSound }} />);
      for (const [index, id] of shots.entries()) {
        expect(container.querySelector('.journey-cut').dataset.shot).toBe(id);
        expect(container.querySelector('.cut-lines p').textContent).toBe(tale.lines[index]);
        if (id === 'knock' || id === 'reply') {
          expect(onSound).toHaveBeenLastCalledWith('doorKnock');
          expect(!!container.querySelector('.first-bell')).toBe(id === 'knock');
          expect(!!container.querySelector('canvas[data-touch=reply]')).toBe(id === 'reply');
        }
        if (index < shots.length - 1) fireEvent.click(screen.getByText('다음 장면'));
      }
      fireEvent.click(screen.getByText('처음부터'));
      expect(container.querySelector('.journey-cut').dataset.shot).toBe(shots[0]);
      unmount();
    }
  });
}

it('shows the last enemy on its field, wakes at the gate and transfers focus to the fire', () => {
  const props = { fighter: 'liv', field: 'ash', enemy: 'ASH-B01' };
  const { container } = render(<main>
    <JourneyCuts {...props} failed tale={fallLines(2)} bond={{ returnLine: '약속' }} />
    <section tabIndex={-1} className="homecoming" />
  </main>);
  expect(container.querySelector('[data-place=ash] .cut-opponent')).toBeTruthy();
  expect(container.querySelector('.return-yeon')).toBeNull();
  fireEvent.click(screen.getByText('다음 장면'));
  expect(container.querySelector('[data-place=gate] .return-body')).toBeTruthy();
  expect(container.querySelector('.cut-opponent')).toBeNull();
  fireEvent.click(screen.getByLabelText('이전 장면'));
  expect(container.querySelector('[data-place=ash] .cut-opponent')).toBeTruthy();
  fireEvent.click(screen.getByText('모닥불로'));
  expect(document.activeElement).toBe(container.querySelector('.homecoming'));
});

it('shows the gate archer on a rematch and Yeon after resolving the encounter', () => {
  const { container, rerender } = render(<Rematch fighter="hero" field="gate" resolved={false}>재회</Rematch>);
  expect(container.querySelector('[data-place=gate] .cut-opponent')).toBeTruthy();
  rerender(<Rematch fighter="hero" field="gate" resolved>매듭</Rematch>);
  expect(container.querySelector('.cut-opponent')).toBeNull();
  expect(container.querySelector('[data-place=sunset] .return-yeon')).toBeTruthy();
});

it('can leave and revisit either animated introduction without auto-advancing', () => {
  const onDone = vi.fn();
  const { container } = render(<WorldIntro onDone={onDone} />);
  const next = () => fireEvent.click(screen.getByText('다음'));
  next();
  next();
  expect(container.querySelector('canvas[data-beat=kiln]')).toBeTruthy();
  next();
  expect(container.querySelector('canvas[data-beat=road]')).toBeTruthy();
  next();
  expect(container.querySelector('.gate-rain')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('이전 장면'));
  expect(container.querySelector('canvas[data-beat=road]')).toBeTruthy();
  expect(onDone).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('건너뛰기'));
  expect(onDone).toHaveBeenCalledOnce();
});

it('warns only about the public forecast, never the hidden draw', () => {
  expect(warningFor({ weights: { 7: 1 } })).toBe('복부, 조심해!');
  expect(warningFor({ weights: { 0: .7, 3: .3 }, red: 0 })).toBe('왼 어깨, 조심해!');
  expect(warningFor({ weights: { 0: .7, 3: .3 }, zone: 3 })).toBe('화살이 온다!');
  expect(warningFor({ ground: true })).toBe('발밑을 봐!');
});

it('positions the three opening voices on their own painting, even after a quick reversal', () => {
  const { container } = render(<WorldIntro onDone={vi.fn()} />);
  const shot = container.querySelector('.opening-shot');
  for (const [art, name] of [['bell','문지기의 어머니'], ['kiln','문지기'], ['road','관문의 사수'], ['gate',null]]) {
    fireEvent.click(screen.getByText('다음'));
    expect(shot.querySelectorAll('canvas.intro-stage')).toHaveLength(1);
    expect(shot.querySelector('canvas').dataset.beat).toBe(art);
    expect(shot.querySelector('.opening-voice b')?.textContent ?? null).toBe(name);
    expect(container.querySelector('.world-cut-text').textContent).not.toMatch(/“/);
  }
  fireEvent.click(screen.getByLabelText('이전 장면'));
  expect(shot.querySelectorAll('canvas.intro-stage')).toHaveLength(1);
  expect(shot.querySelector('.opening-voice').textContent).toContain('거기 서!');
});

it('lets Naru speak first and last at the shore, without giving the freed soul a face', () => {
  const tale = journeyEnding(3, 'liv');
  const { container } = render(<JourneyCuts fighter="liv" clears={3} tale={tale} />);
  fireEvent.click(screen.getByText('다음 장면'));
  fireEvent.click(screen.getByText('다음 장면'));
  const lines = Array.from(container.querySelectorAll('.wake-line'));
  expect(lines.map(el => [el.dataset.side, el.dataset.tone, el.querySelector('b').textContent]))
    .toEqual([['right','unseen','나루'], ['left','liv','리브'], ['right','unseen','나루']]);
  for (const line of [lines[0], lines[2]]) expect(line.querySelector('img')).toBeNull();
});
