import { beforeAll, expect, it } from 'vitest';
import { createBattle, commitTurn } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { castArt } from '../../src/melee/art/cast.js';
import { loadFlow } from '../../src/melee/art/flow.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';
import { blowsFor } from '../../src/melee/stage/action-stage-model.js';

const arts = {};
beforeAll(async () => { for (const id of ['hero', 'liv']) arts[id] = (await loadFlow(castArt(id))).art; });
const ROW = ['high', 'mid', 'low'];

it('has a big swing for a parry and a smaller brace for a guard at every height', () => {
  for (const a of Object.values(arts)) for (const row of ROW) {
    expect(a.catches[row].parry).toHaveLength(2); // 번갈아 쓴다
    expect(a.catches[row].guard).toHaveLength(1);
    expect(a.catches[row].precise).toHaveLength(2); // 정밀 패링은 가시와 사슬을 두른다
    for (const m of [...a.catches[row].parry, ...a.catches[row].guard, ...a.catches[row].precise]) {
      for (const beat of ['wind', 'cut']) expect(a.clip(`hero-reel-${m.name}-${beat}`).row, m.name).toBe('flow');
      expect(a.contactMarks[`hero-reel-${m.name}-cut`]).toHaveLength(2);
    }
    const parry = Math.min(...a.catches[row].parry.map(m => a.clip(`hero-reel-${m.name}-cut`).total));
    expect(parry).toBeGreaterThan(a.clip(`hero-reel-${a.catches[row].guard[0].name}-cut`).total);
  }
  expect(castArt('sera').catches).toBeFalsy();
});

it('changes only the drawing: every hit, arrow and number keeps its beat, over many real turns', () => {
  const seen = new Set();
  let extra = 0, shots = 0;
  for (const fighter of ['hero', 'liv']) for (const startDistance of ['far', 'mid', 'close']) for (let seed = 1; seed <= 14; seed++) {
    let state = createBattle(seed, { fighter, startDistance });
    for (let k = 0; k < 3 && state.phase === 'plan'; k++) {
      const a = arts[fighter], { state: next, events } = commitTurn(state, STRATEGIES.greedy(state));
      const run = more => compileTurn(events, { overlap: true, cutChain: fighter, cutFighter: fighter, exchangeMoves: a.exchangeMoves, liveDefense: a.liveDefense, whirl: a.whirl, doctrineArt: true,
        masteryMotion: a.masteryMotion, drawnCuts: a.drawnCuts, filmTechniques: a.filmTechniques, plunge: a.plunge, sprint: a.sprint, slip: a.slip, ...more });
      const id = `${fighter} ${startDistance} ${seed}.${k}`, now = run({ guardFilms: a.catches }), old = run({});
      const beat = s => s.cues.filter(c => ['contact', 'hp', 'number', 'dash', 'arrow', 'ordnance', 'cutPass', 'outline', 'camera', 'result'].includes(c.type)).map(c => [c.type, c.t]);
      expect(beat(now), id).toEqual(beat(old));
      expect(now.duration).toBe(old.duration);
      expect(run({ guardFilms: a.catches, reducedMotion: true }).cues.some(c => c.film)).toBe(false);
      const poses = now.cues.filter(c => c.type === 'pose' && c.actor === 'hero');
      for (const c of now.cues.filter(c => c.type === 'contact')) {
        if (!['guard', 'parry'].includes(c.kind) || c.ground || c.pierceGuard) { expect(!!c.film, id).toBe(false); continue; }
        shots++;
        const at = poses.filter(p => p.t <= c.t).at(-1); // 닿는 순간의 자세
        expect(at.pose, id).toBe(c.contactPose);
        expect(at.pose).toContain(`${c.kind === 'guard' ? 'brace' : c.precise ? 'charm' : 'swat'}-${ROW[Math.floor(c.zone / 3)]}`);
        expect(at.t).toBe(c.t);
        seen.add(fighter + at.pose);
        const shot = now.cues.find(x => ['arrow', 'ordnance'].includes(x.type) && !x.back && x.shot === c.shot);
        if (shot) expect(shot.contactPose).toBe(c.contactPose); // 화살도 같은 날을 향한다
      }
      const time = s => turnClock(s).time(s.duration);
      extra += time(now) - time(old);
      state = next;
    }
  }
  expect(seen.size).toBeGreaterThan(12);
  expect(extra / shots).toBeGreaterThan(.13); // 한 발마다 조금 느리게 (작가 확정: 0.2초쯤)
  expect(extra / shots).toBeLessThan(.25);
});

it('keeps the big gold arc off the painted one, and marks a guard with a small light', () => {
  const at = { ward: { x: 1, y: 2 } };
  expect(blowsFor({ type: 'contact', kind: 'parry', film: {} }, at)[0].kind).toBe('swat');
  expect(blowsFor({ type: 'contact', kind: 'guard', film: {} }, at)[0].kind).toBe('brace');
  expect(blowsFor({ type: 'contact', kind: 'parry' }, at)[0].kind).toBe('parry');
});
