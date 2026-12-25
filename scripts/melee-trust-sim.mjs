// 신뢰를 전투 사이에 이어 갈 때 원정이 얼마나 쉬워지는지 본다. 화면은 띄우지 않는다.
// node scripts/melee-trust-sim.mjs [첫 시드] [끝 시드] [규칙,규칙] [시작 신뢰]
import { createServer } from 'vite';

const first = Number(process.argv[2] ?? 1), last = Number(process.argv[3] ?? 40);
const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'error',
  server: { ws: false, middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = path => vite.ssrLoadModule('/src/melee/' + path + '.js');
// 전투가 끝난 뒤의 신뢰와 합일 여부로 다음 전투의 시작 신뢰를 정한다
const RULES = {
  reset: () => 0,
  keep: ({ sync, united }) => united ? .6 : sync,
  low: ({ sync, united }) => united ? .4 : Math.min(.6, sync),
  half: ({ sync, united }) => united ? .5 : Math.round(sync * 50) / 100,
  full: ({ sync }) => sync,
};
try {
  const api = await load('campaign/deck-run');
  const { createBattle, commitTurn } = await load('engine/index');
  const { egoDecide, readerOrder } = await load('engine/ego');
  const { egoAfterTurn } = await load('ui/ego-mode');
  const { loadEncounter } = await load('art/encounter-assets');
  const { doctrinesFor } = await load('campaign/deck-doctrines');
  const { pickRegions, expeditionBattles } = await load('campaign/expedition');
  const { runTreeOffers } = await load('campaign/tech-trees');
  const cache = {};
  async function play(seed, fighter, doctrine, rule, policy, base) {
    let run = { ...api.createRun(fighter, seed, null, doctrine), regions: pickRegions(seed) };
    let route = expeditionBattles(seed, run), trust = base;
    const row = { fights: 0, turns: 0, refusals: 0, unions: 0, boss: 0, won: 0, trust: [] };
    for (let index = 0; index < route.length; index++) {
      const stop = route[index];
      const encounter = stop.enemy ? cache[stop.enemy] ??= (await loadEncounter(stop.enemy, stop.region.backdrop)).encounter : undefined;
      let state = createBattle(stop.seed, { fighter, encounter, run: api.runBattleMods(run, stop), expeditionDeck: run.deck, startDistance: stop.distance ?? 'far', playerHp: run.hp });
      let sync = trust, united = false, lagged = 'free';
      row.trust.push(trust);
      while (state.phase === 'plan' && state.turn <= 40) {
        const order = policy === 'reader' ? readerOrder(state, fighter) : policy === 'lag' ? lagged : 'free';
        lagged = readerOrder(state, fighter);
        const decision = egoDecide(state, { fighter, order, trust: sync, united });
        const next = commitTurn(state, decision.plan).state;
        const heard = egoAfterTurn(sync, state, next, decision);
        sync = heard.sync; united ||= heard.united; row.turns++; row.refusals += Number(!!decision.refused); state = next;
      }
      if (state.phase !== 'won') break;
      row.fights++; row.unions += Number(united); row.boss += Number(!!stop.endOfAct); trust = rule({ sync, united });
      run = api.finishRunStop(run, index, route, state);
      for (let k = 0; k < 8 && runTreeOffers(run).length; k++) run = api.chooseRunTree(run, index, runTreeOffers(run)[0].id, 0);
      if (run.pending) {
        const [relic] = api.relicOptions(run);
        if (relic) run = api.chooseRunRelic(run, index, relic.id);
        const paths = api.routeOptions(run);
        if (paths.length) {
          const wanted = route[index + 1].enemy;
          run = api.chooseRunRoute(run, index, paths.includes(wanted) ? wanted : paths[0]); route = expeditionBattles(run.seed, run);
        }
        run = api.chooseAutoReward(run, index, stop);
      }
    }
    row.won = Number(!!run.finished); return row;
  }
  const rows = {}, base = Number(process.argv[5] ?? 0);
  for (const name of (process.argv[4] ?? Object.keys(RULES).join()).split(',')) for (const fighter of ['hero', 'liv']) for (const policy of ['free', 'lag', 'reader']) {
    if (policy === 'free' && name !== 'reset') continue; // 맡겨 두면 신뢰는 움직이지 않는다
    const all = [];
    for (let seed = first; seed <= last; seed++) for (const { id } of doctrinesFor(fighter)) all.push(await play(seed, fighter, id, RULES[name], policy, base));
    const sum = key => all.reduce((n, r) => n + r[key], 0), at = i => { const v = all.map(r => r.trust[i]).filter(x => x != null); return v.length ? Math.round(100 * v.reduce((a, b) => a + b, 0) / v.length) : '-'; };
    rows[`${fighter} ${policy} ${name}`] = { '완주%': Math.round(100 * sum('won') / all.length), '이긴 전투': (sum('fights') / all.length).toFixed(1), '보스': (sum('boss') / all.length).toFixed(2),
      '거부/턴': (sum('refusals') / sum('turns')).toFixed(2), '합일/원정': (sum('unions') / all.length).toFixed(2), '합일 본 원정%': Math.round(100 * all.filter(r => r.unions).length / all.length),
      '신뢰 2번째': at(1), '4번째': at(3), '8번째': at(7) };
  }
  console.table(rows);
} finally { await vite.close(); }
