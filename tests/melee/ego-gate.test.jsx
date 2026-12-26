// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import GateTutorial from '../../src/melee/ui/GateTutorial.jsx';
import { readGatePrologue, saveGatePrologue, gateResponse } from '../../src/melee/campaign/gate-prologue.js';
import { gateEcho, readEgoGate, rememberEgoGate } from '../../src/melee/campaign/ego-gate.js';
import { playGateFight } from './gate-fight.js';
import { gatePassage } from '../../src/melee/campaign/gate-passage.js';

const shots = vi.hoisted(() => []);
vi.mock('../../src/melee/stage/prologue/gate-stage.js', () => ({ GateStage: class {
  async init() {} async direct(shot) { shots.push(shot); return true; }
  enterBattle() {} destroy() {} skipStory() {}
} }));
vi.mock('../../src/melee/art/fighters.js', () => ({ FIGHTER_ART: { hero: {}, liv: {} } }));
vi.mock('../../src/melee/audio.js', () => ({ createSound: () => ({ unlock() {}, setMuted() {}, close() {} }) }));
// The real two-turn combat, changed orders and the refusal are covered by battle-desk.
vi.mock('../../src/melee/ui/App.jsx', () => ({ default: ({ allowEgo, practice, orderLesson, trust, fighter }) => {
  const { start } = orderLesson;
  if (!allowEgo || practice || !orderLesson.stage || !orderLesson.sound || trust !== start.trust) throw Error('Wrong lesson or stage');
  const { state, rounds, carry } = playGateFight(fighter, start);
  return <button onClick={() => orderLesson.onContinue({ hp: state.player.hp, enemyHp: state.enemy.hp, trust: carry.trust, order: carry.order, rounds })}>두 합 끝 {start.index}</button>;
} }));

afterEach(() => { cleanup(); localStorage.clear(); shots.length = 0; });

async function next(scene, index = 0) {
  const world = document.querySelector(`[data-gate-scene="${scene}"]`);
  await waitFor(() => expect(world.querySelector('.gate-world-actions button')?.disabled).toBe(false));
  for (let i = 0; i < 5 && world.querySelector('.gate-next-line'); i++) {
    fireEvent.click(world.querySelector('.gate-next-line'));
  }
  expect(world.querySelector('.gate-next-line')).toBeNull();
  const button = await waitFor(() => {
    const b = document.querySelectorAll(`[data-gate-scene="${scene}"] .gate-world-actions button`)[index];
    expect(b?.disabled).toBe(false);
    return b;
  });
  fireEvent.click(button);
}

it.each(['hero','liv'].flatMap(fighter => ['knock','water'].map(answer => [fighter, answer])))(
  'threads %s / %s through a single postern, first order and the first expedition', async (fighter, answer) => {
    const onMap = vi.fn();
    render(<GateTutorial fighter={fighter} ego onMap={onMap} />);
    await next('wake');
    expect(screen.getByText(/손을 움직여 보려/)).toBeTruthy();
    await next('weapon');
    await next('courtyard');
    await next('door', answer === 'water' ? 1 : 0);
    await next('answer');
    await next('warning');
    await next('orders-face');
    fireEvent.click(screen.getByText('두 합 끝 0'));
    expect(await screen.findByText(fighter === 'hero' ? /복부에 한 발 맞았군/ : /따끔하네/)).toBeTruthy();
    await next('orders-wound');
    fireEvent.click(screen.getByText('두 합 끝 1'));
    await next('orders-gap');
    fireEvent.click(screen.getByText('두 합 끝 2'));
    await next('orders-ankle');
    fireEvent.click(screen.getByText('두 합 끝 3'));
    await next('orders-secured');
    await next('orders-reunion');
    expect(readEgoGate(fighter)).toBeNull();
    await next('orders-map');
    expect(onMap).toHaveBeenCalledWith('completed');
    expect(shots).toEqual(['wake','rise','courtyard','door',answer,'warning','face','signal-' + answer,'signal-' + answer,'ankle','secured','reunion-' + answer,'map']);
    expect(readGatePrologue(undefined, fighter)).toBeNull();
    const memory = readEgoGate(fighter);
    expect(memory.response).toBe(answer);
    const beats = gatePassage({ fighter, ego: true, ...memory });
    expect(beats[0].sound).toBe(answer === 'knock' ? 'doorKnock' : 'glass');
    expect(beats[2].lines[0][1]).toContain(fighter === 'hero' ? '고집' : '멈췄을 때');
    expect(readEgoGate(fighter === 'hero' ? 'liv' : 'hero')).toBeNull();
  });

it('keeps manual and ego first choices separate even after a second completion', () => {
  saveGatePrologue('completed', undefined, 'liv', 'water');
  rememberEgoGate('liv', 'knock', 'held');
  rememberEgoGate('liv', 'water', 'refused');
  expect(gateResponse('liv')).toBe('water');
  expect(readEgoGate('liv')).toEqual({ response: 'knock', echo: 'held' });
});

it('leaving the door early records neither the manual prologue nor an order', async () => {
  const onMap = vi.fn();
  render(<GateTutorial fighter="liv" ego onMap={onMap} exitLabel="건너뛰고 원정" />);
  await next('wake');
  fireEvent.click(screen.getByText('건너뛰고 원정'));
  expect(onMap).toHaveBeenCalledWith('skipped');
  expect(readEgoGate('liv')).toBeNull();
  expect(readGatePrologue(undefined, 'liv')).toBeNull();
});

it('keeps wounds from either exchange and distinguishes a changed instruction', () => {
  const refused = { order: 'hold', taken: 0, decision: { refused: { reason: 'scorn' }, held: [] } };
  const free = { order: 'free', taken: 0, decision: { held: [] } };
  expect(gateEcho([refused, free])).toBe('trusted');
  expect(gateEcho([free, refused])).toBe('refused');
  expect(gateEcho([{ ...refused, taken: 2 }, free])).toBe('hurt');
  expect(gateEcho([free, { ...free, order: 'hold' }])).toBe('held');
});

it('separates the player’s thought from spoken lines and pages the voices without firing a scene action', async () => {
  render(<GateTutorial fighter="hero" ego onMap={vi.fn()} />);
  const spoken = () => document.querySelector('.gate-voice');
  await screen.findByText(/아직 숨이 붙어/);
  expect(spoken().textContent).not.toContain('빗소리');
  expect(document.querySelector('.gate-thought').textContent).toContain('빗소리');
  expect(screen.getByRole('heading', { name: '숨이 돌아왔다.' })).toBeTruthy();
  await next('wake');
  await screen.findByText(/손은 검을 기억해/);
  expect(spoken().className).toContain('fighter');
  expect(document.querySelector('.gate-object-action')).toBeNull();
  fireEvent.click(screen.getByText('다음'));
  expect(spoken().className).toContain('voice');
  expect(spoken().textContent).toContain('고개 숙여');
  expect(document.querySelector('.gate-object-action')).toBeTruthy();
  fireEvent.click(screen.getByText('이전'));
  expect(spoken().className).toContain('fighter');
  expect(shots).toEqual(['wake', 'rise']);
  expect(readEgoGate('hero')).toBeNull();
});
