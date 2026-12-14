// @vitest-environment happy-dom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ACT_GOALS, JOURNEY, JOURNEY_END, MAP_POINTS, mapPoint } from '../../src/melee/campaign/journey.js';
import { expeditionBattles, routeLayer } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createRun } from '../../src/melee/campaign/deck-run.js';
import { stopCut } from '../../src/melee/campaign/world-lore.js';
import { RouteMap } from '../../src/melee/ui/RouteMap.jsx';

// 원정의 서사 (가안 2026-12-14): 첫 종까지 — 관문을 열고, 마지막 불씨를 얻고, 행렬을 지나 다리에 닿는다.

describe('why the expedition crosses three acts', () => {
  afterEach(() => cleanup());

  it('gives each act a goal that the next act needs: the gate, the ember, the bridge', () => {
    const stops = expeditionBattles(7);
    expect(ACT_GOALS.map((g) => g.region)).toEqual([0, 1, 2].map((act) => stops.find((s) => s.act === act).region.id));
    expect(ACT_GOALS[1].why).toContain('행렬');
    expect(ACT_GOALS[2].why).toContain('첫 종');
    expect(JOURNEY.text).toContain('스무 걸음의 법');
    for (const goal of ACT_GOALS) expect(goal.prize && goal.won && goal.voice?.[1]).toBeTruthy();
  });

  it('opens each act with its goal and names what its boss keeps', () => {
    const stops = expeditionBattles(7);
    for (const act of [0, 1, 2]) {
      const first = stops.findIndex((s) => s.act === act);
      const last = stops.findLastIndex((s) => s.act === act);
      expect(stopCut(stops[first], ENEMIES[stops[first].enemy]).goal).toBe(ACT_GOALS[act]);
      expect(stopCut(stops[last], ENEMIES[stops[last].enemy]).stake).toBe(ACT_GOALS[act].prize);
    }
  });

  it('places every road, boss and the first bell on the island painting', () => {
    const stops = expeditionBattles(7);
    stops.forEach((stop, i) => routeLayer(stops, i).forEach((id) => {
      if (id) expect(MAP_POINTS[id], id).toBeTruthy();
      const [x, y] = mapPoint(id, stop.act);
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(100); expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(100);
    }));
    expect(MAP_POINTS.goal).toBeTruthy();
  });

  it('shows the goals on the map and ends the journey at the bridge', () => {
    const run = { ...createRun('sera', 7), index: 9, finished: true };
    render(<RouteMap mode="end" run={run} schedule={expeditionBattles(run.seed)} />);
    const quest = screen.getByRole('list', { name: `원정 목표 · ${JOURNEY.title}` });
    for (const goal of ACT_GOALS) expect(quest.textContent).toContain(goal.prize);
    for (const line of JOURNEY_END) expect(screen.getByText(line)).toBeTruthy();
  });
});
