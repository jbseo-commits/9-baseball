import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STORY_START, advanceStory, storyScene } from '../../src/melee/campaign/gate-story.js';
import { egoExchange, egoOpening } from '../../src/melee/campaign/ego-gate.js';
import { gateVoices, afterOrders } from '../../src/melee/ui/order-dialogue.js';
import { regionCut } from '../../src/melee/campaign/world-lore.js';

// What a first-time reader must be told, in the order the scenes are played.
function opening(fighter, ego, response = 'knock') {
  const scene = ego ? egoOpening : storyScene;
  let state = STORY_START;
  const seen = {};
  for (const id of ['breathe', 'take', 'door', response, 'latch', null]) {
    seen[state.node] = scene(state, fighter).lines.map(([, line]) => line).join(' ');
    if (id) state = advanceStory(state, id, fighter);
  }
  return { seen, state };
}
const round = extra => ({ order: 'free', taken: 0, dealt: 0, sync: 0, decision: { refused: null, held: [], active: [], ...extra } });

describe('the gate can be followed on a first reading', () => {
  it.each(['hero', 'liv'])('%s: the player learns whose hands these are and that a thought gets through', fighter => {
    for (const response of ['knock', 'water']) {
      const { seen } = opening(fighter, true, response);
      expect(seen.wake).toMatch(/처음 보는 사람의 눈/);
      expect(seen.weapon).toMatch(/이 사람 마음대로/);
      expect(seen.door).toMatch(/내 목소리는 안 나온다/);
      expect(seen.answer).toMatch(/내 생각이 닿는다/);
    }
  });

  it.each([['hero', true], ['hero', false], ['liv', true], ['liv', false]])('%s (ego %s) hears the rule of the bell before anyone fires', (fighter, ego) => {
    const { seen } = opening(fighter, ego);
    expect(seen.answer).toMatch(/종이 울리면 스무 걸음 안/);
    expect(seen.answer.indexOf('종줄')).toBeLessThan(seen.answer.indexOf('굳어'));
  });

  it('Liv names Naru as someone she waits for, walked with and sailed with, without fixing who they are to each other', () => {
    const { seen } = opening('liv', true);
    expect(seen.wake).toMatch(/나루야.*돌아온다고 했어.*찾으러 갈게/);
    expect(seen.courtyard).toMatch(/나루랑 나란히.*나루 발자국만/);
    expect(afterOrders('liv', [round()], 'knock')).toContain('나루');
    expect(gateVoices.liv.question).toBe('나루가 누구야?');
    expect(gateVoices.liv.memory).toMatch(/같이 배를 타던 사람/);
    const all = Object.values(seen).join(' ') + gateVoices.liv.memory;
    expect(all).not.toMatch(/동생|언니|누이|연인|가족|유품/);
  });

  it('tells the player which word answers each habit before it is needed', () => {
    for (const key of ['together', 'trust', 'skip']) {
      expect(gateVoices.liv[key]).toContain('‘괜찮아, 쳐’');
      expect(gateVoices.hero[key]).toContain('‘몸부터 지켜’');
    }
  });

  it('keeps Yeon casual with the swordswoman and polite with Liv, from the door to the bridge', () => {
    for (let act = 0; act < 3; act++) {
      const stop = { act, index: 0, region: { id: ['BELL', 'KILN', 'ASH'][act], name: '', zone: '', worldLink: '' } };
      expect(regionCut(stop, null, 'liv').goal.voice[1]).toMatch(/(요|세요)\.$/);
      expect(regionCut(stop, null, 'hero').goal.voice[1]).not.toMatch(/요\.$/);
    }
    const { state } = opening('liv', true);
    for (const step of ['face', 'ankle', 'secured']) {
      for (const [who, line] of egoExchange(step, state, 'liv', 'held').lines) if (who === 'yeon') expect(line).toMatch(/요[.!]/);
    }
  });
});

it('uses one word for one thing in the campaign and rules', () => {
  const read = f => readFileSync('src/melee/' + f, 'utf8');
  for (const f of ['engine/plan.js', 'engine/capstones.js']) expect(read(f)).not.toContain('지면 공격');
  // 나루 is a person. A landing is 선착장 or 나루터.
  for (const f of ['campaign/route-lore.js', 'campaign/bonds.js', 'campaign/fire-stories.js']) expect(read(f)).not.toMatch(/종 없는 나루'|숨은 나루가|나루에 묶어/);
  expect(read('ui/OrderLesson.jsx')).not.toMatch(/두 합|첫 합|둘째 합/);
});
