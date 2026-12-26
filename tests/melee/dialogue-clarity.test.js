import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STORY_START, advanceStory, gateStoryScene, storyScene } from '../../src/melee/campaign/gate-story.js';
import { egoExchange, egoOpening } from '../../src/melee/campaign/ego-gate.js';
import { FIGHT_CUES, gateVoices, afterOrders, lessonCoach, trustLine } from '../../src/melee/ui/order-dialogue.js';
import { gateTurns } from '../../src/melee/ui/gate-speech.js';
import { gateLessons } from '../../src/melee/campaign/gate-prologue.js';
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
    expect(seen.answer).toMatch(/묶인 줄이 저 위에 있는 종으로 이어져.*종이 울리면.*몸이 굳어/);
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

// 처음 하는 사람은 환영에서 바로 문 앞에 선다. 앞 장면(깨어남, 흰 선, 화살촉)을 하나도 못 본 채로 끝까지 따라올 수 있어야 한다.
function fromTheDoor(fighter, ego, response) {
  const at = ego ? egoOpening : storyScene, scenes = [];
  let state = { ...STORY_START, node: 'door' };
  for (const id of [response, 'latch', 'approach']) { scenes.push({ id: state.node, ...at(state, fighter) }); state = advanceStory(state, id, fighter); }
  if (ego) for (const step of ['face', 'wound', 'gap', 'ankle', 'secured', 'reunion', 'map'])
    for (const echo of step === 'ankle' ? ['hurt', 'refused', 'held', 'trusted'] : ['held']) scenes.push({ id: step, ...egoExchange(step, state, fighter, echo, '복부') });
  else for (const [i, secured] of [[0], [1], [2], [3], [3, true], [4], [5]]) scenes.push({ id: i + (secured ? '-secured' : ''), ...gateStoryScene(i, state, fighter, secured) });
  return scenes;
}
const PATHS = ['hero', 'liv'].flatMap(f => [true, false].flatMap(ego => ['knock', 'water'].map(r => [f, ego, r])));
const words = scene => [scene.title, scene.chapter, scene.sound, ...scene.lines.map(l => l[1]), ...(scene.actions?.map(a => a.label) ?? [scene.action])].join(' ');

describe('chapter one can be followed by someone who has never played', () => {
  it.each(PATHS)('%s (ego %s, %s): one word per thing, and no word is used before it is explained', (fighter, ego, response) => {
    const scenes = fromTheDoor(fighter, ego, response), all = scenes.map(words);
    // 설명 없이 나오던 말들. 물건 이름은 문, 줄, 종, 활 든 사람(저 사람)뿐이다
    for (const text of all) expect(text).not.toMatch(/종줄|망루|빗장|걸쇠|쇠고리|종추|사선|쪽문|시위|스무 걸음|명부|문설주|패링|밀착|가드|예약|연사|사수/);
    const first = pattern => all.findIndex(text => pattern.test(text));
    expect(first(/줄이 저 위에 있는 종으로/)).toBe(first(/줄[이을만]/)); // 줄은 종과 함께 처음 나온다
    expect(first(/몸이 굳어/)).toBeLessThan(first(/활/));
    expect(first(/저 사람이 종을 지키고/)).toBeLessThan(first(/멈춰! 더 다가오면/));
    expect(first(/발목에도 줄이 묶여/)).toBeLessThan(first(/줄을 끊어도|줄만 끊|이제 끊어도/));
    if (fighter === 'liv') expect(all[first(/나루/)]).toMatch(/나랑 배를 타던 사람/);
  });

  it.each(PATHS)('%s (ego %s, %s): each page is one short thought from one person', (fighter, ego, response) => {
    for (const scene of fromTheDoor(fighter, ego, response)) for (const turn of gateTurns(scene.lines)) {
      expect((turn.text ?? '').length, turn.text).toBeLessThanOrEqual(64);
      expect((turn.text ?? '').split(/[.!?…]+ /).length, turn.text).toBeLessThanOrEqual(4);
    }
  });

  it.each(['hero', 'liv'])('%s: every fight says which button to press, in the words on the button', fighter => {
    const cues = FIGHT_CUES[fighter];
    const press = fighter === 'liv' ? ['‘괜찮아, 쳐’', '‘괜찮아, 쳐’', null, '‘괜찮아, 쳐’'] : ['‘몸부터 지켜’', '‘몸부터 지켜’', null, '‘네가 정해’'];
    press.forEach((word, i) => (word ? expect(cues[i]).toContain(word + '를 눌러') : expect(cues[i]).toMatch(/직접 골라/)));
    for (const text of [...cues, ...Object.values(gateVoices[fighter])]) expect(text).not.toMatch(/전용기|일섬|턴|가드|종줄|쪽문|촉/);
    for (const lesson of gateLessons(fighter)) expect(lesson.cue + lesson.title + lesson.retry).not.toMatch(/CONNECT|예약|관통|패링|밀착|연사|촉|합/);
  });

  it('coaches the live fight with a button to press, and never blames the player for being refused', () => {
    expect(lessonCoach({ volley: { kind: 'heavy' }, word: '몸부터 지켜' })).toMatchObject({ head: '이번엔 많이 맞아요', sub: '‘몸부터 지켜’를 누르세요' });
    expect(lessonCoach({ volley: { kind: 'safe' }, word: null, choose: '무슨 말을 해 줄까요?' }).sub).toBe('무슨 말을 해 줄까요?');
    expect(lessonCoach({ note: { tone: 'refuse' } }).sub).toContain('괜찮아요');
    const refused = { order: 'hold', delta: .05, decision: { right: 'hold', refused: { reason: 'scorn' } } };
    expect(trustLine([refused, refused], 'hero')).toMatch(/말을 안 들었지만, 맞는 말.*올랐어요/);
    expect(trustLine([{ order: 'free', delta: -.2, decision: { right: 'press' } }], 'hero')).toMatch(/다시 쌓으면 돼요/);
  });
});

it('uses one word for one thing in the campaign and rules', () => {
  const read = f => readFileSync('src/melee/' + f, 'utf8');
  for (const f of ['engine/plan.js', 'engine/capstones.js']) expect(read(f)).not.toContain('지면 공격');
  // 나루 is a person. A landing is 선착장 or 나루터.
  for (const f of ['campaign/route-lore.js', 'campaign/bonds.js', 'campaign/fire-stories.js']) expect(read(f)).not.toMatch(/종 없는 나루'|숨은 나루가|나루에 묶어/);
  expect(read('ui/OrderLesson.jsx')).not.toMatch(/두 합|첫 합|둘째 합/);
});
