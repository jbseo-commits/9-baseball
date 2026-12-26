// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRun, routeOptions } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { fieldBriefing } from '../../src/melee/campaign/field-preparation.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { runTreeOffers, techTreeFor } from '../../src/melee/campaign/tech-trees.js';
import { RouteMap } from '../../src/melee/ui/RouteMap.jsx';
import { TechProgress } from '../../src/melee/ui/TechTree.jsx';

afterEach(cleanup);

it.each([
  ['hero', 'red-oath', [], 0],
  ['liv', 'hinge-hook', ['left-fork', 'left-form'], 3],
])('compares %s growth rules without changing the selected path or spending the choice', (fighter, doctrine, tree, index) => {
  const run = { ...createRun(fighter, 9, null, doctrine), index, pending: true, tree };
  const offers = runTreeOffers(run);
  const onChoose = vi.fn();
  render(<TechProgress run={run} tree={techTreeFor(fighter, doctrine)} offers={offers} onChoose={onChoose} />);
  const group = screen.getByRole('group', { name: '성장 선택지' });
  const buttons = within(group).getAllByRole('button');
  const compare = screen.getByRole('button', { name: '효과 비교' });
  expect(compare.getAttribute('aria-controls')).toBe(group.id);
  expect(compare.getAttribute('aria-expanded')).toBe('false');
  expect(group.querySelectorAll('.growth-cue')).toHaveLength(2);
  fireEvent.click(buttons[1]);
  const decision = screen.getByRole('region', { name: offers[1].title + ' 상세' });
  expect(decision.textContent).toContain(offers[1].detail);
  if (index === 0) expect(decision.textContent).toContain('다른 계열 잠김');
  fireEvent.click(compare);
  expect(compare.getAttribute('aria-expanded')).toBe('true');
  expect(group.querySelectorAll('.growth-cue')).toHaveLength(0);
  offers.forEach((offer, i) => expect(buttons[i].textContent).toContain(offer.detail));
  fireEvent.click(compare);
  expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
  expect(onChoose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '성장 확정' }));
  expect(onChoose).toHaveBeenCalledWith(offers[1].id);
});

it('names the rule on each road and explains it with every attack in the chosen enemy preview', () => {
  const run = { ...createRun('hero', 53, null, 'red-oath'), index: 1, pending: true };
  const schedule = expeditionBattles(run.seed, run);
  const options = routeOptions(run);
  const onChoose = vi.fn();
  const { container } = render(<RouteMap run={run} schedule={schedule} options={options} onChoose={onChoose} />);
  const roads = within(screen.getByRole('group', { name: '위험과 보상 비교' })).getAllByRole('button');
  for (const [i, enemy] of options.entries()) {
    fireEvent.click(roads[i]);
    const brief = fieldBriefing({ ...schedule[run.index + 1], enemy });
    const preview = container.querySelector('.route-map-pick').textContent;
    expect(roads[i].textContent).toContain(brief.rule.name);
    expect(preview).toContain(ENEMIES[enemy].name);
    expect(preview).toContain(brief.rule.text);
    for (const mark of brief.marks) expect(preview).toContain(mark);
  }
  expect(new Set(options.map(enemy => fieldBriefing({ ...schedule[run.index + 1], enemy }).rule.name)).size).toBe(options.length); // 길마다 고를 까닭이 다르다
  expect(onChoose).not.toHaveBeenCalled();
});
