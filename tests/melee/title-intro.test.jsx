// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Title } from '../../src/melee/ui/Premiere.jsx';
import TitleOpening from '../../src/melee/ui/TitleOpening.jsx';
import TitlePlayback from '../../src/melee/ui/TitlePlayback.jsx';

const { loadEncounter, createStage } = vi.hoisted(() => ({ loadEncounter: vi.fn(), createStage: vi.fn() }));
vi.mock('../../src/melee/art/encounter-assets.js', () => ({ loadEncounter }));
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: createStage }));

const mediaQuery = (matches) => Object.assign(new EventTarget(), { matches });

beforeEach(() => {
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(true));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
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

it('retries a failed combat preview load from the same dialog', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  loadEncounter.mockRejectedValueOnce(new Error('fixture unavailable')).mockReturnValueOnce(new Promise(() => {}));
  render(<TitlePlayback />);
  expect(await screen.findByText('전투 시연을 불러오지 못했습니다.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
  await waitFor(() => expect(loadEncounter).toHaveBeenCalledTimes(2));
  expect(screen.getByText('전투 시연을 불러오는 중…')).toBeTruthy();
});

it('reports an encounter load failure and can return to the title', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  loadEncounter.mockRejectedValueOnce(new Error('fixture unavailable'));
  render(<Title onStart={vi.fn()}><TitlePlayback /></Title>);
  fireEvent.click(screen.getByRole('button', { name: '전투 시연' }));
  expect(await screen.findByText('전투 시연을 불러오지 못했습니다.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('button', { name: '게임 시작' })).toBeTruthy();
});

it('does not create a stage when a closed preview finishes loading', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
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

it('keeps the still image until the film starts and falls back to it after one play', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  const { container } = render(<TitleOpening />);
  const film = container.querySelector('video');
  expect(film.getAttribute('src')).toMatch(/opening-wide\.mp4$/);
  expect(film.dataset.visible).toBe('false');
  expect(film.loop).toBe(false);
  expect(container.querySelector('picture img')).toBeTruthy();
  fireEvent.playing(film);
  expect(film.dataset.visible).toBe('true');
  fireEvent.ended(film);
  expect(container.querySelector('video')).toBeNull();
  expect(container.querySelector('picture img')).toBeTruthy();
});

it('falls back without a replay when the view rotates during the portrait film', () => {
  const portrait = mediaQuery(true);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => query.includes('orientation') ? portrait : mediaQuery(false));
  const { container } = render(<TitleOpening />);
  const film = container.querySelector('video');
  expect(film.getAttribute('src')).toMatch(/opening-tall\.mp4$/);
  fireEvent(portrait, new Event('change'));
  expect(container.querySelector('video')).toBeNull();
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
});

it('does not open a decoder in reduced motion and keeps the poster if autoplay is refused', async () => {
  const { container, unmount } = render(<TitleOpening />);
  expect(container.querySelector('video')).toBeNull();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  unmount();

  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValueOnce(new Error('autoplay refused'));
  const blocked = render(<TitleOpening />).container;
  await waitFor(() => expect(blocked.querySelector('video')).toBeNull());
  expect(blocked.querySelector('picture img')).toBeTruthy();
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

describe('title intro', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  });

  it('opens dark with the first line, then plays the film and settles once it ends', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      const main = container.querySelector('.premiere-title');
      expect(main.dataset.phase).toBe('cold');
      expect(screen.getByRole('button', { name: '게임 시작' })).toBeTruthy();
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
      await act(async () => { vi.advanceTimersByTime(1200); });
      expect(main.dataset.phase).toBe('film');
      expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
      fireEvent.ended(container.querySelector('video'));
      expect(main.dataset.phase).toBe('rest');
      expect(sessionStorage.getItem('melee-title-intro-seen')).toBe('1');
    } finally { vi.useRealTimers(); }
  });

  it('holds the parry frame, flashes and lands the title on contact', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      await act(async () => { vi.advanceTimersByTime(1200); });
      const film = container.querySelector('video');
      Object.defineProperty(film, 'currentTime', { configurable: true, value: 1.6 });
      HTMLMediaElement.prototype.pause.mockClear();
      await act(async () => { film.dispatchEvent(new Event('playing')); vi.advanceTimersByTime(40); });
      const main = container.querySelector('.premiere-title');
      expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
      expect(main.dataset.struck).toBe('true');
      expect(main.dataset.phase).toBe('rest');
      expect(container.querySelector('.premiere-impact')).toBeTruthy();
      expect(container.querySelector('.premiere-opening').dataset.shaking).toBe('true');
    } finally { vi.useRealTimers(); }
  });

  it('skips to the settled title on a tap outside the buttons and stops the film', () => {
    const start = vi.fn();
    const { container } = render(<Title onStart={start} />);
    const main = container.querySelector('.premiere-title');
    fireEvent.pointerDown(screen.getByRole('button', { name: '게임 시작' }));
    expect(main.dataset.phase).toBe('cold');
    fireEvent.pointerDown(main);
    expect(main.dataset.phase).toBe('rest');
    expect(main.dataset.struck).toBe('false');
    expect(container.querySelector('video')).toBeNull();
  });

  it('starts settled on a repeat visit in the same session', () => {
    sessionStorage.setItem('melee-title-intro-seen', '1');
    const { container } = render(<Title onStart={vi.fn()} />);
    expect(container.querySelector('.premiere-title').dataset.phase).toBe('rest');
  });
});

describe('title intro safety', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  });

  it('settles the title when the film stops without any media event', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      await act(async () => { vi.advanceTimersByTime(1200); });
      const main = container.querySelector('.premiere-title');
      container.querySelector('video').dispatchEvent(new Event('playing'));
      await act(async () => { vi.advanceTimersByTime(5000); });
      expect(main.dataset.phase).toBe('film');
      await act(async () => { vi.advanceTimersByTime(600); });
      expect(main.dataset.phase).toBe('rest');
      expect(container.querySelector('video')).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it('settles when the film fails during the cold open and lets a key press skip', () => {
    const { container } = render(<Title onStart={vi.fn()} />);
    const main = container.querySelector('.premiere-title');
    fireEvent.error(container.querySelector('video'));
    expect(main.dataset.phase).toBe('rest');
    cleanup();
    sessionStorage.clear();
    const again = render(<Title onStart={vi.fn()} />).container.querySelector('.premiere-title');
    fireEvent.keyDown(again.querySelector('h1'), { key: 'Escape' });
    expect(again.dataset.phase).toBe('rest');
  });
});
