// node scripts/melee-alpha-series.mjs [first seed] [last seed]
// Each line of stdout is one doctrine, mode and seed. Vite resolves the same
// roster and encounter manifests as the game, without a listening HTTP server.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const first = Number(process.argv[2] ?? 401);
const last = Number(process.argv[3] ?? 464);
assert(Number.isSafeInteger(first) && first >= 1 && Number.isSafeInteger(last) && last >= first);
const vite = await createServer({configFile:false, appType:'custom', logLevel:'error',
  server:{ws:false, middlewareMode:true, hmr:false, watch:null}, optimizeDeps:{noDiscovery:true}});
const load = path => vite.ssrLoadModule('/src/melee/' + path + '.js');
try {
  const runApi = await load('campaign/deck-run');
  const { createBattle, commitTurn } = await load('engine/index');
  const { STRATEGIES, candidatePlans } = await load('engine/bots');
  const { followupOption } = await load('engine/followups');
  const { egoDecide, readerOrder } = await load('engine/ego');
  const { egoAfterTurn } = await load('ui/ego-mode');
  const { loadEncounter } = await load('art/encounter-assets');
  const { doctrinesFor } = await load('campaign/deck-doctrines');
  const { pickRegions, expeditionBattles, routeSlot } = await load('campaign/expedition');
  const { runTreeOffers } = await load('campaign/tech-trees');
  const cache = {};

  async function play(seed, fighter, doctrine, ego) {
    let run = { ...runApi.createRun(fighter,seed,null,doctrine), regions:pickRegions(seed) };
    let route = expeditionBattles(seed,run);
    const row = {seed,fighter,doctrine,ego,fights:0,turns:0,shots:0,defended:0,unhurt:0,parries:0,
      mastery:false,unlocked:false,equipped:false,inReach:false,possible:false,reserved:false,united:false,refusals:0,won:false};
    for (let index=0; index<route.length; index++) {
      const stop = route[index];
      assert.equal(run.index,index);
      assert(routeSlot(route,index).includes(stop.enemy));
      const encounter = stop.enemy ? cache[stop.enemy] ??= (await loadEncounter(stop.enemy,stop.region.backdrop)).encounter : undefined;
      const mods = runApi.runBattleMods(run,stop);
      row.unlocked ||= !!mods.tech?.capstone;
      let state = createBattle(stop.seed,{fighter,encounter,run:mods,expeditionDeck:run.deck,
        startDistance:stop.distance ?? 'far',playerHp:run.hp});
      let sync = 0, united = false;
      row.fights++;
      while (state.phase === 'plan') {
        assert(state.turn <= 40);
        row.turns++;
        const decision = ego && egoDecide(state,{ fighter, order:readerOrder(state,fighter), trust:sync, united });
        const plan = decision ? decision.plan : STRATEGIES.greedy(state);
        // Per-run flags. Compare the equipment and range gates with the public
        // choices this policy could see, without consulting any hidden rolls.
        const pilot = state.pilot;
        const signature = pilot?.tech?.signature;
        if (pilot?.tech?.capstone && !pilot.masterySpent) {
          const equipped = state.cards[pilot.technique]?.kind === signature;
          row.equipped ||= equipped;
          if ((equipped || state.hand.some(u => state.cards[u]?.kind === signature))
              && !followupOption(state, signature)) {
            row.inReach = true;
            row.possible ||= candidatePlans(state).some(p => p.a.followup?.mastery && p.a.followup.possible);
          }
          row.reserved ||= !!plan.mastery;
        }
        const next = commitTurn(state,plan);
        if (decision) {
          const heard = egoAfterTurn(sync,state,next.state,decision);
          sync = heard.sync;
          united ||= heard.united;
          row.united ||= !!united;
          if (decision.refused) row.refusals++;
        }
        row.mastery ||= next.events.some(e => e.type === 'followup' && e.mastery);
        let hits = 0, guarded = 0, safe = 0, parries = 0;
        for (const e of next.events) {
          if (e.type !== 'shot') continue;
          const block = ['guard','parry'].includes(e.kind);
          guarded = block ? guarded+1 : 0;
          safe = block && !e.pierceGuard && !e.playerDamage ? safe+1 : 0;
          parries = e.kind === 'parry' ? parries+1 : 0;
          row.shots = Math.max(row.shots,++hits);
          row.defended = Math.max(row.defended,guarded);
          row.unhurt = Math.max(row.unhurt,safe);
          row.parries = Math.max(row.parries,parries);
        }
        state = next.state;
      }
      if (state.phase !== 'won') break;
      run = runApi.finishRunStop(run,index,route,state);
      for (let k=0; k<8 && runTreeOffers(run).length; k++) {
        const node = runTreeOffers(run)[0];
        const updated = runApi.chooseRunTree(run,index,node.id,0);
        assert.notEqual(updated,run);
        run = updated;
      }
      if (run.pending) {
        const [relic] = runApi.relicOptions(run);
        if (relic) run = runApi.chooseRunRelic(run,index,relic.id);
        const paths = runApi.routeOptions(run);
        if (paths.length) {
          const preferred = route[index+1].enemy;
          run = runApi.chooseRunRoute(run,index,paths.includes(preferred) ? preferred : paths[0]);
          route = expeditionBattles(run.seed,run);
        }
        run = runApi.chooseAutoReward(run,index,stop);
        assert.notEqual(run.index,index);
      }
    }
    return { ...row, won:!!run.finished };
  }

  const total = { runs:0,wins:0,guard5:0,guard6:0,clean5:0,clean6:0,parry5:0,mastery:0 };
  for (let seed=first;seed<=last;seed++) {
    for (const fighter of ['hero','liv']) for (const {id} of doctrinesFor(fighter)) for (const ego of [false,true]) {
      const row = await play(seed,fighter,id,ego);
      console.log(JSON.stringify(row));
      total.runs++;
      total.wins += Number(row.won);
      total.guard5 += Number(row.defended >= 5);
      total.guard6 += Number(row.defended >= 6);
      total.clean5 += Number(row.unhurt >= 5);
      total.clean6 += Number(row.unhurt >= 6);
      total.parry5 += Number(row.parries >= 5);
      total.mastery += Number(row.mastery);
    }
  }
  console.error(JSON.stringify(total));
} finally {
  await vite.close();
}
