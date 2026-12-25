// 공격을 읽는 신뢰 규칙(docs/melee/TRUST-READING.ko.md)으로 원정을 치른다. 화면은 띄우지 않는다.
// node scripts/melee-trust-sim.mjs [첫 시드] [끝 시드] [이어 가기 규칙] [시작 신뢰] [인물]
// reader 매 턴 맞는 지시 / late 한 턴 늦게 / some 셋 중 둘만 맞힘 / wrong 늘 틀림 / free, hold, press 늘 그 지시
// TRUST='{"follow":0.1}'로 수치를 바꿔 잴 수 있다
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
  const { cardWish, settleWish, repayWish } = await load('campaign/card-wish');
  const W = process.env.WISH; // give 전사가 원하는 카드 / mine 덱에 맞는 카드 / mix 덱에 핵심이 들어온 뒤로 번갈아
  const { createBattle, commitTurn } = await load('engine/index');
  const { egoDecide, rightOrder, readVolley, nextSync, syncDelta, TRUST } = await load('engine/ego');
  Object.assign(TRUST, JSON.parse(process.env.TRUST ?? '{}'));
  const { loadEncounter } = await load('art/encounter-assets');
  const { doctrinesFor } = await load('campaign/deck-doctrines');
  const { pickRegions, expeditionBattles } = await load('campaign/expedition');
  const { runTreeOffers } = await load('campaign/tech-trees');
  const cache = {};
  async function play(seed, fighter, doctrine, rule, policy, base) {
    let run = { ...api.createRun(fighter, seed, null, doctrine), regions: pickRegions(seed) };
    let route = expeditionBattles(seed, run), trust = base;
    const row = { fights: 0, turns: 0, refusals: 0, unions: 0, boss: 0, won: 0, trust: [], kinds: { safe: 0, graze: 0, heavy: 0 }, up: 0, down: 0 };
    for (let index = 0; index < route.length; index++) {
      const stop = route[index];
      const encounter = stop.enemy ? cache[stop.enemy] ??= (await loadEncounter(stop.enemy, stop.region.backdrop)).encounter : undefined;
      let state = createBattle(stop.seed, { fighter, encounter, run: api.runBattleMods(run, stop), expeditionDeck: run.deck, startDistance: stop.distance ?? 'far', playerHp: run.hp });
      let sync = trust, united = false, lagged = 'free';
      row.trust.push(trust);
      while (state.phase === 'plan' && state.turn <= 40) {
        const right = rightOrder(state, fighter);
        row.kinds[readVolley(state).kind]++;
        const order = { reader: () => right, late: () => lagged, free: () => 'free', hold: () => 'hold', press: () => 'press', wrong: () => ['hold', 'press', 'free'].find(o => o !== right), some: () => (state.turn * 7 + index * 5 + seed) % 3 ? right : 'free' }[policy]();
        lagged = right;
        const decision = egoDecide(state, { fighter, order, trust: sync, united });
        const next = commitTurn(state, decision.plan).state;
        const delta = united ? 0 : syncDelta(state, next, decision);
        sync = nextSync(sync, delta); united ||= sync >= 1; row.up += Number(delta > 0); row.down += Number(delta < 0); row.turns++; row.refusals += Number(!!decision.refused); state = next;
      }
      if (state.phase !== 'won') break;
      row.fights++; row.unions += Number(united); row.boss += Number(!!stop.endOfAct); trust = rule({ sync, united }); if (W) { const paid = repayWish(run, trust, state.log); if (paid) { trust = paid.trust; run = { ...run, wish: undefined }; row.repaid = (row.repaid ?? 0) + 1; } }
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
        const wish = W && cardWish(run, stop), before = run;
        const give = W === 'give' || W === 'mix' && index % 2 === 1;
        if (wish && give) { const next = api.chooseRunReward(run, index, stop, { kind: wish.kind }); if (next !== run) run = next; }
        if (run === before) run = api.chooseAutoReward(run, index, stop);
        if (wish) { const added = run.deck.find(e => !before.deck.includes(e)) ?? null, gave = give || added === wish.kind;
          const settled = settleWish({ ...before, trust }, wish, { kind: gave ? wish.kind : added ?? 'other' }); trust = settled.trust ?? 0; run = { ...run, wish: settled.wish }; row[settled.reply] = (row[settled.reply] ?? 0) + 1; }
      }
    }
    row.won = Number(!!run.finished); return row;
  }
  const rows = {}, base = Number(process.argv[5] ?? 0);
  for (const name of (process.argv[4] ?? 'keep').split(',')) for (const fighter of process.argv[6] ? [process.argv[6]] : ['hero', 'liv']) for (const policy of (process.env.POLICY ?? 'free,wrong,late,some,reader').split(',')) {
    const all = [];
    for (let seed = first; seed <= last; seed++) for (const { id } of doctrinesFor(fighter)) all.push(await play(seed, fighter, id, RULES[name], policy, base));
    const sum = key => all.reduce((n, r) => n + r[key], 0), at = i => { const v = all.map(r => r.trust[i]).filter(x => x != null); return v.length ? Math.round(100 * v.reduce((a, b) => a + b, 0) / v.length) : '-'; };
    rows[`${fighter} ${policy} ${name}`] = { '완주%': Math.round(100 * sum('won') / all.length), '이긴 전투': (sum('fights') / all.length).toFixed(1), '보스': (sum('boss') / all.length).toFixed(2),
      '거부/턴': (sum('refusals') / sum('turns')).toFixed(2), '합일/원정': (sum('unions') / all.length).toFixed(2), '합일 본 원정%': Math.round(100 * all.filter(r => r.unions).length / all.length),
      '오름/턴': (sum('up') / sum('turns')).toFixed(2), '내림/턴': (sum('down') / sum('turns')).toFixed(2), ...(W ? { '집어 줌': (all.reduce((n, r) => n + (r.granted ?? 0), 0) / all.length).toFixed(1), '거절': (all.reduce((n, r) => n + (r.denied ?? 0) + (r.yielded ?? 0), 0) / all.length).toFixed(1), '갚음': (all.reduce((n, r) => n + (r.repaid ?? 0), 0) / all.length).toFixed(1) } : {}), '신뢰 2번째': at(1), '4번째': at(3), '8번째': at(7) };
  }
  console.table(rows);
} finally { await vite.close(); }
