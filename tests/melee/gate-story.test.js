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
    // 검사와 리브는 처음 하는 사람이 고른다. 제목과 단추는 멋보다 뜻이 먼저라 같은 말을 써도 된다. 대사는 서로 다르다
    for (const index of [0, 1, 2, 3, 4, 5]) {
      const chapter = FIGHTERS.map(({ id }) => gateStoryScene(index, STORY_START, id, true));
      expect(new Set(chapter.map(({ title }) => title)).size).toBeGreaterThanOrEqual(FIGHTERS.length - 1);
      if (index) expect(new Set(chapter.map(scene => JSON.stringify(scene.lines))).size).toBe(FIGHTERS.length);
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

describe('gate prologue setup and payoff', () => {
  const text = (scene) => scene.lines.map(([, line]) => line).join(' ');
  it.each(FIGHTERS)('$id is told by the archer on screen why the first arrow comes', ({ id }) => {
    expect(gateStoryScene(0, STORY_START, id).lines[0]).toEqual(['archer', '멈춰! 더 다가오면 쏜다.']);
  });
  it.each(FIGHTERS)('$id closes in to arm length with a correct particle', ({ id, weapon }) => {
    const line = gateStoryScene(3, STORY_START, id).lines[0][1];
    expect(line).toContain('이제 한 걸음 앞이다.');
    expect(line).toMatch(new RegExp(`${weapon}(이|가) 닿는다`));
    expect(line).toContain(({ hero: '장검이', karna: '도끼가', sera: '짧은 검이', ines: '쌍단검이', liv: '장병기가' })[id]);
  });
  it.each(FIGHTERS)('$id ends on what the player looked at and how they answered the door', ({ id }) => {
    const ending = (ids) => gateStoryScene(5, walk(ids, id), id).lines.at(-1)[1];
    expect(ending(['breathe', 'take', 'marks', 'listen', 'knock'])).toContain('흰 선보다 높았다');
    expect(ending(['breathe', 'take', 'arrows', 'listen', 'knock'])).toContain('한 걸음 앞에 꺾여');
    expect(ending(['breathe', 'take', 'arrows', 'look-back', 'listen', 'water'])).toContain('흰 선보다 높았다');
    expect(ending(['breathe', 'take', 'door', 'water'])).toContain('숨소리 하나가 더');
  });
  it.each(FIGHTERS)('$id sees the wall text and the range mark it pays off', ({ id }) => {
    expect(storyScene(walk(['breathe', 'take', 'marks'], id), id).title).toBe('장날에도 고개를 들지 마시오.');
    expect(storyScene(walk(['breathe', 'take', 'arrows'], id), id).lines[0][1]).toMatch(/스무 걸음|경비대/);
  });
  it.each(['hero', 'liv'])('explains both risks without optional clues and pays off the shackle for %s', (id) => {
    const reply = walk(['breathe', 'take', 'door', 'water'], id);
    expect(text(storyScene(reply, id))).toMatch(/줄.*종으로 이어져.*종이 울리면.*몸이 굳/);
    expect(text(storyScene({ ...reply, node: 'warning' }, id))).toMatch(/저 사람이 종을 지키고.*활을 쏴.*(저 줄만 풀면.*옆까지|옆까지.*줄도 풀고)/);
    const ankle = gateStoryScene(2, reply, id);
    expect(ankle.shot).toBe('ankle');
    expect(ankle.lines[0][0]).toBe('archer');
    expect(text(ankle)).toMatch(/발목에도 줄.*움직여도 종/);
    expect(text(gateStoryScene(3, reply, id, true))).toMatch(/줄을 끊어도 종이 안 울려.*한 발 남았어/);
    expect(text(gateStoryScene(5, reply, id))).toMatch(/쌍종.*종이 두 개.*멈추러/);
  });
  it('carries Liv’s question about the missing passenger into the map instead of promising another landing', () => {
    expect(text(storyScene(STORY_START, 'liv'))).toContain('나루야');
    expect(text(gateStoryScene(4, STORY_START, 'liv'))).toContain('마지막 배');
    expect(text(gateStoryScene(5, STORY_START, 'liv'))).toContain('나루야');
  });
  it('lets the hero carry the door choice into the parting words', () => {
    expect(text(gateStoryScene(5, walk(['breathe', 'take', 'door', 'water']), 'hero'))).toContain('물부터 건네');
    expect(text(gateStoryScene(5, walk(['breathe', 'take', 'door', 'knock']), 'hero'))).toContain('먼저 두드려');
  });
  it('keeps chapter-1 narrative continuity for launch fighters (hero and liv) through prologue into camp', () => {
    const heroWake = text(storyScene(walk(['breathe'], 'hero'), 'hero'));
    expect(heroWake).toContain('내 손이 아니야');
    expect(heroWake).toContain('손이 저절로 무기를');
    expect(text(gateStoryScene(4, walk(['breathe', 'take', 'door', 'knock'], 'hero'), 'hero'))).toContain('기사단');
    const livOpening = ['wake', 'weapon', 'courtyard', 'warning'].map((node) => text(storyScene({ ...STORY_START, node }, 'liv'))).join(' ');
    expect(storyScene(walk(['breathe'], 'liv'), 'liv').chapter).toBe('나루가 묶어 준 것');
    expect(livOpening).toContain('불이 꺼지기 전에 돌아온다고 했어');
    expect(livOpening).toContain('나루');
    expect(livOpening).toContain('나랑 배를 타던 사람');
    expect(livOpening).not.toMatch(/나룻배|뱃사공/);
    expect(text(gateStoryScene(4, walk(['breathe', 'take', 'door', 'water'], 'liv'), 'liv'))).toMatch(/이송 기록.*이름이 없고 도장만.*나루 물건에 있는/);
    expect(text(gateStoryScene(5, walk(['breathe', 'take', 'door', 'water'], 'liv'), 'liv'))).toContain('나루야, 조금만 기다려');
  });
  it('gives every fighter a non-leaked weapon chapter and a living voice bridge into the door scene', () => {
    const weaponChapters = FIGHTERS.map(({ id }) => storyScene(walk(['breathe'], id), id).chapter);
    expect(new Set(weaponChapters).size).toBe(FIGHTERS.length);
    for (const { id } of FIGHTERS) {
      if (id !== 'hero') expect(storyScene(walk(['breathe'], id), id).chapter).not.toBe('낯선 몸');
      const courtyardSpeakers = storyScene(walk(['breathe', 'take'], id), id).lines.map(([who]) => who);
      expect(courtyardSpeakers, `${id} courtyard`).toContain('voice');
    }
  });
  it('fixes closed-door face, speech-register/double-yeon, sera count, map memo, bell immunity, and marks/reunion staging', () => {
    for (const { id } of FIGHTERS) {
      for (const response of ['water', 'knock']) {
        const reply = walk(['breathe', 'take', 'door', response], id);
        expect(text(storyScene(reply, id)), `${id} answer`).not.toContain('낯선 얼굴');
        // No consecutive yeon lines in exchange 1 or reunion
        for (const idx of [1, 4]) {
          const speakers = gateStoryScene(idx, reply, id).lines.map(([who]) => who);
          for (let i = 1; i < speakers.length; i += 1) {
            expect(speakers[i] === 'yeon' && speakers[i - 1] === 'yeon', `${id} idx=${idx} ${response}`).toBe(false);
          }
        }
      }
      // Keep the established voice of Yeon, including polite replies to Liv.
      const waterReply = walk(['breathe', 'take', 'door', 'water'], id);
      const polite = id !== 'hero';
      expect(text(storyScene(waterReply, id))).toContain(polite ? '고마워요' : '고마워');
      expect(text(gateStoryScene(4, waterReply, id))).toContain(polite ? '돌려드릴게요' : '돌려줄게');
      // Map scene explains Act 2/3 "연의 메모"
      expect(text(gateStoryScene(5, waterReply, id))).toMatch(/앞길 메모|가는 길은 지도에 적어/);
    }
    // Sera reunion aligns with Act 1 main-gate rescue goal
    expect(text(gateStoryScene(4, walk(['breathe', 'take', 'door', 'water'], 'sera'), 'sera'))).toContain('쪽문으로 나온 건 너 하나뿐');
    // Hero marks deepens tally marks and reunion flows yeon -> fighter -> archer
    expect(text(storyScene(walk(['breathe', 'take', 'marks'], 'hero'), 'hero'))).toContain('수십 겹');
    expect(gateStoryScene(4, walk(['breathe', 'take', 'door', 'water'], 'hero'), 'hero').lines.map(([who]) => who)).toEqual(['yeon', 'fighter', 'archer']);
    // Karna and Sera arrows avoid stiff full-weapon template
    expect(text(storyScene(walk(['breathe', 'take', 'arrows'], 'karna'), 'karna'))).not.toContain('이 양손 갈고리 도끼가');
    expect(text(storyScene(walk(['breathe', 'take', 'arrows'], 'sera'), 'sera'))).not.toContain('이 방패와 짧은 검이');
  });
});
