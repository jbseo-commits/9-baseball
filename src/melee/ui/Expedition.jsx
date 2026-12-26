import { DeckVisual } from './KeyArt.jsx';
import { recordAlpha } from '../alpha.js';
import { keepStudy, readStudy } from './turn-study.js';
import ScarPractice from './ScarPractice.jsx';
import { bondAtGate, roadReply, rememberRoad } from '../campaign/two-voices.js';
import { Speech } from './Speech.jsx';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import relicIcons from '../../../assets/melee/relics/icons.json';
import { chooseOpening, openingOptions } from '../campaign/first-exchange.js';
import { backdrops, encounterBackdrop, loadEncounter } from '../art/encounter-assets.js';
import { fighterPortrait } from '../art/premiere.js';
import { createSound } from '../audio.js';
import {
  signatureLoss, openDeckCheckpoint, retryDeckMeta, fieldTradeHeal, tacticTrade,
  earlyCampPaths, chooseEarlyCamp, chooseAutoReward, chooseRunRelic, chooseRunReward, chooseRunTree, createRun, DECK_LIMIT, equipRunTechnique, equippedTechnique, failRun, finishRunStop, nameRunRecipe, readDeckMeta, readDeckRun, readNamedRecipes,
  recordActCleared, routeOptions, chooseRunRoute, runOpeningCards, nextFieldPreparation, relicOptions, RELICS, RELIC_GRADES, rewardOptions, rewardStopKind, rewardPaths, campAdvice, fightsUntilCamp, stopSpoils, runBattleMods, runTechniques, saveDeckMeta, saveDeckRun, UNLOCKS, unlockedFor, upgradedEntry, upgradeRoll,
} from '../campaign/deck-run.js';
import { usesCardDraft, usesDeckConcept, usesDeckDepth } from '../campaign/expedition-draft.js';
import { RARITIES, cardRarity, depthRoles } from '../engine/depth-cards.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
import { fieldBriefing } from '../campaign/field-preparation.js';
import { readCombatSettings } from './combat-settings.js';
import { ACT_HOMES, expeditionBattles, pickRegions } from '../campaign/expedition.js';
import { doctrineFor, doctrinesFor, runDeckName } from '../campaign/deck-doctrines.js';
import { capstoneRule, runTreeOffers, techTreeFor, treeBattleProfile } from '../campaign/tech-trees.js';
import { NextGrowth, TechProgress, TreeBranches, TreeDestinations } from './TechTree.jsx';
import { ENEMIES } from '../campaign/route.js';
import { CARD_DEFS, deckEntryDef, deckEntryKind, DISTANCE_LABEL, fighterFor, isPlusEntry, RUN_TUNING, TUNING, WATCHTOWER_ARCHER, ZONES } from '../engine/index.js';
import App from './App.jsx';
import { earnedDeckPractice } from '../campaign/final-decks.js';
import { EarnedDeckPractice } from './FinalDeck.jsx';
import UpgradeSlot from './UpgradeSlot.jsx';
import { DeckReader } from './DeckReader.jsx';
import { StarterArt } from './StarterArt.jsx';
import TwinPulse from './TwinPulse.jsx';
import { cardWish, denyCost, repayWish, settleWish, WISH, WISH_LINES } from '../campaign/card-wish.js';
import './card-wish.css';
import { StarterGuide } from './StarterGuide.jsx';
import { ChoiceArt, ChoiceCard } from './DeckChoice.jsx';
import { roadVoice } from '../campaign/road-voices.js';
import { answerFire, fireAt } from '../campaign/fire-talk.js';
import { readEgoGate } from '../campaign/ego-gate.js';
import { readKeptTrust, settleTrust } from '../campaign/kept-trust.js';
import { gateResponse } from '../campaign/gate-prologue.js';
import { traceFor } from '../campaign/return-traces.js';
import { JourneyCuts, Rematch } from './JourneyCuts.jsx';
import { Homecoming, ReturnBook } from './ReturnBook.jsx';
import NextDeparture from './NextDeparture.jsx';
import { GateMemory } from './GateMemory.jsx';
import { GatePassage } from './GatePassage.jsx';
import { StopCut } from './WorldLore.jsx';
import { Hearth, Letters } from './Hearth.jsx';
import { hasHearth, hearthEntry, memoryCut, pendingHearth, readHearth, saveHearth, selectPromise, settleHearth } from '../campaign/hearth.js';
import { riverBond } from '../campaign/bonds.js';
import { RouteMap } from './RouteMap.jsx';
import { ROUTE_PATHS } from '../campaign/route-lore.js';
import { cutKey, cutSeen, markCutSeen, stopCut } from '../campaign/world-lore.js';
import { fallLines, journeyEnding } from '../campaign/journey.js';
import { CardShape } from './Premiere.jsx';
import { Glyph, RoleTags } from './Glyph.jsx';
import { RELIC_GLYPH } from './glyphs.js';
import { relicSealUrl } from './relic-seal.js';
import './deck-run.css';
import './deck-choice.css';
import './expedition-choices.css';
import { ExpeditionConfirm } from './ExpeditionConfirm.jsx';
import { CampFork } from './CampFork.jsx';
import CampNight from './CampNight.jsx';
import { CAMP_ACTION_LINES, CampFire } from './CampFire.jsx';
import { RunMark, RelicSeal } from './RunMark.jsx';
import { doctrineCue, offerCue, pairCue } from './bell-cues.js';
import { RuleText, ShapeMark } from './RuleText.jsx';
import './waystation.css';
import './bell-run.css';
import './bell-journey.css';
import './route-camp.css';
import './pixel-ui.css';
import './starter-guide.css';
import './reward-table.css';

// Living pixel UI (가안): on by default, `?ui=classic` shows the previous chrome for comparison.
const UI_SKIN = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ui') === 'classic' ? 'classic' : 'pixel';
// 모닥불 (가안): the pixel skin shows the camp as one campfire place; classic keeps the three-road fork.
const CampChoice = UI_SKIN === 'classic' ? CampFork : CampFire;

const newRunSeed = () => (Date.now() ^ (Math.random() * 1e9)) >>> 0;

function newExpedition(fighter, seed, auto, ego, doctrine, starter) {
  return {
    ...(starter ?? createRun(fighter, seed, auto ? null : readDeckMeta(fighter), doctrine)),
    // each new expedition takes its own roads through the middle and the east (원정 길 순환)
    regions: pickRegions(seed),
    recipes: auto ? [] : readNamedRecipes(fighter, { ego }),
    ...(ego && !auto && starter?.trust == null && readKeptTrust(fighter) ? { trust: readKeptTrust(fighter) } : {}),
  };
}

export default function Expedition({ fighter, seed, auto, ego = false, chooseDeck, night: openNight = false, onEnter, onMap }) {
  const [night, setNight] = useState(openNight && !auto && hasHearth(fighter)); // 2장 모닥불. 덱을 고르기 전 하룻밤
  const [checkpoint] = useState(() => auto ? null : openDeckCheckpoint(fighter, { ego }));
  const [saved] = useState(() => !auto && readDeckRun(fighter, { opening: true, ego }));
  const [choosing, setChoosing] = useState(!auto && (chooseDeck || !saved) && doctrinesFor(fighter).length > 0);
  const [run, setRun] = useState(() => saved || newExpedition(fighter, seed, auto, ego));
  const [saveStatus, setSaveStatus] = useState('saved');
  const [metaStatus, setMetaStatus] = useState('saved');
  const [starterMeta, setStarterMeta] = useState(() => !auto && readDeckMeta(fighter));
  // Another tab can clear the other mode while this ending is being read.
  const [endingClear, setEndingClear] = useState(null);
  const [atFire, setAtFire] = useState(false);
  const [lastSignal, setLastSignal] = useState(null);
  const [opened, setOpened] = useState([]); // unlocks opened by the act boss just beaten
  const story = !auto && hasHearth(fighter);
  const [memory, setMemory] = useState(() => story && readHearth(fighter, saved));
  const [companion] = useState(() => story && readHearth(fighter === 'hero' ? 'liv' : 'hero'));
  const [unsent, setUnsent] = useState(() => story && pendingHearth(fighter));
  const [answeredAt, setAnsweredAt] = useState(null);
  const [retreated, setRetreated] = useState(false);
  const [passage, setPassage] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const current = useRef(run);
  const sound = useRef(null);
  const muted = useRef(readCombatSettings().muted);
  const schedule = useMemo(() => expeditionBattles(run.seed, { fighter: run.fighter, doctrine: run.doctrine, route: run.route, regions: run.regions }), [run.seed, run.fighter, run.doctrine, run.route, run.regions]);
  const [prepared, setPrepared] = useState(null);
  const [fight, setFight] = useState(null);
  const [study, setStudy] = useState(null);
  const [practice, setPractice] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { index, hp, pending, finished, deck, failed } = run;
  const [detour, setDetour] = useState(false);
  const [trustNote, setTrustNote] = useState(null); // 마지막으로 신뢰가 움직인 까닭 (카드 보상)
  const [abandoning, setAbandoning] = useState(false);
  const stop = schedule[index];
  const bond = riverBond(run);
  const [approach, setApproach] = useState(null);
  const options = deck && !auto && stop ? openingOptions(index, stop.enemy, equippedTechnique(run)?.def.kind, run.relics) : [];
  const approachId = approach?.index === index ? approach.id : '';
  const [dismissedCut, setDismissedCut] = useState(null);
  const name = ENEMIES[stop.enemy]?.name ?? WATCHTOWER_ARCHER;
  const tree = useMemo(() => techTreeFor(run.fighter, run.doctrine), [run.fighter, run.doctrine]);
  const growth = runTreeOffers(run);
  const growing = growth.length > 0;
  const learned = treeBattleProfile(run);
  const learnedEntry = learned?.entry;
  const rehearsal = !auto && !growing && deck ? earnedDeckPractice(run, stop) : null;
  const openingCards = runOpeningCards(run, stop);
  const preparedHand = openingCards?.filter((kind) => deck?.some((entry) => deckEntryDef(entry).kind === kind));
  const loan = run.fieldPrep && !pending && !failed && !finished ? fieldBriefing(stop) : null;

  function update(change) {
    if (saveStatus === 'conflict') return false;
    const next = change(current.current);
    if (next === current.current) return false;
    if (!auto) {
      const status = saveDeckRun(next, checkpoint);
      setSaveStatus(status);
      if (status === 'conflict') return false;
    }
    current.current = next;
    setRun(next);
    return true;
  }

  function playCue(id) {
    if (auto || muted.current) return;
    try {
      sound.current ??= createSound({ bgm: false });
      sound.current.play(id);
    } catch { /* The scene and choice are independent of sound. */ }
  }
  function acknowledge(text, verb) {
    setReceipt({ text, verb });
    playCue('confirm');
  }

  useEffect(() => () => {
    sound.current?.close();
    sound.current = null;
  }, [fight]);

  useEffect(() => {
    if (!receipt) return undefined;
    const timer = setTimeout(() => setReceipt(null), 1200);
    return () => clearTimeout(timer);
  }, [receipt]);

  useEffect(() => {
    if (!auto && !choosing) setSaveStatus(saveDeckRun(current.current, checkpoint));
  }, [auto, choosing, checkpoint]);

  useLayoutEffect(() => {
    if (!auto) setMetaStatus(retryDeckMeta(fighter));
  }, [auto, fighter]);

  // Recovery can succeed without changing the write status. Refresh the
  // verified unlocks after it runs, before showing the first selection.
  // The other mode can also earn a boon while this tab is choosing.
  useLayoutEffect(() => {
    if (auto || (!choosing && !finished && !failed)) return undefined;
    const refresh = () => {
      const meta = readDeckMeta(fighter);
      setStarterMeta(prev => prev?.fighter === fighter && prev.acts === meta.acts && prev.clears === meta.clears ? prev : meta);
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [auto, choosing, finished, failed, fighter, metaStatus]);

  useEffect(() => {
    if (choosing || finished || pending || failed || growing) return undefined;
    let active = true;
    const assets = stop.enemy ? loadEncounter(stop.enemy, stop.region.backdrop) : Promise.resolve(null);
    assets.then((asset) => {
      if (active) setPrepared({ index, assets: asset });
    }).catch(() => {
      if (active) setError('전투 에셋을 불러오지 못했습니다.');
    });
    return () => { active = false; };
  }, [index, stop, finished, pending, failed, retry, choosing, growing]);

  useEffect(() => {
    if (!auto || fight || finished || failed) return undefined;
    if (growing) {
      const timer = setTimeout(() => update((latest) => {
        const [node] = runTreeOffers(latest);
        const replace = latest.deck.findIndex((_, i) => i !== latest.techniqueIndex);
        return node ? chooseRunTree(latest, index, node.id, replace) : latest;
      }), 180);
      return () => clearTimeout(timer);
    }
    if (pending) {
      const timer = setTimeout(() => update((current) => {
        const [offer] = relicOptions(current);
        const latest = offer ? chooseRunRelic(current, index, offer.id) : current;
        return chooseAutoReward(latest, index, stop);
      }), 180);
      return () => clearTimeout(timer);
    }
    if (prepared?.index !== index) return undefined;
    const timer = setTimeout(() => setFight({ index, hp, deck, mods: deck ? runBattleMods(current.current, stop) : undefined, assets: prepared.assets }), 120);
    return () => clearTimeout(timer);
  }, [auto, prepared, index, fight, finished, failed, pending, stop, hp, deck, growing, run.tree]);

  useEffect(() => {
    if (!unsent && metaStatus === 'saved' && (saveStatus === 'saved' || saveStatus === 'conflict')) return undefined;
    const warnOnExit = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener('beforeunload', warnOnExit);
    return () => window.removeEventListener('beforeunload', warnOnExit);
  }, [saveStatus, metaStatus, unsent]);

  const reloadControl = useRef(null);
  useEffect(() => {
    if (saveStatus === 'conflict' && !fight) reloadControl.current?.focus();
  }, [saveStatus, fight]);
  const saveNotice = (unsent || saveStatus !== 'saved' || metaStatus !== 'saved') && <aside className="deck-save-warning" aria-label="원정 저장">
    {unsent && <p role="alert">연의 기록을 저장하지 못했습니다. 나가기 전에 다시 저장하세요.</p>}
    {saveStatus !== 'saved' && <p role="alert">{saveStatus === 'conflict'
      ? '다른 탭에서 더 최근에 저장했습니다. 이 탭의 마지막 행동은 반영되지 않았습니다.'
      : saveStatus === 'temporary'
      ? '기기 저장 실패 · 이 탭에 임시 저장했습니다. 탭을 닫기 전에 다시 저장하세요.'
      : '기기 저장 실패 · 현재 화면에서 진행 중입니다. 새로고침하거나 닫으면 최근 진행을 잃습니다.'}</p>}
    {metaStatus !== 'saved' && <p role="alert">해금 기록 저장 실패 · {metaStatus === 'temporary'
      ? '이 탭에 임시 저장했습니다. 닫기 전에 다시 저장하세요.'
      : '새로고침하거나 닫기 전에 다시 저장하세요.'}</p>}
    {saveStatus === 'conflict' && <button type="button" ref={reloadControl} onClick={() => { onEnter?.(); window.location.reload(); }}>최신 기록 불러오기</button>}
    {(saveStatus !== 'conflict' || unsent || metaStatus !== 'saved') && <button type="button" onClick={() => {
        if (saveStatus !== 'saved' && saveStatus !== 'conflict') setSaveStatus(saveDeckRun(current.current, checkpoint));
        if (metaStatus !== 'saved') setMetaStatus(retryDeckMeta(fighter));
        if (unsent) persistReturn(memory);
      }}>다시 저장</button>}
  </aside>;

  function persistReturn(next) {
    const saved = saveHearth(fighter, next);
    // A guest may have received a reply in another tab during this battle.
    setMemory(saved ? readHearth(fighter) : next);
    setUnsent(!saved);
  }

  function replyToGuest(id, pick) {
    const stored = readHearth(fighter);
    if (stored.returns > memory.returns || (stored.returns === memory.returns && fireAt(fighter, stored))) return false;
    const next = answerFire(fighter, memory, companion, id, pick);
    if (next === memory) return false;
    persistReturn(next);
    return true;
  }

  // The stage publishes a result immediately and the result button can
  // publish it again. Persist only an accepted checkpoint transition.
  function resolveBattle(at, state, won, signal = null, receipt = null) {
    const before = current.current;
    const next = won ? finishRunStop(before, at, schedule, state) : failRun(before, at);
    if (next === before) return;
    // A separate mode may have finished a run for this fighter in another tab.
    const latest = story ? readHearth(fighter, before, memory) : memory;
    const voice = story && rememberRoad(before.roadVoice, signal, state, ego);
    const settled = story ? settleHearth(latest, before, next, schedule[at], state, riverBond(before), (ego && readEgoGate(fighter)?.response) || gateResponse(fighter), voice)
      : { run: next, memory };
    const repaid = story && ego && won && signal?.trust != null ? repayWish(before, signal.trust, state.log) : null;
    const road = story && won ? { ...settled.run, roadVoice:voice, ...(ego && signal?.trust != null ? { trust:(repaid?.trust ?? signal.trust) || undefined } : {}), ...(repaid ? { wish:undefined } : {}) } : settled.run;
    if (!update(() => road)) return;
    // 남은 몫은 첫 전투에서 이미 run.trust에 실렸다. 원정을 포기하고 다시 시작해 되살릴 수 없게 전투마다 정산한다
    if (ego && story) setTrustNote(repaid ? { reply: 'repaid', change: repaid.change, name: deckEntryDef(repaid.kind).name } : null);
    if (ego && story) settleTrust(fighter, won && next.finished, road.trust);
    if (story) {
      recordAlpha(ego, won ? 'win' : 'loss', fighter);
      if (won && next.finished) recordAlpha(ego, 'clear', fighter);
    }
    if (story && won && traceFor(latest, schedule[at].enemy)?.answered === false) setAnsweredAt(at);
    if (settled.memory !== latest) persistReturn(settled.memory);
    else if (latest?.returns > memory?.returns) setMemory(latest);
    if (!won) {
      if (story && ego) setLastSignal(signal);
      if (story && receipt) keepStudy(fighter, ego, traceFor(settled.memory, schedule[at].enemy), receipt);
      return;
    }
    if (story && schedule[at].enemy === 'BELL-B01') setPassage('release');
    const indexWon = at;
    // an act boss beaten in a deck run counts toward the fighter's unlocks (가안), once per stop
    if (auto || !before.deck || !schedule[indexWon].endOfAct) return;
    const recorded = recordActCleared(readDeckMeta(before.fighter, { includePending: true }), schedule[indexWon].act, indexWon === schedule.length - 1);
    if (indexWon === schedule.length - 1) setEndingClear(recorded.meta.clears);
    setMetaStatus(saveDeckMeta(recorded.meta));
    setOpened(recorded.opened);
  }

  function beginDoctrine(doctrine, starter) {
    const nextSeed = starter?.seed ?? (failed || finished ? newRunSeed() : seed);
    if (!update(() => newExpedition(fighter, nextSeed, auto, ego, doctrine, starter))) return;
    setOpened([]);
    setPrepared(null);
    setError('');
    setRetreated(false);
    setEndingClear(null);
    setAnsweredAt(null);
    setDismissedCut(null);
    setAtFire(false);
    setLastSignal(null);
    setTrustNote(null);
    if (story) recordAlpha(ego, 'run', fighter);
    if (doctrine) acknowledge(doctrineFor(fighter, doctrine).name, '출전');
    enterRun();
  }

  function enterRun() {
    setChoosing(false);
    onEnter?.();
  }

  // The win callback updates the checkpoint while the result is still visible.
  // Share the next step with the result instead of predicting a reward.
  const rewarding = pending && !growing && !run.relicPending;
  const roads = rewarding && !auto ? routeOptions(run) : [];
  const routing = roads.length > 0;
  const detours = !auto && !fight && !choosing && !growing && !pending && deck ? earlyCampPaths(run) : [];
  const scouting = detour && detours.length > 0;
  const campSpent = run.camps?.[index]?.when === 'early';
  const stepTitle = useRef(null);
  const previousPassage = useRef(null);
  // Only reset on a new decision. Toggling a card, an inspection panel or a
  // confirmation must not move the current scroll position or steal focus.
  useEffect(() => {
    const heading = stepTitle.current;
    const replayEnded = previousPassage.current === 'replay' && !passage;
    previousPassage.current = passage;
    if (replayEnded || !heading || auto || heading.closest('main')?.querySelector('.world-stop-cut, .deck-save-warning')) return;
    heading.focus({ preventScroll: true });
    heading.closest('main')?.scrollIntoView?.({ block: 'start' });
  }, [index, run.tree?.length, run.gatePromise?.id, choosing, fight, practice, auto, pending, run.relicPending, routing, finished, failed, dismissedCut, scouting, passage]);
  const phase = scouting ? '길목 야영지' : growing ? '성장 선택' : routing ? '갈림길' : rewarding ? (rewardStopKind(run, stop) === 'camp' ? '숨 고르기' : '전투 보상') : pending ? '유물 보상' : name;
  // A rejected checkpoint still belongs to the other tab. Let the current
  // exchange finish, then retire every action that could reuse the stale run.
  if (saveStatus === 'conflict' && !fight) return <main className="expedition-conflict">
    <section>
      <h1>원정 기록이 바뀌었습니다</h1>
      {saveNotice}
    </section>
  </main>;
  function openStudy(trace, exact = false) {
    if (trace) setStudy({ trace, receipt:readStudy(fighter, ego, trace), exact });
  }
  if (study) return <ScarPractice {...study} run={run} memory={memory} muted={muted.current}
    onMute={value => { muted.current = value; }} onBack={() => setStudy(null)} />;
  if (practice) return <EarnedDeckPractice practice={practice} backdrop={stop.region.backdrop}
    initialMuted={muted.current} onMute={(value) => { muted.current = value; }} onBack={() => setPractice(null)} />;
  if (choosing && night) return <>{saveNotice}<CampNight fighter={fighter} seed={seed} reroll={failed || finished ? newRunSeed : null} meta={starterMeta} memory={memory} ego={ego}
    replay={Boolean(saved && !failed && !finished)} muted={muted.current} onMute={value => { muted.current = value; }} onSound={playCue}
    onSkip={() => setNight(false)} onDone={starter => {
      setNight(false);
      if (!(saved && !failed && !finished)) beginDoctrine(starter.doctrine, starter);
    }} /></>;
  if (choosing) return <>{saveNotice}<DoctrineSelection onNight={story ? () => setNight(true) : undefined} seed={seed} starterMeta={starterMeta} reroll={failed || finished} onSound={playCue} ego={ego} memory={memory} companion={companion} muted={muted.current} fighter={fighter} onChoose={beginDoctrine} onMap={onMap}
    onResume={saved && !failed && !finished ? () => {
      if (story) recordAlpha(ego, 'continue');
      enterRun();
    } : undefined} /></>;

  if (fight) {
    return <>{saveNotice}<App allowEgo trust={ego ? run.trust : 0} openingFight={!fight.index} gateBond={story && fight.deck ? bondAtGate(fighter, memory, schedule[fight.index].enemy, run.roadVoice, fight.index) : null} firstSignal={ego && !fight.index} key={fight.index} fighter={run.fighter} encounterAssets={fight.assets} expeditionDeck={fight.deck} runMods={fight.mods} playerHp={fight.hp}
      initialMuted={muted.current} onMute={(value) => { muted.current = value; }}
      nextStop={fight.deck && (finished ? '원정 결말' : pending || growing ? phase : undefined)}
      startDistance={schedule[fight.index].distance}
      seedInput={schedule[fight.index].seed} auto={auto} onExit={deck ? onMap : undefined} retry={!fight.deck}
      resume={{ run: '1', fighter: run.fighter, seed: run.seed, ...(ego ? { ego: '1' } : {}), ...(auto ? { autoplay: '1' } : {}) }}
      gateLights={memory && !fight.index ? memory.kept.length + companion.kept.length : 0}
      onVictory={fight.deck ? (state, exchange) => resolveBattle(fight.index, state, true, exchange) : undefined}
      onDefeat={fight.deck ? (state, signal, receipt) => resolveBattle(fight.index, state, false, signal, receipt) : undefined}
      onDrill={story && fight.deck && saveStatus !== 'conflict' ? () => {
        setFight(null);
        openStudy(traceFor(memory, schedule[fight.index].enemy), true);
      } : undefined}
      onRoute={(won, state) => {
        if (!won && !fight.deck) { onMap(); return; }
        if (saveStatus !== 'conflict') resolveBattle(fight.index, state, won);
        setFight(null);
      }} /></>;
  }

  if (deck) {
    const chooseRoute = (enemy) => {
      if (update((latest) => chooseRunRoute(latest, index, enemy))) acknowledge(ROUTE_PATHS[enemy]?.path ?? ENEMIES[enemy]?.name, '경로');
    };
    const chooseGrowth = (id, replace) => {
      if (update((latest) => chooseRunTree(latest, index, id, replace))) {
        acknowledge(growth.find((node) => node.id === id).title, '습득');
      }
    };
    const chooseReward = (choice) => {
      setOpened([]);
      const before = current.current;
      const next = choice?.field ? nextFieldPreparation(before) : null;
      // 에고 원정: 전사가 손을 뻗은 카드를 집어 주었는가
      const wished = ego && !scouting ? cardWish(before, stop) : null;
      let settledWish = null;
      if (!update((latest) => {
        if (scouting) return chooseEarlyCamp(latest, index, choice);
        const next = chooseRunReward(latest, index, stop, choice);
        if (next === latest || !wished) return next;
        settledWish = settleWish(latest, wished, choice);
        return { ...next, trust: settledWish.trust, wish: settledWish.wish };
      })) return;
      if (settledWish?.reply) setTrustNote({ reply: settledWish.reply, change: settledWish.change });
      if (scouting) setDetour(false);
      if (choice?.kind) acknowledge(deckEntryDef(choice.entry ?? choice.kind).name, choice.tradeFor ? '맞교환' : '획득');
      else if (next) acknowledge(deckEntryDef(next.entry).name, '대여');
      else if (choice?.rest) acknowledge(`체력 ${before.hp} → ${Math.min(TUNING.playerHp, before.hp + RUN_TUNING.restHeal)}`, '휴식');
      else if (choice?.remove != null) acknowledge(deckEntryDef(before.deck[choice.remove]).name, '덜어냄');
      else if (choice?.upgrade != null) acknowledge(deckEntryDef(upgradedEntry(before, choice.upgrade)).name, '단련');
    };
    const meta = !auto && readDeckMeta(fighter, { includePending: true });
    const ready = !scouting && !pending && !finished && !failed && !growing && !auto;
    const atGate = ready && story && !index;
    const personalHistory = atGate && Boolean(memory.returns || memory.kept.length || meta.acts || meta.clears);
    // A visitor's lamp invites this fighter to the hearth. It cannot
    // replace her first encounter with Yeon or the cart behind the gate.
    const start = atGate && (personalHistory || companion.kept.length > 0);
    // 모닥불에서 약속까지 하고 왔어도 큰 문 앞의 첫 장면은 본다
    const base = ready && !personalHistory && !(atGate && run.gatePromise && !run.night) ? stopCut(stop, ENEMIES[stop.enemy], meta, fighter) : null;
    const trace = story && traceFor(memory, stop.enemy);
    const cut = story ? memoryCut(base, memory, stop, index, meta, fighter) : base;
    const cutId = cutKey(run.seed, index, fighter, memory?.returns);
    const showCut = !passage && cut && dismissedCut !== cutId && !cutSeen(cutId);
    const dismissCut = () => { markCutSeen(cutId); setDismissedCut(cutId); };
    const openedGate = story && schedule.some((entry, i) => entry.enemy === 'BELL-B01' && (i < index || i === index && pending));
    const fulfilled = run.gatePromise?.at != null;
    const promise = story && hearthEntry(run.gatePromise?.id, fighter);
    const clears = endingClear ?? meta.clears;
    const tale = retreated && failed ? { title: '관문으로', lines: ['지도를 접었다. 연은 다음 출발을 위해 자리를 비워 둔다.'] }
      : failed ? fallLines(stop.act, run.regions && stop.region.id !== ACT_HOMES[stop.act] ? stop.region.zone : undefined,
        { fighter: story ? fighter : undefined, signal: lastSignal })
      : finished && !auto ? journeyEnding(clears, fighter, bond, run.roadVoice) : null;
    const field = encounterBackdrop(stop.enemy, stop.region.backdrop);
    const art = backdrops[field];
    const returning = Boolean(story && !retreated && (finished || failed) && memory.returns > 0);
    const showingTale = returning && !atFire;
    const settled = (failed || finished) && !showingTale;
    return <main className="melee-campaign deck-run bell-run" style={{ '--region-scene': `url(${art})` }}
      data-return={returning ? (showingTale ? 'story' : 'fire') : undefined}
      data-ui={UI_SKIN} data-fighter={run.fighter} data-act={stop.act + 1} data-reward={pending || growing || scouting} data-outcome={finished ? 'won' : failed ? 'lost' : undefined}>
      {saveNotice}
      {start && !showCut && !run.gatePromise && <Hearth fighter={fighter} meta={meta}
        memory={memory} companion={companion} run={run} muted={muted.current} onReply={replyToGuest}
        onChoose={(id, opening) => update(latest => selectPromise(latest, memory, id, opening))} />}
      {passage && openedGate && <GatePassage run={run} ego={ego} onSound={playCue} released replay={passage === 'replay'}
        onDone={() => setPassage(null)} />}
      {showCut && (story && index === 0
        ? <GatePassage run={run} ego={ego} onSound={playCue} onDone={dismissCut} />
        : <StopCut cut={cut} art={art} fighter={fighter} ego={ego} onSound={playCue} onDone={dismissCut} />)}
      <header className="deck-run-heading">
        <img src={fighterPortrait(run.fighter)} alt="" />
        <div className="deck-run-title">
          {!scouting && !pending && !growing && <p className="campaign-kicker">{stop.act + 1}막 · {stop.region.zone}</p>}
          <h1 ref={stepTitle} tabIndex={-1}>{failed ? '원정 실패' : finished ? '3막 돌파' : phase}</h1>
          {failed ? <p>{index + 1}번째 전투 · {retreated ? '원정 포기' : name + '에게 쓰러졌다'}</p> : finished ? <p>원정 {schedule.length}전투 완료</p> : <p className="deck-run-progress">
            <span className="bell-position"><RunMark name="turn" /><i className="run-sr">{(pending || growing) && `${stop.act + 1}막 · `}전투 </i>{index + 1} / {schedule.length}</span>
            <span className={hp <= 35 ? 'bell-hp is-low' : 'bell-hp'}><RunMark name="heart" low={hp <= 35} /><span className="run-sr">체력 {hp} / {TUNING.playerHp}</span><b aria-hidden="true">{hp} / {TUNING.playerHp}</b></span>
            {stop.act > 0 && <span className="is-pressure" title={`${stop.act + 1}막 압박`}>피격 +{stop.act * RUN_TUNING.pressureDamage}</span>}
            {!scouting && !pending && !growing && <span className="is-spoils"><b className="run-sr">이기면</b><span aria-hidden="true">승리</span> {campSpent ? '유물' : stopSpoils(schedule, index, stop.enemy, { compact: true })}</span>}
          </p>}
        </div>
        <div className="run-utilities">
          {story && <GateMemory run={run} onSound={playCue} />}
          <DeckReader deck={run.deck} fighter={run.fighter} className="run-read-deck" label={`내 덱 ${run.deck.length}장 보기`}><RunMark name="deck" /><b>{run.deck.length}</b></DeckReader>
          <LeaveRun onMap={onMap} />
        </div>
        <div className="run-identity" data-receipt={Boolean(receipt?.text)}>
          {receipt?.text ? <span className="deck-choice-receipt" key={receipt.text} role="status"><b>{receipt.verb}</b> {receipt.text}</span>
            : <span>{runDeckName(run)}</span>}
        </div>
      </header>
      {growing && <TechProgress key={`${index}-${run.tree.length}`} tree={tree} run={run} offers={growth} onChoose={chooseGrowth} />}
      {pending && !growing && run.relicPending && <RelicChoice key={`relic-${index}`} run={run}
        then={campSpent ? '보스전' : rewardStopKind(run, stop) === 'camp' ? '숨 고르기' : '카드 한 장'}
        onChoose={(relic) => {
          if (update((latest) => chooseRunRelic(latest, index, relic.id))) acknowledge(relic.name, '획득');
        }} />}
      {routing && <RouteMap key={`route-${index}`} run={run} schedule={schedule} options={roads} onChoose={chooseRoute} />}
      {scouting && <Rewards key={`detour-${index}`} run={run} stop={stop} earlyPaths={detours} onBack={() => setDetour(false)}
        onChoose={chooseReward} muted={muted.current} />}
      {rewarding && !routing && <Rewards key={index} run={run} stop={stop} finale={schedule.at(-1)} onChoose={chooseReward} muted={muted.current} wish={ego ? cardWish(run, stop) : null} note={trustNote} />}
      {tale && (returning
        ? showingTale && <JourneyCuts key={run.seed + '-' + index} tale={tale} fighter={fighter} enemy={stop.enemy} field={field}
          failed={failed} clears={clears} bond={bond} onSound={playCue} onHome={() => setAtFire(true)} />
        : <section className="deck-run-tale" aria-label={tale.title}>
          <img src={fighterPortrait(run.fighter, 'full')} alt="" />
          <h2>{tale.title}</h2>
          {tale.lines.map((line) => <p key={line}>{line}</p>)}
        </section>)}
      {returning && atFire && <Homecoming onStudy={openStudy} focusOnEntry onReply={replyToGuest}
        fighter={fighter} memory={memory} companion={companion} failed={failed} answered={answeredAt === index} muted={muted.current} />}
      {returning && atFire && fulfilled && promise && <Speech as="p" className="hearth-reply cut-letter" who="letter">{promise.letter}</Speech>}
      {settled && story && <NextDeparture run={run} meta={starterMeta} memory={memory}
        onReplay={returning ? () => setAtFire(false) : undefined}
        onSame={() => beginDoctrine(run.doctrine)} onChange={() => setChoosing(true)}>
        <MetaLine fighter={run.fighter} />
      </NextDeparture>}
      {settled && !story && <div className="deck-run-actions">
        <button type="button" className="deck-run-primary" onClick={() => beginDoctrine(run.doctrine)}>{failed ? '다시 일어선다' : '다시 관문에서'}</button>
        <button type="button" onClick={() => setChoosing(true)}>다른 성장 트리</button>
      </div>}
      {!auto && finished && settled && <RouteMap mode="end" run={run} schedule={schedule} />}
      {!scouting && <>
      {story && ready && !trace && ENEMIES[stop.enemy]?.tier === 'elite' &&
        <Rematch fighter={fighter} field={field} enemy={stop.enemy} resolved={false}><b>{fighter === 'liv' ? '리브' : '검은 검사'}</b><Speech who={fighter}>{roadVoice(fighter, stop.region.id)}</Speech></Rematch>}
      {trace && !failed && !finished && ((!trace.answered && ready) || (trace.answered && pending && answeredAt === index)) &&
        <Rematch fighter={fighter} field={field} enemy={stop.enemy} resolved={trace.answered}>
          <b>{trace.answered ? '매듭을 풀었다' : '다시 만난 상대'} · {name}</b>
          <Speech who={fighter}>{roadReply(bondAtGate(fighter, memory, stop.enemy))}</Speech>
          <small> 지난 패배 {trace.falls}회 · 최다 패링 {trace.best}회</small>
        </Rematch>}
      {promise && !failed && !finished && (ready || run.gatePromise.at === index) &&
        <details className="hearth-reminder" data-lit={fulfilled && run.gatePromise.at === index || undefined} key={String(fulfilled)} open={fulfilled && run.gatePromise.at === index}>
          <summary>{fulfilled ? '등불을 밝혔다 · ' + promise.title : '연과의 약속 · ' + promise.label}</summary>
          <Speech as="p" who={fulfilled ? 'letter' : fighter}>{fulfilled ? promise.letter : promise.answer}</Speech>
        </details>}
      {!pending && !finished && !failed && !growing && !index && <p className="deck-run-meta">
        {run.gatePromise?.opening && preparedHand?.length > 0 && <b>첫 손패 · {CARD_DEFS[preparedHand[0]].name}　</b>}
        {ego ? <>
          {fighter === 'liv' ? '다 막을 수 있으면 “괜찮아, 쳐”, 맞을 것 같으면 “몸부터 지켜”.' : '뻔한 공격은 “네가 정해”, 한 대쯤이면 “맞더라도 쳐”, 크게 맞을 땐 “몸부터 지켜”.'}
          {' '}지시는 이번 전투에서 바꿀 때까지 유지돼요.
        </> : <>돌파를 예약하세요. 한 대도 맞지 않고 패링하면 전진해요.</>}
      </p>}
      {ego && (run.trust > 0 || trustNote) && !pending && !finished && !failed && !growing && <div className="run-trust">
        <TwinPulse trust={run.trust ?? 0} fighter={fighter} swing={trustNote?.change < 0 ? 'down' : null} /><p><b>신뢰 {Math.round((run.trust ?? 0) * 100)}%</b> {trustNote ? <TrustNote note={trustNote} fighter={fighter} /> : index ? '지난 전투에서 이어짐' : '지난 완주에서 남은 만큼'}</p>
      </div>}
      {!pending && !finished && !failed && !growing && stop.enemy === 'BELL-B01' && <p className="deck-run-meta">
        {ego ? '쇠테는 가슴을 노려요. 공명의 첫 장판을 피하면 뒤의 두 발도 멎어요.'
          : '쇠테는 가슴 정밀 받기 · 공명은 첫 장판 회피로 후속 2타 차단'}
      </p>}
      {!pending && !finished && !failed && !growing && bond && <details className="deck-note bond-note">
        <summary>연과의 약속 · {bond.name}{bond.relic && ' · ' + RELICS[bond.relic].name + ' 각성'}</summary>
        {index === 7 && <Speech as="p" who="letter">{bond.line}</Speech>}
        {bond.relic && <p>{bond.effect}</p>}
        {stop.enemy === 'ASH-B01' && <p>행렬장은 첫 특수기를 고를 때 직전 수를 읽습니다. 정밀·연결에는 장판, 회피·일반 방어에는 관통으로 응수합니다.</p>}
      </details>}
      {!pending && !finished && !failed && !growing && index === 7 && learned?.capstone && <p className="deck-run-meta">
        완성기 · {learned.capstone.name}　{capstoneRule(learned.capstone)}
      </p>}
      {!pending && !finished && !failed && !growing && <div className="deck-run-actions">
        {options.length > 0 && !error && <select className="melee-opening" aria-label="첫 수 선택" value={approachId}
          onChange={e => setApproach({ index, id: e.target.value })}>
          <option value="">첫 수 · 자유</option>
          {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>}
        {error && <p role="alert">{error}</p>}
        {error
          ? <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>
          : <button type="button" className="deck-run-primary" disabled={prepared?.index !== index}
            onClick={() => {
              if (story) recordAlpha(ego, 'fight');
              setReceipt(null);
              setApproach(null);
              setFight({ index, hp, deck, mods:runBattleMods(run,stop), assets:chooseOpening(prepared.assets, options.find(o => o.id === approachId)) });
            }}>싸운다</button>}
        {rehearsal && <button type="button" onClick={() => setPractice(rehearsal)}>{rehearsal.label}</button>}
        <button className="run-abandon" type="button" onClick={() => setAbandoning(true)}>원정 포기</button>
        {abandoning && <ExpeditionConfirm title="이번 원정을 포기할까요?" cancel="계속하기" confirm="포기 확인"
          onCancel={() => setAbandoning(false)}
          onConfirm={() => { setAbandoning(false); if (update((latest) => failRun(latest, index))) setRetreated(story); }}>
          {runDeckName(run)} · {index + 1}번째 전투에서 원정이 끝납니다. 잠시 멈추려면 나가기를 선택하세요.
        </ExpeditionConfirm>}
      </div>}
      {!auto && !pending && !finished && !failed && !growing && <RouteMap key={`view-${index}`} mode="view" run={run} schedule={schedule}
        onCamp={detours.length ? () => setDetour(true) : undefined} />}
      {!pending && !finished && !failed && (learnedEntry || preparedHand?.length) && <p className="deck-run-meta">
        {DISTANCE_LABEL[!index && !ego ? 'close' : stop.distance && stop.distance !== 'far' ? stop.distance : learnedEntry ?? 'far']} 시작
        {preparedHand?.length > 0 && ` · 첫 손패 ${preparedHand.map((kind) => CARD_DEFS[kind].name).join(' · ')}`}
      </p>}
      {loan && <p className="deck-run-meta deck-field-active">{deckEntryDef(loan.entry).name} 대여 · 이번 전투 첫 손패</p>}
      {!pending && !finished && !failed && <TechniqueLoadout run={run}
        onEquip={(index) => update((latest) => equipRunTechnique(latest, index))} />}
      </>}
      {settled && !story && <MetaLine fighter={run.fighter} />}
      {!showingTale && opened.length > 0 && metaStatus === 'saved' && <details className="deck-run-unlock">
        <summary><span role="status">다음 원정부터 해금 · {opened.map(({ name }) => name).join(' · ')}</span></summary>
        {opened.map((unlock) => <p key={unlock.id}><b>{unlock.name}</b> · {unlock.text}</p>)}
      </details>}
      {!showingTale && <details className="bell-log" key={`${phase}-${index}`}>
        <summary><RunMark name="scroll" />원정 기록</summary>
        {openedGate && <button type="button" onClick={() => setPassage('replay')}>1막 다시 보기 · 문턱을 넘은 수레</button>}
        {story && memory.returns > 0 && (!finished && !failed || retreated) &&
          <ReturnBook onStudy={openStudy} fighter={fighter} memory={memory} companion={companion} muted={muted.current} />}
        {memory?.kept?.length > 0 && <details className="hearth-reminder">
          <summary>연의 편지 · {memory.kept.length}</summary><Letters fighter={fighter} memory={memory} />
        </details>}
        <DeckOverview run={run} tree={tree && !growing ? tree : null} ended={failed || finished}
          onName={(id, text) => update((latest) => nameRunRecipe(latest, id, text))} />
      </details>}
    </main>;
  }

  return (
    <main className="melee-campaign campaign-expedition">
      <section className="campaign-expedition-panel">
        <p className="campaign-kicker">{stop.act + 1}막 · {stop.region.zone}</p>
        <h1>{finished ? '3막 돌파' : name}</h1>
        <p>{finished ? `원정 ${schedule.length}전투 완료` : `전투 ${index + 1} / ${schedule.length} · 체력 ${hp} / ${TUNING.playerHp}`}</p>
        {error && <p role="alert">{error}</p>}
        <div className="campaign-header-actions">
          {!finished && !error && <button type="button" disabled={prepared?.index !== index}
            onClick={() => setFight({ index, hp, deck, assets: prepared.assets })}>싸운다</button>}
          {error && <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>}
          <button type="button" onClick={onMap}>나가기</button>
        </div>
      </section>
    </main>
  );
}

function LeaveRun({ onMap }) {
  return <button className="bell-leave" type="button" onClick={onMap} aria-label="나가기" title="나가기">
    <RunMark name="leave" />
  </button>;
}

function DoctrineSelection({ onNight, seed, starterMeta, reroll, onSound, ego, memory, companion, muted, fighter, onChoose, onMap, onResume }) {
  const doctrines = doctrinesFor(fighter);
  // A loss or a clear rolls the next seed once on entry. Inspecting another
  // weapon, returning to the first or confirming replacement cannot reroll it.
  const [previewSeed] = useState(() => reroll ? newRunSeed() : seed);
  const [previewTick, setPreviewTick] = useState(0);
  const [replaceSave, setReplaceSave] = useState(false);
  const [selected, setSelected] = useState(() => doctrines[0]?.id ?? null);
  const doctrine = doctrines.find((entry) => entry.id === selected);
  const concept = doctrine && DECK_CONCEPTS[doctrine.id];
  const technique = doctrine && CARD_DEFS[doctrine.technique];
  const tree = doctrine && techTreeFor(fighter, doctrine.id);
  const starter = doctrine && createRun(fighter, previewSeed, starterMeta, doctrine.id);
  const deck = starter?.deck;
  const heirloom = RELICS[starter?.relics[0]];
  const trained = deck?.find(isPlusEntry);
  const start = () => onChoose(doctrine.id, starter);
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const tactics = Object.values(FIGHTER_DRAFT_CARDS).filter(({ owner }) => owner === fighter);
  return <main className="melee-campaign deck-run deck-doctrines bell-run" data-fighter={fighter} data-doctrine={doctrine?.id}>
    <header className="deck-run-heading">
      <DeckVisual fighter={fighter} doctrine={doctrine?.id}><img className="starter-hero" src={fighterPortrait(fighter, 'full')} alt="" /></DeckVisual>
      <div><p className="campaign-kicker">{fighterFor(fighter).name}</p><h1 ref={heading} tabIndex={-1}>원정 덱 선택</h1>
        {fighterFor(fighter).hook && <Speech as="p" className="deck-doctrine-bridge" who={fighter}>{fighterFor(fighter).hook}</Speech>}
        <span className="deck-mode-note">{ego ? '에고 · 덱은 내가, 카드 배치는 동료가' : '직접 배치 · 손패로 아홉 칸을 지킨다'}</span>
      </div>
      <div className="deck-choice-navigation">
        <ReturnBook {...{ fighter, memory, companion, muted }} />
        {onNight && <button type="button" aria-label="2장 모닥불의 밤" onClick={onNight}>2장 모닥불</button>}
        {onResume && <button type="button" aria-label="저장된 원정 이어하기" onClick={onResume}>이어하기</button>}
        <LeaveRun onMap={onMap} />
      </div>
    </header>
    <div className="deck-choice-line deck-starter-list" role="group" aria-label="시작 덱 후보">
      {doctrines.map((entry) => {
        const idea = DECK_CONCEPTS[entry.id];
        return <ChoiceCard key={entry.id} title={entry.name} label={`${entry.name} 선택`} doctrineId={entry.id}
          selected={selected === entry.id} onSelect={() => {
            setSelected(entry.id);
            setPreviewTick(t => t + 1);
            onSound('nock');
          }}
          art={<StarterArt key={entry.id + '-' + (selected === entry.id)} fighter={fighter} kind={entry.technique}
            selected={selected === entry.id} replay={selected === entry.id ? previewTick : 0} onSound={onSound} ground={idea.payoff} />}>
          <small>{doctrineCue[entry.id] ?? idea.name}</small>
        </ChoiceCard>;
      })}
    </div>
    {doctrine && <section className="deck-starter-detail" aria-label={`${doctrine.name} 상세`}>
      <div className="deck-choice-commit">
        <DeckReader deck={deck} fighter={fighter} className="starter-expand" label={`시작 ${deck.length}장`} starter relic={heirloom}>
          <RunMark name="deck" /> 시작 {deck.length}장
        </DeckReader>
        <button type="button" className="deck-run-primary" aria-label="이 덱으로 새 원정 시작"
          onClick={() => onResume ? setReplaceSave(true) : start()}>원정 시작</button>
        <StarterGuide fighter={fighter} doctrine={doctrine} concept={concept} />
        {replaceSave && <ExpeditionConfirm title="저장된 원정을 교체할까요?" cancel="돌아가기" confirm="교체하고 시작"
          onCancel={() => setReplaceSave(false)} onConfirm={() => { setReplaceSave(false); start(); }}>
          {fighterFor(fighter).name}의 {ego ? '에고' : '직접 배치'} 원정을 지우고 {doctrine.name} 덱으로 첫 전투부터 시작합니다.
        </ExpeditionConfirm>}
      </div>
      {onResume && <p className="starter-replace">시작하면 이 모드의 이전 원정을 교체합니다.</p>}
      <div className="starter-first" aria-live="polite">
        <span>시작 카드 <b>{CARD_DEFS[concept.lead].name}</b></span>
        {trained && <span>단련 <b>{deckEntryDef(trained).name}</b></span>}
        {heirloom && <span className="starter-companion" data-relic={heirloom.id}>
          <RelicIcon id={heirloom.id} /> <b>{heirloom.name}</b>
        </span>}
      </div>
      <div className="starter-practice">
        <TechniqueDrillLink kind={technique.kind} text={technique.name + ' 연습'} />
      </div>
      <details className="deck-note">
        <summary>성장 경로</summary>
        <div className="deck-choice-start">
          <p>함께 모을 카드 · {concept.support.map((kind) => CARD_DEFS[kind].name).join(' · ')}</p>
          <TreeDestinations tree={tree} />
          <TreeBranches tree={tree} draft />
          {tactics.map(({ name, text }) => <p key={name}><b>{name}</b> · {text}</p>)}
        </div>
      </details>
    </section>}
  </main>;
}

function RiposteReviewLink() {
  return <a className="deck-riposte-review" href="?exchange=6&riposte=cross" target="_blank" rel="noopener">엇칼 반격 연습 ↗</a>;
}

function TechniqueDrillLink({ kind, text = '연습' }) {
  return <a className="deck-riposte-review" aria-label={`${CARD_DEFS[kind].name} 연습 (새 탭)`}
    href={`?technique=${kind}`} target="_blank" rel="noopener">{text} ↗</a>;
}

function TechniqueLoadout({ run, onEquip }) {
  const techniques = runTechniques(run);
  const growth = treeBattleProfile(run);
  if (!techniques.length && !growth?.capstone) return null;
  const equipped = equippedTechnique(run);
  const hasSignature = growth?.capstone && techniques.some(({ def }) => def.kind === growth.signature);
  return <details className="tech-note">
    <summary>전용기 <b>{equipped?.def.name ?? '장착하기'}</b></summary>
    <section className="deck-technique" aria-label="전용기 장착">
    {techniques.length > 0 && <label>
      <span>전용기 장착</span>
      <select value={equipped?.index ?? ''} onChange={({ target }) => onEquip(target.value === '' ? null : Number(target.value))}>
        <option value="">모두 손패에서 뽑기</option>
        {techniques.map(({ index, def }) => <option key={index} value={index}>
          {def.name} · 기력 {def.cost} · 덱 {index + 1}번
        </option>)}
      </select>
    </label>}
    {techniques.length > 0 && <p>{equipped ? `${equipped.def.text} · 매 턴 예약 가능` : '전용기 한 장을 장착하면 손패와 별도로 매 턴 예약할 수 있습니다.'}</p>}
    {growth?.capstone && <p>{growth.capstone.name} · {equipped?.def.kind === growth.signature
      ? '전투에서 바로 예약'
      : hasSignature ? '대표 전용기를 손패에서 뽑으면 예약'
        : `카드 보상에서 ${CARD_DEFS[growth.signature].name} 획득 시 예약 가능`}</p>}
    {techniques.some(({ def }) => def.kind === 'crossRiposte') && <RiposteReviewLink />}
    </section>
  </details>;
}

const PATH_LABEL = { card: '카드', field: '대여', upgrade: '단련', remove: '덜어내기', rest: '휴식' };

const CAMP_CLOSED = { rest: '체력 가득 참', upgrade: '강화 대상 없음', remove: '최소 장수 도달' };
const trainable = (entry) => !isPlusEntry(entry) && !CARD_DEFS[entry]?.basic;
/** The concrete result of each camp option, said on the option itself so the choice is a comparison, not a guess. */
function campEffect(run, id) {
  if (id === 'rest') return `체력 ${run.hp} → ${Math.min(TUNING.playerHp, run.hp + RUN_TUNING.restHeal)}`;
  if (id === 'upgrade') return `강화 후보 ${run.deck.filter(trainable).length}장`;
  return `덱 ${run.deck.length} → ${run.deck.length - 1}장`;
}

function RelicIcon({ id }) {
  // The 규칙 유물 (가안) are rules, not items: a struck pixel seal with an engraved mark (relic-seal.js).
  if (!relicIcons[id]) {
    const seal = relicSealUrl(id);
    if (seal) return <i className="deck-relic-icon is-seal" aria-hidden="true" style={{ backgroundImage: `url(${seal})` }} />;
    if (!RELIC_GLYPH[id]) return <RelicSeal id={id} />;
    return <i className="deck-relic-icon is-mark" aria-hidden="true"><Glyph name={RELIC_GLYPH[id]} /></i>;
  }
  const [x, y] = relicIcons[id];
  return <i className="deck-relic-icon" aria-hidden="true" style={{ backgroundPosition: `${x * 50}% ${y * 50}%` }} />;
}

function RelicChoice({ run, then, onChoose }) {
  const offers = relicOptions(run);
  const [selected, setSelected] = useState(null);
  const relic = offers.find(({ id }) => id === selected);
  return <section className="deck-run-rewards deck-run-relic-choice" aria-labelledby="deck-relic-heading">
    <h2 id="deck-relic-heading">{RELIC_GRADES[run.relicGrade] ?? '유물'}<span className="run-sr"> 하나를 고른다</span></h2>
    {then && <p className="deck-relic-then">→ {then}</p>}
    <div className="deck-reward-list" role="group" aria-label="유물 후보">
      {offers.map((item) => <ChoiceCard key={item.id} title={item.name} selected={selected === item.id}
        art={<RelicIcon id={item.id} />} onSelect={() => setSelected(item.id)} description={item.text}>
        {!run.relicGrade && <small>{RELIC_GRADES[item.grade]}</small>}
      </ChoiceCard>)}
    </div>
    {relic && <section className="deck-card-inspect" aria-label={`${relic.name} 상세`}>
      <p className="deck-card-delta" role="status">{relic.name} · 유물 {run.relics.length} → {run.relics.length + 1}개</p>
      <button type="button" className="deck-run-primary" onClick={() => onChoose(relic)}>유물 획득</button>
    </section>}
  </section>;
}

function Rewards({ wish, note, run, stop, finale, onChoose, muted = false, earlyPaths, onBack }) {
  const paths = earlyPaths ?? rewardPaths(run, stop);
  const camp = !!earlyPaths || rewardStopKind(run, stop) === 'camp';
  const next = nextFieldPreparation(run);
  const advice = camp ? campAdvice(run, paths) : null;
  const upcoming = expeditionBattles(run.seed, run);
  const untilCamp = camp ? null : fightsUntilCamp(upcoming, run.index + 1, run);
  const destination = camp ? upcoming[run.index + (earlyPaths ? 0 : 1)] : null;
  const boss = destination && fieldBriefing(destination);
  const [path, setPath] = useState(() => advice?.path ?? paths[0]);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [chooseCard, setChooseCard] = useState(false);
  const skipButton = useRef(null);
  function keepChoosing() {
    setConfirmingSkip(false);
    skipButton.current?.focus();
  }
  return <section className="deck-run-rewards deck-reward-screen" data-camp={camp || undefined} aria-label="보상 선택">
    <header className="deck-reward-header">
      {boss && <details className="deck-route-note camp-scout">
        <summary><b>{earlyPaths ? '다음 전투' : '보스 정찰'}</b> <strong>{boss.name}</strong>
          <span>{[boss.rule?.name, ...boss.marks.slice(0, 1)].filter(Boolean).join(' · ') || boss.label}</span>
        </summary>
        {boss.rule && <p><b>{boss.rule.name}</b> · {boss.rule.text}</p>}
        {boss.marks.length > 1 && <p>추가 공격 · {boss.marks.slice(1).join(' · ')}</p>}
        {!earlyPaths && advice?.reason && <p>{advice.reason}</p>}
      </details>}
      {next && !camp && <RouteBriefing next={next} last={fieldBriefing(finale)} />}
      {!camp && <div className="deck-reward-paths" role="group" aria-label="보상 종류">
        {paths.map((id) => <button type="button" key={id} className={`deck-path is-${id}`} aria-pressed={path === id}
          onClick={() => { setPath(id); setConfirmingSkip(false); }}>{PATH_LABEL[id]}</button>)}
        {untilCamp != null && <span className="deck-camp-distance" title={`숨 고르기까지 ${untilCamp}전`}><RunMark name="rest" /><span className="run-sr">숨 고르기까지 </span>{untilCamp}전</span>}
      </div>}
      {path === 'card' && <button type="button" className="bell-compare" aria-pressed={comparing} aria-label="카드 효과 비교"
        onClick={() => setComparing(value => !value)}><RunMark name="scroll" />{comparing ? '요약' : '효과'}</button>}
      {earlyPaths ? <button type="button" className="deck-text-button bell-skip" onClick={onBack}>← 돌아가기</button>
        : <button type="button" className="deck-text-button bell-skip" ref={skipButton} aria-label="건너뛰기" aria-expanded={confirmingSkip}
        onClick={() => confirmingSkip ? keepChoosing() : setConfirmingSkip(true)}>건너뛰기<RunMark name="skip" /></button>}
    </header>
    {confirmingSkip && <ExpeditionConfirm title={camp ? '숨 고르기를 건너뛸까요?' : '보상을 건너뛸까요?'}
      cancel="보상 고르기" confirm="보상 없이 진행" onCancel={keepChoosing}
      onConfirm={() => { setConfirmingSkip(false); onChoose(null); }}>
      {camp ? '회복이나 덱 정비 없이' : '카드를 받지 않고'} 다음 전투로 넘어갑니다.{wish && ` 전사가 손을 뻗은 카드도 두고 갑니다 · 신뢰 ${signed(denyCost(run.trust))}`}
    </ExpeditionConfirm>}
    {camp && <CampChoice fighter={run.fighter} stop={destination} early={!!earlyPaths} compact={chooseCard} selected={path}
      options={['rest', 'upgrade', 'remove'].map(id => ({
        id, name: PATH_LABEL[id], enabled: paths.includes(id), recommended: advice.path === id,
        effect: paths.includes(id) ? campEffect(run, id) : CAMP_CLOSED[id],
      }))}
      onPick={id => { setPath(id); setChooseCard(id !== 'rest'); setConfirmingSkip(false); }} />}
    {paths.includes('card') && <div hidden={path !== 'card'}><CardOffers run={run} stop={stop} onChoose={onChoose} comparing={comparing} wish={wish} note={note} /></div>}
    {path === 'field' && next && <div className="deck-field-offer">
      <ChoiceArt fighter={run.fighter} kind={deckEntryDef(next.entry).kind} />
      <div><strong>{deckEntryDef(next.entry).name}</strong><p>{next.advice}</p>
        <small>다음 전투 첫 손패에 들어갑니다.</small></div>
      <button type="button" className="deck-run-primary" onClick={() => onChoose({ field: true })}>한 전투만 대여</button>
    </div>}
    {(path === 'upgrade' || path === 'remove') && (camp && !chooseCard
      ? <div className="camp-browse"><button type="button" className="deck-run-primary" onClick={() => setChooseCard(true)}>
          {path === 'upgrade' ? '단련할 카드 보기' : '뺄 카드 보기'}
        </button></div>
      : <DeckPick key={path} run={run} mode={path} onChoose={onChoose} muted={muted} />)}
    {path === 'rest' && <div className="deck-reward-rest">
      <p>체력 <strong>+{Math.min(TUNING.playerHp, run.hp + RUN_TUNING.restHeal) - run.hp}</strong></p>
      <span className="rest-meter" aria-hidden="true">
        <i style={{ width: Math.min(100, (run.hp + RUN_TUNING.restHeal) / TUNING.playerHp * 100) + '%' }} />
        <i style={{ width: run.hp / TUNING.playerHp * 100 + '%' }} />
      </span>
      <button type="button" className="deck-run-primary" onClick={() => onChoose({ rest: true })}>회복하기</button>
    </div>}
  </section>;
}

function RouteBriefing({ next, last }) {
  return <details className="deck-route-note">
    <summary>다음 상대 <strong>{next.name}</strong>{(next.rule || next.marks[0]) && <span className="next-risk"> · {next.rule?.name ?? next.marks[0]}</span>}</summary>
    {next.rule && <p><b>{next.rule.name}</b> · {next.rule.text}</p>}
    <p>{next.marks.join(' · ') || next.label}</p>
    {last && last.name !== next.name && <p>최종 보스 <b>{last.name}</b> · {last.marks.join(' · ') || last.label}</p>}
  </details>;
}

function ChainPreview({ run, card, deck }) {
  const id = card.concept ?? run.doctrine;
  const pair = DECK_CONCEPTS[id];
  if (!pair || !['hero', 'liv'].includes(run.fighter)) return null;
  const tech = treeBattleProfile(run);
  const moves = [pair.lead, pair.payoff, doctrineFor(run.fighter, id)?.technique].filter(Boolean);
  return <details className="chain-preview" key={card.kind}>
    <summary>연계 미리보기 · {pair.marker}</summary>
    <div>{moves.map((kind, i) => {
      const owned = (deck ?? run.deck).some(entry => deckEntryKind(entry) === kind);
      const mastery = kind === tech?.signature && tech.capstone;
      return <span key={kind} data-held={owned}>
        <ChoiceArt fighter={run.fighter} kind={kind} scene="reward" masteryMode={mastery?.mode} />
        <b>{i === 2 ? '전용기' : i ? '잇기' : '준비'}</b>
        {CARD_DEFS[kind].name}{!owned && <em>덱에 없음</em>}
      </span>;
    })}</div>
    <p>{pair.direction}</p>
    {tech?.capstone && id === run.doctrine && <p>{tech.capstone.name} · {capstoneRule(tech.capstone)}</p>}
  </details>;
}

const signed = change => `${change >= 0 ? '+' : '−'}${Math.abs(Math.round(change * 100))}%`;
function TrustNote({ note, fighter }) {
  return <span className="trust-note" data-tone={note.change < 0 ? 'down' : 'up'}>
    {Math.round(note.change * 100) !== 0 && <em>{signed(note.change)}</em>}“{WISH_LINES[fighter]?.[note.reply]}”{note.name && <small>고른 카드 · {note.name}</small>}</span>;
}

export function CardOffers({ run, stop, onChoose, comparing, wish, note }) {
  const [confirmLoss, setConfirmLoss] = useState(false);
  const offers = rewardOptions(run, stop);
  const trade = tacticTrade(run, offers);
  const [selected, setSelected] = useState(null);
  const [replace, setReplace] = useState('');
  const [swapping, setSwapping] = useState(false);
  const details = useRef(null);
  const swapSelect = useRef(null);
  useEffect(() => {
    if (!selected) return undefined;
    const reveal = () => {
      const text = details.current;
      if (!text) return;
      const sheet = text.closest('.deck-reward-card-layout');
      // Keep all candidates in reach when a shorter choice follows a long
      // one. With expanded rules or larger type, reveal the confirmation.
      const target = sheet && sheet.offsetHeight <= window.innerHeight ? sheet : text;
      target.scrollIntoView?.({ block: 'nearest' });
    };
    reveal();
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, [selected, swapping, replace, comparing]);
  useEffect(() => { if (swapping) swapSelect.current?.focus(); }, [swapping]);
  const trading = trade?.kind === selected;
  const offer = trading ? trade : offers.find(({ kind }) => kind === selected);
  const draft = usesCardDraft(run);
  const full = run.deck.length >= DECK_LIMIT;
  const swap = full || swapping || trading;
  const nextEntry = offer?.entry ?? offer?.kind;
  const replacement = trading ? trade.replace : replace === '' ? -1 : Number(replace);
  const canReplace = swap && replacement !== -1 && (!draft || run.deck[replacement] !== nextEntry);
  const proposed = offer && !offer.from && (!swap || canReplace) ? [...run.deck] : null;
  if (proposed && canReplace) proposed[replacement] = nextEntry;
  else if (proposed) proposed.push(nextEntry);
  const preview = proposed && usesDeckConcept(run) ? draftConceptPreview(run, proposed, offer.kind) : null;
  const card = offer && deckEntryDef(nextEntry);
  const camp = fieldTradeHeal(run, offer);
  const loss = signatureLoss(run, proposed);
  const swapNow = () => { setConfirmLoss(false); onChoose({ ...offer, replace: replacement }); };
  const coverage = proposed ? draftCoverage(run.deck, proposed) : null;
  const size = trading ? `${deckEntryDef(run.deck[replacement]).name} → ${card.name}`
    : proposed && `덱 ${run.deck.length} → ${proposed.length}장`;
  return <div className="deck-reward-card-layout" data-compare={comparing}>
    {wish && <p className="card-wish" data-fighter={run.fighter}>
      <img src={fighterPortrait(run.fighter, 'face')} alt="" />
      <span>{note?.reply === 'repaid' && <TrustNote note={note} fighter={run.fighter} />}
        <Speech as="b" who={run.fighter}>{WISH_LINES[run.fighter][wish.why]}</Speech></span></p>}
    <div className="deck-reward-list" role="group" aria-label="보상 후보">
      {offers.map((original) => {
        const choice = trading && original.kind === trade.tradeFor ? trade : original;
        const { kind, entry } = choice;
        const item = deckEntryDef(entry ?? kind);
        const tags = rewardTags(run, choice, item);
        const note = tags.map(tag => tag.text ?? tag).join(' · ');
        const ground = item.role === 'followup' && DECK_CONCEPTS[run.doctrine]?.payoff;
        return <ChoiceCard key={kind} title={item.name} tone={item.role} label={`${item.name} · 기력 ${item.cost} · ${note}`} selected={selected === kind}
          onSelect={() => { if (selected !== kind) { setSelected(kind); setReplace(''); setSwapping(false); } }}
          art={<ChoiceArt fighter={run.fighter} kind={item.kind} scene="reward" ground={ground || undefined} />}
          description={item.text} cue={comparing ? null : offerCue(item)} tags={tags} wished={wish?.kind === kind}>
          <small className="deck-choice-meta"><span className="reward-energy" title={`기력 ${item.cost}`}><b>{item.cost}</b></span><CardShape shape={item.shape} extraZone={item.extraZone} /><RoleTags className="deck-choice-role" roles={cardRoles(item)} /></small>
        </ChoiceCard>;
      })}
    </div>
    {!offer && full && <p className="offer-instruction">덱이 가득 찼습니다. 교체할 새 카드 한 장을 고르세요.</p>}
    {offer && <section ref={details} className="deck-card-inspect" aria-label={`${card.name} 상세`}>
      {!comparing && <p className="reward-rule">{card.shape && <ShapeMark shape={card.shape} />}<RuleText text={card.text} dropShape={!!card.shape} words /></p>}
      <PairNote card={card} detailed={comparing} />
      {(size || preview || coverage) && <p className="deck-card-delta" role="status"><RuleText text={[size, coverage, preview].filter(Boolean).join(' · ')} /></p>}
      {camp > 0 && <p className="deck-card-change">첫 야영 · 이 카드로 교체하면 체력 {run.hp} → {run.hp + camp} (+{camp})</p>}
      {offer.from && <p className="deck-card-change">{CARD_DEFS[offer.from].name} → {card.name}</p>}
      {offer.lane === 'pivot' && <p className="deck-card-change">다른 덱의 카드{card.concept && ` · ${doctrineFor(run.fighter, card.concept).name}`}</p>}
      {!offer.from && swap && !trading && <label className="deck-swap-field">
        {full ? '덱이 가득 찼습니다. 교체할 카드를 고르세요.' : '교체할 카드'}
        <select ref={swapSelect} aria-label="교체할 카드" value={replace} onChange={(event) => setReplace(event.target.value)}>
          <option value="">카드 선택</option>
          {run.deck.map((entry, index) => <option key={index} value={index} disabled={draft && entry === nextEntry}>
            {index + 1}. {deckEntryDef(entry).name}
          </option>)}
        </select>
      </label>}
      {loss && <p className="signature-warning" role="alert">{loss.warning}</p>}
      <ChainPreview run={run} card={card} deck={proposed} />
      {loss && confirmLoss && <ExpeditionConfirm title="대표 전용기를 뺄까요?" cancel="다시 고르기" confirm="그래도 교체"
        onCancel={() => setConfirmLoss(false)} onConfirm={swapNow}>{loss.warning}</ExpeditionConfirm>}
      {wish && <p className="wish-price" data-granted={wish.kind === offer.kind || undefined}>{wish.kind === offer.kind
        ? <>전사가 손을 뻗은 카드 · <b>신뢰 {signed(WISH.grant)}</b></>
        : <>전사가 고른 게 아니다 · <b>신뢰 {signed(denyCost(run.trust))}</b> · 이 카드를 써서 이기면 <b>{signed(WISH.repay)}</b></>}</p>}
      <div className="deck-inspect-actions">
        {loss && !full && !trading && <button type="button" className="deck-run-primary" onClick={() => onChoose(offer)}>전용기 유지 · {run.deck.length + 1}장으로 받기</button>}
        {offer.from ? <button type="button" className="deck-run-primary" onClick={() => onChoose(offer)}>강화 적용</button>
          : swap ? <button type="button" className={loss ? 'deck-text-button run-risk' : 'deck-run-primary'} disabled={!canReplace}
            onClick={() => loss ? setConfirmLoss(true) : swapNow()}>{trading ? '맞교환 확정' : '교체 확정'}</button>
            : <button type="button" className="deck-run-primary" onClick={() => onChoose(offer)}>덱에 추가</button>}
        {!offer.from && !full && !trading && <button type="button" className="deck-text-button" onClick={() => {
          setSwapping(!swapping);
          setReplace('');
        }}>{swapping ? '교체 취소' : '교체하기'}</button>}
        {trade && !swapping && (trading || selected === trade.tradeFor) &&
          <button type="button" className="deck-text-button tactic-trade"
            title={trading ? CARD_DEFS[trade.tradeFor].name : `${deckEntryDef(run.deck[trade.replace]).name} → ${CARD_DEFS[trade.kind].name}`}
            onClick={() => {
              setSelected(trading ? trade.tradeFor : trade.kind);
              setReplace('');
            }}><RunMark name="deck" />{trading ? '원래 후보' : '다른 전술'}</button>}
        {card.role === 'followup' && <TechniqueDrillLink kind={offer.kind} />}
      </div>
    </section>}
  </div>;
}

const ROLE_LABEL = { cover: '방어', followup: '전용기', mod: '강화', move: '이동', finisher: '마무리', evade: '회피' };
const LANE_LABEL = { build: '덱 방향', tactic: '전사 전술', adapt: '보강', pivot: '다른 덱' };

/** The facts that make three offers comparable at a glance: why it is offered, copies owned, the deck it completes. */
/** A depth card names its job (베기 · 뽑기 …); every other card its role. Each word carries its mark (glyphs.js). */
export const cardRoles = (def) => {
  const depth = depthRoles(def).slice(0, 2);
  if (depth.length) return depth;
  const role = def.precise ? '정밀' : ROLE_LABEL[def.role];
  return role ? [role] : [];
};

export function rewardTags(run, offer, item) {
  const tags = [];
  if (LANE_LABEL[offer.lane]) tags.push({ text: LANE_LABEL[offer.lane], tone: offer.lane });
  // 희귀도 (가안, draft 4): 고급·전설 only, so the common case stays quiet.
  const rarity = usesDeckDepth(run) && cardRarity(item);
  if (rarity && rarity !== 'common') tags.push({ text: RARITIES[rarity].name, tone: `rarity-${rarity}` });
  if (offer.from) tags.push({ text: `${CARD_DEFS[offer.from].name} 강화`, tone: 'build' });
  else {
    const owned = run.deck.filter((entry) => deckEntryKind(entry) === item.kind).length;
    tags.push(owned ? `보유 ${owned}장` : { text: '새 카드', tone: 'new' });
  }
  const doctrine = doctrinesFor(run.fighter).find(({ id }) => {
    const { lead, payoff } = DECK_CONCEPTS[id] ?? {};
    return lead === item.kind || payoff === item.kind;
  });
  if (doctrine) tags.push({ text: `${doctrine.name} 핵심`, tone: doctrine.id === run.doctrine ? 'build' : 'pivot' });
  return tags;
}

function draftConceptPreview(run, nextDeck, picked) {
  const before = new Set(run.deck.map((entry) => deckEntryDef(entry).kind));
  const after = new Set(nextDeck.map((entry) => deckEntryDef(entry).kind));
  const ideas = doctrinesFor(run.fighter).map((doctrine) => {
    const { lead, payoff } = DECK_CONCEPTS[doctrine.id];
    const technique = CARD_DEFS[payoff].requiresTechnique;
    return { name: doctrine.name, pieces: technique ? [lead, payoff, technique] : [lead, payoff] };
  });
  const removed = ideas.flatMap(({ pieces }) => pieces).find((kind) => before.has(kind) && !after.has(kind));
  if (removed) return `연계 카드 빠짐 · ${CARD_DEFS[removed].name}`;
  const active = ideas.find(({ pieces }) => pieces.includes(picked));
  if (!active || before.has(picked)) return null;
  const missing = active.pieces.filter((kind) => !after.has(kind));
  return missing.length
    ? `${active.name} 연계에 남은 카드 · ${missing.map((kind) => CARD_DEFS[kind].name).join(' · ')}`
    : `${active.name} 연계 완성`;
}

/** A deck concept's setup card names the card it sets up and what that does, and the other way round. */
function PairNote({ card, detailed }) {
  const pair = pairCue(card);
  if (!pair) return null;
  if (detailed) return <p className="reward-pair"><span className="pair-tag">연계</span>
    <b>{pair.name}</b> <RuleText text={pair.cue} words /></p>;
  const lead = DECK_CONCEPTS[card.concept].lead === card.kind;
  return <p className="reward-pair pair-order"><span className="pair-tag">연계</span>
    {lead ? <><b>{card.name}</b> → {pair.name}</> : <>{pair.name} → <b>{card.name}</b></>}
  </p>;
}

function draftCoverage(deck, proposed) {
  const counts = (entries) => {
    const result = { precise: 0, row: 0, cross: 0, point: 0 };
    for (const entry of entries) {
      const card = deckEntryDef(entry);
      const shape = card.precise ? 'precise' : card.shape;
      if (card.role === 'cover' && Object.hasOwn(result, shape)) result[shape]++;
    }
    return result;
  };
  const before = counts(deck);
  const after = proposed ? counts(proposed) : before;
  const labels = { precise: '정밀', row: '가로 한 줄', cross: '십자', point: '한 부위' };
  return Object.entries(labels).filter(([shape]) => !proposed || before[shape] !== after[shape]).map(([shape, name]) =>
    `${name} ${before[shape]}${proposed ? ` → ${after[shape]}` : ''}`).join(' · ');
}

/** 단련 or 덜어내기: pick one card of the deck; an upgrade shows what it becomes. */
function DeckPick({ run, mode, onChoose, muted = false }) {
  const [at, setAt] = useState(null);
  const [rolling, setRolling] = useState(null);
  const can = (entry) => mode === 'remove' || trainable(entry);
  const selected = at == null ? null : run.deck[at];
  const chosen = selected && can(selected) ? selected : null;
  const removal = chosen && mode === 'remove' ? run.deck.filter((_, index) => index !== at) : null;
  const lost = removal && usesDeckConcept(run) && draftConceptPreview(run, removal);
  const decision = useRef(null);
  useEffect(() => {
    if (chosen) decision.current?.scrollIntoView?.({ block: 'nearest' });
  }, [at, chosen]);
  const replacedSkill = removal && equippedTechnique(run)?.index === at;
  const loss = signatureLoss(run, removal);
  const [risk, setRisk] = useState(false);
  return <>
    <div className="deck-pick" role="group" aria-label={mode === 'upgrade' ? '단련할 카드' : '뺄 카드'}>
      {run.deck.map((entry, index) => {
        const def = deckEntryDef(entry);
        return <button type="button" key={index} disabled={!can(entry)} aria-pressed={at === index} onClick={() => setAt(index)}
          className={isPlusEntry(entry) ? 'is-plus' : ''}>
          <strong>{def.name}</strong><small><CardShape shape={def.shape} extraZone={def.extraZone} />기력 {def.cost}{equippedTechnique(run)?.index === index && ' · 장착'}</small>
        </button>;
      })}
    </div>
    <div ref={decision} className="camp-decision">
      {!chosen && <p className="camp-hint">
        {UI_SKIN !== 'classic' && CAMP_ACTION_LINES[run.fighter]?.[mode] && <Speech as="em" who={run.fighter}>“{CAMP_ACTION_LINES[run.fighter][mode]}” </Speech>}
        {mode === 'upgrade' ? '단련할 카드 한 장을 고르세요.' : '덱에서 뺄 카드 한 장을 고르세요.'}
      </p>}
      {chosen && <p className="deck-pick-preview" role="status">
        {mode === 'upgrade' ? <><span>현재 · {deckEntryDef(chosen).text}</span>
          <span>단련 후 · {deckEntryDef(`${chosen}+`).name} · {deckEntryDef(`${chosen}+`).text}</span>
          {upgradeRoll(run, at) != null && <> · 9부위 중 1곳 추가 방어 (슬롯)</>}</> : <>
          <span>{deckEntryDef(chosen).name} 제거 · 덱 {run.deck.length} → {removal.length}장</span>
          <span><RuleText text={draftCoverage(run.deck, removal)} /></span>
          {lost && <strong>{lost}</strong>}
          {loss ? <strong className="signature-warning">{loss.warning}</strong> : replacedSkill && <strong>장착한 전용기 제거</strong>}
        </>}
      </p>}
      <div className="deck-run-actions">
        <button type="button" className="deck-run-primary" disabled={!chosen}
          onClick={() => (mode === 'upgrade' ? setRolling({ at, entry: chosen, result: upgradedEntry(run, at) }) : loss ? setRisk(true) : onChoose({ remove: at }))}>{mode === 'upgrade' ? '단련 적용' : '제거 확정'}</button>
      </div>
    </div>
    {risk && loss && <ExpeditionConfirm title="전용기를 덜어낼까요?" cancel="돌아가기" confirm="그래도 제거"
      onCancel={() => setRisk(false)} onConfirm={() => { setRisk(false); onChoose({ remove: at }); }}>{loss.warning}</ExpeditionConfirm>}
    {rolling && <UpgradeSlot entry={rolling.entry} result={rolling.result} muted={muted}
      onDone={() => onChoose({ upgrade: rolling.at })} />}
  </>;
}

/** What this fighter's earlier expeditions have opened, and what is next (메타 해금, 가안). */
function MetaLine({ fighter }) {
  const meta = readDeckMeta(fighter);
  const open = unlockedFor(meta);
  const next = UNLOCKS.find((unlock) => !open.includes(unlock.id));
  if (!open.length && next) return <p className="deck-run-meta">{next.act + 1}막 돌파 시 {next.name} 해금</p>;
  return <details className="deck-note">
    <summary>{next ? `${next.act + 1}막 돌파 시 ${next.name} 해금` : '해금 기록'}</summary>
    <p className="deck-run-meta">
      <span>해금 {UNLOCKS.filter((u) => open.includes(u.id)).map((u) => u.name).join(' · ')}</span>
      {meta.clears > 0 && <span>완주 {meta.clears}회</span>}
    </p>
  </details>;
}

function DeckOverview({ run, tree, onName, ended = false }) {
  const counts = new Map();
  for (const entry of run.deck) counts.set(entry, (counts.get(entry) ?? 0) + 1);
  const packages = usesDeckConcept(run) ? doctrinesFor(run.fighter).map((doctrine) => {
    const concept = DECK_CONCEPTS[doctrine.id];
    const owned = [concept.lead, concept.payoff].filter((kind) => run.deck.some((entry) => deckEntryKind(entry) === kind));
    return { name: doctrine.name, owned };
  }).filter(({ owned }) => owned.length) : [];
  return <section className="deck-run-overview" aria-label="원정 기록">
    <details className="deck-note deck-note-main" key={`${run.index}-${run.pending}`} open={ended}>
      <summary>덱 {run.deck.length}/{DECK_LIMIT}장 <small className="deck-draft-coverage">{draftCoverage(run.deck)}</small></summary>
      {packages.length > 0 && <div className="deck-concepts-owned" aria-label="덱의 핵심 카드">
        {packages.map(({ name, owned }) => <p key={name}><strong>{name}</strong> {owned.map((kind) => CARD_DEFS[kind].name).join(' · ')}</p>)}
      </div>}
      <ul>
        {Array.from(counts, ([entry, count]) => <li key={entry}>
          <strong>{deckEntryDef(entry).name} ×{count}</strong><span>{deckEntryDef(entry).text}</span>
        </li>)}
      </ul>
    </details>
    {tree && <details className="deck-note" open={ended}>
      <summary>성장 경로 {run.tree.length}/5</summary>
      <NextGrowth run={run} />
      <TreeBranches tree={tree} learned={run.tree} draft={usesCardDraft(run)} />
    </details>}
    {run.relics.length > 0 && <details className="deck-note">
      <summary>유물 {run.relics.length}개</summary>
      <ul>{run.relics.map((id) => {
        const { name, grade, text } = RELICS[id];
        return <li key={id}><RelicIcon id={id} /><strong>{name}</strong><small>{RELIC_GRADES[grade]}</small><span>{text}{riverBond(run)?.relic === id && ' · 각성 ' + riverBond(run).effect}</span></li>;
      })}</ul>
    </details>}
    {run.recipes.length > 0 && <details className="deck-note">
      <summary>성공한 연계 {run.recipes.length}개</summary>
      <ul>
        {run.recipes.map((recipe) => <li key={recipe.id}>
          <strong>{recipe.name || CARD_DEFS[recipe.action].name}</strong>
          <span>{recipe.covers.map((pair) => {
            const [kind, zone] = pair.split('@');
            return `${ZONES[Number(zone)].name} ${CARD_DEFS[kind].name}`;
          }).concat(recipe.mods.map((kind) => CARD_DEFS[kind].name), CARD_DEFS[recipe.action].name).join(' → ')}</span>
          <form onSubmit={(event) => {
            event.preventDefault();
            onName(recipe.id, new FormData(event.currentTarget).get('recipeName'));
          }}>
            <input name="recipeName" maxLength={24} defaultValue={recipe.name} aria-label="연계 이름" placeholder="연계 이름" />
            <button type="submit">저장</button>
          </form>
        </li>)}
      </ul>
    </details>}
  </section>;
}
