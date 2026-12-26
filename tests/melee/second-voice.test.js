// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../../src/melee/campaign/technique-drills.js';
import { createRun, failRun } from '../../src/melee/campaign/deck-run.js';
import { settleHearth } from '../../src/melee/campaign/hearth.js';
import { nextFire, answerFire } from '../../src/melee/campaign/fire-talk.js';
import { askForHelp, bondAtGate, nextUnderstanding, rememberRoad } from '../../src/melee/campaign/two-voices.js';
import { analysePlan, createBattle, commitTurn } from '../../src/melee/engine/index.js';
import { candidatePlans } from '../../src/melee/engine/bots.js';
import { egoCandidates, egoDecide } from '../../src/melee/engine/ego.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

async function close(fighter, zones, boss = false, extra = []) {
  const hero = fighter === 'hero';
  const signature = hero ? 'ironPoint' : 'hookReap';
  const assets = await loadEncounter('ASH-E02', 'grave');
  const drill = techniqueDrillEncounter(assets.encounter, { ...TECHNIQUE_DRILLS[signature], zones });
  const encounter = boss ? { ...drill, tier:'boss', patterns:[...drill.patterns, { ...drill.patterns[0], phase:2 }] } : drill;
  const battle = createBattle(2, { fighter, encounter, startDistance:'close',
    expeditionDeck:[signature + '+', 'precise', ...hero ? [] : ['cut'], ...extra],
    run:{ exchange:true, techniqueIndex:0, tech:{ signature, capstone:{ name:hero ? '칠흑의 관통' : '가시밭 쓸기', mode:'rip' } } } });
  battle.enemy.hp = boss ? Math.floor(battle.enemy.maxHp / 2) + 1 : 5;
  const card = kind => battle.hand.find(id => battle.cards[id].kind === kind);
  const covers = [{ source:card('precise'), zone:zones[0] }];
  if (!hero) covers.push({ source:card('cut'), zone:1 });
  return { battle, plan:{ covers, followup:battle.pilot.technique, mastery:true } };
}

describe('reserved close exchange', () => {
  it.each([1,5])('hands only the last %i HP to a real, paid finish and keeps one lethal cue', async hp => {
    const { battle, plan } = await close('hero',[4,5]);
    battle.enemy.hp = hp;
    const { state, events, analysis } = commitTurn(battle, plan);
    expect(analysis.followup).toMatchObject({ possible:true, closing:true });
    expect(state.phase).toBe('won');
    expect(events.filter(e => e.type === 'shot')).toHaveLength(1);
    const last = events.find(e => e.type === 'followup');
    expect(last).toMatchObject({ closing:true, enemyHp:0 });
    expect(state.stats.damageDealt).toBe(hp);
    expect(state.pilot.masterySpent).toBe(true);
    const { cues } = compileTurn(events, { cutFighter:'hero' });
    expect(cues.filter(e => e.type === 'number' && e.lethal)).toHaveLength(1);
    expect(cues.some(e => e.type === 'number' && !e.value)).toBe(false);
    expect(commitTurn(battle,{ ...plan, mastery:false }).events.some(e => e.type === 'followup')).toBe(false);
    expect(battle.enemy.hp).toBe(hp);
  });
  it.each([[false,'strike-win'], [true,'strike-phase']])('does not offer a mastery after a guaranteed %s cut', async (boss,reason) => {
    const { battle, plan } = await close('hero',[4],boss,['quickCut']);
    const floor = boss ? Math.floor(battle.enemy.maxHp / 2) : 0;
    battle.enemy.hp = floor + 17;
    const mods = [battle.hand.find(id => battle.cards[id].kind === 'quickCut')];
    const { analysis, events, state } = commitTurn(battle,{ ...plan,mods });
    expect(analysis.valid).toBe(true);
    expect(events.find(e => e.type === 'strike')).toMatchObject({ enemyHp:floor });
    expect(state.pilot.masterySpent).toBeFalsy();
    expect(analysis.counterStop).toBeUndefined();
    expect(analysis.followup).toMatchObject({ possible:false, interruption:reason });
    battle.enemy.hp = floor + 29;
    const next = commitTurn(battle,{ ...plan,mods });
    expect(next.analysis.followup.possible).toBe(true);
    expect(next.events.find(e => e.type === 'followup').mastery).toBeTruthy();
  });

  it('never extracts a closing hit from an interrupted boss phase', async () => {
    const { battle, plan } = await close('hero',[4],true);
    expect(analysePlan(battle, plan).followup).toMatchObject({ possible:false, interruption:'phase' });
    expect(commitTurn(battle,plan).state.enemy.phase).toBe(2);
  });
  it('Liv cannot sweep a cancelled second shot, but can straddle two actual shots with an empty centre', async () => {
    const { battle, plan } = await close('liv',[0,2]);
    expect(analysePlan(battle,plan).valid).toBe(true);
    expect(analysePlan(battle,plan).followup.possible).toBe(false);
    expect(commitTurn(battle,plan).events.some(e => e.mastery)).toBe(false);
    battle.enemy.hp = 180;
    const findsSweep = ({ a }) => a.followup?.mastery && a.followup.possible && a.covers.some(c => c.zone === 1);
    expect(candidatePlans(battle).some(findsSweep)).toBe(true);
    const centres = new Map([[plan.covers[1].source,[0,2]]]);
    expect(candidatePlans(battle,{ centres }).some(findsSweep)).toBe(false);
    expect(commitTurn(battle,plan).events.some(e => e.mastery)).toBe(true);
  });
});

it('Liv can spin between two shoulders and earn the catch bonus before unlocking a mastery', () => {
  const battle = createBattle(3, { fighter:'liv', startDistance:'close',
    expeditionDeck:['hookReap+','livWhirl','livFurl','livReap'],
    run:{ exchange:true, techniqueIndex:0, tech:{ signature:'hookReap' } } });
  battle.intent = { ...battle.intent, retreat:false, shots:[0,2].map(zone => ({ weights:{ [zone]:1 } })) };
  const spin = battle.hand.find(id => battle.cards[id].kind === 'livWhirl');
  const both = ({ plan }) => plan.covers.some(c => c.source === spin && c.zone === 1);
  expect(egoCandidates(battle).some(both)).toBe(true);
  expect(candidatePlans(battle,{ centres:new Map([[spin,[0,2]]]) }).some(both)).toBe(false);
  const decision = egoDecide(battle,{ fighter:'liv', order:'free', united:true });
  expect(both(decision)).toBe(true);
  const { state, events } = commitTurn(battle, decision.plan);
  expect(events.filter(e => e.type === 'shot' && ['guard','parry'].includes(e.kind))).toHaveLength(2);
  expect(state.pilot.stacks).toBe(4);
  expect(state.energy).toBe(4);
});

const empty = { kept:[], last:null, returns:0 };
const stats = { parries:1, guards:2 };
it.each(['hero','liv'])('%s remembers a refused last order only as an incident and can ask for help after repairing it', fighter => {
  const before = createRun(fighter, 18, null, fighter === 'hero' ? 'red-oath' : 'thorn-reap');
  const pending = { order:'hold', decision:{ refused:{ reason:'pride' }, held:[] } };
  const rift = nextUnderstanding(null,pending,{ delta:0 });
  const first = rememberRoad(null,{ refusals:1, understanding:rift },{ stats },true);
  const last = rememberRoad(first,{ refusals:1, understanding:rift },{ stats },true);
  const lose = voice => settleHearth(empty,before,failRun(before,0),{}, { stats },false,null,voice).memory;
  expect(lose(first).cues).not.toContain('rebuff');
  expect(lose({ ...last, mode:'deck' }).cues).not.toContain('rebuff');
  const saved = lose(last);
  expect(nextFire(fighter,saved).id).toBe('rebuff');
  expect(JSON.stringify(saved)).not.toContain('hold');
  const fight = createBattle(3,{ fighter, startDistance:'mid' });
  const battle = { ...fight, player:{ ...fight.player, hp:34 }, log:[], intent:{ ...fight.intent, retreat:false, shots:[0,1,2,3,5,6,7,8].map(z => ({ weights:{ [z]:1 }, profile:'rush', red:null })) } };
  const help = (memory,rel) => askForHelp(bondAtGate(fighter,memory,null),rel,battle,[fighter === 'hero' ? 'showoff' : 'homeward'],'free',0);
  expect(help(saved,rift)).toBeNull();
  expect(help(saved,null)).toBeNull();
  const answer = { order:'free', given:true, decision:{ held:[] } };
  expect(nextUnderstanding(rift,{ ...answer,given:false },{ delta:0 })).toBe(rift);
  const mended = nextUnderstanding(rift,answer,{ delta:0 });
  expect(help(saved,mended)?.key).toBe('hold');
  const returned = lose(rememberRoad(first,{ understanding:mended },{ stats },true));
  expect(nextFire(fighter,returned).id).toBe('mend');
  const later = answerFire(fighter,returned,empty,'mend',0);
  expect(help(later,null)?.key).toBe('hold');
  expect(help(later,rift)).toBeNull();
  // 들어주면 신뢰를 잃을 부탁은 하지 않는다: 다 막을 수 있는 턴에 ‘몸부터 지켜’를 청하지 않는다
  const calm = { ...battle, distance:'far', intent:{ ...battle.intent, shots:[{ weights:{ 4:1 }, profile:'rush', red:null }] } };
  expect(askForHelp(bondAtGate(fighter,later,null), null, calm, ['hesitate'], 'free', 1)?.key ?? null).toBe(fighter === 'liv' ? 'press' : null);
  expect(askForHelp(bondAtGate(fighter,later,null), null, battle, [], 'free', 0)).toBeNull();
});
