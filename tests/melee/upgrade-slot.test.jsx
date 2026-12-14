// @vitest-environment happy-dom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { chooseRunReward, createRun, finishRunStop, upgradeRoll, upgradedEntry } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { deckEntryDef, deckEntryExtra, deckEntryKind, isPlusEntry } from '../../src/melee/engine/content.js';
import { coverCells, shapeCells } from '../../src/melee/engine/zones.js';
import UpgradeSlot, { reelGap, reelPath } from '../../src/melee/ui/UpgradeSlot.jsx';

describe('단련 slot roll (가안)', () => {
  it('reads plus entries with and without a rolled zone', () => {
    expect([isPlusEntry('wide'), isPlusEntry('wide+'), isPlusEntry('wide+7')]).toEqual([false, true, true]);
    expect([deckEntryKind('wide+7'), deckEntryExtra('wide+7'), deckEntryExtra('wide+')]).toEqual(['wide', 7, null]);
    expect(deckEntryDef('wide+7')).toMatchObject({ plus: true, extraZone: 7, plusParry: 0.15 });
    expect(deckEntryDef('wide+7').text).toContain('추가 방어: 복부');
    expect(deckEntryDef('wide+')).not.toHaveProperty('extraZone');
  });

  it('adds the rolled zone wherever the card is placed, once', () => {
    const def = deckEntryDef('wide+7');
    expect(coverCells(def, 1)).toEqual([...shapeCells('row', 1), 7]);
    expect(coverCells(def, 7)).toEqual(shapeCells('row', 7));
    const battle = createBattle(5, { fighter: 'sera', expeditionDeck: ['wide+7', 'wide', 'wide', 'wide', 'wide', 'wide'] });
    const uid = Object.values(battle.cards).find((card) => card.extra === 7)?.uid;
    expect(uid).toBeDefined();
    if (!battle.hand.includes(uid)) return;
    const analysis = analysePlan(battle, { covers: [{ source: uid, zone: 0 }], mods: [] });
    expect(analysis.covered).toEqual(expect.arrayContaining([0, 1, 2, 7]));
    const { events } = commitTurn(battle, { covers: [{ source: uid, zone: 0 }], mods: [] });
    expect(events[0].defense.cards[0].cells).toEqual([0, 1, 2, 7]);
  });

  it('rolls the same zone for the same run, stop and slot, only for cover cards', () => {
    const schedule = expeditionBattles(11);
    const pending = finishRunStop(createRun('sera', 11), 0, schedule, { player: { hp: 50 }, log: [] });
    const cover = pending.deck.findIndex((entry) => deckEntryDef(entry)?.role === 'cover' && !deckEntryDef(entry).basic);
    expect(cover).toBeGreaterThanOrEqual(0);
    const roll = upgradeRoll(pending, cover);
    expect(roll).toBeGreaterThanOrEqual(0);
    expect(roll).toBeLessThanOrEqual(8);
    expect(upgradeRoll(pending, cover)).toBe(roll);
    // 단련 opens only at the camp before an act boss (보상 리듬 가안)
    const campAt = schedule.findIndex((stop, i) => schedule[i + 1]?.endOfAct);
    const camp = { ...pending, index: campAt };
    expect(chooseRunReward(camp, campAt, schedule[campAt], { upgrade: cover }).deck[cover]).toBe(upgradedEntry(camp, cover));
    expect(chooseRunReward(pending, 0, schedule[0], { upgrade: cover })).toBe(pending);
    expect(upgradedEntry(pending, cover)).toBe(`${pending.deck[cover]}+${roll}`);
    const rolls = new Set(Array.from({ length: 40 }, (_, seed) => upgradeRoll({ ...pending, seed }, cover)));
    expect(rolls.size).toBeGreaterThan(5);
  });

  it('runs the reel fast then slow and always lands on the roll', () => {
    for (const landing of [0, 4, 8]) {
      const path = reelPath(landing);
      expect(path.at(-1)).toBe(landing);
      expect(path.at(-2)).not.toBe(landing);
      path.slice(1).forEach((zone, i) => expect(zone).not.toBe(path[i]));
    }
    // seeded case that once repeated a tile right before landing
    for (let seed = 1; seed <= 400; seed++) {
      let x = seed;
      const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
      const path = reelPath(seed % 9, 24, rnd);
      expect(path.at(-1)).toBe(seed % 9);
      path.slice(1).forEach((zone, i) => expect(zone).not.toBe(path[i]));
    }
    expect(reelGap(0)).toBeLessThan(reelGap(12));
    expect(reelGap(12)).toBeLessThan(reelGap(23));
  });

  it('stops the reel on a tap and applies only after 확인', async () => {
    let done = 0;
    render(<UpgradeSlot entry="wide" result="wide+3" muted onDone={() => { done += 1; }} />);
    fireEvent.pointerDown(screen.getByRole('dialog', { name: '단련' }));
    expect(screen.getByText('추가 방어!', { exact: false })).toBeTruthy();
    expect(done).toBe(0);
    fireEvent.click(await screen.findByRole('button', { name: '확인' }));
    expect(done).toBe(1);
    expect(screen.getByRole('img', { name: '추가 방어 왼 팔' })).toBeTruthy();
  });
});
