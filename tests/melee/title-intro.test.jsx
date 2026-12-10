// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Title } from '../../src/melee/ui/Premiere.jsx';
import TitleOpening, { bellPoint } from '../../src/melee/ui/TitleOpening.jsx';
import TitlePlayback from '../../src/melee/ui/TitlePlayback.jsx';

const { loadEncounter, createStage } = vi.hoisted(() => ({ loadEncounter: vi.fn(), createStage: vi.fn() }));
vi.mock('../../src/melee/art/encounter-assets.js', () => ({ loadEncounter }));
vi.mock('../../src/melee/stage/stage.js', () => ({ MeleeStage: createStage }));

const mediaQuery = (matches) => Object.assign(new EventTarget(), { matches });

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

describe('title intro', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery(false));
  });

  async function reveal(container) {
    fireEvent.load(container.querySelector('.premiere-cover'));
    await act(async () => { vi.advanceTimersByTime(1200); });
  }

  it('opens dark with the first line and holds the camera until the cold open ends', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      const main = container.querySelector('.premiere-title');
      const picture = container.querySelector('picture');
      expect(main.dataset.phase).toBe('cold');
      expect(screen.getByRole('button', { name: '게임 시작' })).toBeTruthy();
      fireEvent.load(container.querySelector('.premiere-cover'));
      expect(picture.dataset.ready).toBe('false');
      await act(async () => { vi.advanceTimersByTime(1200); });
      expect(main.dataset.phase).toBe('reveal');
      expect(picture.dataset.ready).toBe('true');
    } finally { vi.useRealTimers(); }
  });

  it('strikes the bell a second into the reveal: shake, light at the bell and the title lands', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      await reveal(container);
      const main = container.querySelector('.premiere-title');
      expect(main.dataset.struck).toBe('false');
      await act(async () => { vi.advanceTimersByTime(1000); });
      expect(main.dataset.struck).toBe('true');
      expect(main.dataset.phase).toBe('rest');
      expect(container.querySelector('.premiere-impact')).toBeTruthy();
      expect(container.querySelector('picture').dataset.shaking).toBe('true');
      expect(sessionStorage.getItem('melee-title-intro-seen')).toBe('1');
      await act(async () => { vi.advanceTimersByTime(400); });
      expect(container.querySelector('picture').dataset.shaking).toBe('false');
    } finally { vi.useRealTimers(); }
  });

  it('skips to the settled title on a tap outside the buttons and never strikes', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      const main = container.querySelector('.premiere-title');
      fireEvent.pointerDown(screen.getByRole('button', { name: '게임 시작' }));
      expect(main.dataset.phase).toBe('cold');
      fireEvent.pointerDown(main);
      expect(main.dataset.phase).toBe('rest');
      await reveal(container);
      await act(async () => { vi.advanceTimersByTime(2000); });
      expect(main.dataset.struck).toBe('false');
      expect(container.querySelector('.premiere-impact')).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it('starts settled on a repeat visit in the same session', () => {
    sessionStorage.setItem('melee-title-intro-seen', '1');
    const { container } = render(<Title onStart={vi.fn()} />);
    expect(container.querySelector('.premiere-title').dataset.phase).toBe('rest');
  });

  it('settles if the artwork never loads, and settles at once when it fails', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Title onStart={vi.fn()} />);
      const main = container.querySelector('.premiere-title');
      await act(async () => { vi.advanceTimersByTime(1200); });
      await act(async () => { vi.advanceTimersByTime(5000); });
      expect(main.dataset.phase).toBe('reveal');
      await act(async () => { vi.advanceTimersByTime(600); });
      expect(main.dataset.phase).toBe('rest');
    } finally { vi.useRealTimers(); }
    cleanup();
    sessionStorage.clear();
    const failed = render(<Title onStart={vi.fn()} />).container;
    fireEvent.error(failed.querySelector('.premiere-cover'));
    expect(failed.querySelector('.premiere-title').dataset.phase).toBe('rest');
  });

  it('settles the title when the combat preview opens mid-intro', () => {
    HTMLDialogElement.prototype.showModal ??= function showModal() { this.open = true; };
    const { container } = render(<Title onStart={vi.fn()}><p>시연</p></Title>);
    fireEvent.click(screen.getByRole('button', { name: '전투 시연' }));
    expect(container.querySelector('.premiere-title').dataset.phase).toBe('rest');
  });

  it('lets a key press skip the intro', () => {
    const { container } = render(<Title onStart={vi.fn()} />);
    const main = container.querySelector('.premiere-title');
    fireEvent.keyDown(main.querySelector('h1'), { key: 'Tab' });
    expect(main.dataset.phase).toBe('cold');
    fireEvent.keyDown(main.querySelector('h1'), { key: 'Escape' });
    expect(main.dataset.phase).toBe('rest');
  });
});

it('places the strike on the bell of a cover-fitted image', () => {
  const image = { naturalWidth: 1359, naturalHeight: 765, clientWidth: 667, clientHeight: 375 };
  const point = bellPoint(image, false);
  // cover scale = max(667/1359, 375/765) ≈ 0.4908 (width-bound), so the bell sits at about 81.7% / 19.6%
  expect(point.x).toBeGreaterThan(540);
  expect(point.x).toBeLessThan(550);
  expect(point.y).toBeGreaterThan(70);
  expect(point.y).toBeLessThan(76);
  expect(bellPoint({ naturalWidth: 0, naturalHeight: 0, clientWidth: 1, clientHeight: 1 }, true)).toBeNull();
});

it('opens save instructions and the source documents from the title without starting a run', () => {
  const start = vi.fn();
  render(<Title onStart={start} />);
  fireEvent.click(screen.getByRole('button', { name: '저장·출처 안내' }));
  const notices = within(screen.getByRole('dialog', { name: '저장·출처 안내' }));
  expect(notices.getByText(/사이트 데이터를 지우면/)).toBeTruthy();
  for (const name of ['전투 음악 출처', '전투 효과음 출처', 'CC0 1.0 전문', '본문·화면 서체 4종', '제목 서체 Song Myung']) {
    const link = notices.getByRole('link', { name });
    expect(link.getAttribute('href')).toMatch(/\.txt/);
  }
  fireEvent.click(notices.getByRole('button', { name: '닫기' }));
  expect(screen.queryByRole('dialog', { name: '저장·출처 안내' })).toBeNull();
  expect(start).not.toHaveBeenCalled();
});
