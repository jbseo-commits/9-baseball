// Run from the repository root: node scripts/melee-chapter-routes.mjs > chapter-routes.json
// Route evidence is deterministic and includes actual dispatched shots. No save, RNG or state overrides.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true, watch: null },
  appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'error' });
try {
  const modules = ['engine/index', 'engine/bots', 'engine/encounter', 'campaign/deck-run',
    'campaign/expedition', 'campaign/deck-doctrines', 'campaign/tech-trees'];
  const [engine, bot, { createEncounter }, deck, { expeditionBattles }, { DECK_DOCTRINES }, { runTreeOffers }] =
    await Promise.all(modules.map((name) => server.ssrLoadModule(`/src/melee/${name}.js`)));
  const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
  const source = 'docs/melee/enemy-roster';
  const roster = await json(`${source}/roster.json`);
  const display = await json(`${source}/production/projectiles.json`);
  const encounters = new Map(await Promise.all(roster.enemies.map(async (enemy) => {
    const path = enemy.id === 'ASH-E02' ? 'assets/melee/ash-shield-burst' : `${source}/production/${enemy.id}`;
    return [enemy.id, createEncounter(enemy, await json(`${path}/manifest.json`), display[enemy.id])];
  })));

  // In two demonstrations an intentional player saves the once-per-fight mastery for the six shots.
  // Hero stays at a legal distance for scarfBreak. Only public attack forecasts enter the score.
  function choosePlan(battle, reserve) {
    if (!reserve || battle.encounter?.id !== 'ASH-B01') return bot.STRATEGIES.greedy(battle);
    const six = battle.intent.shots.length === 6;
    let best, bestScore = -Infinity;
    for (const { plan, a } of bot.candidatePlans(battle)) {
      if (!six && (plan.mastery || battle.player.fighter === 'hero' && (plan.move || plan.followup))) continue;
      const score = bot.scorePlan(battle, a) + (six && plan.mastery && a.followup?.possible ? 1000 : 0);
      if (score > bestScore) { best = plan; bestScore = score; }
    }
    return best ?? bot.STRATEGIES.greedy(battle);
  }

  // shared: learn first offered node and pick bandage if offered. Every reward costs the one checkpoint choice.
  function settle(run, index, stop, policy, signature, used) {
    let offers = runTreeOffers(run);
    while (offers.length) {
      const slot = run.deck.findIndex((entry) => entry === 'heavy' || entry === 'stance');
      const next = deck.chooseRunTree(run, index, offers[0].id, Math.max(0, slot));
      assert.notEqual(next, run);
      run = next;
      offers = runTreeOffers(run);
    }
    const relics = deck.relicOptions(run);
    if (relics.length) run = deck.chooseRunRelic(run, index, (relics.find((x) => x.id === 'bandage') ?? relics[0]).id);
    if (deck.hasKilnChoice(run)) run = deck.chooseKilnRoad(run, 'volley');
    const cards = deck.rewardOptions(run, stop);
    const replacement = run.deck.findIndex((entry) => entry === 'stance' || entry === 'heavy');
    const legal = cards.filter((c) => c.from || run.deck.length < deck.DECK_LIMIT || replacement >= 0 && c.kind !== run.deck[replacement]);
    const select = (c) => c && { kind: c.kind, ...(c.from || run.deck.length < deck.DECK_LIMIT ? {} : { replace: replacement }) };
    let choice = select(legal.find((c) => c.kind === signature) ?? legal.find((c) => c.from));
    if (!choice && policy !== 'cards') {
      const paths = deck.rewardPaths(run, stop);
      const train = run.deck.findIndex((entry) => ['wide', 'cut', 'precise'].includes(entry));
      const remove = run.deck.findIndex((entry, i) => ['stance', 'heavy', 'assist'].includes(entry) && run.deck.indexOf(entry) < i);
      if (paths.includes('rest') && run.hp < 60) choice = { rest: true };
      else if (policy === 'facilities' && paths.includes('remove') && run.deck.length > 10 && index % 3 === 2 && remove >= 0) choice = { remove };
      else if (paths.includes('upgrade') && train >= 0) choice = { upgrade: train };
    }
    if (!choice && policy !== 'demonstration') choice = select(legal[0]);
    const action = choice ? Object.keys(choice)[0] : 'skip';
    used[action] = (used[action] ?? 0) + 1;
    const next = deck.chooseRunReward(run, index, stop, choice);
    assert.equal(next.index, index + 1);
    return next;
  }

  function expedition(fighter, doctrine, seed, policy, reserve = false) {
    let run = deck.createRun(fighter, seed, null, doctrine);
    const schedule = expeditionBattles(seed, run);
    const signature = DECK_DOCTRINES[fighter].find((d) => d.id === doctrine).technique;
    const used = {};
    let stopsWon = 0, gateHp, six;
    for (const [index, stop] of schedule.entries()) {
      let battle = engine.createBattle(stop.seed, { fighter, startDistance: stop.distance, encounter: encounters.get(stop.enemy),
        playerHp: run.hp, expeditionDeck: run.deck, run: deck.runBattleMods(run, stop) });
      while (battle.phase === 'plan' && battle.turn <= 40) {
        const { events, state } = engine.commitTurn(battle, choosePlan(battle, reserve));
        const finish = events.find((e) => e.type === 'followup' && e.mastery);
        const contacts = events.filter((e) => e.type === 'shot');
        if (!six && stop.enemy === 'ASH-B01' && battle.enemy.phase === 2 && contacts.length === 6 && finish) {
          six = { turn: battle.turn, tech: finish.kind, mastery: finish.mastery.name, tree: run.tree,
            hand: battle.hand.map((id) => battle.cards[id].kind), contacts: contacts.map((e) => [e.zone, e.kind]),
            hp: [battle.player.hp, state.player.hp], enemyHp: [battle.enemy.hp, state.enemy.hp] };
        }
        battle = state;
      }
      assert.notEqual(battle.phase, 'plan');
      if (!index) gateHp = battle.player.hp;
      if (battle.phase !== 'won') break;
      stopsWon++;
      run = deck.finishRunStop(run, index, schedule, battle);
      if (run.finished) break;
      run = settle(run, index, stop, policy, signature, used);
    }
    return { fighter, doctrine, seed, gateHp, stopsWon, used, six };
  }

  const demonstrations = [['liv', 'thorn-reap', 9], ['hero', 'red-oath', 23, true],
    ['karna', 'ember-hew', 113, true], ['ines', 'veil-knives', 11]].map(([fighter, doctrine, seed, reserve]) => {
    const result = expedition(fighter, doctrine, seed, 'demonstration', reserve);
    assert.ok(result.six, `Expected six actual shots and the learned skill for ${fighter}/${seed}`);
    return result;
  });
  const paired = { pairs: 0, afterBothGates: 0, completed: { both: 0, cardsOnly: 0, facilitiesOnly: 0, neither: 0 },
    cards: { actBossesBeaten: [0, 0, 0], choices: {} }, facilities: { actBossesBeaten: [0, 0, 0], choices: {} } };
  for (const [fighter, doctrines] of Object.entries(DECK_DOCTRINES)) for (const d of doctrines) for (let seed = 1; seed <= 8; seed++) {
    const run = (policy) => expedition(fighter, d.id, seed, policy);
    const cards = run('cards'), facilities = run('facilities');
    assert.equal(cards.gateHp, facilities.gateHp);
    assert.equal(Boolean(cards.stopsWon), Boolean(facilities.stopsWon));
    paired.pairs++;
    if (cards.stopsWon) paired.afterBothGates++;
    for (const [kind, result] of Object.entries({ cards, facilities })) {
      for (const [i, requirement] of [4, 7, 10].entries()) if (result.stopsWon >= requirement) paired[kind].actBossesBeaten[i]++;
      for (const [action, count] of Object.entries(result.used)) paired[kind].choices[action] = (paired[kind].choices[action] ?? 0) + count;
    }
    const a = cards.stopsWon === 10, b = facilities.stopsWon === 10;
    paired.completed[a ? b ? 'both' : 'cardsOnly' : b ? 'facilitiesOnly' : 'neither']++;
  }
  console.log(JSON.stringify({ source: 'Fresh meta, production manifests, legal seeded 10-stop expeditions, carried HP and the selected volley road at the Kiln crossing.',
    demonstrationsPolicy: 'Greedy; hero and Karna reserve mastery at the final boss. Signature or offered card transformation first, otherwise rest below 60 HP, train the first plain wide/cut/precise, or skip.',
    pairedPolicy: '5 fighters × 2 decks × seeds 1–8 per arm. Same greedy combat, first skill tree path, bandage or first relic, signature or offered transformation first. Card-only then drafts the first legal offer. Facilities then rest below 60 HP; on every third completed checkpoint with deck >10, remove a duplicate stance/heavy/assist; otherwise train the first plain wide/cut/precise, then first legal card or skip. No human difficulty inference.',
    demonstrations, paired }, null, 2));
} finally {
  await server.close();
}
