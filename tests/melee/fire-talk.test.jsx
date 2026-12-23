// @vitest-environment happy-dom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { readHearth, saveHearth, settleHearth, memoryCut } from '../../src/melee/campaign/hearth.js';
import { createRun, failRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { gateResponse, saveGatePrologue } from '../../src/melee/campaign/gate-prologue.js';
import { fireAt, nextFire, answerFire, fireById, mergeFire } from '../../src/melee/campaign/fire-talk.js';
import { FIRES } from '../../src/melee/campaign/fire-stories.js';
import { bossReunion, roadVoice } from '../../src/melee/campaign/road-voices.js';
import { REGIONS } from '../../src/melee/campaign/route.js';
import { Homecoming } from '../../src/melee/ui/ReturnBook.jsx';

const empty = { kept: [], last: null, returns: 0 };
const schedule = expeditionBattles(18);
function fall(fighter, memory = empty, overrides = {}) {
  const { index = 0, doctrine = fighter === 'hero' ? 'red-oath' : 'thorn-reap', response, ...battle } = overrides;
  const before = { ...createRun(fighter, 18, null, doctrine), index };
  return settleHearth(memory, before, failRun(before, index), schedule[index], battle, false, response).memory;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it.each(['hero', 'liv'])('respects %s’s real first gate answer, never the skip, old status or replay', fighter => {
  saveGatePrologue('skipped', undefined, fighter, 'knock');
  expect(gateResponse(fighter)).toBeNull();
  saveGatePrologue('completed', undefined, fighter, 'water');
  saveGatePrologue('completed', undefined, fighter, 'knock');
  expect(gateResponse(fighter)).toBe('water');
  expect(nextFire(fighter, fall(fighter, empty, { response: gateResponse(fighter) })).id).toBe('water');
  expect(nextFire(fighter, fall(fighter, empty, { response: 'knock' })).id).toBe('knock');
  localStorage.clear();
  saveGatePrologue('completed', undefined, fighter);
  expect(gateResponse(fighter)).toBeNull();
  expect(nextFire(fighter, empty)).toBeNull();
  expect(nextFire('sera', fall(fighter))).toBeNull();
});

it.each([
  ['hero', 'liv', 'chalk', 'broom', 'block'],
  ['liv', 'hero', 'fare', 'ticket', 'seat'],
])('follows %s’s decision at the next visit and passes the correct object to %s', (fighter, friend, first, a, b) => {
  for (const pick of [0, 1]) {
    const old = fall(fighter);
    const chosen = answerFire(fighter, old, empty, first, pick);
    expect(chosen.talks).toEqual([{ id: first, at: 1, pick }]);
    expect(answerFire(fighter, chosen, empty, first, 1 - pick)).toBe(chosen);
    expect(answerFire(fighter, old, empty, first, 2)).toBe(old);
    expect(nextFire(fighter, chosen)).toBeNull();
    expect(saveHearth(fighter, chosen)).toBe(true);
    const second = fall(fighter, readHearth(fighter));
    expect(nextFire(fighter, second).id).toBe(pick ? b : a);
    expect(fireAt(fighter, second, 1).answer).toEqual(fireById(fighter, first).answers[pick]);
    expect(nextFire(friend, { ...empty, returns: 2 }, second).id).toBe((pick ? b : a) + 'Across');
    expect(readHearth(friend)).toEqual(empty);
    localStorage.clear();
  }
});

it('only uses witnessed events, keeps missed opportunities and distinguishes all four doctrines', () => {
  for (const [f, doctrine, cue] of [['hero','red-oath','oath'], ['hero','iron-point','point'], ['liv','thorn-reap','thorn'], ['liv','hinge-hook','hook']]) {
    const ordinary = fall(f, empty, { doctrine, enemy: { hp: 11, maxHp: 100 } });
    expect(ordinary.cues).toEqual([cue]);
    const rare = fall(f, ordinary, { doctrine, enemy: { hp: 10, maxHp: 100 }, stats: { evades: 1, parries: 4 }, fatigue: { count: 1 } });
    expect(rare.cues).toEqual(expect.arrayContaining(['dodge', 'parry', 'tired', 'close', cue]));
    const missed = fall(f, rare, { doctrine });
    expect(nextFire(f, missed).id).toBe('close');
    const answer = answerFire(f, missed, empty, 'close', 0);
    expect(nextFire(f, fall(f, answer, { doctrine })).id).toBe('dodge');
  }
});

it.each(['hero', 'liv'])('can reach every %s story across two mutually exclusive histories without repeats', fighter => {
  const friend = fighter === 'liv' ? 'hero' : 'liv';
  const seen = new Set();
  for (const pick of [0, 1]) {
    const other = fall(friend);
    const companion = { ...answerFire(friend, other, empty, nextFire(friend, other).id, pick), returns: 3 };
    let memory = empty;
    for (let at = 0; at < 36; at++) {
      const index = [0, 3, 6, 9, 9][at] ?? 0;
      const doctrine = fighter === 'liv' ? ['thorn-reap', 'hinge-hook'] : ['red-oath', 'iron-point'];
      const before = { ...createRun(fighter, 18, null, doctrine[at % 2]), index };
      const after = at === 4 ? { ...before, finished: true } : failRun(before, index);
      const battle = { log: [{ shots: ['4:hit'] }], stats: { parries: 3, evades: 1 },
        fatigue: { count: 1 }, enemy: { hp: at === 4 ? 0 : 5, maxHp: 100 } };
      memory = settleHearth(memory, before, after, schedule[index], battle, index === 9, pick ? 'water' : 'knock',
        { mode: 'ego', refusals: at === 6 ? 2 : 0, answer: at === 7 ? 'wait' : null, united: at === 8 }).memory;
      const offer = nextFire(fighter, memory, companion);
      if (!offer) continue;
      expect(memory.talks?.some(t => t.id === offer.id)).not.toBe(true);
      seen.add(offer.id);
      memory = answerFire(fighter, memory, companion, offer.id, pick);
      expect(fireAt(fighter, memory).answer).toBe(offer.answers[pick]);
    }
    expect(nextFire(fighter, memory, companion)).toBeNull();
    expect(memory.talks.length).toBe(FIRES[fighter].length - 3);
  }
  expect(seen).toEqual(new Set(FIRES[fighter].map(s => s.id)));
});

it('never consumes another topic on a duplicate fall or invents a response to a malformed one', () => {
  const before = createRun('hero', 18, null, 'red-oath');
  const failed = failRun(before, 0);
  const saved = answerFire('hero', fall('hero'), empty, 'chalk', 1);
  expect(settleHearth(saved, failed, failed, schedule[0], {}).memory).toBe(saved);
  expect(answerFire('hero', fall('hero'), empty, 'ash', 1).talks).toBeUndefined();
  expect(mergeFire('hero', 1, { cues: ['bogus', 'oath', 'oath', 'hook'], talks: [
    null, { id: 'chalk', at: 1, pick: 2 }, { id: 'fare', at: 1, pick: 1 }, { id: 'ash', at: 9, pick: 0 },
    { id: 'chalk', pick: 1, at: 1, label: 'not persisted' }, { id: 'water', at: 1, pick: 1 },
  ] })).toEqual({ cues: ['oath'], talks: saved.talks });
});

it('keeps the first saved answer across pending recovery and late conflicting writes', () => {
  const day = fall('hero');
  const chosen = answerFire('hero', day, empty, 'chalk', 1);
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('quota'); });
  expect(saveHearth('hero', chosen)).toBe(false);
  expect(readHearth('hero')).toEqual(chosen);
  expect(saveHearth('hero', chosen)).toBe(true);
  const later = fall('hero', chosen, { index: 6 });
  saveHearth('hero', later);
  saveHearth('hero', answerFire('hero', day, empty, 'chalk', 0));
  expect(readHearth('hero')).toEqual(later);
});

it.each(['hero', 'liv'])('keeps %s boss callbacks after a different fight or a new letter clears last', fighter => {
  for (const [act, index, id] of [[0, 3, 'twin'], [1, 6, 'kiln'], [2, 9, 'ash']]) {
    const memory = fall(fighter, empty, { index });
    const boss = schedule[index];
    const cut = { title: 'boss', stake: 'keep me' };
    const result = memoryCut(cut, { ...memory, last: null }, boss, index, {}, fighter);
    expect(result).toMatchObject({ ...cut, ...bossReunion(fighter, act, 1) });
    const branches = [0, 1].map(pick => {
      const state = answerFire(fighter, memory, empty, id, pick);
      const detour = fall(fighter, state);
      const reply = memoryCut(cut, detour, boss, index, {}, fighter);
      expect(reply).toEqual(memoryCut(cut, state, boss, index, {}, fighter));
      expect(memoryCut(cut, fall(fighter, detour, { index }), boss, index, {}, fighter)).toMatchObject(bossReunion(fighter, act, 2));
      return reply;
    });
    expect(new Set([result.speech, ...branches.map(c => c.speech)]).size).toBe(3);
    expect(new Set([1, 2, 3].map(n => bossReunion(fighter, act, n).speech)).size).toBe(3);
    expect(memoryCut(cut, { ...memory, traces: [{ ...memory.traces[0], answered: true }] }, boss, index, {}, fighter)).toBe(cut);
  }
});

it('keeps all authored replies distinct, each route voiced, and excludes the unchosen continuation', () => {
  const texts = [];
  for (const [fighter, stories] of Object.entries(FIRES)) {
    expect(new Set(stories.map(s => s.id)).size).toBe(stories.length);
    for (const s of stories) {
      expect(s.answers).toHaveLength(2);
      expect(s.answers[0].line).not.toBe(s.answers[1].line);
      for (const a of s.answers) {
        expect(a.line.length).toBeLessThanOrEqual(27);
        expect(a.immediate).not.toBe(a.later);
        texts.push(a.later);
      }
    }
    const gate = { ...empty, returns: 1 };
    const first = nextFire(fighter, gate);
    const replied = answerFire(fighter, gate, empty, first.id, 0);
    const second = { ...replied, returns: 2 };
    const next = nextFire(fighter, second);
    const all = { ...answerFire(fighter, second, empty, next.id, 1), returns: 3 };
    expect(['broom', 'block', 'seat', 'ticket']).not.toContain(nextFire(fighter, all).id);
  }
  expect(new Set(texts).size).toBe(texts.length);
  for (const r of REGIONS) expect(roadVoice('hero', r.id)).not.toBe(roadVoice('liv', r.id));
});

it('waits for an explicit answer, hides tomorrow, then lets the player reread exactly that choice', () => {
  const onReply = vi.fn();
  const original = fall('hero');
  const story = nextFire('hero', original);
  function Test() {
    const [memory, set] = useState(original);
    return <><Homecoming fighter="hero" memory={memory} companion={empty} failed muted onReply={(id, pick) => {
      onReply(id, pick);
      set(answerFire('hero', memory, empty, id, pick)); return true;
    }} /><button onClick={() => set(fall('hero', memory))}>다시 귀환</button></>;
  }
  render(<Test />);
  const tap = name => fireEvent.click(screen.getByRole('button', { name }));
  tap('연과 대화');
  tap('귀환록 닫기');
  expect(onReply).not.toHaveBeenCalled();
  tap('연과 대화');
  tap(story.answers[1].line);
  expect(onReply).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(story.answers[1].later)).toBeNull();
  tap('이전');
  expect(screen.queryByRole('button', { name: story.answers[0].line })).toBeNull();
  tap('귀환록 닫기');
  tap('다시 귀환');
  expect(screen.getByText(story.answers[1].later)).toBeTruthy();
  tap('기억 펼치기'); tap('목차'); tap(/검사의 키/);
  tap('다음'); tap('다음');
  expect(within(screen.getByRole('dialog')).getByText(story.answers[1].later)).toBeTruthy();
  expect(onReply).toHaveBeenCalledTimes(1);
});

it('lets the river game remind Liv of Naru without assigning her a trade', () => {
  const replies = FIRES.liv.filter(s => s.id === 'knock' || s.id === 'fare')
    .flatMap(s => s.answers.map(a => a.immediate)).join(' ');
  expect(replies).toContain('나루');
  expect(replies).not.toContain('뱃사공');
});
