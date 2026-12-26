// @vitest-environment happy-dom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ACT_GOALS, AFTER_ENDING, ENDINGS, FIGHTER_EPILOGUES, JOURNEY, JOURNEY_END, MAP_POINTS, fallLines, journeyEnding, mapPoint, rewakeLine } from '../../src/melee/campaign/journey.js';
import { FIGHTERS } from '../../src/melee/engine/fighters.js';
import { regionCut } from '../../src/melee/campaign/world-lore.js';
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

  it('each finished expedition shows the next piece, and the third answers the bell for every fighter', () => {
    expect(journeyEnding(1, 'hero').title).toBe(ENDINGS[0].title);
    expect(journeyEnding(2, 'hero').lines.join(' ')).toContain('똑, 똑… 똑');
    for (const f of FIGHTERS) {
      const end = journeyEnding(3, f.id);
      expect(end.final).toBe(true);
      expect(end.lines).toContain(FIGHTER_EPILOGUES[f.id]);
      expect(end.lines.at(f.id === 'liv' ? -3 : -1)).toContain('스무 걸음의 법은 끝났다');
    }
    // 검은 검사는 노을 지는 문 앞에 선 다음 칼을 집어넣는다. 문장은 빠지지 않는다
    const hero = journeyEnding(3, 'hero').lines;
    expect(hero.indexOf('해 질 녘의 관문.')).toBe(hero.indexOf(FIGHTER_EPILOGUES.hero) - 1);
    expect(hero.join(' ')).toContain('문지기가 어머니의 빵을 두 손으로 받는다.');
    expect(FIGHTER_EPILOGUES.liv).not.toMatch(/나룻배|멈춘 배|물길|뱃사공/);
    expect(journeyEnding(1, 'liv').lines.join(' ')).toContain('빈 자리');
    expect(journeyEnding(1, 'liv').lines.join(' ')).not.toContain('네 이름이 있다');
    expect(journeyEnding(2, 'liv').lines.join(' ')).toContain('빈 자리');
    expect(journeyEnding(4, 'hero')).toBe(AFTER_ENDING);
    // riv-scenario RV21-24, chosen by the author: a soul freed, a memory lost, a record that outlives it.
    const last = journeyEnding(3, 'liv');
    expect(last.lines.join(' ')).toMatch(/나루의 영혼이 풀려난다.*리브는 나루를 잊었다/);
    expect(last.voices.landing.map(([, line]) => line)).toEqual(['네가 기억해 주는 동안 나는 여기 있었어. 이제는 쉬고 싶어.', '그럼 내가 너를 잊어도 되는 거야?', '네가 살아도 되는 거야.']);
    expect(last.voices.forget[0][1]).toBe('이 물건은 누구의 것이었을까. 버릴 수가 없네.');
    expect(journeyEnding(4, 'liv').lines.at(-1)).toMatch(/기록.*기억하지 못한다/);
    expect(rewakeLine({ acts: 3, clears: 3 }, 'liv')).toContain('기록');
    expect(rewakeLine({ acts: 3, clears: 3 }, 'hero')).not.toContain('기록');
    // the first two endings send the body back to the gate, which is where the next expedition opens
    for (const e of ENDINGS.filter((x) => !x.final)) expect(e.lines.at(-1)).toContain('관문 아래');
  });

  it('a fall wakes the body under the gate, and a later expedition opens by remembering it', () => {
    for (const act of [0, 1, 2]) expect(fallLines(act).lines.join(' ')).toContain('관문 아래');
    expect(fallLines(0, undefined, { fighter: 'hero' }).wake.line).toBe('이 돌의 차가움을 알고 있다.');
    expect(fallLines(1, undefined, { fighter: 'hero' }).wake.line).toBe('이번에도 같은 곳인가.');
    expect(fallLines(2, undefined, { fighter: 'hero' }).wake.line).toBe('다음에는 다르게.');
    expect(fallLines(0, undefined, { fighter: 'liv' }).wake.line).toContain('매듭');
    expect(fallLines(2, undefined, { fighter: 'liv' }).wake.line).toContain('나루');
    expect(rewakeLine({ acts: 0, clears: 0 })).toBeNull();
    expect(rewakeLine({ acts: 1, clears: 0 })).toContain('관문 아래');
    const stop = expeditionBattles(7)[0];
    expect(regionCut(stop, { acts: 1, clears: 0 }).lines[0]).toBe(rewakeLine({ acts: 1, clears: 0 }));
    expect(regionCut(stop, { acts: 0, clears: 0 }).lines[0]).not.toContain('또 이 관문');
  });
});
