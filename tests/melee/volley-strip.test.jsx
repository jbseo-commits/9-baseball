// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { DamageTotal, VolleyStrip, volleySlots } from '../../src/melee/ui/VolleyStrip.jsx';
import { planVerdict } from '../../src/melee/ui/zone-forecast.js';

afterEach(cleanup);

function closeBattle() {
  let battle = createBattle(1);
  for (let i = 0; i < 2; i++) battle = commitTurn(battle, STRATEGIES.greedy(battle)).state;
  return battle;
}

const slotsFor = (battle, analysis) => {
  const cells = volleySlots(battle, analysis);
  expect(cells.reduce((sum, c) => sum + c.damage, 0)).toBe(planVerdict(battle, analysis).hurt);
  return cells;
};

it('keeps forecast totals exact when one ward absorbs only the first hit, including partial odds', () => {
  const b = closeBattle();
  const a = analysePlan(b, emptyPlan());
  b.pilot = { techWard: 100, relics: [] };
  const cells = slotsFor(b, a);
  expect(cells[0]).toMatchObject({ damage: 0, risk: true, mark: '무방비' });
  expect(cells[1].damage).toBeGreaterThan(0);
  a.shots[0] = { ...a.shots[0], guard: .655 };
  expect(slotsFor(b, a)[0].mark).toBe('일부');
});

it('announces a piercing intent only once and keeps it while awaiting contact', () => {
  const battle = closeBattle();
  battle.intent.shots[1].red = 2;
  const props = { battle, analysis: analysePlan(battle, emptyPlan()), hp: { player: 100, enemy: 100 }, received: [] };
  const { container, rerender } = render(<VolleyStrip {...props} />);
  const description = () => container.querySelector('.volley-strip').getAttribute('aria-label');
  expect(description()).toContain('관통');
  expect(description()).not.toContain('관통 관통');
  rerender(<VolleyStrip {...props} playing />);
  expect(description()).toContain('관통 대기');
});

it('marks evasion and mitigation separately and never pretends a partial guard cancels a shot', () => {
  const b = closeBattle();
  b.intent.shots[0] = { ground: true, zone: 7, weights: { 7: 1 } };
  b.intent.shots[1].red = 2;
  const a = analysePlan(b, { ...emptyPlan(), evade: true });
  a.shots[1].mitigated = true;
  const cells = slotsFor(b, a);
  expect(cells[0].mark).toBe('회피');
  expect(cells[1]).toMatchObject({ mark: '완화', risk: true, cut: false });
  expect(cells[1].damage).toBeGreaterThan(0);
});

it('only hides cancelled shots after an uncertain finisher really succeeds', () => {
  const b = closeBattle();
  const a = analysePlan(b, { ...emptyPlan(), covers: [{ source: 'c5', zone: 0 }], finisher: true });
  const cells = slotsFor(b, a);
  expect(cells[0].mark).toBe('막음');
  expect(cells.some(c => c.cut)).toBe(false);
  const precise = analysePlan(b, { ...emptyPlan(), covers: [{ source: 'c10', zone: 0 }], finisher: true });
  expect(slotsFor(b, precise).map(c => c.mark)).toEqual(['정밀', '차단', '차단']);
  const props = { battle: b, analysis: a, hp: { player: 100, enemy: 100 }, playing: true };
  const { container, rerender } = render(<VolleyStrip {...props} received={[]} />);
  const active = () => container.querySelector('[aria-current]')?.dataset.order;
  expect(active()).toBe('1');
  expect(container.textContent).not.toContain('일섬');
  const received = [{ kind: 'parry', finisher: true, zone: 0 }];
  rerender(<VolleyStrip {...props} received={received} />);
  expect(active()).toBeUndefined();
  expect(container.querySelectorAll('.is-cut')).toHaveLength(2);
  expect(container.textContent).toContain('일섬');
});

it('stamps actual results on their own contacts and moves through a volley without starting a timer', () => {
  const battle = closeBattle();
  const a = analysePlan(battle, emptyPlan());
  const props = { battle, analysis: a, hp: { player: 83, enemy: 56 }, playing: true };
  const { container, rerender } = render(<VolleyStrip {...props} received={[]} />);
  const received = [{ kind: 'hit', zone: 0, playerDamage: 0 }, { kind: 'hit', zone: 1, playerDamage: 8, pierceGuard: true }];
  rerender(<VolleyStrip {...props} received={received} />);
  expect(container.querySelector('[aria-current]').dataset.order).toBe('3');
  expect(container.querySelectorAll('.is-done')).toHaveLength(2);
  expect(container.textContent).toContain('피격');
  expect(container.textContent).toContain('완화 8');
  rerender(<VolleyStrip {...props} hp={{ player: 0, enemy: 56 }} received={received} />);
  expect(container.querySelector('[aria-current]')).toBeNull();
  expect(container.querySelectorAll('.is-cut')).toHaveLength(1);
});

it('links the same 9-zone index both ways and clears the aim on mouse exit', () => {
  const battle = closeBattle();
  const analysis = analysePlan(battle, emptyPlan());
  const seen = [];
  const view = aim => <VolleyStrip battle={battle} analysis={analysis} aim={aim} onAim={z => seen.push(z)} />;
  const { container, rerender } = render(view(null));
  const chip = container.querySelector('.volley-cell');
  const zone = Number(chip.dataset.zone);
  fireEvent.pointerOver(chip, { pointerType: 'mouse' });
  expect(seen).toEqual([zone]);
  rerender(view(zone));
  expect(chip.dataset.linked).toBe('true');
  fireEvent.pointerOut(chip, { pointerType: 'mouse' });
  expect(seen).toEqual([zone, null]);
  rerender(view(null));
  expect(container.querySelector('[data-linked]')).toBeNull();
});

it('targets a single repeated order with a held card and never relocates to a ground or cancelled shot', () => {
  const battle = closeBattle();
  const first = { ...battle.intent.shots[0], red: 0 };
  battle.intent.shots = [first, first, { ground: true, zone: 7 }, first];
  const analysis = { ...analysePlan(battle, emptyPlan()), liveCount: 3 };
  const placed = [];
  const { container } = render(<VolleyStrip battle={battle} analysis={analysis} aim={0} aimOrder={1}
    onPlace={zone => placed.push(zone)} />);
  expect(container.querySelectorAll('.volley-cell[data-linked]')).toHaveLength(1);
  const targets = container.querySelectorAll('button.volley-cell');
  expect(targets).toHaveLength(2);
  expect(targets[1].dataset.linked).toBe('true');
  fireEvent.click(targets[1]);
  expect(placed).toEqual([0]);
});

it('updates the receipt, damage delta, and forecast number immediately on placement', () => {
  const battle = closeBattle();
  const view = analysis => <>
    <VolleyStrip battle={battle} analysis={analysis} hp={{ player: 100, enemy: 70 }} />
    <button><DamageTotal verdict={planVerdict(battle, analysis)} />결정</button>
  </>;
  const { container, rerender } = render(view(analysePlan(battle, emptyPlan())));
  const prev = container.querySelector('.volley-total i').dataset.new;
  const guarded = analysePlan(battle, { ...emptyPlan(), covers: [{ source: 'c10', zone: 0 }], finisher: true });
  rerender(view(guarded));
  expect(screen.getByRole('button', { name: /전투 정보/ }).textContent).toContain('정밀');
  expect(container.querySelector('.volley-cell i').textContent).toContain('−');
  expect(container.querySelector('.volley-total i').dataset.old).toBe(prev);
  expect(container.querySelector('.volley-total i').dataset.new).toBe('0');
  expect(screen.getByRole('button', { name: '결정' }).textContent).toBe('결정');
});

it.each([
  ['hero', 'wide', '넓은 가드', 'row'],
  ['liv', 'shaftGuard', '자루 가로막기', 'cross'],
])('matches %s’s placed card to each public shot, then replaces only the contacted reply', (fighter, kind, label, shape) => {
  const battle = createBattle(19, { fighter, expeditionDeck: Array(9).fill(kind) });
  battle.intent.shots = [{ weights: { 0: 1 } }, { weights: { 2: 1 } }, { weights: { 8: 1 } }];
  const analysis = analysePlan(battle, { ...emptyPlan(), covers: [{ source: battle.hand[0], zone: 1 }] });
  expect(analysis.valid).toBe(true);
  const props = { battle, analysis, hp: { player: 100, enemy: 60 } };
  const { container, rerender } = render(<VolleyStrip {...props} onPlace={() => {}} />);
  const cells = () => [...container.querySelectorAll('.volley-cell')];
  const replies = () => cells().map(cell => cell.querySelector('.volley-reply')?.dataset.shape);
  expect(replies()).toEqual([shape, shape, undefined]);
  expect(cells()[0].getAttribute('aria-label')).toContain(label + ' · 막음 · 패링 ');
  expect(cells()[2].title).not.toContain(label);
  rerender(<VolleyStrip {...props} playing received={[]} />);
  expect(replies()).toEqual([shape, shape, undefined]);
  expect(container.textContent).not.toMatch(/패링|가드/);
  rerender(<VolleyStrip {...props} playing received={[{ zone: 0, kind: 'guard' }]} />);
  expect(replies()).toEqual([undefined, shape, undefined]);
  expect(cells()[0].textContent).toContain('가드');
  expect(cells()[1].getAttribute('aria-current')).toBe('step');
});

it('never marks a partial or mitigated answer as a secure guard', () => {
  const battle = closeBattle();
  battle.intent.shots = [{ weights: { 0: .6, 8: .4 } }, { red: 0 }, { ground: true, zone: 7 }];
  const analysis = analysePlan(battle, { ...emptyPlan(), covers: [{ source: 'c5', zone: 0 }], evade: true });
  const cells = volleySlots(battle, analysis);
  expect(cells[0]).toMatchObject({ mark: '일부', risk: true, reply: null });
  expect(cells[1]).toMatchObject({ mark: '완화', risk: true, reply: { shape: 'split' } });
  expect(cells[2]).toMatchObject({ mark: '회피', reply: { shape: 'evade' } });
});

it('shows joint coverage and updated CONNECT odds without implying a single card caught a spread', () => {
  const battle = createBattle(19, { fighter: 'hero', expeditionDeck: Array(9).fill('assist') });
  battle.intent.shots = [{ weights: { 1: 1 } }, { weights: { 0: .4, 1: .6 } }];
  const covers = [{ source: battle.hand[0], zone: 1 }, { source: battle.hand[1], zone: 0 }];
  const first = volleySlots(battle, analysePlan(battle, { ...emptyPlan(), covers: covers.slice(0, 1) }));
  const linked = volleySlots(battle, analysePlan(battle, { ...emptyPlan(), covers }));
  expect(first[1].reply).toBeNull();
  expect(linked[1].reply.shape).toBe('combined');
  expect(linked[0].chance).toBeGreaterThan(first[0].chance);
});
