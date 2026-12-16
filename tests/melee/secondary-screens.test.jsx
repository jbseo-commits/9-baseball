// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRun, routeOptions, stopSpoils } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { RouteMap } from '../../src/melee/ui/RouteMap.jsx';
import FinalDeck from '../../src/melee/ui/FinalDeck.jsx';
import TechniqueDrill from '../../src/melee/ui/TechniqueDrill.jsx';
import ExchangeReview from '../../src/melee/ui/ExchangeReview.jsx';

vi.mock('../../src/melee/art/encounter-assets.js', async importOriginal => {
  const actual = await importOriginal();
  return { ...actual, loadEncounter: vi.fn(actual.loadEncounter) };
});
afterEach(cleanup);

it('shows common spoils once and synchronizes the road selector with the map pin', () => {
  const run = { ...createRun('hero', 53, null, 'red-oath'), index: 1, pending: true };
  const schedule = expeditionBattles(run.seed, run);
  const options = routeOptions(run);
  const onChoose = vi.fn();
  const { container } = render(<RouteMap run={run} schedule={schedule} options={options} onChoose={onChoose} />);
  const roads = within(screen.getByRole('group', { name: '위험과 보상 비교' })).getAllByRole('button');
  const reward = stopSpoils(schedule, 2, options[0], { compact: true });
  expect(screen.getByText('승리 시 ' + reward)).toBeTruthy();
  expect(roads.every(button => !button.textContent.includes(reward))).toBe(true);
  fireEvent.click(roads[1]);
  const pin = container.querySelector('.route-node.is-picked');
  expect(pin.getAttribute('aria-pressed')).toBe('true');
  expect(pin.querySelector('.route-node-label').textContent).toBe(container.querySelector('.route-map-path').textContent);
  expect(onChoose).not.toHaveBeenCalled();
});

it('makes a missing opening card explicit before allowing a practice battle', async () => {
  const { container } = render(<FinalDeck fighter="hero" />);
  const start = screen.getByRole('button', { name: '9연타 도전' });
  await waitFor(() => expect(start.disabled).toBe(false));
  const cards = container.querySelectorAll('.final-deck-slots button');
  fireEvent.click(cards[0]);
  expect(start.disabled).toBe(true);
  expect(start.textContent).toContain('손패 1장 더 선택');
  fireEvent.click(cards[3]);
  expect(start.disabled).toBe(false);
  expect(start.textContent).toBe('9연타 도전');
});

it.each([['전용기', <TechniqueDrill kind="hookBind" />], ['연사', <ExchangeReview length={9} fighter="hero" />]])(
  '%s practice can recover from a failed arena load without reloading the page', async (_, view) => {
    loadEncounter.mockRejectedValueOnce(new Error('arena offline'));
    render(view);
    fireEvent.click(await screen.findByRole('button', { name: '다시 불러오기' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '싸운다' }).disabled).toBe(false));
    expect(screen.queryByRole('alert')).toBeNull();
  },
);
