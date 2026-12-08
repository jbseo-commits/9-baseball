// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Title } from '../../src/melee/ui/Premiere.jsx';
import TitleOpening from '../../src/melee/ui/TitleOpening.jsx';
import TitlePlayback from '../../src/melee/ui/TitlePlayback.jsx';

const { loadEncounter, createStage } = vi.hoisted(() => ({ loadEncounter: vi.fn(), createStage: vi.fn() }));
vi.mock('../../src/melee/art/encounter-assets.js', () => ({ loadEncounter }));
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: createStage }));

beforeEach(() => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  loadEncounter.mockReset();
  createStage.mockReset();
});

it('starts the game immediately and mounts the optional combat preview only while the dialog is open', async () => {
  const start = vi.fn();
  render(<Title onStart={start}><p>시연 테스트 화면</p></Title>);
  const trigger = screen.getByRole('button', { name: '전투 시연' });
  expect(screen.queryByText('시연 테스트 화면')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '게임 시작' }));
  expect(start).toHaveBeenCalledTimes(1);

  fireEvent.click(trigger);
  const preview = within(screen.getByRole('dialog', { name: '전투 시연' }));
  expect(preview.getByText('시연 테스트 화면')).toBeTruthy();
  fireEvent.click(preview.getByRole('button', { name: '닫기' }));
  await waitFor(() => expect(screen.queryByText('시연 테스트 화면')).toBeNull());
  expect(document.activeElement).toBe(trigger);
  expect(start).toHaveBeenCalledTimes(1);
});

it('shows a still combat composition in reduced motion without loading encounter assets', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
  render(<TitlePlayback />);
  expect(screen.getByText(/전투 장면을 정지 화면으로/)).toBeTruthy();
  expect(loadEncounter).not.toHaveBeenCalled();
});

it('reports an encounter load failure and can return to the title', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false });
  loadEncounter.mockRejectedValueOnce(new Error('fixture unavailable'));
  render(<Title onStart={vi.fn()}><TitlePlayback /></Title>);
  fireEvent.click(screen.getByRole('button', { name: '전투 시연' }));
  expect(await screen.findByText('전투 시연을 불러오지 못했습니다.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('button', { name: '게임 시작' })).toBeTruthy();
});

it('does not create a stage when a closed preview finishes loading', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false });
  let resolveEncounter;
  loadEncounter.mockReturnValueOnce(new Promise((resolve) => { resolveEncounter = resolve; }));
  render(<Title onStart={vi.fn()}><TitlePlayback /></Title>);
  fireEvent.click(screen.getByRole('button', { name: '전투 시연' }));
  await waitFor(() => expect(loadEncounter).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  await waitFor(() => expect(screen.queryByText('전투 시연을 불러오는 중…')).toBeNull());
  await act(async () => { resolveEncounter({}); });
  expect(createStage).not.toHaveBeenCalled();
});

it('supplies a separate portrait composition and starts the entrance cue once the art loads', () => {
  const { container } = render(<TitleOpening />);
  const picture = container.querySelector('picture');
  const source = picture.querySelector('source');
  const image = screen.getByRole('img');
  expect(source.getAttribute('media')).toBe('(orientation: portrait)');
  expect(source.getAttribute('srcset')).toMatch(/bell-gate-tall\.webp$/);
  expect(image.getAttribute('src')).toMatch(/bell-gate-wide\.webp$/);
  expect(picture.dataset.ready).toBe('false');
  fireEvent.load(image);
  expect(picture.dataset.ready).toBe('true');
});

it('uses the gate backdrop and keeps Start available when the title artwork fails', () => {
  const start = vi.fn();
  const { container } = render(<Title onStart={start} />);
  const image = screen.getByRole('img');
  fireEvent.error(image);
  expect(container.querySelector('picture source')).toBeNull();
  expect(image.getAttribute('src')).toMatch(/bg-gate\.webp$/);
  expect(image.getAttribute('alt')).toBe('잿빛 국경의 폐허 관문');
  fireEvent.click(screen.getByRole('button', { name: '게임 시작' }));
  expect(start).toHaveBeenCalledTimes(1);
});

it('continues to the next scene after an old stage releases its graphics context', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false });
  const timeout = window.setTimeout.bind(window);
  vi.spyOn(window, 'setTimeout').mockImplementation((run, ms) => timeout(run, ms === 900 || ms === 850 ? 0 : ms));
  loadEncounter.mockResolvedValueOnce({}).mockReturnValueOnce(new Promise(() => {}));
  const destroy = vi.fn();
  createStage.mockImplementation(function Stage(_host, { onCue }) {
    return {
      init: async () => {}, showState: () => {}, play: async () => {},
      destroy: () => { destroy(); onCue({ type: 'contextLost' }); },
    };
  });
  render(<TitlePlayback />);

  await waitFor(() => expect(loadEncounter).toHaveBeenNthCalledWith(2, 'KILN-E02', 'kiln'));
  expect(destroy).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('전투 시연을 불러오지 못했습니다.')).toBeNull();
});
