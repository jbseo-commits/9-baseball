import { beforeAll, expect, it } from 'vitest';
import { createBattle, commitTurn } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const arts = {};
beforeAll(async () => { for (const id of ['hero', 'liv']) arts[id] = (await loadFlow(castArt(id))).art; });

function* turns() {
  for (const fighter of ['hero', 'liv']) for (const startDistance of ['far', 'mid', 'close']) for (const seed of [1, 2, 3, 4, 7, 9]) {
    let state = createBattle(seed, { fighter, startDistance });
    for (let k = 0; k < 3 && state.phase === 'plan'; k++) {
      const outcome = commitTurn(state, STRATEGIES.greedy(state)), a = arts[fighter];
      const run = extra => compileTurn(outcome.events, { overlap: true, cutChain: fighter, cutFighter: fighter, exchangeMoves: a.exchangeMoves, liveDefense: a.liveDefense,
        whirl: a.whirl, doctrineArt: true, masteryMotion: a.masteryMotion, drawnCuts: a.drawnCuts, filmTechniques: a.filmTechniques, plunge: a.plunge, sprint: a.sprint, ...extra });
      yield { fighter, startDistance, seed, now: run({ slip: a.slip }), old: run({}), still: run({ slip: a.slip, reducedMotion: true }) };
      state = outcome.state;
    }
  }
}

it('slides out on the caught force without moving a hit, a guard or the end of the turn', () => {
  let slips = 0, close = 0;
  for (const { fighter, startDistance, seed, now, old, still } of turns()) {
    const id = `${fighter} ${startDistance} ${seed}`;
    const beat = s => s.cues.filter(c => ['contact', 'hp', 'number', 'dash', 'arrow', 'ordnance', 'cutPass', 'outline', 'camera'].includes(c.type)).map(c => [c.type, c.t]);
    expect(beat(now), id).toEqual(beat(old));
    expect(now.duration, id).toBe(old.duration);
    expect(still.cues.some(c => c.shape === 'slip' || c.pose === 'hero-slip'), id).toBe(false);
    const contacts = now.cues.filter(c => c.type === 'contact');
    for (const c of now.cues.filter(c => c.shape === 'slip')) {
      slips++;
      if (startDistance === 'close') close++;
      const caught = contacts.findLast(x => x.t < c.t), next = contacts.find(x => x.t > c.t);
      // 패링이거나 마지막 한 발이고, 맞은 뒤나 장판에서는 나오지 않는다
      expect(caught.kind === 'parry' || (!next && caught.kind === 'guard'), id).toBe(true);
      expect(!!caught.ground || !!caught.pierceGuard, id).toBe(false);
      if (next) expect(c.t + c.dur, id).toBeLessThanOrEqual(next.t - .15); // 다음 화살 전에 돌아온다
    }
    // 다음 화살을 막는 준비 자세를 지우지 않는다
    for (const x of contacts.slice(1)) {
      const ready = s => s.cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > x.t - .16 && c.t <= x.t).map(c => c.pose);
      expect(ready(now), id).toEqual(ready(old));
    }
  }
  expect(slips).toBeGreaterThan(20);
  expect(close).toBeGreaterThan(5);
});

it('uses the sent films for both fighters, and leaves a fighter without them alone', () => {
  for (const id of ['hero', 'liv']) {
    expect(arts[id].slip).toBe(true);
    expect(arts[id].clip('hero-slip').row).toBe('flow');
  }
  expect(castArt('sera').slip).toBeFalsy();
});
