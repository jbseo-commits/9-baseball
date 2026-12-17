import { expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { guardLabelY, guardWindows, planPose } from '../../src/melee/stage/guard-motion.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { MeleeStage, W } from '../../src/melee/stage/stage.js';

const shot = (zone, rest = {}) => ({
  type: 'shot', zone, kind: 'guard', profile: 'rush',
  playerHp: 85, enemyHp: 64, playerDamage: 0, enemyDamage: 0, ...rest,
});
const poses = script => script.cues.filter(c => c.type === 'pose' && c.actor === 'hero');
const contacts = script => script.cues.filter(c => c.type === 'contact');
const clock = s => [s.duration, s.freezes, s.slows,
  s.cues.filter(c => ['hp', 'sfx', 'contact', 'arrow', 'ordnance'].includes(c.type))];

it('keeps single and repeated shot numbers clear of the held edge without shifting distant tags', () => {
  const a = { x: 95, y: 93 }, b = { x: 130, y: 93 };
  expect(guardLabelY(108, 97, 10.5, a, b)).toBe(107);
  expect(guardLabelY(79, 91, 19.5, b, a)).toBe(79);
  expect(guardLabelY(140, 98, 10.5, a, b)).toBe(98);
  expect(guardLabelY(100, 122, 10.5, a, b)).toBe(122);
  expect(guardLabelY(94, 88, 10.5, a, { x: 95, y: 80 })).toBe(107);
  const active = { x: 108, y: 107, width: 10.5 };
  expect(guardLabelY(109, 113, 10.5, a, b, active)).toBe(123);
  expect(guardLabelY(109, 103, 10.5, null, null, active)).toBe(91);
  expect(guardLabelY(140, 113, 10.5, a, b, active)).toBe(113);
});

it('holds the rear boot inside a narrow phone for the whole volley without losing the archer', () => {
  const stage = Object.create(MeleeStage.prototype);
  let pan, zoom;
  Object.assign(stage, {
    camera: { mode: 'action', cur: { x: 255, y: 138, z: 1.04 } },
    hero: { view: { x: 118 }, k: 1.25 }, archer: { view: { x: 392, y: 214 }, k: .925 },
    enemyArt: { boundsAt: () => [18, 32, 136, 144] },
    guardWindows: [{ first: 1, last: 2.8 }], shakes: [],
    world: { scale: { set: v => { zoom = v; } }, position: { set: v => { pan = v; } } },
  });
  for (const width of [380, 428]) {
    stage.portraitWidth = width;
    for (const t of [1, 1.6, 2.8]) {
      stage.sceneT = t;
      stage.updateCamera(.016);
      const left = (W - width) / 2;
      expect(pan + (118 - 80 * 1.25) * zoom).toBeGreaterThan(left + 6);
      expect(pan + (392 + 56 * .925) * zoom).toBeLessThan(left + width - 10);
    }
  }
});

for (const id of ['hero', 'liv']) {
  const art = battleArt(FIGHTER_ART[id]);
  const live = art.liveDefense;
  const old = live.map(({ guard, ...rest }) => rest);
  const slot = name => {
    const clip = art.clip(name);
    return art.frames.find(f => f.key === clip.row + ':' + clip.frames.at(-1).i).slot;
  };
  const play = (shots, opts = {}, cards = shots.map(({ zone }, order) => ({
    kind: 'assist', order, center: zone, cells: [zone], shape: 'point',
  }))) => compileTurn([
    { type: 'volley', distance: opts.distance ?? 'far', defense: { fighter: id, cards, links: [] } },
    ...shots.map((s, index) => ({ ...s, index })), { type: 'turn' },
  ], { liveDefense: live, cutFighter: id, doctrineArt: true, ...opts });

  it(id + ' shows nine stances at placement and winds onto the registered contact from that side', () => {
    expect(new Set(live.map(m => slot(planPose(m)))).size).toBe(9);
    expect(new Set(live.map(m => slot(m.guard.load))).size).toBe(9);
    for (const [zone, { guard, contact }] of live.entries()) {
      const script = play([shot(zone)]);
      const [at] = contacts(script);
      const steps = poses(script);
      const i = steps.findIndex(c => c.t === at.t);
      expect(steps[0].pose).toBe(guard.stance);
      expect(steps.slice(i - 2, i + 2).map(c => c.pose)).toEqual([guard.turn, guard.load, contact, guard.press]);
      if (zone === 1) {
        // The upright tip in cel zero intercepted the shaft a frame
        // before the authored head catch. Keep the last lift below it.
        expect(slot(guard.load)).toBe(id === 'hero' ? 6 : 5);
      }
      // A low shoulder load clears the front of Liv's incoming arrow.
      // Stand back from the falling shot before the hero's abdomen catch.
      if (id === 'liv' && zone === 2) expect(slot(guard.load)).toBe(47);
      if (id === 'hero' && zone === 7) expect(slot(guard.load)).toBe(17);
      expect(at.contactPose).toBe(contact);
      expect(script.cues.find(c => c.type === 'arrow').contactPose).toBe(contact);
      const launch = script.cues.find(c => c.type === 'arrow');
      expect(steps.filter(s => s.t <= launch.t).at(-1).pose).toBe(guard.open);
      expect(steps[i - 2].t - launch.t).toBeGreaterThan(launch.dur * .65);
      expect(at.t - steps[i - 1].t).toBeGreaterThan(.035);
      expect(at.t - steps[i - 1].t).toBeLessThan(.06);
      const path = [guard.turn, guard.load, contact, guard.press, guard.exit];
      for (const [n, name] of path.entries()) {
        expect(art.known(name)).toBe(true);
        expect(art.socketsStart(name)).toHaveLength(9);
        if (n) expect(slot(name)).not.toBe(slot(path[n - 1]));
      }
      expect(art.contactMarks[contact]).toEqual(art.wards[zone].contact);
      expect(script.cues.some(c => c.type === 'bladeTurn' || c.text?.startsWith('막기'))).toBe(false);
    }
  });

  it.each(['far', 'mid', 'close'])(id + ' leaves the target open at release, even for a fast %s red shot', distance => {
    const script = play([shot(4, { red: true })], { distance });
    const release = script.cues.find(c => c.type === 'arrow');
    const [at] = contacts(script);
    const steps = poses(script);
    const i = steps.findIndex(p => p.t === at.t);
    const guard = live[4].guard;
    expect(steps.slice(i - 3, i).map(p => p.pose)).toEqual([guard.open, guard.turn, guard.load]);
    expect(steps[i - 2].t - release.t).toBeGreaterThan(.016);
    expect(steps[i - 1].t - steps[i - 2].t).toBeGreaterThanOrEqual(.017);
    expect(at.t - steps[i - 1].t).toBeGreaterThan(.035);
  });

  it(id + ' tightens the two follow-up shots without deleting recoil or the last lift', () => {
    const script = play([shot(1), shot(8), shot(3)]);
    const [a, b, c] = script.cues.filter(c => c.type === 'arrow');
    expect(b.t - a.t).toBeLessThan(.58);
    expect(c.t - b.t).toBeLessThan(b.t - a.t);
    expect(c.t - b.t).toBeGreaterThan(.39);
    for (const contact of contacts(script)) {
      const steps = poses(script);
      const i = steps.findIndex(p => p.t === contact.t);
      expect(steps[i - 1].pose).toBe(live[contact.zone].guard.load);
      expect(steps[i + 1].pose).toBe(live[contact.zone].guard.press);
    }
  });

  it(id + ' keeps the head behind the hands on the close head, shin and rear arm volley', () => {
    const shots = [shot(1), shot(8), shot(3, { profile: 'sweep' })];
    const script = play(shots, { distance: 'close' });
    const steps = poses(script);
    expect(clock(script)).toEqual(clock(play(shots, { distance: 'close', liveDefense: old })));
    for (const c of contacts(script)) {
      const entry = live[c.zone].guard.close;
      if (!entry) continue;
      const i = steps.findIndex(p => p.t === c.t);
      expect(steps.slice(i - 2, i).map(p => p.pose)).toEqual([entry.turn, entry.load]);
      for (const pose of [entry.turn, entry.load]) expect(art.socketsFor(pose)[1].x).toBeLessThan(94);
      if (entry.open) {
        const release = script.cues.find(s => s.type === 'arrow' && s.shot === c.shot);
        expect(steps.filter(p => p.t <= release.t).at(-1).pose).toBe(entry.open);
        expect(art.socketsFor(entry.open)[2].x).toBeLessThan(100);
      }
    }
  });

  it(id + ' keeps the shot clock for all 81 pairs, including an immediate reload and diagonal crossings', () => {
    for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
      const shots = [shot(a), shot(b)];
      const s = play(shots);
      expect(clock(s)).toEqual(clock(play(shots, { liveDefense: old })));
      expect(contacts(s).map(c => c.contactPose)).toEqual([live[a].contact, live[b].contact]);
      expect(guardWindows(s.cues, live)).toEqual([{ first: contacts(s)[0].t, last: contacts(s)[1].t }]);
    }
  });

  it(id + ' plans the card centre and guards the actual covered zone, never a guessed result', () => {
    const cards = [{ kind: 'wide', shape: 'row', center: 4, cells: [3, 4, 5], order: 0 }];
    const s = play([shot(3), shot(5)], {}, cards);
    expect(poses(s)[0].pose).toBe(planPose(live[4]));
    expect(contacts(s).map(c => c.contactPose)).toEqual([live[3].contact, live[5].contact]);
    const recoil = poses(s).find(c => c.pose === live[3].guard.press);
    const rest = poses(s).find(c => c.betweenShots);
    expect(rest.pose).toBe(live[3].guard.exit);
    expect(rest.t).toBeGreaterThan(recoil.t);
    const miss = play([shot(4, { kind: 'hit', playerDamage: 10 }), shot(5, { kind: 'parry', enemyDamage: 9 })], {}, cards);
    expect(poses(miss)[0].pose).toBe(poses(s)[0].pose);
    expect(guardWindows(miss.cues, live)).toEqual([]);
    expect(miss.cues.filter(c => c.type === 'bladeTurn')).toHaveLength(1);
    const [wound, parry] = contacts(miss);
    expect(wound.contactPose).toBeUndefined();
    expect(parry.contactPose).toBe(live[5].contact);
    // Only the card preview and the open stance at release are shared.
    const shared = poses(miss).filter(c => c.pose.startsWith('hero-guard-set-'));
    expect(shared.map(c => c.pose)).toEqual([planPose(live[4]), live[5].guard.open]);
    expect(shared[1].t).toBeGreaterThan(wound.t);
    expect(shared[1].t).toBeLessThan(parry.t);
    expect(play([shot(4)], { reducedMotion: true })).toEqual(play([shot(4)], { reducedMotion: true, liveDefense: old }));
  });

  it(id + ' fits guards between rapid authored releases without inventing extra contacts', () => {
    const pattern = { index: 2, tell: 'tell', tellSeconds: .25, release: 'loose', releaseSeconds: .2,
      recovery: 'rest', recoverSeconds: .22, flightMs: 260, releases: [{ at: 0 }, { at: .09 }, { at: .18 }] };
    const shots = [6, 4, 2].map((zone, i) => shot(zone, {
      visual: { pattern, first: i === 0, socket: pattern.releases[i] },
    }));
    const s = play(shots);
    expect(clock(s)).toEqual(clock(play(shots, { liveDefense: old })));
    expect(contacts(s)).toHaveLength(3);
    for (const c of contacts(s)) {
      expect(poses(s).filter(p => p.t === c.t).map(p => p.pose)).toEqual([live[c.zone].contact]);
    }
    expect(poses(s).some(p => p.t < contacts(s)[2].t && p.pose === live[6].guard.press)).toBe(false);
  });
}
