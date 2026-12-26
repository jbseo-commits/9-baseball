// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import bossManifest from '../../docs/melee/enemy-roster/production/BELL-B01/manifest.json';
import display from '../../docs/melee/enemy-roster/production/projectiles.json';
import {
  DECK_LIMIT, RELICS, chooseRunReward, createRun, finishRunStop, readDeckRun, relicOptions, rewardOptions, rewardPaths,
  runBattleMods, saveDeckRun, tacticTrade,
} from '../../src/melee/campaign/deck-run.js';
import { DRAFT_VERSION, conceptDeck, depthPool, usesDeckDepth } from '../../src/melee/campaign/expedition-draft.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { chooseRunTree } from '../../src/melee/campaign/deck-run.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import {
  AXES, DEPTH_CARDS, MAX_HAND, cardRarity, depthCardsFor, depthRoles, GENERIC_DEPTH,
} from '../../src/melee/engine/depth-cards.js';
import { createEncounter } from '../../src/melee/engine/encounter.js';
import {
  CARD_DEFS, FIGHTERS, TUNING, analysePlan, commitTurn, createBattle, deckEntryDef, forecastVolleyDamage, landedDamage,
} from '../../src/melee/engine/index.js';
import { strikeCost } from '../../src/melee/engine/plan.js';
import { candidatePlans, scorePlan } from '../../src/melee/engine/bots.js';
import { STRIKE_BEATS, compileTurn } from '../../src/melee/stage/timeline.js';
import { depthLines } from '../../src/melee/ui/depth-forecast.js';
import { planVerdict } from '../../src/melee/ui/zone-forecast.js';
import { rewardTags } from '../../src/melee/ui/Expedition.jsx';

const filler = ['assist', 'assist', 'wide', 'cut', 'precise', 'assist', 'wide', 'cut'];
const shot = (zone, extra = {}) => ({ zone, weights: { [zone]: 1 }, ...extra });
const uid = (state, kind) => state.hand.find((card) => state.cards[card].kind === kind);
const won = { player: { hp: 70 }, log: [] };

/** A fight that opens with `first` in hand and a fixed, public volley. */
function fight(first, { fighter = 'hero', distance = 'close', targets = [shot(4)], relics = [], hp = 100, enemyHp = 200 } = {}) {
  const state = createBattle(5, { fighter, startDistance: distance, playerHp: hp, expeditionDeck: [...first, ...filler],
    run: { pressure: 0, relics, openingCards: first } });
  state.intent = { ...state.intent, shots: targets, retreat: false };
  state.enemy.hp = state.enemy.maxHp = enemyHp;
  return state;
}
const plan = (state, mods = [], covers = []) => ({ covers, mods: mods.map((kind) => uid(state, kind)), move: false, finisher: false });

describe('선택형 전술 맞교환', () => {
  it.each(['hero', 'liv'])('keeps %s offers stable and only exchanges a spare for the displayed common tactic', fighter => {
    for (const { id } of doctrinesFor(fighter)) {
      const run = { ...createRun(fighter, 9, null, id), pending: true, tree: ['left-fork'] };
      const stop = expeditionBattles(run.seed, run)[0];
      const offers = rewardOptions(run, stop);
      const trade = tacticTrade(run, offers);
      expect(CARD_DEFS[trade.kind].owner).toBe(fighter);
      expect(cardRarity(CARD_DEFS[trade.kind])).toBe('common');
      expect(offers.map(o => o.kind)).not.toContain(trade.kind);
      expect(run.deck).not.toContain(trade.kind);
      expect(tacticTrade(run, rewardOptions(run, stop))).toEqual(trade);
      expect(rewardOptions(run, stop)).toEqual(offers);
      for (const change of [{ replace: undefined }, { replace: 0 }, { tradeFor: undefined }, { tradeFor: 'fake' }, { kind: 'cleave' }]) {
        expect(chooseRunReward(run, 0, stop, { ...trade, ...change })).toBe(run);
      }
      const next = chooseRunReward(run, 0, stop, trade);
      expect(next.deck).toHaveLength(run.deck.length);
      expect(next.deck[trade.replace]).toBe(trade.kind);
      expect(next.deck).toContain(run.deck[trade.replace]);
      expect(next.deck.filter(k => k === 'precise').length).toBeGreaterThanOrEqual(2);
      expect(next.hp).toBe(run.hp);
      expect(chooseRunReward(next, 0, stop, trade)).toBe(next);
      expect(tacticTrade({ ...run, draft: 4 }, offers)).toBeNull();
      expect(tacticTrade({ ...run, deck: ['wide', 'wide+', 'precise', 'precise'] }, offers)).toBeNull();
      expect(tacticTrade(run, [{ lane: 'tactic', kind: 'cleave' }])).toBeNull();
      expect(tacticTrade(run, [{ ...offers[2], entry: offers[2].kind + '+' }])).toBeNull();
    }
  });
});

describe('베기 · strike cards', () => {
  it('deal their distance damage after the volley and take a cover slot', () => {
    const state = fight(['quickCut', 'assist', 'assist']);
    const analysis = analysePlan(state, plan(state, ['quickCut']));
    expect(analysis.depth.strike).toBe(CARD_DEFS.quickCut.strike.close);
    const { events, state: next } = commitTurn(state, plan(state, ['quickCut']));
    const order = events.map(({ type }) => type);
    expect(order.indexOf('strike')).toBeGreaterThan(order.lastIndexOf('shot'));
    const strike = events.find(({ type }) => type === 'strike');
    expect(strike.enemyDamage).toBe(CARD_DEFS.quickCut.strike.close);
    expect(next.enemy.hp).toBe(200 - CARD_DEFS.quickCut.strike.close);
    expect(next.log.at(-1).plan.strike).toEqual(['quickCut']);

    const full = fight(['quickCut', 'assist', 'precise', 'assist'], { targets: [shot(3), shot(4), shot(5)] });
    full.hand = [...full.hand, ...full.deck.splice(0, 1)];
    const covers = ['assist', 'precise'].map((kind, i) => ({ source: uid(full, kind), zone: 3 + i }));
    const third = full.hand.find((card) => full.cards[card].kind === 'assist' && card !== covers[0].source);
    const errors = analysePlan(full, { ...plan(full, ['quickCut'], [...covers, { source: third, zone: 5 }]) }).errors;
    expect(errors.some((error) => error.includes('베기도 방어 칸'))).toBe(true);
  });

  it('add 위험 damage for every hit taken and stop at a boss phase line', () => {
    const state = fight(['woundCut', 'assist', 'assist'], { targets: [shot(1), shot(7)] });
    const { events } = commitTurn(state, plan(state, ['woundCut']));
    const strike = events.find(({ type }) => type === 'strike');
    expect(strike.wounds).toBe(2);
    expect(strike.enemyDamage).toBe(CARD_DEFS.woundCut.strike.close + 2 * CARD_DEFS.woundCut.woundStrike);

    const encounter = createEncounter(ENEMIES['BELL-B01'], bossManifest, display['BELL-B01']);
    const boss = createBattle(5, { encounter, fighter: 'hero', startDistance: 'close', expeditionDeck: ['cleave', 'assist', 'assist', ...filler],
      run: { pressure: 0, relics: [], openingCards: ['cleave', 'assist', 'assist'] } });
    boss.intent = { ...boss.intent, shots: [shot(0)], special: undefined };
    boss.enemy.hp = Math.floor(boss.enemy.maxHp / 2) + 5;
    const result = commitTurn(boss, plan(boss, ['cleave']));
    expect(result.state.enemy.hp).toBe(Math.floor(boss.enemy.maxHp / 2));
    expect(result.events.find(({ type }) => type === 'strike').enemyDamage).toBe(5);
    expect(result.events.some(({ type }) => type === 'enemyPhase')).toBe(true);
  });
});

describe('위험 · 뽑기 · 기력 · 소모', () => {
  it('pays HP before the first contact and refuses the last point', () => {
    const state = fight(['bloodPrice', 'assist', 'assist'], { targets: [shot(4)] });
    const { events, state: next } = commitTurn(state, plan(state, ['bloodPrice']));
    expect(events[1]).toMatchObject({ type: 'pay', amount: 4, playerHp: 96 });
    expect(next.player.hp).toBe(96 - landedDamage(state, false));
    // The plan verdict (결정 button, lethal warning, pending-loss bar) counts the payment with the volley.
    const paying = analysePlan(state, plan(state, ['bloodPrice']));
    expect(planVerdict(state, paying).hurt).toBe(4 + landedDamage(state, false));
    const thin = fight(['bloodPrice', 'assist', 'assist'], { hp: 4 });
    expect(analysePlan(thin, plan(thin, ['bloodPrice'])).errors.join()).toContain('체력이 부족합니다');
  });

  it('draws and energises the next turn, never past five cards', () => {
    const state = fight(['tideTurn', 'inesWeave', 'assist'], { fighter: 'ines', targets: [shot(4)] });
    const analysis = analysePlan(state, plan(state, ['tideTurn']));
    expect(analysis.depth).toMatchObject({ hpCost: 6, energy: 3, draw: 2 });
    const { state: next } = commitTurn(state, plan(state, ['tideTurn']));
    expect(next.energy).toBe(TUNING.energy + 3);
    expect(next.hand).toHaveLength(TUNING.handSize + 2);
    expect(MAX_HAND).toBe(TUNING.handSize + 2);
    const both = commitTurn(next, plan(next, next.hand.some((c) => next.cards[c].kind === 'inesWeave') ? ['inesWeave'] : []));
    expect(both.state.hand.length).toBeLessThanOrEqual(MAX_HAND);
  });

  it('removes a 소모 card from the fight, also through a reshuffle', () => {
    let state = fight(['cleave', 'assist', 'assist']);
    const card = uid(state, 'cleave');
    const first = commitTurn(state, plan(state, ['cleave']));
    expect(first.events.some(({ type }) => type === 'exhaust')).toBe(true);
    state = first.state;
    expect(state.exhausted).toEqual([card]);
    for (let turn = 0; turn < 8 && state.phase === 'plan'; turn++) {
      expect([...state.deck, ...state.hand, ...state.discard]).not.toContain(card);
      state = commitTurn(state, { covers: [], mods: [], move: false, finisher: false }).state;
    }
  });

  it('shields the first hit this turn, in the forecast and the result alike', () => {
    const state = fight(['ironNerve', 'assist', 'assist'], { targets: [shot(4), shot(7)] });
    const analysis = analysePlan(state, plan(state, ['ironNerve']));
    const hit = landedDamage(state, false);
    expect(forecastVolleyDamage(state, analysis.shots, analysis.depth.shield)).toBe(2 * hit - Math.min(hit, 8));
    const { state: next } = commitTurn(state, plan(state, ['ironNerve']));
    expect(next.player.hp).toBe(100 - (2 * hit - Math.min(hit, 8)));
  });
});

describe('축 · per-fighter axis', () => {
  it('runs only with an axis card, builds on contacts, and is spent all at once', () => {
    expect(fight(['quickCut', 'assist', 'assist']).pilot.stacks).toBeUndefined();
    let state = fight(['heroNotch', 'precise', 'assist'], { targets: [shot(4)] });
    expect(state.pilot.stacks).toBe(0);
    let result = commitTurn(state, plan(state, ['heroNotch'], [{ source: uid(state, 'precise'), zone: 4 }]));
    expect(result.state.pilot.stacks).toBe(1);
    state = fight(['heroRelease', 'assist', 'assist'], { targets: [shot(4)] });
    state.pilot.stacks = 3;
    const analysis = analysePlan(state, plan(state, ['heroRelease']));
    expect(analysis.depth.spent).toBe(3);
    expect(analysis.depth.strike).toBe(CARD_DEFS.heroRelease.strike.close + 3 * CARD_DEFS.heroRelease.spend.strike);
    result = commitTurn(state, plan(state, ['heroRelease']));
    expect(result.state.pilot.stacks).toBe(0);
    expect(depthLines(state, analysis.depth).map(({ text }) => text)).toContain(`${AXES.hero.name} 3 모두 사용`);
  });

  it('gives every fighter an axis, its own builder and its own payoff', () => {
    for (const { id } of FIGHTERS) {
      expect(AXES[id]?.name).toBeTruthy();
      const own = depthCardsFor(id).map((kind) => CARD_DEFS[kind]);
      expect(own).toHaveLength(['hero', 'liv'].includes(id) ? 11 : 6);
      expect(own.some((def) => def.stack || def.stackOnParry || def.stackOnGuard || def.stackOnHit || def.stackOnLink)).toBe(true);
      expect(own.some((def) => def.spend)).toBe(true);
      expect(own.some((def) => def.strike)).toBe(true);
      expect(own.some((def) => def.exhaust && cardRarity(def) === 'rare')).toBe(true);
    }
  });
});

describe('돌려막기 카드', () => {
  const guards = { hero: 'heroWhirl', liv: 'livWhirl' }, folds = { hero: 'heroSheathe', liv: 'livFurl' };

  it.each(['hero', 'liv'])('%s: 카드 칸에서 막은 만큼만 축이 쌓이고, 칸 밖에서 막은 것은 세지 않는다', (fighter) => {
    const kind = guards[fighter];
    // 가슴(4)·오른팔(5)은 카드 안, 머리 왼쪽(0)은 보조 받기만 막는다
    const state = fight([kind, 'assist', 'assist'], { fighter, targets: [shot(4), shot(5), shot(0)] });
    const chosen = plan(state, [], [{ source: uid(state, kind), zone: 4 }, { source: uid(state, 'assist'), zone: 0 }]);
    const analysis = analysePlan(state, chosen);
    expect(analysis.valid).toBe(true);
    expect(depthLines(state, analysis.depth).map(({ text }) => text)).toContain(`${AXES[fighter].name} 돌려막을 때마다 +1`);
    const { state: next, events } = commitTurn(state, chosen);
    expect(events.filter((e) => e.type === 'shot').every((e) => ['guard', 'parry'].includes(e.kind))).toBe(true);
    expect(next.pilot.stacks).toBe(2);
    expect(events[0].defense.flourish).toBe(true);
  });

  it.each(['hero', 'liv'])('%s: 두 발을 막아야 축과 다음 기력을 한 번 받는다', (fighter) => {
    const kind = folds[fighter], { tally } = CARD_DEFS[kind];
    const play = (targets, distance) => {
      const state = fight([kind, 'cut', 'assist'], { fighter, targets, distance });
      const chosen = plan(state, [kind], [{ source: uid(state, 'cut'), zone: 4 }]);
      expect(depthLines(state, analysePlan(state, chosen).depth).map(({ key }) => key)).toContain('tally');
      return commitTurn(state, chosen).state;
    };
    const one = play([shot(4), shot(0)]);
    expect(one.pilot.stacks).toBe(0);
    expect(one.energy).toBe(TUNING.energy);
    // 막을 화살이 한 발뿐이면 헛되이 쓰기 전에 알린다 (장판은 세지 않는다)
    const lone = fight([kind, 'cut', 'assist'], { fighter, targets: [shot(4), shot(1, { ground: true })] });
    const warning = depthLines(lone, analysePlan(lone, plan(lone, [kind])).depth).find(({ key }) => key === 'tally');
    expect(warning).toMatchObject({ tone: 'cost', text: '막을 화살 1발 · 2발 보상은 이번 턴 없음' });
    // 확정된 일섬은 두 번째 화살을 끊는다
    const slash = fight([kind, 'precise', 'assist'], { fighter, targets: [shot(4), shot(1)] });
    const cut = { ...plan(slash, [kind], [{ source: uid(slash, 'precise'), zone: 4 }]), finisher: true };
    const forecast = analysePlan(slash, cut);
    expect(forecast.valid).toBe(true);
    expect(depthLines(slash, forecast.depth, forecast.liveCount).find(({ key }) => key === 'tally').tone).toBe('cost');
    expect(commitTurn(slash, cut).state.pilot.stacks).toBe(0);
    for (const targets of [[shot(4), shot(1)], [shot(4), shot(1), shot(3)], [shot(4), shot(1), shot(0)]]) {
      const met = play(targets);
      expect(met.pilot.stacks).toBe(tally.stack);
      expect(met.energy).toBe(TUNING.energy + tally.energy);
    }
  });

  it('단련하면 가드는 패링 +15%p, 거두기는 축 +1이고, 가드는 추가 방어 칸도 받는다', () => {
    for (const fighter of ['hero', 'liv']) {
      const guard = deckEntryDef(`${guards[fighter]}+`), fold = deckEntryDef(`${folds[fighter]}+`);
      expect(guard).toMatchObject({ role: 'cover', cost: 2, plusParry: 0.15, stackOnCover: 1 });
      expect(fold.tally.stack).toBe(CARD_DEFS[folds[fighter]].tally.stack + 1);
      expect(deckEntryDef(`${guards[fighter]}+7`).extraZone).toBe(7);
      expect(depthRoles(guard)).toEqual(['방어', '축']);
    }
  });

  it('보상 버전 6부터만 나오고, 이전 저장의 후보는 그대로다', () => {
    for (const fighter of ['hero', 'liv']) {
      const fresh = [guards[fighter], folds[fighter]];
      expect(depthPool(fighter).own).toEqual(expect.arrayContaining(fresh));
      for (const draft of [4, 5]) expect(depthPool(fighter, draft).own.some((kind) => fresh.includes(kind))).toBe(false);
      const found = new Set();
      for (let seed = 1; seed <= 60; seed++) {
        const { run, schedule } = gate(fighter, doctrinesFor(fighter)[0].id, seed);
        for (const index of [2, 4]) {
          rewardOptions({ ...run, index }, schedule[index]).forEach(({ kind }) => found.add(kind));
          expect(rewardOptions({ ...run, index, draft: 5 }, schedule[index]).some(({ kind }) => fresh.includes(kind))).toBe(false);
        }
      }
      expect([...found]).toEqual(expect.arrayContaining(fresh));
    }
  });

  it('봇은 두 발이 카드 칸으로 올 때 돌려막기 카드를 더 높게 본다', () => {
    const state = fight(['heroWhirl', 'wide', 'heroRelease'], { targets: [shot(3), shot(4)] });
    const score = (kind) => scorePlan(state, analysePlan(state, plan(state, [], [{ source: uid(state, kind), zone: 4 }])));
    expect(score('heroWhirl')).toBeGreaterThan(score('wide'));
  });
});

describe('카드 풀 · 희귀도 · 단련', () => {
  it('holds 30–40 offerable cards per fighter across three rarities', () => {
    for (const { id } of FIGHTERS) {
      const { own, generic } = depthPool(id);
      const concepts = doctrinesFor(id).flatMap(({ id: doctrine, technique }) => [DECK_CONCEPTS[doctrine].lead, DECK_CONCEPTS[doctrine].payoff, technique]);
      const pool = new Set([...own, ...generic, ...concepts]);
      expect(pool.size).toBeGreaterThanOrEqual(30);
      expect(pool.size).toBeLessThanOrEqual(45);
      expect(new Set([...pool].map((kind) => cardRarity(CARD_DEFS[kind])))).toEqual(new Set(['common', 'uncommon', 'rare']));
    }
    expect(GENERIC_DEPTH).toHaveLength(12);
  });

  it('upgrades every depth card into a legal card with a clear gain', () => {
    for (const kind of Object.keys(DEPTH_CARDS)) {
      const plus = deckEntryDef(`${kind}+`);
      expect(plus.plus).toBe(true);
      expect(plus.text).toContain('단련');
      expect(Number.isFinite(plus.cost)).toBe(true);
      expect(JSON.stringify(plus)).not.toContain('null');
      expect(depthRoles(plus).length).toBeGreaterThan(0);
    }
  });
});

function gate(fighter, doctrine, seed = 3) {
  const run = createRun(fighter, seed, null, doctrine);
  const schedule = expeditionBattles(run.seed, run);
  return { run: chooseRunTree(finishRunStop(run, 0, schedule, won), 0, 'left-fork'), schedule };
}

describe('depth rewards', () => {
  it('trades one duplicate for a drawable strike, leaving each signature and coverage shape in place', () => {
    for (const { id } of FIGHTERS) for (const option of doctrinesFor(id)) {
      const before = conceptDeck(option, 4);
      const { deck } = createRun(id, 7, null, option.id);
      expect(before).not.toContain('quickCut');
      expect(deck).toHaveLength(10);
      expect(deck.filter(k => k === 'quickCut')).toHaveLength(1);
      expect(deck.filter((k, i) => k !== before[i])).toEqual(['quickCut']);
      for (const k of new Set(before)) expect(deck).toContain(k);
      expect(deck.filter(k => CARD_DEFS[k].cost === 2).length).toBeLessThanOrEqual(before.filter(k => CARD_DEFS[k].cost === 2).length);
    }
  });

  it('keeps a guard in the first hand without redrawing a strike, changing the volley or touching later stops', () => {
    for (const [fighter, doctrine, seed] of [['hero', 'red-oath', 135], ['liv', 'thorn-reap', 68]]) {
      const run = createRun(fighter, seed, null, doctrine);
      const schedule = expeditionBattles(run.seed, run);
      const mods = runBattleMods(run, schedule[0]);
      const opening = extra => createBattle(schedule[0].seed, { fighter, expeditionDeck: run.deck, run: extra });
      const plain = opening({ ...mods, ensureOpeningCover: false });
      const next = opening(mods);
      const defs = state => state.hand.map(uid => CARD_DEFS[state.cards[uid].kind]);
      expect(defs(plain).some(def => def.role === 'cover')).toBe(false);
      expect(defs(next).some(def => def.role === 'cover')).toBe(true);
      expect(defs(next).some(def => def.strike)).toBe(true);
      expect(next.intent).toEqual(plain.intent);
      expect([...next.hand, ...next.deck].sort()).toEqual([...plain.hand, ...plain.deck].sort());
      expect(runBattleMods({ ...run, index: 1 }, schedule[1]).ensureOpeningCover).toBeUndefined();
      expect(runBattleMods({ ...run, draft: 4 }, schedule[0]).ensureOpeningCover).toBeUndefined();
    }
  });

  it('keeps saved offers on their original pool, and adds both guards to live rewards', () => {
    const guardKinds = ['slashRelay', 'crossCurrent'];
    const found = new Set();
    for (let seed = 1; seed <= 60; seed++) {
      const { run, schedule } = gate('hero', 'red-oath', seed);
      const stop = schedule[4];
      const older = { ...run, index: 4, draft: 4, deck: conceptDeck(doctrinesFor('hero')[0], 4) };
      const original = rewardOptions(older, stop);
      expect(original.every(({ kind }) => !guardKinds.includes(kind))).toBe(true);
      if (seed === 1) {
        saveDeckRun(older);
        const restored = readDeckRun('hero');
        expect(restored).toMatchObject({ draft: 4, deck: older.deck });
        expect(rewardOptions(restored, stop)).toEqual(original);
      }
      const pending = { ...run, index: 4 };
      const noStrike = { ...pending, deck: run.deck.filter(k => k !== 'quickCut') };
      expect(rewardOptions(noStrike, stop).map(p => p.kind)).not.toContain('slashRelay');
      for (const { kind } of rewardOptions(pending, stop)) {
        if (guardKinds.includes(kind)) found.add(kind);
      }
    }
    expect(found).toEqual(new Set(guardKinds));
  });

  it('starts new runs on draft 8 and offers three distinct legal cards, 고급 or better at elites and bosses', () => {
    expect(DRAFT_VERSION).toBe(8);
    for (const { id } of FIGHTERS) {
      for (const doctrine of doctrinesFor(id)) {
        for (const seed of [3, 9]) {
          const { run, schedule } = gate(id, doctrine.id, seed);
          expect(usesDeckDepth(run)).toBe(true);
          for (let index = 0; index < schedule.length - 1; index++) {
            const stop = schedule[index];
            const offers = rewardOptions({ ...run, index }, stop);
            expect(offers).toHaveLength(3);
            expect(new Set(offers.map(({ kind }) => kind)).size).toBe(3);
            expect(offers.every(({ kind, entry }) => deckEntryDef(entry ?? kind))).toBe(true);
            const tier = stop.endOfAct ? 'boss' : ENEMIES[stop.enemy]?.tier;
            if (index > 0 && (tier === 'elite' || tier === 'boss')) {
              expect(offers.some(({ kind }) => ['uncommon', 'rare'].includes(cardRarity(CARD_DEFS[kind])))).toBe(true);
            }
          }
        }
      }
    }
  });

  it('shows rarity and the card job on reward tags, and keeps draft 3 offers unchanged', () => {
    const { run, schedule } = gate('liv', 'thorn-reap');
    const pending = { ...run, index: 2 };
    const offers = rewardOptions(pending, schedule[2]);
    for (const offer of offers) {
      const def = deckEntryDef(offer.entry ?? offer.kind);
      const tags = rewardTags(pending, offer, def).map((tag) => tag.text ?? tag);
      const rarity = cardRarity(def);
      if (rarity !== 'common' && rarity) expect(tags).toContain({ uncommon: '고급', rare: '전설' }[rarity]);
    }
    const older = { ...pending, draft: 3 };
    expect(rewardOptions(older, schedule[2]).every(({ kind }) => !CARD_DEFS[kind].depth)).toBe(true);
    expect(rewardTags(older, offers[0], deckEntryDef(offers[0].kind)).some((tag) => tag.tone?.startsWith?.('rarity'))).toBe(false);
  });

  it('opens 덜어내기 beside the card after an act boss on depth drafts, with a deck of 20', () => {
    const { run, schedule } = gate('hero', 'red-oath');
    const at = schedule.findIndex((stop, i) => i < schedule.length - 1 && stop.endOfAct);
    let pending = { ...run, index: at, pending: true, relicPending: false };
    while (runTreeOffers(pending).length) pending = chooseRunTree(pending, at, runTreeOffers(pending)[0].id);
    expect(rewardPaths(pending, schedule[at])).toEqual(expect.arrayContaining(['card', 'remove']));
    expect(rewardPaths({ ...pending, draft: 3 }, schedule[at])).not.toContain('remove');
    const thinner = chooseRunReward(pending, at, schedule[at], { remove: 1 });
    expect(thinner.deck).toHaveLength(pending.deck.length - 1);
    expect(thinner.index).toBe(at + 1);
    expect(DECK_LIMIT).toBe(20);
  });
});

describe('규칙 유물', () => {
  it('appear only in depth offers', () => {
    const run = { ...createRun('hero', 4, null, 'red-oath'), index: 2, pending: true, relicPending: true, relicGrade: 'elite' };
    const depth = Object.values(RELICS).filter((relic) => relic.depth).map(({ id }) => id);
    expect(depth).toHaveLength(5);
    const older = relicOptions({ ...run, draft: 3, relics: Object.keys(RELICS).filter((id) => !depth.includes(id) && RELICS[id].grade !== 'elite') });
    expect(older.some(({ id }) => depth.includes(id))).toBe(false);
    const fresh = relicOptions({ ...run, relics: Object.keys(RELICS).filter((id) => !depth.includes(id)) });
    expect(fresh.length).toBeGreaterThan(0);
    expect(fresh.every(({ id }) => depth.includes(id))).toBe(true);
    // A rule relic needs a card it works with: no 소모 card, no 불씨 갈무리.
    expect(fresh.map(({ id }) => id)).not.toContain('ember-keeper');
    const exhausting = relicOptions({ ...run, deck: [...run.deck, 'cleave'], relics: Object.keys(RELICS).filter((id) => !depth.includes(id)) });
    expect(exhausting.map(({ id }) => id)).toContain('ember-keeper');
    // 가벼운 짐 is offered only to a deck within one removal of 10 cards.
    expect(run.deck.length).toBeLessThanOrEqual(11);
    expect(fresh.map(({ id }) => id)).toContain('light-pack');
    const heavy = relicOptions({ ...run, deck: [...run.deck, 'assist', 'assist'], relics: Object.keys(RELICS).filter((id) => !depth.includes(id)) });
    expect(heavy.map(({ id }) => id)).not.toContain('light-pack');
  });

  it('change the rules they name', () => {
    const edged = fight(['quickCut', 'assist', 'assist'], { relics: ['first-edge'] });
    expect(strikeCost(edged, CARD_DEFS.quickCut, false)).toBe(0);
    expect(strikeCost(edged, CARD_DEFS.quickCut, true)).toBe(1);
    expect(analysePlan(edged, plan(edged, ['quickCut'])).cost).toBe(0);
    // 숨 고르기 (가안) pays for itself: it lowers the turn's cost by one.
    const breath = fight(['readyBreath', 'quickCut', 'assist']);
    expect(analysePlan(breath, plan(breath, ['readyBreath', 'quickCut'])).cost).toBe(0);
    expect(analysePlan(breath, plan(breath, ['readyBreath'])).cost).toBe(0);
    const grain = fight(['assist', 'assist', 'wide'], { relics: ['deep-grain'] });
    expect(grain.pilot.stacks).toBe(2);
    const keeper = fight(['lastBreath', 'assist', 'assist'], { relics: ['ember-keeper'] });
    expect(commitTurn(keeper, plan(keeper, ['lastBreath'])).state.energy).toBe(TUNING.energy + 2 + 1);
    const packed = createBattle(5, { fighter: 'hero', expeditionDeck: filler.slice(0, 8), run: { pressure: 0, relics: ['light-pack'] } });
    expect(packed.hand).toHaveLength(TUNING.handSize + 1);
    const rage = fight(['assist', 'assist', 'wide'], { relics: ['rage-reversal'], targets: [shot(4, { rage: true })] });
    const guarded = commitTurn(rage, { covers: [{ source: uid(rage, 'wide'), zone: 4 }], mods: [], move: false, finisher: false });
    expect(guarded.state.energy).toBe(TUNING.energy + 1);
  });
});

describe('저장 · 연출 · 봇', () => {
  it('keeps a draft 4 deck with depth cards across a reload and rejects another fighter’s card', () => {
    const run = { ...createRun('sera', 12, null, 'ossuary-wall'), draft: 4 };
    const deck = [...run.deck, 'quickCut', 'seraRam+', 'tideTurn'];
    saveDeckRun({ ...run, deck });
    expect(readDeckRun('sera')).toMatchObject({ deck, draft: 4 });
    saveDeckRun({ ...run, deck: [...run.deck, 'heroOath'] });
    expect(readDeckRun('sera')).toBeNull();
  });

  it('compiles pay, strike and exhaust beats with and without reduced motion', () => {
    const state = fight(['cleave', 'bloodPrice', 'assist'], { targets: [shot(4)] });
    const { events } = commitTurn(state, plan(state, ['cleave', 'bloodPrice']));
    for (const reducedMotion of [false, true]) {
      const { cues } = compileTurn(events, { reducedMotion });
      expect(cues.some((cue) => cue.type === 'label' && cue.text === '체력 −4')).toBe(true);
      expect(cues.some((cue) => cue.type === 'label' && cue.text === CARD_DEFS.cleave.name)).toBe(true);
      expect(cues.filter((cue) => cue.type === 'hp').at(-1)).toMatchObject({ enemy: events.find((e) => e.type === 'strike').enemyHp });
    }
  });

  it('cuts in two weights on the mannequin rhythm (003 light, 004 heavy) without touching damage', () => {
    const light = fight(['quickCut', 'assist', 'assist'], { targets: [shot(4)] });
    const heavy = fight(['cleave', 'assist', 'assist'], { targets: [shot(4)] });
    const lightEvent = commitTurn(light, plan(light, ['quickCut'])).events.find((e) => e.type === 'strike');
    const heavyEvent = commitTurn(heavy, plan(heavy, ['cleave'])).events.find((e) => e.type === 'strike');
    expect(lightEvent).toMatchObject({ heavy: false, enemyDamage: CARD_DEFS.quickCut.strike.close });
    expect(heavyEvent).toMatchObject({ heavy: true, enemyDamage: CARD_DEFS.cleave.strike.close });
    const beats = (event, reducedMotion = false) => {
      const { cues } = compileTurn([event], { reducedMotion });
      const start = cues.find((c) => c.type === 'label').t;
      const at = (type, extra = {}) => cues.filter((c) => c.type === type && Object.entries(extra).every(([k, v]) => c[k] === v));
      const poses = at('pose', { actor: 'hero' }).filter((c) => c.t >= start).map((c) => [c.pose, Math.round((c.t - start) * 100) / 100]);
      return { cues, start, at, poses };
    };
    for (const [event, weight] of [[lightEvent, 'light'], [heavyEvent, 'heavy']]) {
      const beat = STRIKE_BEATS[weight];
      const { poses, at, start } = beats(event);
      // each fighter's own drawn strike cels, in order: wind-up, step, cut, follow-through, guard
      expect(poses.map(([pose]) => pose)).toEqual(['hero-finisher-ready', 'hero-dash', 'hero-finisher-cut', 'hero-finisher-after', 'hero-ready']);
      expect(poses.map(([, t]) => t)).toEqual([0, beat.raise, beat.cut, beat.cut + beat.after, beat.cut + beat.settle].map((t) => Math.round(t * 100) / 100));
      expect(at('fx', { fx: beat.fx, at: 'archer' })[0].t - start).toBeCloseTo(beat.cut);
      expect(at('afterimage')[0].count).toBe(beat.ghosts);
      expect(at('number', { actor: 'archer' })[0].value).toBe(event.enemyDamage);
    }
    // the heavy cut winds up longer, lands with dust and an impact frame and holds the stop longer
    expect(STRIKE_BEATS.heavy.raise).toBeGreaterThan(STRIKE_BEATS.light.raise * 2);
    expect(STRIKE_BEATS.heavy.hitstop).toBeGreaterThan(STRIKE_BEATS.light.hitstop);
    expect(beats(heavyEvent).at('fx', { fx: 'landDust', at: 'archerFeet' })).toHaveLength(1);
    expect(beats(heavyEvent).at('impactFrame')[0].dur).toBeGreaterThan(0);
    expect(beats(lightEvent).at('impactFrame')).toHaveLength(0);
    // reduced motion keeps every pose and hit but drops the ghosts, the push-in and the impact frame
    const calm = beats(heavyEvent, true);
    expect(calm.poses.map(([pose]) => pose)).toEqual(beats(heavyEvent).poses.map(([pose]) => pose));
    expect(calm.at('afterimage')).toHaveLength(0);
    expect(calm.at('zoom')).toHaveLength(0);
    expect(calm.at('impactFrame')[0].dur).toBe(0);
    // a whiffed cut (no damage) still swings and settles the bars, with no effect on the enemy
    const whiff = beats({ ...lightEvent, enemyDamage: 0 });
    expect(whiff.at('fx', { fx: 'counterSlash' })).toHaveLength(0);
    expect(whiff.at('hp').at(-1)).toMatchObject({ enemy: lightEvent.enemyHp });
  });

  it('lets the simulation bot add a strike when it is affordable beside the guards', () => {
    const state = fight(['quickCut', 'assist', 'assist'], { distance: 'mid', targets: [shot(4)] });
    const best = candidatePlans(state).reduce((top, entry) => {
      const score = scorePlan(state, entry.a);
      return score > top.score ? { score, entry } : top;
    }, { score: -Infinity });
    expect(best.entry.a.depth?.strikeCards.map(({ kind }) => kind)).toEqual(['quickCut']);
  });
});

describe('받은 영상의 장면으로 만든 카드', () => {
  it('달빛 관통은 멀수록 세고 거리를 바꾸지 않는다', () => {
    const dealt = distance => {
      const state = fight(['heroMoon', 'assist', 'assist'], { fighter: 'hero', distance, targets: [shot(4)] });
      const { state: next, events } = commitTurn(state, plan(state, ['heroMoon']));
      expect(events.some(e => e.type === 'move')).toBe(false);
      return events.find(e => e.type === 'strike').enemyDamage;
    };
    expect([dealt('far'), dealt('mid'), dealt('close')]).toEqual([14, 10, 6]);
  });

  it('맹세의 자물쇠는 검흔을 모두 써서 첫 피격만 줄인다', () => {
    const hurt = stacks => {
      const state = fight(['heroLock', 'assist', 'assist'], { fighter: 'hero', distance: 'close', targets: [shot(4), shot(0)] });
      state.pilot.stacks = stacks;
      const { state: next, events } = commitTurn(state, plan(state, ['heroLock']));
      expect(next.pilot.stacks).toBe(0);
      return events.filter(e => e.type === 'shot').map(e => e.playerDamage);
    };
    const [none, two] = [hurt(0), hurt(2)];
    expect(none[1]).toBe(two[1]);
    expect(none[1] - none[0]).toBe(3);
    expect(two[1] - two[0]).toBe(9);
  });

  it('꽃비는 가시를 다음 턴 기력으로 바꾸고 셋까지만 준다', () => {
    const next = stacks => {
      const state = fight(['livPetal', 'assist', 'assist'], { fighter: 'liv', targets: [shot(4)] });
      state.pilot.stacks = stacks;
      const out = commitTurn(state, plan(state, ['livPetal'])).state;
      expect(out.pilot.stacks).toBe(0);
      return out.energy - TUNING.energy;
    };
    expect([next(0), next(2), next(5)]).toEqual([0, 2, 3]);
  });

  it('축을 쓰는 다른 카드와 한 턴에 함께 내지 못한다', () => {
    for (const [fighter, mine, other] of [['hero', 'heroLock', 'heroRelease'], ['liv', 'livPetal', 'livReap']]) {
      const state = fight([mine, other, 'assist'], { fighter, targets: [shot(4)] });
      state.pilot.stacks = 2;
      expect(analysePlan(state, plan(state, [mine])).valid).toBe(true);
      expect(analysePlan(state, plan(state, [mine, other])).valid).toBe(false);
    }
  });

  it('예전 원정의 보상에는 나오지 않는다', () => {
    for (const [fighter, kinds] of [['hero', ['heroMoon', 'heroLock']], ['liv', ['livPetal']]]) {
      for (const kind of kinds) {
        expect(depthPool(fighter, 6).own).not.toContain(kind);
        expect(depthPool(fighter, 7).own).toContain(kind);
      }
    }
  });
});

describe('새 카드 2단계', () => {
  const strike = events => events.find(e => e.type === 'strike'), shade = events => events.find(e => e.type === 'shade');

  it('붉은 그림자는 이번 턴의 베기를 절반 피해로 한 번 더 넣고 사라진다', () => {
    const play = (mods, extra = {}) => {
      const state = fight(['heroShade', 'quickCut', 'cleave'], { fighter: 'hero', distance: 'close', targets: [shot(4)], ...extra });
      state.energy = 5;
      return commitTurn(state, plan(state, mods));
    };
    const { events, state } = play(['heroShade', 'quickCut']);
    expect([strike(events).enemyDamage, shade(events).enemyDamage]).toEqual([12, 6]);
    expect(state.enemy.hp).toBe(200 - 18);
    expect(shade(play(['heroShade', 'cleave']).events).enemyDamage).toBe(15);
    expect(shade(play(['heroShade']).events)).toBeUndefined();
    // 베기로 쓰러졌으면 분신은 나오지 않고, 분신이 쓰러뜨리면 이긴다
    expect(shade(play(['heroShade', 'quickCut'], { enemyHp: 12 }).events)).toBeUndefined();
    const last = play(['heroShade', 'quickCut'], { enemyHp: 15 });
    expect(shade(last.events)).toMatchObject({ enemyDamage: 3, enemyHp: 0 });
    expect(last.state.phase).toBe('won');
  });

  it('금빛 회오리는 막은 화살마다 5씩 더한다', () => {
    const play = covers => {
      const state = fight(['livStorm', 'cut', 'assist'], { fighter: 'liv', distance: 'close', targets: [shot(4), shot(1), shot(0)] });
      state.energy = 5;
      return strike(commitTurn(state, plan(state, ['livStorm'], covers.map(([kind, zone]) => ({ source: uid(state, kind), zone })))).events).enemyDamage;
    };
    expect(play([])).toBe(12);
    expect(play([['cut', 4]])).toBe(22);
    expect(play([['cut', 4], ['assist', 0]])).toBe(27);
  });

  it('사슬 말뚝은 다음 턴의 베기만 세게 하고, 안 쓰면 사라진다', () => {
    const start = fight(['livStake', 'assist', 'assist'], { fighter: 'liv', distance: 'close', targets: [shot(4)] });
    const next = commitTurn(start, plan(start, ['livStake'])).state;
    expect([next.pilot.stacks, next.pilot.strikeBoost]).toEqual([1, 10]);
    const idle = commitTurn(next, plan(next)).state;
    expect(idle.pilot.strikeBoost).toBeUndefined();
    const card = next.hand[0];
    next.cards[card] = { ...next.cards[card], kind: 'quickCut' };
    const cut = commitTurn(next, { covers: [], mods: [card], move: false, finisher: false });
    expect(strike(cut.events).enemyDamage).toBe(22);
    expect(cut.state.pilot.strikeBoost).toBeUndefined();
  });

  it('베기가 없는 덱에는 그림자와 말뚝을 권하지 않는다', () => {
    const offered = (fighter, deck) => {
      const kinds = new Set();
      for (let seed = 1; seed <= 160; seed++) {
        const run = { ...createRun(fighter, seed, null, doctrinesFor(fighter)[0].id), index: 5, pending: true };
        for (const { kind } of rewardOptions({ ...run, deck: deck ?? run.deck }, expeditionBattles(seed, run)[5])) kinds.add(kind);
      }
      return kinds;
    };
    const bare = ['precise', 'precise', 'wide', 'cut', 'assist', 'assist', 'stance', 'heavy'];
    expect(offered('hero', bare).has('heroShade')).toBe(false);
    expect(offered('liv', bare).has('livStake')).toBe(false);
    expect(offered('hero', [...bare, 'quickCut']).has('heroShade')).toBe(true);
    expect(offered('liv', [...bare, 'quickCut']).has('livStake')).toBe(true);
  });

  it('분신은 벤 뒤에 따라 들어오고 피해 숫자를 따로 띄운다', () => {
    const cues = compileTurn([{ type: 'strike', name: '짧은 베기', kinds: ['quickCut'], enemyDamage: 12, playerHp: 80, enemyHp: 60, heavy: false },
      { type: 'shade', kind: 'quickCut', enemyDamage: 6, playerHp: 80, enemyHp: 54 }], { overlap: true, cutChain: 'hero', cutFighter: 'hero' }).cues;
    const numbers = cues.filter(c => c.type === 'number' && c.actor === 'archer');
    expect(numbers.map(c => c.value)).toEqual([12, 6]);
    expect(cues.find(c => c.type === 'shades').t).toBeGreaterThan(numbers[0].t);
    expect(numbers[1].t).toBeGreaterThan(cues.find(c => c.type === 'shades').t);
  });
});
