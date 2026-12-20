// Melee rebirth preview entry. This route has its own root and styles.
import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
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
import { introSeen, markIntroSeen } from './campaign/world-lore.js';
import './ui/melee.css';
import './ui/expedition.css';
import './ui/campaign.css';
// Expedition and practice share this base. Load it before either lazy screen's theme.
import './ui/deck-run.css';
import './ui/ink.css';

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
    'run', 'fight', 'map', 'duel', 'start', 'sockets', 'tutorial', 'seed', 'autoplay']) params.delete(key);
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
  : reviewLength ? 'exchange-review' : params.has('run') ? 'expedition' : requestedFight || params.has('map') ? 'map' : duel ? 'duel' : params.has('tutorial') ? 'tutorial-preview' : 'title';

function seed() {
  const value = params.get('seed');
  if (value) return /^\d+$/.test(value) ? Number(value) >>> 0 : seedFrom(value);
  return (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

function savedSlots() {
  return playableSaves(readDeckRun);
}

function initialFighter() {
  if (finalDeck) return finalFighter;
  if (params.has('fighter') || (!blocked && initialScreen !== 'title')) return params.get('fighter') ?? PLAYABLE[0].id;
  const saves = Object.keys(savedSlots());
  return saves.length === 1 ? saves[0] : PLAYABLE[0].id;
}

function Entry() {
  const [screen, setScreen] = useState(initialScreen);
  const [fighter, setFighter] = useState(initialFighter);
  const [initialFight, setInitialFight] = useState(requestedFight);
  const [runSeed, setRunSeed] = useState(seed);
  const [chooseDeck, setChooseDeck] = useState(params.get('run') === 'new');
  const [mapReplay, setMapReplay] = useState(false);
  function leave(next) {
    setInitialFight(null);
    setScreen(next);
  }
  function enterDeckRun(id = fighter) {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('run')) return;
    url.searchParams.set('run', '1');
    url.searchParams.set('fighter', id);
    window.history.replaceState(window.history.state, '', url);
  }
  // the world's opening plays once, between the title and the roster; the title can replay it
  if (screen === 'intro' || screen === 'intro-replay') return <WorldIntro onDone={() => { markIntroSeen(); setScreen(screen === 'intro' ? 'roster' : 'title'); }} />;
  if (screen === 'trial') return <NightTrial initialFighter={fighter} onBack={() => {
    if (params.has('trial')) {
      const url = new URL(location.href);
      url.searchParams.delete('trial');
      history.replaceState(history.state, '', url);
    }
    leave('title');
  }} />;
  if (screen === 'title') return <Title saves={savedSlots()} onResume={(id) => {
    if (!canPlay(id) || !readDeckRun(id)) { leave('roster'); return; }
    setFighter(id);
    enterDeckRun(id);
    setChooseDeck(false);
    leave('expedition');
  }} onTrial={() => leave('trial')} onStart={() => setScreen(introSeen() || Object.keys(savedSlots()).length ? 'roster' : 'intro')} onStory={() => setScreen('intro-replay')}>
    <LoadBoundary fallback={<p className="premiere-preview-message" role="status">전투 시연을 불러오지 못했습니다.</p>}>
      <Suspense fallback={<p className="premiere-preview-message" role="status">전투 시연을 불러오는 중…</p>}><TitlePlayback /></Suspense>
    </LoadBoundary>
  </Title>;
  // the deck expedition is the main road: a saved run continues, otherwise a new one opens on the deck choice
  function startExpedition(fresh = !readDeckRun(fighter)) {
    if (!fresh) enterDeckRun();
    setRunSeed(seed());
    setChooseDeck(fresh);
    leave('expedition');
  }
  if (screen === 'final-deck') return <FinalDeck key={fighter} fighter={fighter} onSelect={setFighter} onBack={() => leave('roster')} />;
  if (screen === 'roster') {
    const status = readGatePrologue(undefined, fighter);
    const saves = savedSlots();
    const canContinue = Boolean(saves[fighter] || status) || (fighter === 'hero' && Object.keys(readRoute().victories).length > 0);
    return <Roster fighter={fighterFor(fighter)} onSelect={setFighter} onBack={() => setScreen('title')}
      onFinalDeck={() => leave('final-deck')} canContinue={canContinue} saves={saves} savedRun={Boolean(saves[fighter])} onMap={() => leave('map')}
      onExpedition={() => {
        // skipping the prologue from here counts as a skip, so the roster offers the expedition next time
        if (!status) saveGatePrologue('skipped', undefined, fighter);
        startExpedition();
      }} onPrologue={() => leave('tutorial')} />;
  }
  if (screen === 'tutorial' || screen === 'tutorial-preview') return <GateTutorial fighter={fighter} replay={screen === 'tutorial-preview'}
    exitLabel={screen === 'tutorial' ? '건너뛰고 원정' : '지도'}
    onMap={(status) => (afterPrologue(status, screen) === 'expedition' ? startExpedition() : leave('map'))} />;
  if (screen === 'exchange-review') return <ExchangeReview length={reviewLength} fighter={fighter} initialRiposte={params.get('riposte')} />;
  if (screen === 'technique-drill') return <TechniqueDrill ash={ashComparison} kind={requestedTechnique} lane={params.get('branch')} />;
  if (screen === 'duel') return <App allowEgo fighter={fighter} auto={auto} onExit={() => leave('map')} />;
  if (screen === 'expedition') return <Expedition fighter={fighter} seed={runSeed} auto={auto} chooseDeck={chooseDeck}
    onEnter={enterDeckRun} onMap={() => leave('roster')} />;
  return <>
    <div hidden={mapReplay}>
      <Campaign fighter={fighter} initialFight={initialFight} auto={auto}
        onDuel={() => leave('duel')} onRoster={() => leave('roster')} onTutorial={() => setMapReplay(true)}
        onExpedition={startExpedition} />
    </div>
    {mapReplay && <GateTutorial fighter={fighter} onMap={() => setMapReplay(false)} />}
  </>;
}

createRoot(document.getElementById('melee-root')).render(
  <LoadBoundary><Suspense fallback={<main role="status" className="melee-wait">관문을 여는 중…</main>}><Entry /></Suspense></LoadBoundary>,
);
