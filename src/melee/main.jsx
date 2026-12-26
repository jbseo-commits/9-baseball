// Melee rebirth preview entry. This route has its own root and styles.
import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { recordAlpha } from './alpha.js';
import { fighterFor, seedFrom } from './engine/index.js';
import { Roster, Title } from './ui/Premiere.jsx';
import { LoadBoundary } from './ui/LoadRecovery.jsx';
import { EXCHANGE_LENGTHS, NINE_ZONE_REVIEW_LENGTH } from './campaign/exchange-review.js';
import { TECHNIQUE_DRILLS } from './campaign/technique-drills.js';
import { readGatePrologue, saveGatePrologue } from './campaign/gate-prologue.js';
import { readRoute } from './campaign/route.js';
import { readDeckRun } from './campaign/deck-run.js';
import { canPlay, lockedEntry, PLAYABLE, playableSaves } from './campaign/launch-roster.js';
import { afterPrologue } from './campaign/entry-route.js';
import { isNewcomer, openingEntry, markIntroSeen, rememberKnown } from './campaign/world-lore.js';
import './ui/melee.css';
import './ui/expedition.css';
import './ui/campaign.css';
// Expedition and practice share this base. Load it before either lazy screen's theme.
import './ui/deck-run.css';
import './ui/ink.css';

const Welcome = lazy(() => import('./ui/Welcome.jsx'));
const App = lazy(() => import('./ui/App.jsx'));
const Campaign = lazy(() => import('./ui/Campaign.jsx'));
const Expedition = lazy(() => import('./ui/Expedition.jsx'));
const GateTutorial = lazy(() => import('./ui/GateTutorial.jsx'));
const ExchangeReview = lazy(() => import('./ui/ExchangeReview.jsx'));
const TechniqueDrill = lazy(() => import('./ui/TechniqueDrill.jsx'));
const NightTrial = lazy(() => import('./ui/NightTrial.jsx'));
const FinalDeck = lazy(() => import('./ui/FinalDeck.jsx'));
const TitlePlayback = lazy(() => import('./ui/TitlePlayback.jsx'));
const WorldIntro = lazy(() => import('./ui/WorldLore.jsx').then((m) => ({ default: m.WorldIntro })));

const entryUrl = new URL(window.location.href);
const params = entryUrl.searchParams;
const blocked = lockedEntry(params);
if (blocked) {
  for (const key of ['fighter', 'finalDeck', 'exchange', 'riposte', 'technique', 'branch', 'trial',
    'run', 'fight', 'map', 'duel', 'start', 'sockets', 'tutorial', 'learn', 'seed', 'autoplay']) params.delete(key);
  window.history.replaceState(window.history.state, '', entryUrl);
}
const auto = params.get('autoplay') === '1';
const nineReview = params.get('exchange') === String(NINE_ZONE_REVIEW_LENGTH) && params.get('fighter') === 'hero';
const reviewLength = nineReview ? NINE_ZONE_REVIEW_LENGTH : EXCHANGE_LENGTHS.find((length) => String(length) === params.get('exchange'));
const ashComparison = params.get('exchange') === 'ash';
const requestedFight = params.get('fight');
const requestedTechnique = params.get('technique');
const duel = ['duel', 'start', 'sockets'].some((key) => params.has(key));
const finalFighter = params.get('finalDeck');
const finalDeck = canPlay(finalFighter);
const initialScreen = blocked ? 'roster' : params.get('trial') === '1' ? 'trial' : finalDeck ? 'final-deck' : ashComparison || Object.hasOwn(TECHNIQUE_DRILLS, requestedTechnique) ? 'technique-drill'
  : reviewLength ? 'exchange-review' : params.has('run') ? 'expedition' : requestedFight || params.has('map') ? 'map' : duel ? 'duel' : params.has('tutorial') ? 'tutorial-preview'
    : params.get('learn') === '1' ? 'tutorial' : params.get('learn') === '2' ? 'expedition' : 'title';

function seed() {
  const value = params.get('seed');
  if (value) return /^\d+$/.test(value) ? Number(value) >>> 0 : seedFrom(value);
  return (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

function savedSlots(ego) {
  return playableSaves(id => readDeckRun(id, { ego }));
}

function initialFighter() {
  if (finalDeck) return finalFighter;
  if (params.has('fighter') || (!blocked && initialScreen !== 'title')) return params.get('fighter') ?? PLAYABLE[0].id;
  const saves = Object.keys(savedSlots(params.get('ego') === '1'));
  return saves.length === 1 ? saves[0] : PLAYABLE[0].id;
}

function Entry() {
  const [ego, setEgo] = useState(params.get('ego') === '1');
  const [screen, setScreen] = useState(initialScreen);
  const [fighter, setFighter] = useState(initialFighter);
  const [initialFight, setInitialFight] = useState(requestedFight);
  const [runSeed, setRunSeed] = useState(seed);
  const [chooseDeck, setChooseDeck] = useState(params.get('run') === 'new' || params.get('learn') === '2');
  const [mapReplay, setMapReplay] = useState(false);
  const [night, setNight] = useState(params.get('learn') === '2'); // 2장 모닥불
  // 처음 켠 사람: 저장도, 본 적도 없다. 주소에 모드가 적혀 있으면 누가 보내 준 길이니 원래 화면을 보인다
  const [newcomer, setNewcomer] = useState(() => initialScreen === 'title' && !params.has('ego') && isNewcomer());
  const [coached, setCoached] = useState(false); // 환영을 지나온 사람은 고르는 화면을 거치지 않고 튜토리얼로 간다
  function showTitle(mode) {
    // Clear a stale run/fight link when returning to the menu. Keep the
    // existing ?ego=1 contract for battles, refreshes and shared links.
    const url = new URL(window.location.href);
    for (const key of ['fighter', 'run', 'fight', 'map', 'duel', 'start', 'sockets', 'tutorial', 'learn', 'trial', 'finalDeck']) url.searchParams.delete(key);
    url.searchParams.set('ego', mode ? '1' : '0');
    window.history.replaceState(window.history.state, '', url);
    setEgo(mode);
    setNight(false);
    setCoached(false);
    leave('title');
  }
  function leave(next) {
    setInitialFight(null);
    setScreen(next);
  }
  function enterDeckRun(id = fighter, fresh = false) {
    const url = new URL(window.location.href);
    for (const key of ['fight', 'map', 'duel', 'start', 'sockets', 'tutorial', 'learn', 'trial', 'finalDeck']) url.searchParams.delete(key);
    url.searchParams.set('run', fresh ? 'new' : '1');
    url.searchParams.set('fighter', id);
    window.history.replaceState(window.history.state, '', url);
  }
  if (screen === 'intro' || screen === 'intro-hand' || screen === 'intro-replay') {
    const replay = screen === 'intro-replay';
    return <WorldIntro onGate={() => { markIntroSeen(ego); setScreen('door'); }} fighter={fighter} onPick={setFighter} ego={ego} coach={coached && !replay} replay={replay} lastOnly={screen === 'intro-hand'} onDone={() => {
      markIntroSeen(ego);
      setScreen(replay ? 'title' : coached ? 'door' : 'roster');
    }} />;
  }
  if (screen === 'welcome') return <Welcome onLeave={() => { rememberKnown(); setNewcomer(false); setScreen('title'); }} onDone={(mode, id) => {
    const url = new URL(window.location.href);
    url.searchParams.set('ego', mode ? '1' : '0');
    url.searchParams.set('learn', '1'); // 새로고침해도 튜토리얼에 머문다
    url.searchParams.set('fighter', id);
    window.history.replaceState(window.history.state, '', url);
    setEgo(mode);
    setFighter(id);
    setNewcomer(false);
    setCoached(true);
    setScreen('intro');
  }} />;
  if (screen === 'trial') return <NightTrial initialFighter={fighter} onBack={() => {
    showTitle(ego);
  }} />;
  if (screen === 'title') return <Title newcomer={newcomer} onWelcome={() => setScreen('welcome')} onKnown={() => { rememberKnown(); setNewcomer(false); }} ego={ego} onMode={showTitle} saves={savedSlots(ego)} onResume={(id) => {
    if (!canPlay(id) || !readDeckRun(id, { ego })) { leave('roster'); return; }
    setFighter(id);
    recordAlpha(ego, 'continue');
    enterDeckRun(id);
    setNight(false);
    setCoached(false);
    setChooseDeck(false);
    leave('expedition');
  }} onTrial={() => leave('trial')} onStart={() => setScreen(openingEntry(ego, Object.keys(savedSlots(ego)).length > 0))} onStory={() => setScreen('intro-replay')}>
    <LoadBoundary fallback={<p className="premiere-preview-message" role="status">전투 시연을 불러오지 못했습니다.</p>}>
      <Suspense fallback={<p className="premiere-preview-message" role="status">전투 시연을 불러오는 중…</p>}><TitlePlayback /></Suspense>
    </LoadBoundary>
  </Title>;
  // the deck expedition is the main road: a saved run continues, otherwise a new one opens on the deck choice
  // 1장을 끝까지 했으면 큰 문으로 가기 전 하룻밤(2장)을 거친다
  function startExpedition(fresh = !readDeckRun(fighter, { ego }), afterGate = false) {
    // A new deck can belong to a different fighter from the previous
    // checkpoint. Refreshing here must reopen the correct choice.
    if (!fresh) recordAlpha(ego, 'continue');
    enterDeckRun(fighter, fresh);
    setNight(fresh && afterGate);
    if (fresh && afterGate) {
      const url = new URL(window.location.href); // 새로고침해도 같은 밤에서 깬다
      url.searchParams.set('learn', '2');
      window.history.replaceState(window.history.state, '', url);
    }
    setRunSeed(seed());
    setChooseDeck(fresh);
    leave('expedition');
  }
  if (screen === 'final-deck') return <FinalDeck key={fighter} fighter={fighter} onSelect={setFighter} onBack={() => leave('roster')} />;
  if (screen === 'roster') {
    const status = readGatePrologue(undefined, fighter);
    const saves = savedSlots(ego);
    // The shared story does not teach orders. A manual clear must not hide the first Ego lesson.
    const mapAvailable = Boolean(saves[fighter] || status) || (fighter === 'hero' && Object.keys(readRoute().victories).length > 0);
    return <Roster fighter={fighterFor(fighter)} onSelect={setFighter} ego={ego} onBack={() => showTitle(ego)}
      onFinalDeck={() => leave('final-deck')} mapAvailable={mapAvailable || ego}
      canContinue={ego ? Boolean(saves[fighter]) : mapAvailable} saves={saves} savedRun={Boolean(saves[fighter])} onMap={() => leave('map')}
      onExpedition={() => {
        // skipping the prologue from here counts as a skip, so the roster offers the expedition next time
        if (!ego && !status) saveGatePrologue('skipped', undefined, fighter);
        startExpedition();
      }} onPrologue={() => leave('tutorial')} />;
  }
  if (screen === 'door' || screen === 'tutorial' || screen === 'tutorial-preview') return <GateTutorial door={screen === 'door'} fighter={fighter} ego={ego} replay={screen === 'tutorial-preview'}
    onExit={screen !== 'tutorial-preview' && ego ? () => leave('roster') : undefined}
    exitLabel={screen !== 'tutorial-preview' ? '건너뛰고 원정' : '지도'}
    onMap={(status) => (afterPrologue(status, screen === 'door' ? 'tutorial' : screen) === 'expedition' ? startExpedition(undefined, status === 'completed') : leave('map'))} />;
  if (screen === 'exchange-review') return <ExchangeReview length={reviewLength} fighter={fighter} initialRiposte={params.get('riposte')} />;
  if (screen === 'technique-drill') return <TechniqueDrill ash={ashComparison} kind={requestedTechnique} lane={params.get('branch')} />;
  if (screen === 'duel') return <App allowEgo fighter={fighter} auto={auto} onExit={() => leave('map')} />;
  if (screen === 'expedition') return <Expedition ego={ego} fighter={fighter} seed={runSeed} auto={auto} chooseDeck={chooseDeck} night={night}
    onEnter={enterDeckRun} onMap={() => leave('roster')} />;
  return <>
    <div hidden={mapReplay}>
      <Campaign ego={ego} fighter={fighter} initialFight={initialFight} auto={auto}
        onDuel={() => leave('duel')} onRoster={() => leave('roster')} onTutorial={() => setMapReplay(true)}
        onExpedition={startExpedition} />
    </div>
    {mapReplay && <GateTutorial fighter={fighter} ego={ego} replay onMap={() => setMapReplay(false)} />}
  </>;
}

createRoot(document.getElementById('melee-root')).render(
  <LoadBoundary><Suspense fallback={<main role="status" className="melee-wait">관문을 여는 중…</main>}><Entry /></Suspense></LoadBoundary>,
);
