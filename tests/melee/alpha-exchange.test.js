import { expect, it } from 'vitest';
import final from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';
import elite from '../../docs/melee/enemy-roster/production/ROOT-E02/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import { analysePlan, commitTurn, createBattle, emptyPlan } from '../../src/melee/engine/index.js';
import { forecastVolleyDamage, parryDamage } from '../../src/melee/engine/content.js';
import { scorePlan } from '../../src/melee/engine/bots.js';
import { recommendZone } from '../../src/melee/engine/suggest.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { createRun, runBattleMods } from '../../src/melee/campaign/deck-run.js';
import { rebuildTurn, compareTurn } from '../../src/melee/ui/turn-study.js';
import { worstContact } from '../../src/melee/ui/defeat-recap.js';

const boss = createEncounter(ENEMIES['ASH-B01'], final, display['ASH-B01']);
const shield = createEncounter(ENEMIES['ROOT-E02'], elite, display['ROOT-E02']);
const open = (fighter, act, encounter, exchange = true) => {
  const run = createRun(fighter, 2, null, fighter === 'hero' ? 'red-oath' : 'hinge-hook');
  const mods = runBattleMods(run, { act });
  return createBattle(encounter === boss ? 2 : 1, { fighter, startDistance:'close', encounter, expeditionDeck:run.deck,
    run:exchange ? mods : { ...mods, exchange:false } });
};

it.each([[1,shield,5],[1,boss,6],[2,shield,7],[2,boss,9]])('act index %s conserves the volley budget', (act, encounter, n) => {
  for (const fighter of ['hero','liv']) {
    const before = open(fighter, act, encounter, false);
    const st = open(fighter, act, encounter);
    const result = commitTurn(st, emptyPlan());
    expect(st.intent.shots).toHaveLength(n);
    expect(result.state.player.hp).toBe(commitTurn(before, emptyPlan()).state.player.hp);
    expect(forecastVolleyDamage(st,result.analysis.shots)).toBe(st.player.hp - result.state.player.hp);
    const counter = b => b.intent.shots.reduce((sum,s) => sum +
      parryDamage(b,{ counterBonus:3, preciseBonus:1 },{ precise:true, red:s.red != null, split:s.split }),0);
    expect(counter(st)).toBe(counter(before));
    const { cues } = compileTurn(result.events, { cutFighter:fighter });
    const projectiles = cues.filter(c => c.type === 'ordnance');
    expect(projectiles).toHaveLength(n);
    for (const c of projectiles) {
      expect(c.t + c.dur).toBeCloseTo(cues.find(k => k.type === 'contact' && k.shot === c.shot).t, 2);
      if (c.visual.pattern.replayRelease) {
        expect(cues.find(k => k.t === c.t && k.type === 'pose' && k.actor === 'archer').hold).toBe(c.visual.pattern.releaseHold);
      }
    }
  }
});

it('reserving a flash recommends the first cut, without waiting for the last pierce', () => {
  const st = open('hero', 2, boss);
  const source = st.hand.find(id => st.cards[id].kind === 'precise');
  expect(source).toBeTruthy();
  const plan = { ...emptyPlan(), finisher:true };
  const zone = recommendZone(st, plan, source);
  expect(zone).toBe(st.intent.shots[0].zone);
  plan.covers.push({ source, zone });
  const a = analysePlan(st,plan);
  expect(a.liveCount).toBe(1);
  const outcome = commitTurn(st,plan);
  expect(outcome.state.player.hp).toBe(100);
  expect(scorePlan(st,a)).toBe(40);
  const cues = compileTurn(outcome.events, { cutFighter:'hero' }).cues;
  expect(cues.filter(c => c.type === 'contact')).toHaveLength(1);
  expect(cues.find(c => c.fx === 'brokenFlight')?.cut).toBe(8);
  expect(compileTurn(outcome.events, { cutFighter:'hero', reducedMotion:true }).cues.some(c => c.fx === 'brokenFlight')).toBe(false);
});

it('restores a later hand and RNG from actual inputs and rejects a stale attack', () => {
  const deck = createRun('liv',2,null,'hinge-hook').deck;
  const st = createBattle(7, { fighter:'liv', expeditionDeck:deck, encounter:shield, run:{ pressure:1, exchange:true } });
  const plan = emptyPlan();
  const before = commitTurn(st,plan).state;
  const outcome = commitTurn(before,plan);
  const worst = worstContact(null,before,outcome);
  const row = { fighter:'liv', deck, seed:7, turn:2, plans:[{ plan },{ plan }], mods:{ pressure:1, exchange:true },
    enemy:'ROOT-E02', pattern:before.intent.patternId, hand:before.hand.join(), lost:worst.lost, zone:worst.shot.zone };
  const study = rebuildTurn(JSON.parse(JSON.stringify(row)),shield);
  expect(study?.before).toEqual(before);
  expect(compareTurn(study,outcome).delta).toBe(0);
  expect(rebuildTurn({ ...row, pattern:'wrong' },shield)).toBeNull();
});

it.each([['hero','ironPoint','precise','mid'],['liv','hookReap','cut','far']])(
  '%s earns a matching card from the draw pile only on the first successful breakthrough',
  (fighter,signature,guard,startDistance) => {
    const state = createBattle(16, {fighter, startDistance,
      expeditionDeck:[signature,'precise','stance','stance','stance','stance','stance','stance','stance','stance',guard],
      run:{exchange:true, techniqueIndex:0,tech:{signature,capstone:{name:'test'}}}});
    state.hand = ['c2','c3','c4','c5'];
    state.deck = ['c6','c7','c8','c9','c10','c11'];
    state.intent.shots = [{profile:'normal', weights:{4:1},red:null}];
    const plan = {...emptyPlan(),move:true,covers:[{source:'c2',zone:4}]};
    const miss = commitTurn(state,{...plan,covers:[]}).state;
    expect(miss.pilot.approached).toBeUndefined();
    expect(miss.hand).not.toContain('c11');
    expect(miss.distance).toBe(startDistance);
    const next = commitTurn(state,plan).state;
    expect(next.hand[0]).toBe('c11');
    expect(next.hand.length).toBe(miss.hand.length);
    expect(next.distance).toBe('close');
    expect(next.pilot.approached).toBe(true);
    expect(state.deck.at(-1)).toBe('c11');
    const spent = commitTurn({...state,pilot:{...state.pilot,approached:true}},plan).state;
    expect(spent.hand).not.toContain('c11');
    if (fighter === 'liv') expect(spent.distance).toBe('mid');
  });
