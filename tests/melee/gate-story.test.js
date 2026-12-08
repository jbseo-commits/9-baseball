import { describe, expect, it } from 'vitest';
import { advanceStory, gateStoryScene, STORY_START, storyMemories, storyScene } from '../../src/melee/campaign/gate-story.js';
import { FIGHTERS } from '../../src/melee/engine/fighters.js';

const walk = (ids, fighter = 'hero') => ids.reduce((state, action) => advanceStory(state, action, fighter), STORY_START);

describe('lived gate opening', () => {
  it.each(FIGHTERS)('starts $id at awakening and makes their own weapon the first physical action', ({ id, weapon }) => {
    expect(storyScene(STORY_START, id).shot).toBe('wake');
    const hands = walk(['breathe'], id);
    expect(storyScene(hands, id).actions[0].label).toBe(({ hero: '장검을 쥔다', karna: '양손 갈고리 도끼를 쥔다', sera: '방패와 짧은 검을 쥔다', ines: '쌍단검을 쥔다', liv: '갈고리 장병기를 쥔다' })[id]);
    expect(gateStoryScene(3, STORY_START, id).lines[0][1]).toContain(weapon);
  });
  it('gives all five fighters distinct openings, combat chapters and resolutions', () => {
    const openings = FIGHTERS.map(({ id }) => storyScene(STORY_START, id).title);
    expect(new Set(openings).size).toBe(FIGHTERS.length);
    for (const index of [0, 1, 2, 3, 4, 5]) {
      const chapter = FIGHTERS.map(({ id }) => gateStoryScene(index, STORY_START, id, true));
      expect(new Set(chapter.map(({ title }) => title)).size).toBe(FIGHTERS.length);
      expect(new Set(chapter.map(({ action }) => action)).size).toBe(FIGHTERS.length);
    }
  });
  it.each(FIGHTERS.flatMap(({ id }) => ['water', 'knock'].map((response) => [id, response])))('remembers %s / %s in the immediate reply, battle interval and reunion', (id, response) => {
    const reply = walk(['breathe', 'take', 'arrows', 'listen', response], id);
    expect(reply).toMatchObject({ node: 'answer', response, discoveries: ['arrows'] });
    expect(storyMemories(reply)).toHaveLength(2);
    const text = (scene) => scene.lines.map(([, line]) => line).join(' ');
    expect(text(storyScene(reply, id))).toContain(response === 'water' ? '고마워' : '들었어');
    expect(text(gateStoryScene(1, reply, id))).toContain(response === 'water' ? '물병' : '똑, 똑');
    expect(text(gateStoryScene(4, reply, id))).toContain(response === 'water' ? '빈 물병' : '똑, 똑');
    expect(walk(['breathe', 'take', 'arrows', 'listen', response, 'latch', 'approach'], id).node).toBe('battle');
  });
  it('allows one observation, both, or following the living voice without exhausting a checklist', () => {
    expect(walk(['breathe', 'take', 'door']).node).toBe('door');
    expect(walk(['breathe', 'take', 'marks', 'listen']).discoveries).toEqual(['marks']);
    expect(walk(['breathe', 'take', 'arrows', 'look-back', 'listen']).discoveries).toEqual(['arrows', 'marks']);
    const inspected = walk(['breathe', 'take', 'marks', 'look-arrows', 'look-back']);
    expect(inspected.discoveries).toEqual(['marks', 'arrows']);
    expect(storyScene(inspected).actions).toHaveLength(1);
  });
  it('ignores illegal and stale actions instead of skipping scenes or duplicating facts', () => {
    expect(advanceStory(STORY_START, 'water')).toBe(STORY_START);
    const step = walk(['breathe']);
    expect(advanceStory(step, 'breathe')).toBe(step);
    const battle = walk(['breathe', 'take', 'door', 'knock', 'latch', 'approach']);
    expect(advanceStory(battle, 'breathe')).toBe(battle);
    expect(STORY_START).toEqual({ node: 'wake', discoveries: [], response: null });
  });
});
