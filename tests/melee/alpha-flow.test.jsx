// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, within } from '@testing-library/react';
import { alphaCheck, alphaData, alphaReport, setAlpha, recordAlpha } from '../../src/melee/alpha.js';
import { closingVoice, lastAccord, nextUnderstanding, rememberRoad } from '../../src/melee/campaign/two-voices.js';
import { createRun } from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { CardOffers } from '../../src/melee/ui/Expedition.jsx';
import { highlightMoment } from '../../src/melee/ui/highlight.js';

afterEach(() => { vi.unstubAllGlobals(); cleanup(); localStorage.clear(); vi.restoreAllMocks(); });
const time = (offset,seconds=0) => new Date(2026,11,30 + offset, 10,0,seconds);

it('requires consent, counts local calendar days by mode and removes only the study data', () => {
  localStorage.setItem('melee:deck-run:v1:liv','saved');
  const play = (event,day,seconds,ego=true) => recordAlpha(ego,event,'liv',time(day,seconds));
  play('run',0);
  expect(alphaData()).toBeNull();
  expect(setAlpha(true,'experienced','link')).toBe(true);
  play('start',0);
  play('first',0,2);
  play('second',0,10);
  play('run',0);
  play('loss',0);
  play('run',0);
  play('combat',1); // no tap made during an automatic turn
  expect(alphaCheck(true,'order',true)).toBe(true);
  const report = day => alphaReport(alphaData(),time(day));
  expect(report(1).ego).toMatchObject({ seconds:10, retry:1, dayZeroRuns:2, d1:null, d7:null });
  expect(report(2).ego.d1).toBe(false);
  play('fight',7);
  play('run',7,0,false);
  play('combat',8,0,false);
  expect(report(9).ego).toMatchObject({ d7:true, d1:false, liv:2 });
  expect(report(9).deck).toMatchObject({ d1:true, d7:null });
  expect(report(9).checks['ego-order']).toBe(true);
  expect(report(9).ego).not.toHaveProperty('began');
  setAlpha(false);
  expect(alphaData()).toBeNull();
  expect(localStorage.getItem('melee:deck-run:v1:liv')).toBe('saved');
});
it('discards unexpected properties and never blocks play on a broken or inaccessible store', () => {
  setAlpha(true);
  const key = localStorage.key(0);
  localStorage.setItem(key, JSON.stringify({ ...alphaData(), ego:{ first:'bad', address:'private' }, checks:{text:true} }));
  expect(alphaData()).toMatchObject({ ego:{}, checks:{} });
  expect(alphaData().ego).not.toHaveProperty('address');
  localStorage.setItem(key, '[]');
  expect(alphaData()).toBeNull();
  vi.stubGlobal('localStorage',{ setItem:() => { throw Error('quota'); }, getItem:() => { throw Error('blocked'); } });
  expect(setAlpha(true)).toBe(false);
  expect(() => recordAlpha(false,'first')).not.toThrow();
});

it('keeps the refusal unresolved until the player answers and distinguishes the two voices at the bell', () => {
  const refusal = nextUnderstanding(null,{order:'press',decision:{refused:true}}, {});
  const response = (order,given,delta) => nextUnderstanding(refusal,{order,given,decision:{held:['x']}},{delta});
  expect(response('free',false,12)).toEqual(refusal);
  const variants = [refusal,response('free',true,0),response('hold',true,1),response('press',true,2),response('hold',true,-2)];
  for (const f of ['hero','liv']) {
    const battle = { stats:{guards:1,parries:2} };
    const roads = variants.map(understanding => rememberRoad(null,{understanding},battle,true));
    expect(roads.map(r=>r.answer)).toEqual(['rift','wait','change','insist','hurt']);
    const last = rememberRoad(roads[2],{united:true},battle,true);
    expect(last.parries).toBe(4);
    expect(new Set([...roads,last,rememberRoad(null,{},battle,false)].map(r=>closingVoice(f,r))).size).toBe(7);
    expect(closingVoice('hero',last)).not.toBe(closingVoice('liv',last));
  }
  expect(lastAccord('liv',[{type:'shot',kind:'parry',zone:0,index:2}])).toMatchObject({shot:2,call:'왼어깨!'});
});
it('uses actual contact order for the caption and never counts a partial pierce as an unhurt block', () => {
  const before = { player:{fighter:'liv',maxHp:100},enemy:{name:'사수',hp:50},turn:3 };
  const state = { player:{hp:45},enemy:{hp:43} };
  const events = [{type:'shot',zone:0,kind:'parry'}, {type:'shot',zone:3,kind:'guard',pierceGuard:true,playerDamage:5},
    {type:'followup',mastery:{name:'굳은 축의 매듭'}}];
  expect(highlightMoment({before,state,events})).toMatchObject({title:'굳은 축의 매듭',detail:'왼어깨 패링 → 왼팔 관통 완화'});
  const shots = Array.from({length:6},()=>({type:'shot',zone:0,kind:'guard'}));
  expect(highlightMoment({before,state,events:shots}).title).toContain('6합');
  shots[2] = events[1];
  expect(highlightMoment({before,state,events:shots}).title).not.toContain('6합');
});

it('lets the player cancel losing the last signature and keep the original hook at the eighth reward', () => {
  const run = {
    ...createRun('liv',315,null,'hinge-hook'), index:7, pending:true,
    deck:['hookBind','cut','cut','quickCut','assist','latchCenter','stance','precise','precise','precise','bindShaft'],
    tree:['left-fork','left-form','left-tempo','left-relay','left-mastery'],
    relics:['first-edge','fractured-bell','bandage','rage-reversal'],
    regions:['BELL','GLASS','ROOT'], route:{2:'BELL-E01',4:'GLASS-N01',5:'GLASS-E01',7:'ROOT-N02',8:'ROOT-E03'},
  };
  const choose = vi.fn();
  render(<CardOffers run={run} stop={expeditionBattles(315,run)[7]} onChoose={choose} />);
  const click = name => fireEvent.click(screen.getByRole('button',{name}));
  fireEvent.click(within(screen.getByRole('group',{name:'보상 후보'})).getAllByRole('button')[0]);
  click('교체하기');
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'0'}});
  expect(screen.getByRole('alert').textContent).toContain('굳은 축의 매듭');
  click('교체 확정');
  click('다시 고르기');
  expect(choose).not.toHaveBeenCalled();
  click(/전용기 유지/);
  expect(choose.mock.calls[0][0].kind).toBe('hingeRing');
  expect(choose.mock.calls[0][0].replace).toBeUndefined();
});
