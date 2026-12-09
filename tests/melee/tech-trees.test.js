// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { doctrineCel } from '../../src/melee/art/doctrines.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import {
  chooseRunRelic, chooseRunReward, chooseRunTree, createRun, DECK_LIMIT, equippedTechnique, equipRunTechnique, finishRunStop,
  readDeckRun, relicOptions, rewardPaths, runBattleMods, saveDeckRun,
} from '../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { TECH_MILESTONES, runTreeOffers, techTreeFor, treeBattleProfile } from '../../src/melee/campaign/tech-trees.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../../src/melee/campaign/technique-drills.js';
import { FIGHTERS, analysePlan, commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { CARD_DEFS, TUNING, forecastDamage, forecastVolleyDamage } from '../../src/melee/engine/content.js';
import { nextDrawPreview } from '../../src/melee/engine/battle.js';
import { nextCoverCost } from '../../src/melee/engine/plan.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const paths = FIGHTERS.flatMap(({ id: fighter }) => doctrinesFor(fighter).flatMap((option) =>
  ['left', 'right'].map((lane) => ({ fighter, doctrine: option.id, kind: option.technique, lane }))));
const variants = paths.flatMap((path) => ['tempo', 'guard'].map((variation) => ({ ...path, variation })));
const win = { player: { hp: 71 }, log: [] };

function reachActThree({ fighter, doctrine, lane, variation, takeSignature = true }) {
  let run = createRun(fighter, 94, null, doctrine);
  const stops = expeditionBattles(run.seed, run);
  for (let i = 0; i < 7; i++) {
    expect(runTreeOffers(run)).toEqual([]);
    run = finishRunStop(run, i, stops, win);
    expect(finishRunStop(run, i, stops, win)).toBe(run);
    if (TECH_MILESTONES.includes(i + 1)) {
      const offers = runTreeOffers(run);
      const [node] = offers.filter((entry) => entry.lane === lane && (entry.stage !== 3 || entry.effects.variant === variation));
      expect(node).toBeDefined();
      expect(node.stage).toBe(run.tree.length + 1);
      expect(rewardPaths(run, stops[i])).toEqual([]);
      expect(chooseRunReward(run, i, stops[i])).toBe(run);
      expect(chooseRunTree(run, i + 1, node.id)).toBe(run);
      expect(chooseRunTree(run, i, lane === 'left' ? 'right-mastery' : 'left-mastery')).toBe(run);
      if (run.relicPending) expect(chooseRunRelic(run, i, relicOptions(run)[0].id)).toBe(run);
      run = chooseRunTree(run, i, node.id);
      expect(chooseRunTree(run, i, node.id)).toBe(run);
      expect(run.tree.at(-1)).toBe(node.id);
      saveDeckRun(run);
      run = readDeckRun(fighter);
      expect(run.tree.at(-1)).toBe(node.id);
    }
    if (run.relicPending) run = chooseRunRelic(run, i, relicOptions(run)[0].id);
    const signature = treeBattleProfile(run)?.signature;
    run = chooseRunReward(run, i, stops[i], i === 0 && takeSignature ? { kind: signature } : null);
    expect(run.index).toBe(i + 1);
  }
  return { run, stop: stops[7] };
}

function practicePlan(battle, kind, coverKind) {
  const source = battle.hand.find((uid) => battle.cards[uid].kind === coverKind);
  const point = battle.hand.find((uid) => battle.cards[uid].kind === 'precise');
  const cover = (zone) => ({ source, zone });
  const precise = (zone) => ({ source: point, zone });
  const plan = { covers: [precise(4)], followup: battle.pilot.technique, mastery: true };
  if (kind === 'emberHew') plan.mods = [source];
  if (kind === 'haftBrace') plan.covers = [precise(1), cover(4)];
  if (kind === 'crossRiposte') plan.covers.push(cover(5));
  if (kind === 'hookReap' || kind === 'hookBind') plan.covers.push(cover(4));
  if (kind === 'shieldHold' || kind === 'shieldRush') plan.covers = [cover(4)];
  if (kind === 'shadowStep') plan.covers = [];
  return plan;
}

beforeEach(() => localStorage.clear());

describe('expedition skill progression', () => {
  it('has 130 authored nodes and a unique owner card on each initial route', () => {
    const trees = paths.filter(({ lane }) => lane === 'left').map(({ fighter, doctrine }) => techTreeFor(fighter, doctrine));
    expect(trees).toHaveLength(10);
    const nodes = trees.flatMap((tree) => tree.nodes);
    expect(nodes).toHaveLength(130);
    expect(new Set(nodes.filter(({ stage }) => stage === 1).map(({ card }) => card)).size).toBe(20);
    expect(new Set(nodes.filter(({ stage }) => stage === 5).map(({ title }) => title)).size).toBe(20);
    for (const tree of trees) {
      expect(new Set(tree.nodes.map(({ id }) => id)).size).toBe(13);
      expect(tree.nodes.filter(({ card }) => card).every(({ card }) => CARD_DEFS[card].owner === tree.fighter)).toBe(true);
    }
  });

  it.each(variants)('$fighter / $doctrine / $lane / $variation reaches mastery before Act 3', (path) => {
    const { run, stop } = reachActThree(path);
    expect(stop.act).toBe(2);
    expect(run.tree).toHaveLength(5);
    expect(run.deck).toContain(path.kind);
    const tech = runBattleMods(run, stop).tech;
    expect(run.deck).toContain(tech.support);
    expect(tech).toMatchObject({ signature: path.kind, variant: path.variation, capstone: { name: expect.any(String) } });
    const battle = createBattle(stop.seed, { fighter: path.fighter, expeditionDeck: run.deck, run: runBattleMods(run, stop) });
    const closeFocus = ['ironPoint', 'emberHew'].includes(path.kind);
    expect(battle.distance).toBe(closeFocus ? 'mid' : 'far');
    expect(battle.energy).toBe(TUNING.energy + Number(closeFocus && path.lane === 'left')
      + Number(run.relics.includes('flask')));
  });

  it('in a saved legacy expedition, recovers the signature at mastery if earlier deck editing removed it', () => {
    const { run } = reachActThree({ fighter: 'hero', doctrine: 'iron-point', lane: 'left', variation: 'tempo' });
    const altered = { ...run, draft: undefined, tree: run.tree.slice(0, 4), deck: run.deck.filter((card) => card !== 'ironPoint') };
    const mastery = runTreeOffers(altered)[0];
    const recovered = chooseRunTree(altered, 7, mastery.id);
    expect(recovered.deck).toContain('ironPoint');
    expect(recovered.tree).toHaveLength(5);
  });

  it('can finish the tree while drafting around a different game plan', () => {
    const { run } = reachActThree({ fighter: 'hero', doctrine: 'iron-point', lane: 'left', variation: 'tempo', takeSignature: false });
    expect(run.deck).not.toContain('ironPoint');
    expect(treeBattleProfile(run).capstone).not.toBeNull();
    expect(equippedTechnique(run)).toBeNull();
  });

  it('requires a deck slot, ignores replayed choices, and preserves upgraded signatures and older checkpoints', () => {
    const original = createRun('hero', 91, null, 'iron-point');
    const stops = expeditionBattles(original.seed, original);
    const full = { ...original, deck: ['ironPoint+', ...Array(DECK_LIMIT - 1).fill('precise')], technique: 0 };
    let run = finishRunStop(full, 0, stops, win);
    expect(chooseRunTree(run, 0, 'left-fork')).toBe(run);
    run = chooseRunTree(run, 0, 'left-fork', DECK_LIMIT - 1);
    expect(run.deck).toHaveLength(DECK_LIMIT);
    expect(run.deck.at(-1)).toBe('ironSet');
    run = chooseRunReward(run, 0, stops[0]);
    run = finishRunStop(run, 1, stops, win);
    const before = run.deck;
    const next = chooseRunTree(run, 1, 'left-form');
    expect(next.deck).toBe(before);
    saveDeckRun({ ...next, tree: ['left-fork', 'right-form', 'left-mastery'] });
    expect(readDeckRun('hero').tree).toEqual(['left-fork']);
    saveDeckRun({ ...next, tree: undefined, index: 7, pending: false, relicPending: false, relicGrade: undefined });
    const older = readDeckRun('hero');
    expect(older.index).toBe(7);
    expect(runTreeOffers(older).map(({ id }) => id)).toEqual(['left-fork', 'right-fork']);
    expect(chooseRunTree(older, 7, 'left-fork').deck).toEqual(before);
  });
});

describe('learned techniques in battles', () => {
  it.each(paths)('$fighter / $doctrine / $lane plays its learned capstone once with a timed contact', async (path) => {
    const { run } = reachActThree({ ...path, variation: 'tempo' });
    const tech = treeBattleProfile(run);
    const drill = TECHNIQUE_DRILLS[path.kind];
    const assets = await loadEncounter(drill.ground ? 'SCRIPT-N01' : 'ASH-E02', drill.ground ? 'high' : 'grave');
    const encounter = techniqueDrillEncounter(assets.encounter, drill);
    const deck = [path.kind, 'precise+', drill.card, drill.card, tech.support];
    const battle = createBattle(18, { fighter: path.fighter, encounter, expeditionDeck: deck,
      run: { techniqueIndex: 0, tech, openingCards: ['precise', drill.card, drill.card] }, playerHp: 52, startDistance: drill.distance });
    const plan = practicePlan(battle, path.kind, drill.card);
    const preview = analysePlan(battle, plan);
    expect(preview).toMatchObject({ valid: true, followup: { kind: path.kind, possible: true, mastery: tech.capstone } });
    const { state, events } = commitTurn(battle, plan);
    const action = events.find((event) => event.type === 'followup');
    expect(action).toMatchObject({ kind: path.kind, mastery: tech.capstone });
    expect(state.pilot.masterySpent).toBe(true);
    expect(battle.pilot.masterySpent).toBeUndefined();
    expect(analysePlan({ ...battle, pilot: { ...battle.pilot, masterySpent: true } }, plan).valid).toBe(false);

    const { mode } = tech.capstone;
    if (mode === 'breach') expect(state.distance).toBe('close');
    if (mode === 'retreat') expect(state.distance).toBe(drill.distance === 'close' ? 'mid' : 'far');
    if (mode === 'guard') {
      expect(action.heal).toBeGreaterThanOrEqual(8);
      expect(state.pilot.techWard).toBe(8);
    }
    if (mode === 'tempo' || mode === 'retreat') expect(state.cards[state.hand[0]].kind).toBe(tech.support);
    if (mode === 'tempo') expect(state.pilot.techEnergy).toBe(1);
    if (mode === 'crush' || mode === 'rip') {
      expect(action.enemyDamage).toBe((CARD_DEFS[path.kind].damage ?? 0) + (mode === 'crush' ? 12 : 9));
      expect(state.enemy.techStagger).toBe(true);
      expect(state.intent.shots).toHaveLength(1);
      expect(state.intent.special).toBeNull();
    }
    const art = FIGHTER_ART[path.fighter];
    const { cues } = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true });
    const poses = cues.filter((cue) => cue.type === 'pose' && cue.pose.startsWith(`hero-mastery-${path.kind}-`));
    const axisKnot = path.kind === 'hookBind' && mode === 'guard';
    expect(poses).toHaveLength(axisKnot ? 6 : 4);
    const vigil = path.kind === 'ironPoint' && mode === 'crush';
    expect(poses).toHaveLength(vigil ? 6 : 4);
    if (vigil) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-ironPoint-crush-${i}`),
      );
      const base = art.masteryMotion.ironPoint;
      const thrust = art.masteryMotion['ironPoint-crush'];
      expect(thrust).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([150, 95]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 160 });
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-ironPoint-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-ironPoint-${i}`));
    }
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (axisKnot) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 130, 205, 260, 410, 520].map((ms, i) => [`hero-mastery-hookBind-guard-${i}`, ms]),
      );
      expect(contact.t).toBe(poses[3].t);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([136, 52]);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      const reducedPoses = reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-hookBind-'));
      expect(reducedPoses.map(({ pose }) => pose)).toEqual([0, 1, 2, 3].map((i) => `hero-mastery-hookBind-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique').t).toBe(contact.t);
    const bloodlessStep = path.kind === 'scarfBreak' && mode === 'tempo';
    expect(poses).toHaveLength(bloodlessStep ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (bloodlessStep) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 90, 160, 220, 360, 430].map((ms, i) => [`hero-mastery-scarfBreak-tempo-${i}`, ms]),
      );
      expect(contact.t).toBe(poses[3].t);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([148, 141]);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      const reducedPoses = reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-scarfBreak-'));
      expect(reducedPoses.map(({ pose }) => pose)).toEqual([0, 1, 2, 3].map((i) => `hero-mastery-scarfBreak-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique').t).toBe(contact.t);
      expect(reduced.cues.find(({ type }) => type === 'dash')).toEqual(cues.find(({ type }) => type === 'dash'));
    const hearthShatter = path.kind === 'emberHew' && mode === 'crush';
    expect(poses).toHaveLength(hearthShatter ? 6 : 4);
    const brokenLatch = path.kind === 'hookBind' && mode === 'retreat';
    expect(poses).toHaveLength(brokenLatch ? 6 : 4);
    if (brokenLatch) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-hookBind-retreat-${i}`),
      );
      const base = art.masteryMotion.hookBind;
      const brokenLatchMotion = art.masteryMotion['hookBind-retreat'];
      expect(brokenLatchMotion).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([136, 52]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 160 });
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-hookBind-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-hookBind-${i}`));
    }
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (hearthShatter) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 110, 250, 350, 510, 630].map((ms, i) => [`hero-mastery-emberHew-crush-${i}`, ms]),
      );
      expect(contact.t).toBe(poses[3].t);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([140, 132]);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      const reducedPoses = reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-emberHew-'));
      expect(reducedPoses.map(({ pose }) => pose)).toEqual([0, 1, 2, 3].map((i) => `hero-mastery-emberHew-${i}`));
    const footprintVeil = path.kind === 'shadowStep' && mode === 'guard';
    expect(poses).toHaveLength(footprintVeil ? 6 : 4);
    const pursuit = path.kind === 'shieldRush' && mode === 'tempo';
    expect(poses).toHaveLength(pursuit ? 6 : 4);
    if (pursuit) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-shieldRush-tempo-${i}`),
      );
      const base = art.masteryMotion.shieldRush;
      const pursuitMotion = art.masteryMotion['shieldRush-tempo'];
      expect(pursuitMotion).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([125, 112]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 160 });
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shieldRush-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-shieldRush-${i}`));
    const tornVeil = path.kind === 'crossRiposte' && mode === 'rip';
    expect(poses).toHaveLength(tornVeil ? 6 : 4);
    if (tornVeil) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-crossRiposte-rip-${i}`),
      );
      const base = art.masteryMotion.crossRiposte;
      const tornVeilMotion = art.masteryMotion['crossRiposte-rip'];
      expect(tornVeilMotion).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([135, 81]);
      expect(cues.find(({ fx }) => fx === 'tornVeil'))
        .toMatchObject({ t: poses[3].t, pose: poses[3].pose, at: 'technique' });
      expect(cues.find(({ fx }) => fx === 'tornVeilLead'))
        .toMatchObject({ t: expect.closeTo(poses[3].t - .034, 3), pose: poses[3].pose });
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 160, y: 0 });
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-crossRiposte-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-crossRiposte-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique'))
        .toMatchObject({ fx: 'crossRiposte', t: poses[3].t });
      expect(reduced.cues.some(({ fx }) => fx?.startsWith('tornVeil'))).toBe(false);
      expect(reduced.cues.filter(({ type }) => type === 'lunge')).toEqual(cues.filter(({ type }) => type === 'lunge'));
    } else if (path.kind === 'crossRiposte') {
      expect(cues.some(({ fx }) => fx?.startsWith('tornVeil'))).toBe(false);
    }
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (footprintVeil) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 90, 150, 210, 300, 340].map((ms, i) => [`hero-mastery-shadowStep-guard-${i}`, ms]),
      );
      expect(contact.t).toBe(poses[3].t);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([130, 104]);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      const reducedPoses = reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shadowStep-'));
      expect(reducedPoses.map(({ pose }) => pose)).toEqual([0, 1, 2, 3].map((i) => `hero-mastery-shadowStep-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique').t).toBe(contact.t);
    const skewer = path.kind === 'emberHew' && mode === 'rip';
    expect(poses).toHaveLength(skewer ? 6 : 4);
    const ironGate = path.kind === 'shieldRush' && mode === 'breach';
    expect(poses).toHaveLength(ironGate ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (skewer) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 110, 240, 350, 510, 610].map((ms, i) => [`hero-mastery-emberHew-rip-${i}`, ms]),
      );
      expect(contact.t).toBe(poses[3].t);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([140, 132]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 0, d: .16 });
      expect(art.masteryMotion['emberHew-rip'].duration).toBe(art.masteryMotion.emberHew.duration);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-emberHew-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-emberHew-${i}`));
      expect(quiet.cues.find(({ fx }) => fx === 'forgeContact')).toMatchObject({ t: contact.t, mode });
      expect(quiet.cues.filter(({ type }) => type === 'lunge')).toEqual(cues.filter(({ type }) => type === 'lunge'));
      const withoutCharge = commitTurn(battle, { ...plan, mods: [] });
      expect(withoutCharge.events.some(({ type }) => type === 'followup')).toBe(false);
      expect(withoutCharge.state.pilot.masterySpent).toBeUndefined();
    const bulwark = path.kind === 'shieldHold' && mode === 'tempo';
    expect(poses).toHaveLength(bulwark ? 6 : 4);
    const thornfield = path.kind === 'hookReap' && mode === 'crush';
    expect(poses).toHaveLength(thornfield ? 6 : 4);
    if (thornfield) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-hookReap-crush-${i}`),
      );
      const base = art.masteryMotion.hookReap;
      const sweep = art.masteryMotion['hookReap-crush'];
      expect(sweep).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([154, 133]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 0 });
      const peak = cues.find(({ fx }) => fx === 'thornfieldSweep');
      const lead = cues.find(({ fx }) => fx === 'thornfieldSweepLead');
      expect(peak).toMatchObject({ pose: poses[3].pose, t: poses[3].t, at: 'technique' });
      expect(lead.pose).toBe(peak.pose);
      expect(peak.t - lead.t).toBeCloseTo(.042);
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-hookReap-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-hookReap-${i}`));
      expect(reduced.cues.find(({ fx }) => fx === 'doctrineEdge').t).toBe(peak.t);
      expect(reduced.cues.some(({ fx }) => fx === 'thornfieldSweepLead' || fx === 'thornfieldSweep')).toBe(false);
      expect(reduced.cues.filter(({ type }) => type === 'lunge')).toEqual(cues.filter(({ type }) => type === 'lunge'));
    } else if (path.kind === 'hookReap') {
      expect(cues.some(({ fx }) => fx === 'thornfieldSweepLead' || fx === 'thornfieldSweep')).toBe(false);
    }
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (bulwark) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 120, 180, 240, 440, 530].map((ms, i) => [`hero-mastery-shieldHold-tempo-${i}`, ms]),
      );
      expect(contact).toMatchObject({ fx: 'shieldPlant', t: poses[3].t });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([116, 119]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 0, d: .20 });
      expect(art.masteryMotion['shieldHold-tempo'].duration).toBe(art.masteryMotion.shieldHold.duration);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shieldHold-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-shieldHold-${i}`));
      expect(quiet.cues.find(({ fx }) => fx === 'shieldPlant')).toMatchObject({ t: contact.t });
      expect(quiet.cues.find(({ fx, t }) => fx === 'shieldFooting' && t === contact.t)).toBeDefined();
      const withoutGuard = commitTurn(battle, { ...plan, covers: [] });
      expect(withoutGuard.events.some(({ type }) => type === 'followup')).toBe(false);
      expect(withoutGuard.state.pilot.masterySpent).toBeUndefined();
    const erased = path.kind === 'shadowStep' && mode === 'breach';
    expect(poses).toHaveLength(erased ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (path.kind === 'shadowStep') {
      if (mode === 'breach') {
        const pose = 'hero-mastery-shadowStep-breach-3';
        expect(poses.map(({ pose: cuePose, t }) => [cuePose, Math.round((t - poses[0].t) * 1000)])).toEqual(
          [0, 90, 150, 210, 340, 410].map((ms, i) => [`hero-mastery-shadowStep-breach-${i}`, ms]),
        );
        expect(contact.t).toBe(poses[3].t);
        expect(art.clip(pose).frames[0]).toMatchObject({ x: 320, y: 160, d: .13 });
        expect(art.masteryMotion['shadowStep-breach'].duration).toBe(art.masteryMotion.shadowStep.duration);
        const unreserved = commitTurn(battle, { ...plan, followup: undefined, mastery: false });
        expect(unreserved.events.some(({ type }) => type === 'followup')).toBe(false);
        expect(unreserved.state.pilot.masterySpent).toBeUndefined();
        expect(contact).toMatchObject({ fx: 'erasedDistance', pose });
        const lead = cues.find(({ fx }) => fx === 'erasedDistanceLead');
        expect(lead).toMatchObject({ pose });
        expect(contact.t - lead.t).toBeCloseTo(.044);
        expect(art.doctrineContacts[pose]).toEqual([130, 104]);
        const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
        expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique')?.fx).toBe('crossRiposte');
        expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shadowStep-')).map(({ pose }) => pose))
          .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-shadowStep-${i}`));
        expect(reduced.cues.filter(({ type }) => type === 'dash')).toEqual(cues.filter(({ type }) => type === 'dash'));
      } else {
        expect(contact.fx).toBe('crossRiposte');
        expect(cues.some(({ fx }) => fx === 'erasedDistanceLead')).toBe(false);
      }
    const spinning = path.kind === 'hookReap' && mode === 'rip';
    expect(poses).toHaveLength(spinning ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (spinning) {
      const pose = 'hero-mastery-hookReap-rip-3';
      expect(poses.map(({ pose: cuePose, t }) => [cuePose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 90, 180, 260, 420, 490].map((ms, i) => [`hero-mastery-hookReap-rip-${i}`, ms]),
      );
      expect(contact).toMatchObject({ fx: 'spinningEdge', pose, t: poses[3].t });
      expect(art.clip(pose).frames[0]).toMatchObject({ x: 320, y: 0, d: .16 });
      expect(art.masteryMotion['hookReap-rip'].duration).toBe(art.masteryMotion.hookReap.duration);
      const uncovered = commitTurn(battle, { ...plan, covers: [] });
      expect(uncovered.events.some(({ type }) => type === 'followup')).toBe(false);
      expect(uncovered.state.pilot.masterySpent).toBeUndefined();
      expect(art.doctrineContacts[contact.pose]).toEqual([154, 133]);
      expect(poses.find(({ pose }) => pose === contact.pose).t).toBe(contact.t);
      const lead = cues.find(({ fx }) => fx === 'spinningEdgeLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.046, 2);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.find(({ fx }) => fx === 'doctrineEdge').t).toBe(contact.t);
      expect(quiet.cues.some(({ fx }) => fx === 'spinningEdge' || fx === 'spinningEdgeLead')).toBe(false);
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-hookReap-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-hookReap-${i}`));
      expect(quiet.cues.filter(({ type }) => type === 'lunge')).toEqual(cues.filter(({ type }) => type === 'lunge'));
    } else if (path.kind === 'hookReap') {
    const pitchBlackPierce = path.kind === 'ironPoint' && mode === 'rip';
    expect(poses).toHaveLength(pitchBlackPierce ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (pitchBlackPierce) {
      expect(contact).toMatchObject({ fx: 'pitchBlackPierce', pose: 'hero-mastery-ironPoint-rip-3' });
      expect(poses.map(({ t }) => Number((t - poses[0].t).toFixed(3)))).toEqual([0, .10, .16, .22, .36, .44]);
      expect(art.masteryMotion['ironPoint-rip']).toMatchObject({ strike: .22, duration: .55 });
      expect(doctrineCel('hero', 'ironPoint-rip', undefined, true)).toMatchObject({ x: 320, y: 160, rows: 3 });
      expect(art.doctrineContacts[contact.pose]).toEqual([150, 95]);
      expect(poses.find(({ pose }) => pose === contact.pose).t).toBe(contact.t);
      const lead = cues.find(({ fx }) => fx === 'pitchBlackPierceLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.042, 3);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-ironPoint-'))).toHaveLength(4);
      expect(quiet.cues.find(({ fx }) => fx === 'doctrineEdge').t).toBe(contact.t);
      expect(quiet.cues.some(({ fx }) => fx === 'pitchBlackPierce' || fx === 'pitchBlackPierceLead')).toBe(false);
    } else if (path.kind === 'ironPoint') {
    const ashBraceOrbit = path.kind === 'haftBrace' && mode === 'tempo';
    expect(poses).toHaveLength(ashBraceOrbit ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (ashBraceOrbit) {
      expect(contact).toMatchObject({ fx: 'ashBraceOrbit', pose: 'hero-mastery-haftBrace-tempo-3' });
      expect(poses.map(({ t }) => Math.round((t - poses[0].t) * 1000))).toEqual([0, 120, 180, 250, 410, 490]);
      expect(art.masteryMotion['haftBrace-tempo'].duration).toBe(art.masteryMotion.haftBrace.duration);
      expect(art.clip(contact.pose).frames[0]).toMatchObject({ x: 320, y: 160, d: .16 });
      expect(doctrineCel('karna', 'haftBrace-tempo', undefined, true)).toMatchObject({ x: 320, y: 160, rows: 3 });
      expect(art.doctrineContacts[contact.pose]).toEqual([129, 112]);
      expect(poses.find(({ pose }) => pose === contact.pose).t).toBe(contact.t);
      const lead = cues.find(({ fx }) => fx === 'ashBraceOrbitLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.044, 3);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-haftBrace-'))).toHaveLength(4);
      expect(quiet.cues.find(({ fx }) => fx === 'doctrineEdge').t).toBe(contact.t);
      expect(quiet.cues.some(({ fx }) => fx === 'ashBraceOrbit' || fx === 'ashBraceOrbitLead')).toBe(false);
    } else if (path.kind === 'haftBrace') {
      expect(contact.fx).toBe('doctrineEdge');
    const scars = path.kind === 'crossRiposte' && mode === 'retreat';
    expect(poses).toHaveLength(scars ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (scars) {
      expect(contact).toMatchObject({ fx: 'twinScars', pose: 'hero-mastery-crossRiposte-retreat-3', t: poses[3].t });
      expect(poses.map(({ t }) => Math.round((t - poses[0].t) * 1000))).toEqual([0, 30, 60, 90, 210, 340]);
      expect(art.doctrineContacts[contact.pose]).toEqual([135, 81]);
      expect(art.masteryMotion['crossRiposte-retreat'].duration).toBe(art.masteryMotion.crossRiposte.duration);
      expect(art.clip(contact.pose).frames[0]).toMatchObject({ x: 160, y: 0, d: .12 });
      expect(doctrineCel('ines', 'crossRiposte-retreat', undefined, true)).toMatchObject({ x: 160, y: 0, rows: 3 });
      const lead = cues.find(({ type }) => type === 'twinScarsLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.04);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-crossRiposte-'))).toHaveLength(4);
      expect(quiet.cues.some(({ type, fx }) => type === 'twinScarsLead' || fx === 'twinScars')).toBe(false);
      expect(quiet.cues.filter(({ type }) => type === 'dash')).toEqual(cues.filter(({ type }) => type === 'dash'));
    const wedge = path.kind === 'scarfBreak' && mode === 'breach';
    expect(poses).toHaveLength(wedge ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (wedge) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 90, 160, 220, 380, 450].map((ms, i) => [`hero-mastery-scarfBreak-breach-${i}`, ms]),
      );
      expect(contact).toMatchObject({ fx: 'redWedge', pose: poses[3].pose, t: poses[3].t });
      const lead = cues.find(({ fx }) => fx === 'redWedgeLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.04);
      expect(art.doctrineContacts[poses[3].pose]).toEqual([148, 141]);
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 0, d: .16 });
      expect(art.masteryMotion['scarfBreak-breach'].duration).toBe(art.masteryMotion.scarfBreak.duration);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-scarfBreak-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-scarfBreak-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique'))
        .toMatchObject({ fx: 'doctrineEdge', t: contact.t });
      expect(reduced.cues.some(({ fx }) => fx === 'redWedgeLead' || fx === 'redWedge')).toBe(false);
      expect(reduced.cues.filter(({ type }) => type === 'dash')).toEqual(cues.filter(({ type }) => type === 'dash'));
    } else if (path.kind === 'scarfBreak') {
      expect(cues.some(({ fx }) => fx === 'redWedgeLead' || fx === 'redWedge')).toBe(false);
    const brace = path.kind === 'haftBrace' && mode === 'guard';
    expect(poses).toHaveLength(brace ? 6 : 4);
    if (brace) {
      expect(poses.map(({ pose }) => pose)).toEqual(
        Array.from({ length: 6 }, (_, i) => `hero-mastery-haftBrace-guard-${i}`),
      );
      const base = art.masteryMotion.haftBrace;
      const braceMotion = art.masteryMotion['haftBrace-guard'];
      expect(braceMotion).toMatchObject({ strike: base.strike, duration: base.duration });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([129, 112]);
      expect(cues.find(({ fx }) => fx === 'unbreakableBraceLead'))
        .toMatchObject({ t: expect.closeTo(poses[3].t - .044, 3), pose: poses[3].pose });
      expect(cues.find(({ fx }) => fx === 'unbreakableBrace'))
        .toMatchObject({ t: poses[3].t, pose: poses[3].pose, at: 'technique' });
      expect(art.clip(poses[3].pose).frames[0]).toMatchObject({ x: 320, y: 160 });
      const reduced = compileTurn(events, { reducedMotion: true, masteryMotion: art.masteryMotion, doctrineArt: true });
      expect(reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-haftBrace-')).map(({ pose }) => pose))
        .toEqual(Array.from({ length: 4 }, (_, i) => `hero-mastery-haftBrace-${i}`));
      expect(reduced.cues.find(({ at, type }) => type === 'fx' && at === 'technique'))
        .toMatchObject({ fx: 'doctrineEdge', t: poses[3].t });
    }
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (path.kind === 'haftBrace' && !brace) {
      expect(cues.some(({ fx }) => fx?.startsWith('unbreakableBrace'))).toBe(false);
    const ossuarySeal = path.kind === 'shieldHold' && mode === 'guard';
    expect(poses).toHaveLength(ossuarySeal ? 6 : 4);
    expect(poses.every(({ pose }) => art.known(pose))).toBe(true);
    const contact = cues.find(({ type, at }) => type === 'fx' && at === 'technique');
    if (ossuarySeal) {
      expect(poses.map(({ pose, t }) => [pose, Math.round((t - poses[0].t) * 1000)])).toEqual(
        [0, 120, 180, 240, 360, 440].map((ms, i) => [`hero-mastery-shieldHold-guard-${i}`, ms]),
      );
      expect(contact).toMatchObject({ fx: 'ossuarySeal', t: poses[3].t, pose: poses[3].pose });
      expect(cues.find(({ fx }) => fx === 'ossuarySealLead'))
        .toMatchObject({ t: expect.closeTo(contact.t - .04, 3), pose: contact.pose });
      expect(cues.find(({ fx }) => fx === 'shieldFooting')).toMatchObject({ t: contact.t, at: 'heroFeet' });
      expect(art.doctrineContacts[poses[3].pose]).toEqual([116, 119]);
      const reduced = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      const reducedPoses = reduced.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shieldHold-'));
      expect(reducedPoses.map(({ pose }) => pose)).toEqual([0, 1, 2, 3].map((i) => `hero-mastery-shieldHold-${i}`));
      expect(reduced.cues.find(({ type, at }) => type === 'fx' && at === 'technique'))
        .toMatchObject({ fx: 'shieldPlant', t: contact.t });
      expect(reduced.cues.some(({ fx }) => fx?.startsWith('ossuarySeal'))).toBe(false);
    } else if (path.kind === 'shieldHold') {
      expect(contact.fx).toBe('shieldPlant');
      expect(cues.some(({ fx }) => fx?.startsWith('ossuarySeal'))).toBe(false);
    }
    if (path.kind === 'emberHew') {
      expect(cues.find(({ fx }) => fx === 'forgeContact')).toMatchObject({ t: contact.t, at: 'technique', mode });
    }
    if (ironGate) {
      expect(contact).toMatchObject({ fx: 'ironGate', pose: 'hero-mastery-shieldRush-breach-3' });
      expect(poses.map(({ t }) => Math.round((t - poses[0].t) * 1000))).toEqual([0, 120, 160, 220, 380, 460]);
      expect(art.masteryMotion['shieldRush-breach'].duration).toBe(art.masteryMotion.shieldRush.duration);
      expect(art.clip(contact.pose).frames[0]).toMatchObject({ x: 320, y: 160, d: .16 });
      expect(doctrineCel('sera', 'shieldRush-breach', undefined, true)).toMatchObject({ x: 320, y: 160, rows: 3 });
      expect(art.doctrineContacts[contact.pose]).toEqual([125, 112]);
      const lead = cues.find(({ fx }) => fx === 'ironGateLead');
      expect(lead.pose).toBe(contact.pose);
      expect(contact.t - lead.t).toBeCloseTo(.04);
      expect(poses.find(({ pose }) => pose === contact.pose).t).toBe(contact.t);
      const quiet = compileTurn(events, { masteryMotion: art.masteryMotion, doctrineArt: true, reducedMotion: true });
      expect(quiet.cues.filter(({ pose }) => pose?.startsWith('hero-mastery-shieldRush-'))).toHaveLength(4);
      expect(quiet.cues.find(({ fx }) => fx === 'shieldDrive').t).toBe(contact.t);
      expect(cues.find(({ type }) => type === 'afterimage')).toMatchObject({ t: contact.t, count: 2 });
      expect(quiet.cues.filter(({ type }) => type === 'dash')).toEqual(cues.filter(({ type }) => type === 'dash'));
      expect(quiet.cues.some(({ fx }) => fx === 'ironGate' || fx === 'ironGateLead')).toBe(false);
    } else if (path.kind === 'shieldRush') {
      expect(contact.fx).toBe('shieldDrive');
      expect(cues.some(({ fx }) => fx === 'ironGateLead')).toBe(false);
    }
    expect(poses.findLast(({ t }) => t <= contact.t) && art.doctrineContacts[poses.findLast(({ t }) => t <= contact.t).pose]).toBeDefined();
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'liv' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'hero' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'karna' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'ines' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'hero' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'sera' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'liv' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'karna' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'sera' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'ines' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'hero' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'karna' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'sera' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'ines' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'liv' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'hero' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'karna' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true)).toMatchObject({ columns: 4, rows: path.fighter === 'sera' ? 3 : 2 });
    expect(doctrineCel(path.fighter, path.kind, undefined, true))
      .toMatchObject({ columns: 4, rows: path.fighter === 'ines' ? 3 : 2 });
  });

  it('models the first guarded pierce in forecasts and resolution, and only discounts the learned form', () => {
    const deck = ['ironPoint', 'cut', 'cut', 'wide'];
    const tech = { signature: 'ironPoint', form: 'cross', variant: 'guard', support: 'knifeBridge' };
    const battle = createBattle(28, { fighter: 'hero', startDistance: 'close', expeditionDeck: deck, run: { techniqueIndex: 0, tech } });
    battle.energy = 5;
    battle.intent = { ...battle.intent, retreat: false, shots: [4, 5].map((zone) => ({ red: zone, profile: 'heavy', weights: { [zone]: 1 } })) };
    const [first, second] = battle.hand.filter((uid) => battle.cards[uid].kind === 'cut');
    const plan = { covers: [{ source: first, zone: 4 }, { source: second, zone: 5 }] };
    const analysis = analysePlan(battle, plan);
    expect(analysis.shots.map((shot) => shot.techPierce)).toEqual([3, undefined]);
    expect(analysis.parryChance[4]).toBeCloseTo(TUNING.baseParry + TUNING.connectBonus + .12);
    const { events } = commitTurn(battle, plan);
    expect(events.filter(({ type }) => type === 'shot').map(({ playerDamage }) => playerDamage))
      .toEqual(analysis.shots.map((odds) => forecastDamage(battle, odds)));
    const warded = { ...battle, pilot: { ...battle.pilot, techWard: 8 } };
    const wardedTurn = commitTurn(warded, plan);
    const damage = wardedTurn.events.filter(({ type }) => type === 'shot').map(({ playerDamage }) => playerDamage);
    expect(damage).toEqual([forecastDamage(battle, analysis.shots[0], 8), forecastDamage(battle, analysis.shots[1])]);
    expect(forecastVolleyDamage(warded, analysis.shots)).toBe(damage[0] + damage[1]);
    expect(wardedTurn.state.pilot.techWard).toBeUndefined();
    const tempo = { ...battle, pilot: { ...battle.pilot, tech: { ...tech, variant: 'tempo' } } };
    expect(analysePlan(tempo, { ...plan, followup: tempo.pilot.technique }).covers.map(({ cost }) => cost))
      .toEqual([CARD_DEFS.cut.cost - 1, CARD_DEFS.cut.cost]);
  });

  it('keeps mastery after a missed trigger and respects the phase floor on a boss', async () => {
    const assets = await loadEncounter('ASH-E02', 'grave');
    const encounter = techniqueDrillEncounter(assets.encounter, TECHNIQUE_DRILLS.ironPoint);
    const args = { fighter: 'hero', encounter: { ...encounter, tier: 'boss', patterns: [...encounter.patterns, { ...encounter.patterns[0], phase: 2 }] }, startDistance: 'close',
      expeditionDeck: ['ironPoint', 'precise', 'cut'], run: { techniqueIndex: 0, tech: {
        signature: 'ironPoint', capstone: { name: '칠흑의 관통', mode: 'rip' },
      } } };
    const battle = createBattle(18, args);
    const plan = practicePlan(battle, 'ironPoint', 'cut');
    const miss = commitTurn(battle, { ...plan, covers: [] });
    expect(miss.state.pilot.masterySpent).toBeUndefined();
    expect(miss.events.some(({ type }) => type === 'followup')).toBe(false);
    const base = commitTurn(battle, { ...plan, mastery: false });
    const shotTotal = base.events.filter(({ type }) => type === 'shot').reduce((sum, e) => sum + e.enemyDamage, 0);
    battle.enemy.hp = Math.floor(battle.enemy.maxHp / 2) + shotTotal + 3;
    const phase = commitTurn(battle, plan);
    expect(phase.events.find(({ type }) => type === 'followup').enemyDamage).toBe(3);
    expect(phase.state.enemy.phase).toBe(2);
    expect(phase.state.enemy.techStagger).toBeUndefined();
  });
});

describe('tech path planning displays match the turn resolver', () => {
  it('shows the first learned guard discount before placement and keeps precise-first ordering', () => {
    const tech = { signature: 'scarfBreak', form: 'point', variant: 'tempo' };
    const battle = createBattle(2, { expeditionDeck: ['precise', 'scarfBreak', 'assist', 'cut'],
      run: { techniqueIndex: 1, tech }, startDistance: 'mid' });
    const hand = (kind) => battle.hand.find((uid) => battle.cards[uid].kind === kind);
    const plan = { covers: [], followup: battle.pilot.technique };
    expect(nextCoverCost(analysePlan(battle, plan), CARD_DEFS.assist)).toBe(0);
    plan.covers.push({ source: hand('assist'), zone: 4 });
    const withAssist = analysePlan(battle, plan);
    expect(withAssist.covers[0].cost).toBe(0);
    expect(nextCoverCost(withAssist, CARD_DEFS.assist)).toBe(1);
    expect(nextCoverCost(withAssist, CARD_DEFS.precise)).toBe(0);
    plan.covers.push({ source: hand('precise'), zone: 1 });
    expect(analysePlan(battle, plan).covers.map(({ cost }) => cost)).toEqual([0, 1]);
  });

  it('shows that a prepared card can prevent a reshuffle only when it comes from the spent cards', async () => {
    const assets = await loadEncounter('ASH-E02', 'grave');
    const encounter = techniqueDrillEncounter(assets.encounter, TECHNIQUE_DRILLS.haftBrace);
    const battle = createBattle(18, { fighter: 'karna', encounter, startDistance: 'mid',
      expeditionDeck: ['haftBrace+', 'precise', 'cut', 'assist', 'wide', 'heavy', 'haftRow'],
      run: { techniqueIndex: 0, openingCards: ['precise', 'cut', 'assist'], tech: { signature: 'haftBrace', support: 'haftRow', relay: 'prepare' } } });
    const support = battle.deck.find((uid) => battle.cards[uid].kind === 'haftRow');
    battle.deck = battle.deck.filter((uid) => uid !== support);
    battle.discard.push(support);
    const plan = {
      covers: [{ source: battle.hand[0], zone: 1 }, { source: battle.hand[1], zone: 4 }],
      followup: battle.pilot.technique,
    };
    const analysis = analysePlan(battle, plan);
    expect(analysis.valid && analysis.followup.possible).toBe(true);
    expect(nextDrawPreview(battle, analysis)).toEqual({ damage: 3, mayAvoid: true });
    const resolved = commitTurn(battle, plan).state;
    expect(resolved.cards[resolved.hand[0]].kind).toBe('haftRow');
    expect(resolved.fatigue.count).toBe(0);
    battle.discard.pop();
    battle.deck[0] = support;
    expect(nextDrawPreview(battle, analysis)).toEqual({ damage: 3, mayAvoid: false });
    expect(commitTurn(battle, plan).state.fatigue.count).toBe(1);
  });

  it('marks a follow-up unavailable when a certain counter changes the boss form first', async () => {
    const assets = await loadEncounter('ASH-E02', 'grave');
    const drill = techniqueDrillEncounter(assets.encounter, TECHNIQUE_DRILLS.ironPoint);
    const encounter = { ...drill, tier: 'boss', patterns: [...drill.patterns, { ...drill.patterns[0], phase: 2 }] };
    const battle = createBattle(2, { encounter, startDistance: 'close', expeditionDeck: ['ironPoint+', 'precise'],
      run: { techniqueIndex: 0, tech: { signature: 'ironPoint', capstone: { name: '칠흑의 관통', mode: 'rip' } } } });
    battle.enemy.hp = Math.floor(battle.enemy.maxHp / 2) + 1;
    const plan = { covers: [{ source: battle.hand[0], zone: 4 }], followup: battle.pilot.technique, mastery: true };
    expect(analysePlan(battle, plan).followup).toMatchObject({ possible: false, interruption: 'phase' });
    const result = commitTurn(battle, plan);
    expect(result.state.enemy.phase).toBe(2);
    expect(result.state.pilot.masterySpent).toBeUndefined();
  });
});

it('lets only the planned Furnace Shatter turn use a precise parry without an attack modifier', async () => {
  const assets = await loadEncounter('ASH-E02', 'grave');
  const encounter = techniqueDrillEncounter(assets.encounter, TECHNIQUE_DRILLS.emberHew);
  const { run } = reachActThree({ fighter: 'karna', doctrine: 'ember-hew', lane: 'left', variation: 'tempo' });
  const stop = expeditionBattles(run.seed, run)[7];
  const tech = treeBattleProfile(run);
  const deck = ['emberHew+', 'precise', 'wide'];
  const battle = createBattle(17, { fighter: 'karna', encounter, startDistance: 'close', expeditionDeck: deck,
    run: { ...runBattleMods(run, stop), tech, techniqueIndex: 0 } });
  const plan = { covers: [{ source: battle.hand.find((uid) => battle.cards[uid].kind === 'precise'), zone: 4 }],
    followup: battle.pilot.technique };
  const ordinary = commitTurn(battle, plan);
  expect(ordinary.analysis.followup.possible).toBe(false);
  expect(ordinary.events.some(({ type }) => type === 'followup')).toBe(false);
  const reserved = commitTurn(battle, { ...plan, mastery: true });
  expect(reserved.analysis.followup.possible).toBe(true);
  expect(reserved.events.find(({ type }) => type === 'followup')).toMatchObject({ mastery: tech.capstone, enemyDamage: 30 });
  const spent = analysePlan({ ...battle, pilot: { ...battle.pilot, masterySpent: true } }, { ...plan, mastery: true });
  expect(spent.valid).toBe(false);
});

it('defaults to the tree signature after it is earned and honors explicit equipment choices', () => {
  const run = { ...createRun('karna', 44, null, 'ember-hew'), deck: ['haftBrace', 'emberHew+'] };
  expect(equippedTechnique(run).index).toBe(1);
  expect(equippedTechnique(equipRunTechnique(run, 0)).index).toBe(0);
  expect(equippedTechnique(equipRunTechnique(run, null))).toBeNull();
});
