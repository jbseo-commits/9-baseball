import { describe, expect, it, vi } from 'vitest';
import { compileTurn, frozenBefore } from '../../src/melee/stage/timeline.js';
import { turnClock } from '../../src/melee/stage/turn-clock.js';
import { MeleeStage, queueStrikes } from '../../src/melee/stage/stage.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { ClipClock } from '../../src/melee/stage/clip-clock.js';
import { createFrame, createFx } from '../../src/vendor/pixelfx/core/index.js';
import { catchSpray, strikeThrough } from '../../src/melee/stage/clash-fx.js';

const volley = distance => ({ type: 'volley', distance, turn: 1 });
const shot = (kind, index = 0, extra = {}) => ({
  type: 'shot', index, kind, zone: [2, 6, 2][index], profile: 'rush',
  enemyDamage: kind === 'parry' ? 16 : 0, playerDamage: kind === 'hit' ? 6 : 0,
  playerHp: 100, enemyHp: 72 - (index + 1) * 16, ...extra,
});
const turn = { type: 'turn' };
const clockFor = events => {
  const script = compileTurn(events);
  const clock = turnClock(script);
  return { script, clock, first: type => script.cues.find(c => c.type === type) };
};

describe('battle tempo', () => {
  it('shortens the draw and return to plan while preserving an incoming arrow and the parry stop', () => {
    const { script, clock, first } = clockFor([volley('far'), shot('parry', 0, { precise: true }), turn]);
    const flight = first('arrow'), contact = first('contact');
    expect(clock.time(contact.t)).toBeLessThan(.48);
    expect(clock.time(contact.t) - clock.time(flight.t)).toBeCloseTo(flight.dur);
    expect(clock.time(contact.t + .15) - clock.time(contact.t)).toBeCloseTo(.15);
    expect(clock.time(script.duration)).toBeLessThan(script.duration * .64);
    const plan = script.cues.find(c => c.type === 'camera' && c.mode === 'plan');
    expect(clock.time(script.duration) - clock.time(plan.t)).toBeLessThan(.2);
  });

  it('compresses gaps in a three-hit exchange but keeps a readable charged shot and every HP cue', () => {
    const { script, clock } = clockFor([volley('close'), shot('parry'), shot('parry', 1, { red: true, precise: true }),
      shot('parry', 2), turn]);
    const cues = script.cues;
    const charge = cues.find(c => c.id === 'charge'), red = cues.find(c => c.type === 'arrow' && c.red);
    expect(clock.time(red.t) - clock.time(charge.t)).toBeGreaterThan(.3);
    const marks = cues.filter(c => ['contact', 'hp'].includes(c.type));
    expect(marks.map(c => c.type)).toEqual(['contact', 'hp', 'contact', 'hp', 'contact', 'hp']);
    expect(clock.time(script.duration)).toBeLessThan(script.duration * .68);
    for (const speed of [1, 2]) for (const hz of [20, 30, 60, 120]) {
      let t = 0;
      const seen = [];
      for (let i = 0; t < script.duration && i < 1000; i++) {
        const next = clock.advance(t, speed / hz);
        expect(clock.time(next) - clock.time(t)).toBeCloseTo(speed / hz, 8);
        seen.push(...marks.filter(c => c.t > t && c.t <= next));
        t = next;
      }
      expect(seen).toEqual(marks);
    }
  });

  it('keeps the finisher charge in sync and spends slow motion only on the fall', () => {
    const { script, clock } = clockFor([volley('close'), shot('parry', 0, { finisher: true, enemyHp: 0 }),
      { type: 'end', result: 'won' }]);
    const at = id => clock.time(script.cues.find(c => c.id === id).t);
    expect(at('finisher') - at('finisherCharge')).toBeCloseTo(.4);
    expect(clock.time(script.duration) - at('victory')).toBeLessThan(1);
    const slash = script.cues.find(c => c.id === 'finisher').t;
    expect(clock.time(slash + .2) - clock.time(slash)).toBeCloseTo(.2);
  });

  it('schedules a sampled hit across rate boundaries and never past the next unpainted pose', () => {
    const sound = { scheduleStrike: vi.fn(() => true) };
    const script = { duration: .6, cues: [{ type: 'sfx', t: .23, id: 'guard' }], freezes: [],
      slows: [{ t: .1, d: .04, k: .5 }] };
    const clock = turnClock(script);
    const stage = { script, sound, turnClock: clock, cueIndex: 0, heroArt: { id: 'hero' }, queuedAudio: new WeakSet() };
    queueStrikes(stage, 0, 1, 1 / 60);
    expect(sound.scheduleStrike).not.toHaveBeenCalled();
    script.cues.unshift({ type: 'pose', actor: 'hero', t: .14 });
    queueStrikes(stage, 0, 2, 1 / 60);
    expect(sound.scheduleStrike).not.toHaveBeenCalled();
    queueStrikes(stage, .14, 2, 1 / 60);
    expect(sound.scheduleStrike.mock.calls[0][1]).toBeCloseTo((clock.time(.23) - clock.time(.14)) / 2);
    queueStrikes(stage, .22, 2, 1 / 60);
    expect(sound.scheduleStrike).toHaveBeenCalledTimes(1);
  });

  it.each(['hero', 'liv'])('%s plants the counter on the drawn edge throughout the stop', id => {
    const heroArt = battleArt(FIGHTER_ART[id]);
    const { script } = clockFor([volley('close'), shot('parry'), turn]);
    const start = script.cues.find(c => c.pose === 'hero-counter').t;
    const hit = script.cues.find(c => c.type === 'outline').t;
    const actor = t => t - frozenBefore(script, t);
    const clip = new ClipClock(heroArt);
    clip.set('hero-counter', actor(start));
    clip.tick(actor(start + .055));
    expect(clip.cur.i).toBe(1);
    for (const at of [hit, hit + .05]) {
      clip.tick(actor(at));
      expect(clip.cur).toEqual({ row: 'riposte', i: 2 });
      const hero = { pose: clip.pose, world: (x, y) => [x, y] };
      const stage = { hero, heroArt, distance: 'close', archerPoint: () => 'chest' };
      const point = MeleeStage.prototype.counterPoint.call(stage, actor(at));
      expect(point).toEqual(heroArt.cells[22].edges[0]);
      stage.distance = 'far';
      expect(MeleeStage.prototype.counterPoint.call(stage, actor(at))).toBe('chest');
    }
  });

  it('keeps guards, parries, sword and hook counter sprays distinct and short', () => {
    const inks = [[catchSpray, {}], [catchSpray, { parry: true }], [strikeThrough, {}], [strikeThrough, { hook: true }]];
    const shapes = inks.map(([module, opts]) => {
      const fx = createFx(module, { x: 48, y: 70, ...opts });
      const frame = createFrame(200, 140);
      fx.update(.045);
      fx.draw(frame);
      expect(frame.light.some(Boolean)).toBe(true);
      fx.update(.18);
      expect(fx.done()).toBe(true);
      return frame.color.reduce((sum, v, i) => v ? sum + i : sum, 0);
    });
    expect(new Set(shapes).size).toBe(4);
  });
});
