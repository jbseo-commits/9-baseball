import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EGO_DEFAULT, egoChoice, egoSeconds, egoTick, planStarted } from '../../src/melee/ui/ego-clock.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { analysePlan, createBattle, emptyPlan } from '../../src/melee/engine/index.js';

describe('자아 시험판 clock (?ego=)', () => {
  it('is off unless the flag is in the address', () => {
    expect(egoSeconds('')).toBe(0);
    expect(egoSeconds('?fight=BELL-N01')).toBe(0);
    expect(egoSeconds('?ego=0')).toBe(0);
    expect(egoSeconds('?ego=1')).toBe(EGO_DEFAULT);
    expect(egoSeconds('?ego=12')).toBe(12);
    expect(egoSeconds('?ego=99')).toBe(EGO_DEFAULT);
  });

  it('holds still while paused and never runs below zero', () => {
    expect(egoTick(5, 1, true)).toBe(5);
    expect(egoTick(5, 1.5, false)).toBe(3.5);
    expect(egoTick(0.2, 1, false)).toBe(0);
    expect(egoTick(5, -1, false)).toBe(5);
  });

  it('carries out a started valid plan, otherwise she guards by her own instinct with a valid plan', () => {
    const battle = createBattle(7, { fighter: 'liv' });
    const empty = emptyPlan();
    expect(planStarted(empty)).toBe(false);
    const own = egoChoice(battle, empty, true, STRATEGIES.greedy);
    expect(own.own).toBe(true);
    expect(analysePlan(battle, own.plan).valid).toBe(true);
    expect(planStarted(own.plan)).toBe(true); // her instinct does guard something
    expect(egoChoice(battle, own.plan, true, STRATEGIES.greedy)).toEqual({ plan: own.plan, own: false });
    // an invalid started plan falls back to her own call
    expect(egoChoice(battle, { ...empty, move: true }, false, STRATEGIES.greedy).own).toBe(true);
  });

  it('is wired into the battle only behind the flag, through the same commit path', () => {
    const app = readFileSync(new URL('../../src/melee/ui/App.jsx', import.meta.url), 'utf8');
    expect(app).toMatch(/practice \|\| auto \|\| typeof location === 'undefined' \? 0 : egoSeconds\(location\.search\)/);
    expect(app).toMatch(/live\.commit\(chosen\)/);
    expect(app).toMatch(/document\.hidden \|\| !!detachDrag\.current/);
  });
});
