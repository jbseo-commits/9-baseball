// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../src/melee/ui/App.jsx';

const play = vi.fn();
vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    heroArt = { cutFighter: 'hero', cutChain: 'hero' };
    async init() {}
    showState() {}
    setPlan() {}
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    play(script) { play(script); return Promise.resolve(); }
    destroy() {}
  },
}));
vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));
afterEach(cleanup);

const badge = card => card.querySelector('.melee-card-on')?.textContent;
// The first battle mounts after the dynamic stage import has resolved.
const decision = () => screen.findByRole('button', { name: '결정' }, { timeout: 3500 });

it('numbers cuts by selection, undo and reselection, in the order actually sent to playback', async () => {
  const { container } = render(<App fighter="hero" seedInput={53} startDistance="mid"
    expeditionDeck={['quickCut+', 'heroLunge', 'woundCut', 'wide']} runMods={{ openingSlots: [0, 1, 2] }} />);
  const go = await decision();
  const cards = [...container.querySelectorAll('.melee-hand .is-strike')];
  const [quick, lunge, wound] = cards;
  fireEvent.click(lunge);
  expect(cards.map(badge)).toEqual([undefined, '✓', undefined]);
  expect(lunge.hasAttribute('aria-description')).toBe(false);
  fireEvent.click(quick);
  fireEvent.click(wound);
  expect(cards.map(badge)).toEqual(['2', '1', '3']);
  fireEvent.click(quick);
  expect(cards.map(badge)).toEqual([undefined, '1', '2']);
  expect(quick.getAttribute('aria-pressed')).toBe('false');
  expect(quick.hasAttribute('aria-description')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
  expect(cards.map(badge)).toEqual(['2', '1', '3']);
  fireEvent.click(quick);
  fireEvent.click(quick);
  expect(cards.map(badge)).toEqual(['3', '1', '2']);
  expect(quick.getAttribute('aria-description')).toBe('베기 순서 3번째');
  expect(quick.getAttribute('aria-pressed')).toBe('true');
  expect(quick.querySelector('strong').textContent).toBe('짧은 베기+');
  fireEvent.click(go);
  // 연속 베기는 타마다 카드 이름을 하나씩 띄운다
  const { cues } = play.mock.lastCall[0];
  const from = cues.find(c => c.type === 'cutPass').t;
  expect(cues.filter(c => c.type === 'label' && c.cut && c.t >= from).map(c => c.text.split(' · ')[0]))
    .toEqual(['파고드는 베기', '상처 베기', '짧은 베기+']);
});

it('tracks duplicate cards independently and keeps checks on a loaned guard and a modifier', async () => {
  const { container } = render(<App fighter="liv" seedInput={53}
    expeditionDeck={['quickCut', 'readyBreath', 'quickCut+', 'wide']}
    runMods={{ openingSlots: [0, 1, 2], loan: 'assist+', relics: ['light-pack'] }} />);
  await decision();
  const cards = [...container.querySelectorAll('.melee-hand [data-source^="c"], .melee-hand [data-source="field-preparation"]')];
  const [guard, plain, breath, trained] = cards;
  [guard, trained, breath, plain].forEach(card => fireEvent.click(card));
  expect(cards.map(badge)).toEqual(['✓', '2', '✓', '1']);
  expect(guard.querySelector('.melee-card-loan').textContent).toBe('대여');
  fireEvent.click(trained);
  expect(cards.map(badge)).toEqual(['✓', '✓', '✓', undefined]);
  expect(plain.hasAttribute('aria-description')).toBe(false);
});
