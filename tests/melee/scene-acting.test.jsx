// @vitest-environment happy-dom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { afterAction } from '../../src/melee/ui/WorldLore.jsx';
import { GateMemory } from '../../src/melee/ui/GateMemory.jsx';
import { ReturnBook } from '../../src/melee/ui/ReturnBook.jsx';
import { gateMemory } from '../../src/melee/campaign/gate-memories.js';
import { fireById } from '../../src/melee/campaign/fire-talk.js';
import { openingSounds, posterTime, watchpostAt } from '../../src/melee/art/opening-story.js';
import { listeningAt } from '../../src/melee/art/gate-passage.js';
import { bossBeat, bossCues, bossLights, twinStrike, twinEcho } from '../../src/melee/art/boss-overture.js';
import { towerMarks, towerCall } from '../../src/melee/ui/Watchtower.jsx';
import { ferryBeat } from '../../src/melee/art/ferry.js';

afterEach(cleanup);
const tap = name => fireEvent.click(screen.getByRole('button', { name }));
const voices = () => [...document.querySelectorAll('dialog .voice-ink b')].map(el=>el.textContent);

it('leaves time after the impact and rebound before telling the law', () => {
  const [, [floor]] = openingSounds.bell;
  const [, stillness, law] = afterAction.bell;
  expect(stillness).toBeGreaterThan(Math.max(floor+400,posterTime.bell));
  expect(law-stillness).toBeGreaterThan(1200);
  const [tight,cue] = openingSounds.road.at(-1);
  expect(cue).toBe('rope');
  expect(watchpostAt(tight,232,320).taut).toBe(true);
  expect(afterAction.road[1]).toBeGreaterThan(tight);
});

it('attaches the cuff to the raised foot instead of leaving it on the coping', () => {
  for (const [w,h] of [[232,320],[580,170]]) {
    const at = ms => watchpostAt(ms,w,h);
    const step = at(2530);
    expect(step.frame.i).toBe(3);
    expect(step.anchorX).toBeGreaterThanOrEqual(step.pos-58*step.scale);
    expect(step.tieY).toBeLessThan(at(2750).tieY-4);
    expect(step.tieX-step.x).toBeCloseTo(60*step.scale,0);
  }
});

it('holds the glance until the third knock, then turns from the listener toward the axle', () => {
  const at = time => listeningAt(time,3.4,'knock');
  for(const mark of [0,.22,.85]) {
    expect(at(mark)).toMatchObject({ jolt:true, turn:false });
    expect(at(mark+.14).jolt).toBe(false);
  }
  expect(at(1.45).turn).toBe(true);
  expect(at(3.3)).toMatchObject({ turn:false, pose:'empty-hand', blade:false });
  expect(at(3.6).blade).toBe(true);
  expect(listeningAt(.85,3,'water')).toMatchObject({ pose:'bottle', jolt:false });
});

it('visibly attributes the three tower turns and takes the shot away on the next page', () => {
  const run = { fighter:'hero', index:0 };
  const { prose } = gateMemory(run).scenes[1];
  const { answer, warning } = towerMarks(prose);
  expect(answer).toBeGreaterThan(towerCall+1000);
  expect(warning).toBeGreaterThan(answer+400);
  render(<GateMemory run={run} intro />);
  tap('검은 검사의 기억');
  tap('다음');
  expect(document.querySelector('.tower-duel')).toBeTruthy();
  expect(voices()).toEqual(['관문의 사수','검은 검사','관문의 사수']);
  tap('다음');
  expect(document.querySelector('.tower-duel')).toBeNull();
});

it('the high hammer pose meets both tolls, then returns to rest', () => {
  const id='BELL-B01';
  expect(bossCues(id).sound).toContainEqual([twinStrike,'twinWheel']);
  expect(twinEcho-twinStrike).toBe(380);
  for(const at of [twinStrike,twinEcho]) {
    expect(bossBeat(id,at-1)).toBe(2);
    expect(bossBeat(id,at)).toBe(3);
  }
  expect(bossBeat(id,2300)).toBe(0);
});

it('the ferry keeps both people and both fares on the same bank through a saved answer', () => {
  const talk=fireById('liv','fare');
  const memory={ returns:4, kept:[], last:null, talks:[{ id:'fare', at:4, pick:0 }] };
  render(<ReturnBook fighter="liv" memory={memory} muted talk={talk} />);
  tap('귀환록');
  const river=document.querySelector('.fare-stage');
  expect(river.dataset.place).toBe('causeway');
  tap('다음');
  expect(document.querySelector('.fare-stage')).toBe(river);
  expect(document.querySelector('.return-yeon')).toBeNull();
  expect(voices()).toEqual(['리브','연','리브']);
  expect(screen.queryByText(talk.answers[0].later)).toBeNull();
  tap('이전');
  expect(voices()).toEqual(['연']);
  expect(document.querySelector('.fire-answers')).toBeNull();
});

it('only the first answer transfers one stone, and holds both palms until contact', () => {
  expect(ferryBeat(0,undefined,1660)).toMatchObject({detail:true,stones:2});
  expect(ferryBeat(1,0,934)).toMatchObject({reach:1,stones:2});
  expect(ferryBeat(1,0,935)).toMatchObject({reach:1,stones:1});
  expect(ferryBeat(1,1,935)).toMatchObject({reach:0,stones:2,gesture:'receive'});
  expect(ferryBeat(2,0,0).moored).toBe(true);
});

it('paints two contacts and their reflected rings using elapsed time, not the atlas index', () => {
  const impacts=[], rings=[];
  const g = {
    save(){}, restore(){}, translate(){}, clearRect(){}, drawImage(){}, beginPath(){},
    fill(){}, stroke(){},
    ellipse(x,y){ if(y===150) rings.push(x); },
    createRadialGradient(){ return {addColorStop(){}}; },
    fillRect(x,y,w,h){ if (this.fillStyle==='#fff4ce' && w===5 && h===5) impacts.push([x+2,y+2]); },
  };
  const paint = ms => bossLights(g,'BELL-B01',bossBeat('BELL-B01',ms),ms);
  paint(twinStrike-1);
  expect(impacts).toEqual([]);
  paint(twinStrike);
  paint(twinEcho);
  expect(impacts).toEqual([[55,64],[115,89]]);
  expect(rings).toEqual([55,55,115]);
});

it.each([['hero',0,'연'], ['hero',1,'연'], ['liv',0,'행렬장']])(
  'credits the person answering the letter at the fire (%s, %i)', (fighter,pick,speaker) => {
    const talk = fireById(fighter,'ash');
    const memory = { returns:4, kept:[], last:null, talks:[{ id:'ash', at:4, pick }] };
    render(<ReturnBook fighter={fighter} memory={memory} muted talk={talk} />);
    tap('귀환록');
    expect(voices()).toEqual(['행렬장의 전갈']);
    tap('다음');
    expect(voices().at(-1)).toBe(speaker);
  },
);
