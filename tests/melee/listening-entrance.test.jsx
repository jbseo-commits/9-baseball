// @vitest-environment happy-dom
import React from 'react';
import { afterEach, it, vi, expect } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { ListeningPlace } from '../../src/melee/ui/ListeningPlace.jsx';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it.each([false, true])('starts the sound with the picture, once per visit (Liv %s)', liv => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(658);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(164);
  const cue = vi.fn();
  const mount = () => <ListeningPlace liv={liv} fallback={<span data-small />} onSound={sound => cue(sound)} />;
  const { container, rerender } = render(mount());
  const picture = container.querySelector('img');
  expect(container.querySelector('[data-small]')).toBeTruthy();
  expect(cue).not.toHaveBeenCalled();
  fireEvent.load(picture);
  expect(container.querySelector('.recall-stage')).toBeTruthy();
  expect(container.querySelector('[data-small]')).toBeNull();
  expect(cue).toHaveBeenCalledWith(liv ? 'water' : 'doorKnock');
  rerender(mount());
  window.dispatchEvent(new Event('resize'));
  expect(cue).toHaveBeenCalledOnce();
});

it('a late picture cannot sound after the conversation has moved on', () => {
  const cue = vi.fn();
  const { container, unmount } = render(<ListeningPlace onSound={cue} />);
  const picture = container.querySelector('img');
  unmount();
  fireEvent.load(picture);
  expect(cue).not.toHaveBeenCalled();
});
