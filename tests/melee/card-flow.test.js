import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../../src/melee/campaign/technique-drills.js';
import { buildExchangeReview } from '../../src/melee/campaign/exchange-review.js';
import { cardMotion, prepareLink } from '../../src/melee/stage/card-flow.js';
import { defenseBeats } from '../../src/melee/stage/defense-flow.js';
import { it, expect } from 'vitest';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { CHAIN_PRACTICES, chainPractice } from '../../src/melee/campaign/chain-practice.js';
import { FINAL_BUILDS, finalDeckLoadout } from '../../src/melee/campaign/final-decks.js';
import { createBattle, analysePlan, commitTurn, emptyPlan } from '../../src/melee/engine/index.js';
import { deckEntryDef } from '../../src/melee/engine/content.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

function play(state, input) {
  const plan = { ...emptyPlan(), covers: [], mods: [], move: !!input.move, evade: !!input.evade,
    followup: input.followup ? state.pilot.technique : null };
  for (const [entry, zone] of input.cards) {
    const source = state.hand.find(uid => state.cards[uid].kind === deckEntryDef(entry).kind);
    if (!source) throw Error(entry + ' absent ' + JSON.stringify(state.hand.map(u => state.cards[u].kind)));
    if (zone == null) plan.mods.push(source);
    else plan.covers.push({ source, zone });
  }
  const analysis = analysePlan(state, plan);
  if (!analysis.valid) throw Error('invalid ' + JSON.stringify(analysis).slice(0, 180));
  return commitTurn(state, plan);
}

const schools = Object.entries(FINAL_BUILDS).flatMap(([fighter, builds]) =>
  [...new Set(builds.map(build => build.doctrine))].map(id => [fighter, id]));
it.each(schools)('%s earns and spends %s in two turns', async (fighter, id) => {
  const { first, second } = CHAIN_PRACTICES[id];
  const { encounter: source } = await loadEncounter(first.evade ? 'SCRIPT-N01' : 'ASH-E02', 'grave');
  const { encounter, loadout } = chainPractice(fighter, id, source);
  const state = createBattle(loadout.seedInput, { ...loadout, run: loadout.runMods, encounter });
  const prepare = play(state, first);
  expect(prepare.events).toContainEqual(expect.objectContaining({ type: 'concept', step: 'prepare', id }));
  expect(compileTurn(prepare.events, { doctrineArt: true }).cues.some(c => c.type === 'cardRelease' || c.payoff)).toBe(false);
  const paid = play(prepare.state, second);
  const sourceEvent = paid.events.find(e => e.type === 'concept' && e.step === 'release');
  expect(sourceEvent.id).toBe(id);
  const cues = compileTurn(paid.events, { doctrineArt: true }).cues;
  const contact = cues.find(c => c.type === 'contact' && c.shot === sourceEvent.shot);
  expect(cues).toContainEqual(expect.objectContaining({ type: 'cardContact', payoff: id, t: contact.t }));
  expect(cues.filter(c => c.type === 'cardRelease')).toHaveLength(second.followup ? 0 : 1);
  if (second.followup) {
    const hit = cues.filter(c => c.type === 'cardContact' && c.shot === sourceEvent.shot);
    expect(hit).toHaveLength(1);
    expect(hit[0]).toMatchObject({ precise: true, shape: 'cross', modifiers: ['lowReap'] });
    expect(hit[0].cards).toEqual(expect.arrayContaining(['cut', 'precise']));
    const start = cues.find(c => c.type === 'pose' && c.pose === 'hero-technique-hookReap-0');
    const bridge = cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > contact.t && c.t < start.t);
    expect(bridge.map(c => c.pose)).toEqual(expect.arrayContaining(['hero-technique-hookBind-2', 'hero-technique-hookBind-0']));
    expect(start.t - bridge.at(-1).t).toBeLessThan(.45);
    expect(bridge.some(c => c.pose === 'hero-ready' || c.pose.includes('hookReap'))).toBe(false);
  } else {
    const release = cues.find(c => c.type === 'cardRelease');
    // A separate tell between two enemy attacks may allow a legitimate reset.
    const lastImpact = cues.filter(c => c.type === 'contact').at(-1);
    const beforeRelease = cues.filter(c => c.type === 'pose' && c.actor === 'hero' && c.t > lastImpact.t && c.t < release.t);
    expect(beforeRelease.some(c => c.pose === 'hero-ready')).toBe(false);
  }
  const hpClock = script => script.filter(c => c.type === 'hp').map(({ t, enemy, player }) => [t, enemy, player]);
  expect(hpClock(cues)).toEqual(hpClock(compileTurn(paid.events).cues));
  const reduced = compileTurn(paid.events, { doctrineArt: true, reducedMotion: true });
  expect(reduced.cues.some(c => c.type.startsWith('card'))).toBe(false);
  const skip = commitTurn(prepare.state, emptyPlan());
  expect(compileTurn(skip.events, { doctrineArt: true }).cues.some(c => c.type === 'cardRelease' || c.payoff)).toBe(false);
});

it.each([2, 3])('requires the real shadow dodge for Ines build %i', async choice => {
  const loadout = finalDeckLoadout('ines', choice);
  const { encounter: source } = await loadEncounter('SCRIPT-N01', 'grave');
  const encounter = techniqueDrillEncounter(source, TECHNIQUE_DRILLS.shadowStep);
  const state = createBattle(loadout.seedInput, { ...loadout, run: loadout.runMods, encounter });
  const plan = { ...emptyPlan(), mods: [state.hand[0]], followup: state.pilot.technique, mastery: true };
  expect(analysePlan(state, plan).valid).toBe(true);
  const success = commitTurn(state, plan);
  expect(success.events.some(e => e.kind === 'evade')).toBe(true);
  expect(success.events.find(e => e.type === 'followup').mastery.name).toBe(loadout.runMods.tech.capstone.name);
  expect(commitTurn(state, emptyPlan()).state.player.hp).toBeLessThan(100);
});

it.each(Object.keys(FINAL_BUILDS))('%s keeps the exact three selected copies for every opening', async fighter => {
  for (const [choice, build] of FINAL_BUILDS[fighter].entries()) {
    const { encounter: source } = await loadEncounter(build.ground ? 'SCRIPT-N01' : 'ASH-E02', build.backdrop);
    const encounter = build.ground ? techniqueDrillEncounter(source, TECHNIQUE_DRILLS.shadowStep) : buildExchangeReview(source, 9);
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 7; b++) for (let c = b + 1; c < 8; c++) {
      const selected = [c, a, b];
      const loadout = finalDeckLoadout(fighter, choice, selected);
      const state = createBattle(loadout.seedInput, { ...loadout, run: loadout.runMods, encounter });
      expect(state.hand).toEqual(selected.map(i => 'c' + (i + 1)));
      expect(state.hand).not.toContain(state.pilot.technique);
      // Every nonempty subset of the opening, including overlap and diagonal routes.
      const defs = selected.map(slot => deckEntryDef(loadout.expeditionDeck[slot]));
      for (let mask = 1; mask < 8; mask++) {
        const plan = emptyPlan();
        for (let i = 0; i < 3; i++) {
          if (!(mask & (1 << i))) continue;
          const source = state.hand[i];
          if (defs[i].role === 'cover') {
            const zone = mask < 4 ? 4 : (selected[i] + i + a) % 9;
            plan.covers.push({ source, zone });
          } else if (defs[i].role === 'mod') plan.mods.push(source);
        }
        if (!analysePlan(state, plan).valid) continue;
        const result = commitTurn(state, plan);
        const cues = compileTurn(result.events, { doctrineArt: true }).cues;
        if (cues.some(c => !Number.isFinite(c.t))) throw Error('Invalid cue for ' + selected);
        for (const cue of cues.filter(c => c.type === 'cardContact')) {
          const hit = result.events.find(e => e.type === 'shot' && e.index === cue.shot);
          if (hit.kind === 'hit' || hit.kind === 'evade') throw Error('False catch ' + selected);
        }
      }
    }
  }
}, 30000);

it.each(Object.keys(FINAL_BUILDS))('%s joins all 81 ordered zone pairs, including repeat hits', fighter => {
  const defense = { fighter, links: [], cards: Array.from({ length: 9 }, (_, center) =>
    ({ center, cells: [center], kind: 'assist', shape: 'point', precise: false })) };
  for (let from = 0; from < 9; from++) for (let zone = 0; zone < 9; zone++) {
    const shots = [from, zone].map((cell, index) => ({ type: 'shot', index, kind: 'guard', zone: cell }));
    const move = cardMotion(shots, defense, defenseBeats(shots, defense)).get(shots[1]);
    expect(move).toMatchObject({ from, zone, fighter });
    const cues = [];
    const pose = prepareLink((t, type) => cues.push(type), 0, .12, { prepare: 'ready' }, move);
    expect(pose).toBeTruthy();
    expect(cues.includes('wardSweep')).toBe(from !== zone);
    shots[0].kind = 'hit';
    expect(cardMotion(shots, defense, defenseBeats(shots, defense)).get(shots[1]).from).toBeUndefined();
  }
});

it('retains multiple earned payoffs on one precise catch without doubling the contact', () => {
  const shot = { type: 'shot', index: 1, kind: 'parry', precise: true, zone: 4 };
  const defense = { fighter: 'hero', links: [], cards: [
    { center: 4, cells: [4], shape: 'point', kind: 'precise', precise: true },
    { center: 4, cells: [1, 3, 4, 5, 7], shape: 'cross', kind: 'redPursuit' },
  ], modifiers: [{ kind: 'ironSting' }] };
  const events = [shot,
    { type: 'concept', id: 'iron-point', kind: 'ironSting', step: 'release', shot: 1 },
    { type: 'concept', id: 'red-oath', kind: 'redPursuit', step: 'release', shot: 1 }];
  const motions = cardMotion(events, defense, defenseBeats(events, defense));
  expect(motions.size).toBe(1);
  expect(motions.get(shot)).toMatchObject({ precise: true, shape: 'cross', cards: ['precise', 'redPursuit'],
    modifiers: ['ironSting'], payoffs: ['iron-point', 'red-oath'] });
});
