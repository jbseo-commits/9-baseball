// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { conceptDeck } from '../../src/melee/campaign/expedition-draft.js';
import { doctrineFor } from '../../src/melee/campaign/deck-doctrines.js';
import { drillTechnique } from '../../src/melee/campaign/technique-drills.js';
import { createRun } from '../../src/melee/campaign/deck-run.js';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { returnPath } from '../../src/melee/stage/echo-steps.js';
import { flashFrame } from '../../src/melee/ui/FirstClash.jsx';
import { studyLoadout } from '../../src/melee/ui/ScarPractice.jsx';
import { bondAtGate, bondSpeech, roadReply, afterFight, nextUnderstanding, guardedScar } from '../../src/melee/campaign/two-voices.js';

it.each(['hero','liv'])('shows the difference between a catch and a rebound before asking %s to choose a deck', fighter => {
  const art = FIGHTER_ART[fighter];
  const zone = fighter === 'liv' ? 6 : 2;
  for (const block of [false,true]) {
    const f = flashFrame(art, zone, 1390, block);
    expect(f.tip).toEqual(f.point);
    expect(f.point).toEqual(art.wards[zone].contact);
    const flight = flashFrame(art, zone, 1750, block);
    expect(flight.returning).toBe(!block);
    expect(Boolean(flight.tip)).toBe(!block);
  }
});

it.each(['hero','liv'])('remembers a particular reply, scar zero and a kept promise for %s', fighter => {
  const memory = { returns:2, kept:['signal'], talks:[{ id:'bruise', pick:0 }],
    traces:[{ enemy:null, wound:0, falls:2, answered:false }] };
  const history = structuredClone(memory);
  const b = bondAtGate(fighter, memory, null);
  const other = bondAtGate(fighter, { ...memory, talks:[{ id:'bruise', pick:1 }] }, null);
  expect(bondSpeech(b, 'obey')).not.toEqual(bondSpeech(other, 'obey'));
  expect(roadReply(b)).toContain('왼어깨');
  expect(bondSpeech(b, 'slap')).not.toEqual(bondSpeech(bondAtGate(fighter,memory,'ASH-B01'),'slap'));
  expect(bondSpeech(null,'slap')).toBeNull();
  expect(guardedScar(b, [{ type:'shot', zone:0, kind:'guard', pierceGuard:true }])).toBe(false);
  expect(guardedScar(b, [{ type:'shot', zone:0, kind:'parry' }])).toBe(true);
  expect(afterFight(b,true,null,true)).toContain('왼어깨');
  const rift = nextUnderstanding(null,{ decision:{ refused:{} },order:'hold' },{ delta:-.1 });
  expect(bondSpeech(b,'leaveRoom','free',rift)).toBeTruthy();
  const mended = nextUnderstanding(rift, { decision:{ held:[] }, order:'free' }, { delta:0 });
  expect(mended.phase).toBe('mended');
  expect(afterFight(b,true,mended,false)).not.toEqual(afterFight(b,true,rift,false));
  expect(memory).toEqual(history);
});

it.each([[null,0],['KILN-B01',1],['ASH-B01',2]])('rehearses %s at road pressure, isolated from current HP and supplies', (enemy, pressure) => {
  const run = { ...createRun('liv',911), hp:1, failed:true, fieldPrep:true };
  const before = structuredClone(run);
  const drill = studyLoadout(run, { enemy, at:4 });
  expect(drill.playerHp).toBe(100);
  expect(drill.runMods.pressure).toBe(pressure);
  expect(drill.runMods).not.toHaveProperty('exchange'); // legacy run without a deck
  const current = { ...createRun('liv',911,null,'hinge-hook'), hp:1, failed:true, fieldPrep:true };
  const practice = studyLoadout(current, { enemy, at:4 });
  expect(practice.runMods.exchange).toBe(pressure ? true : undefined);
  expect(practice.runMods).not.toHaveProperty('loan');
  expect(practice.expeditionDeck).toEqual(current.deck);
  expect(drill.runMods).not.toHaveProperty('loan');
  expect(drill.expeditionDeck).toEqual(run.deck);
  expect(run).toEqual(before);
});

it('keeps both ends of each flight fixed and distinguishes all four learned schools', () => {
  const schools = ['ironPoint','scarfBreak','hookReap','hookBind'];
  const point = { x:117, y:42 };
  const paths = schools.map(school => {
    const echo = { school, depth:5, side:-1 };
    for (const u of [0,1]) expect(returnPath(point,u,echo)).toBe(point);
    return returnPath(point,.33,echo);
  });
  expect(new Set(paths.map(p => p.y)).size).toBe(4);
  expect(returnPath(point,.5,null)).toBe(point);
});

it.each([['hero','iron-point','right',8,5,4],['liv','hinge-hook','left',5,7,5]])(
  '%s meets all six real Ash shots from phase one with no changes to damage, impacts or timing',
  async (fighter,doctrine,lane,seed,turn,parries) => {
    const { encounter } = await loadEncounter('ASH-B01','ashroad');
    const tech = drillTechnique(fighter,doctrine,lane);
    const deck = [...conceptDeck(doctrineFor(fighter,doctrine)),tech.support,tech.signature];
    deck[deck.indexOf('wide')] = 'wide+8';
    deck[deck.indexOf('cut')] = 'cut+3';
    let state = createBattle(seed,{fighter,encounter,playerHp:88,expeditionDeck:deck,
      run:{tech,techniqueIndex:11,pressure:2,rage:4,relics:['flask','knot']}});
    while (state.turn < turn && state.phase === 'plan') state = commitTurn(state, STRATEGIES.greedy(state)).state;
    expect(state.intent.label).toBe('재등 그늘');
    const { events } = commitTurn(state,STRATEGIES.greedy(state));
    const snapshot = structuredClone(events);
    const art = battleArt(FIGHTER_ART[fighter]);
    const opts = { doctrineArt:true, liveDefense:art.liveDefense, cutFighter:fighter, exchangeMoves:art.exchangeMoves };
    const ref = compileTurn(events,opts);
    const actual = compileTurn(events,{...opts,tech});
    const reduced = compileTurn(events,{...opts,tech,reducedMotion:true});
    for (const clip of [ref, reduced]) expect(clip.cues.some(c => c.echo)).toBe(false);
    const hits = actual.cues.filter(c => c.type === 'contact');
    expect(hits.map(h => h.echo?.depth)).toEqual([1,2,3,4,5,6]);
    expect(hits.map(h => h.zone)).toEqual([3,5,8,4,8,3]);
    expect(hits[5].echo.crown).toBe(true);
    expect(actual.cues.filter(c => c.back && c.echo)).toHaveLength(parries);
    const clock = s => s.cues.filter(c => ['hp','contact','number','ordnance'].includes(c.type))
      .map(({ t,type,shot,player,enemy,value }) => [t,type,shot,player,enemy,value]);
    expect(clock(actual)).toEqual(clock(ref));
    expect(events).toEqual(snapshot);
  });
