// @vitest-environment happy-dom
import React from 'react';
import KilnCrossing from '../../src/melee/ui/KilnCrossing.jsx';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  chooseKilnRoad, chooseRunRelic, chooseRunReward, chooseRunTree, createRun, finishRunStop,
  hasKilnChoice, readDeckRun, relicOptions, runBattleMods, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { KILN_ENTRANCE, expeditionBattles, kilnRoadStops } from '../../src/melee/campaign/expedition.js';
import { fieldBriefing } from '../../src/melee/campaign/field-preparation.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';
import { ENCOUNTER_MOVES } from '../../src/melee/engine/encounter-moves.js';
import Expedition from '../../src/melee/ui/Expedition.jsx';

const gate = KILN_ENTRANCE - 1;
const route = (run) => expeditionBattles(run.seed, run);

function bossReward(seed = 17) {
  let run = { ...createRun('sera', seed, null, 'ossuary-wall'), index: gate, pending: true };
  for (const _ of [0, 1, 2, 3, 4]) {
    const [node] = runTreeOffers(run);
    if (!node) break;
    run = chooseRunTree(run, gate, node.id);
  }
  return run;
}

it.each([[9, '망치 쐐기', '첫 발을 정밀 패링해 연계 차단'], [2, '가마바닥', '첫 장판을 회피해 연계 차단']])(
  'shows the selected elite’s real interrupt and distinguishes the undecided last shot at seed %i', (seed, move, response) => {
    const run = createRun('liv', seed, null, 'thorn-reap');
    const { container } = render(<KilnCrossing run={run} schedule={route(run)} onChoose={() => {}} />);
    const [volley, elite] = container.querySelectorAll('.kiln-crossing article');
    expect(elite.textContent).toContain(move);
    expect(elite.textContent).toContain(response);
    expect(elite.textContent).toContain('끝 관통탄');
    expect(volley.textContent).toContain('추가탄');
    expect(volley.textContent).toContain('오른다리 → 가슴');
    expect(elite.querySelectorAll('.kiln-pattern-grid i')).toHaveLength(9);
    expect(elite.querySelector('[data-shot="1"]').className).toContain(seed === 2 ? 'ground' : 'pierce');
  });

it('matches real card footprints to the two shown cells, including trained point cards', () => {
  const run = { ...createRun('liv', 9, null, 'thorn-reap'), deck: ['wide', 'precise', 'assist+8'] };
  const { container, rerender } = render(<KilnCrossing run={run} schedule={route(run)} onChoose={() => {}} />);
  const result = () => container.querySelector('.kiln-crossing article .kiln-deck-read').textContent;
  expect(result()).toContain('보조 받기+ → 가슴');
  rerender(<KilnCrossing run={{ ...run, deck: ['wide', 'precise'] }} schedule={route(run)} onChoose={() => {}} />);
  expect(result()).toContain('두 칸을 함께 덮는 카드 없음');
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

it('changes just one actual patrol, with a ground move and a different next elite, across the seeded route variants', () => {
  const groundEnemies = new Set();
  const volleyEnemies = new Set();
  for (let seed = 1; seed <= 64; seed++) {
    const run = bossReward(seed);
    const before = route(run);
    const [volley, ground] = kilnRoadStops(before);
    const branch = route(chooseKilnRoad(run, 'ground'));
    expect(before).toHaveLength(10);
    expect(route(chooseKilnRoad(run, 'volley'))).toEqual(before);
    expect(branch.filter((_, i) => i !== KILN_ENTRANCE)).toEqual(before.filter((_, i) => i !== KILN_ENTRANCE));
    expect(branch[KILN_ENTRANCE]).toEqual(ground.stop);
    expect(ground.stop).toEqual({ ...volley.stop, enemy: ground.stop.enemy });
    expect(ground.stop.enemy).not.toBe(branch[KILN_ENTRANCE + 1].enemy);
    expect(ENEMIES[volley.stop.enemy].tier).toBe('normal');
    expect(ENEMIES[ground.stop.enemy].tier).toBe('elite');
    expect(ENCOUNTER_MOVES[ground.stop.enemy].some(([, ...beats]) => beats.some((beat) => beat.kind === 'ground'))).toBe(true);
    volleyEnemies.add(volley.stop.enemy);
    groundEnemies.add(ground.stop.enemy);
  }
  expect(volleyEnemies.size).toBe(2);
  expect(groundEnemies.size).toBe(2);
});

it('offers the choice only after first-boss growth and relic settlement and accepts it once', () => {
  const early = createRun('sera', 17, null, 'ossuary-wall');
  expect(chooseKilnRoad(early, 'ground')).toBe(early);
  expect(hasKilnChoice({ ...early, index: gate, pending: true })).toBe(false);
  const run = bossReward();
  expect(hasKilnChoice({ ...run, relicPending: true })).toBe(false);
  expect(hasKilnChoice(run)).toBe(true);
  expect(chooseKilnRoad(run, 'invalid')).toBe(run);
  const picked = chooseKilnRoad(run, 'ground');
  expect(chooseKilnRoad(picked, 'volley')).toBe(picked);
});

it.each([['ground', 'elite'], ['volley', 'normal']])('restores the %s opponent, actual field loan, carried HP and its single reward', (road, grade) => {
  const picked = chooseKilnRoad(bossReward(), road);
  saveDeckRun(picked);
  const restored = readDeckRun('sera');
  const stops = route(restored);
  expect(restored.kilnRoad).toBe(road);
  const offered = relicOptions({ ...restored, index: KILN_ENTRANCE, relicPending: true, relicGrade: grade });
  const ready = chooseRunReward(restored, gate, stops[gate], { field: true });
  saveDeckRun(ready);
  const next = readDeckRun('sera');
  expect(next.index).toBe(KILN_ENTRANCE);
  expect(runBattleMods(next, stops[next.index]).loan).toBe(fieldBriefing(stops[next.index]).entry);
  const won = finishRunStop(next, next.index, stops, { player: { hp: 46 }, log: [] });
  saveDeckRun(won);
  const paid = readDeckRun('sera');
  expect(paid).toMatchObject({ pending: true, hp: 46, relicGrade: grade, kilnRoad: road });
  expect(relicOptions(paid)).toEqual(offered);
  expect(finishRunStop(paid, next.index, stops, null)).toBe(paid);
  const claimed = chooseRunRelic(paid, next.index, offered[0].id);
  expect(chooseRunRelic(claimed, next.index, offered[0].id)).toBe(claimed);
  const advanced = chooseRunReward(claimed, next.index, stops[next.index]);
  expect(advanced.index).toBe(KILN_ENTRANCE + 1);
  expect(chooseRunReward(advanced, next.index, stops[next.index])).toBe(advanced);
});

it('leaves pre-fork saves untouched and keeps headless settlements on the seeded road', () => {
  const run = bossReward();
  const { kilnRoad, ...old } = run;
  saveDeckRun(old);
  const restored = readDeckRun('sera');
  expect(hasKilnChoice(restored)).toBe(false);
  expect(chooseKilnRoad(restored, 'ground')).toBe(restored);
  expect(chooseRunReward(restored, gate, route(restored)[gate]).kilnRoad).toBeUndefined();
  const bot = chooseRunReward(run, gate, route(run)[gate]);
  expect(bot.kilnRoad).toBe('volley');
  expect(route(bot)).toEqual(route(restored));
});

it('persists the chosen enemy before the boss reward, then loads that encounter after returning', async () => {
  const run = { ...bossReward(), deck: ['precise+0', 'assist+8', 'wide', 'precise', 'stance', 'shieldHold', 'heavy', 'assist', 'stance', 'heavy'] };
  const [volley, ground] = kilnRoadStops(route(run));
  saveDeckRun(run);
  const first = render(<Expedition fighter="sera" seed={run.seed} />);
  expect(screen.getByRole('button', { name: ENEMIES[volley.stop.enemy].name + ' 길 선택' })).toBeTruthy();
  expect(screen.getByText(/승리 보상 · 고급 유물/)).toBeTruthy();
  expect(screen.getByText('내 덱 · 두 칸을 함께 덮는 카드 없음')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: ENEMIES[ground.stop.enemy].name + ' 길 선택' }));
  expect(readDeckRun('sera')).toMatchObject({ kilnRoad: 'ground', index: gate, pending: true });
  first.unmount();
  render(<Expedition fighter="sera" seed={run.seed} />);
  expect(screen.queryByRole('heading', { name: '잿가마의 갈림길' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '건너뛰기' }));
  fireEvent.click(screen.getByRole('button', { name: '보상 없이 진행' }));
  expect(screen.getByRole('heading', { name: ENEMIES[ground.stop.enemy].name })).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('button', { name: '싸운다' }).disabled).toBe(false));
});

it('continues on the chosen road in memory when both stores refuse writes, then retries that same checkpoint', async () => {
  const run = bossReward();
  saveDeckRun(run);
  const ground = kilnRoadStops(route(run))[1].stop;
  for (const key of ['localStorage', 'sessionStorage']) {
    const storage = globalThis[key];
    vi.stubGlobal(key, {
      getItem: (name) => storage.getItem(name),
      setItem: () => { throw new DOMException('storage full', 'QuotaExceededError'); },
      removeItem: () => { throw new DOMException('storage blocked', 'SecurityError'); },
    });
  }
  try {
    render(<Expedition fighter="sera" seed={run.seed} />);
    fireEvent.click(screen.getByRole('button', { name: ENEMIES[ground.enemy].name + ' 길 선택' }));
    fireEvent.click(screen.getByRole('button', { name: '건너뛰기' }));
    fireEvent.click(screen.getByRole('button', { name: '보상 없이 진행' }));
    expect(screen.getByRole('alert').textContent).toContain('현재 화면에서 진행 중');
    expect(screen.getByRole('heading', { name: ENEMIES[ground.enemy].name })).toBeTruthy();
    const fight = screen.getByRole('button', { name: '싸운다' });
    await waitFor(() => expect(fight.disabled).toBe(false));
    const latest = readDeckRun('sera');
    expect(latest).toMatchObject({ kilnRoad: 'ground', index: KILN_ENTRANCE });
    vi.unstubAllGlobals();
    fireEvent.click(screen.getByRole('button', { name: '다시 저장' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(JSON.parse(localStorage.getItem('melee:deck-run:v1:sera'))).toMatchObject({ kilnRoad: 'ground', index: KILN_ENTRANCE });
  } finally {
    vi.unstubAllGlobals();
    saveDeckRun({ ...run, failed: true }); // release this test's in-memory checkpoint
  }
});
