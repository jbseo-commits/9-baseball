// Melee rebirth preview entry. This route has its own root and styles.
import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { fighterFor, seedFrom } from './engine/index.js';
import { Roster, Title } from './ui/Premiere.jsx';
import './ui/melee.css';
import './ui/campaign.css';

const App = lazy(() => import('./ui/App.jsx'));
const Campaign = lazy(() => import('./ui/Campaign.jsx'));
const Expedition = lazy(() => import('./ui/Expedition.jsx'));
const TitlePlayback = lazy(() => import('./ui/TitlePlayback.jsx'));

const params = new URLSearchParams(window.location.search);
const auto = params.get('autoplay') === '1';
const requestedFight = params.get('fight');
const duel = ['duel', 'start', 'sockets'].some((key) => params.has(key));
const initialScreen = params.has('run') ? 'expedition' : requestedFight || params.has('map') ? 'map' : duel ? 'duel' : 'title';

function seed() {
  const value = params.get('seed');
  if (value) return /^\d+$/.test(value) ? Number(value) >>> 0 : seedFrom(value);
  return (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

function Entry() {
  const [screen, setScreen] = useState(initialScreen);
  const [fighter, setFighter] = useState(() => fighterFor(params.get('fighter')).id);
  const [initialFight, setInitialFight] = useState(requestedFight);
  const [runSeed, setRunSeed] = useState(seed);
  function leave(next) {
    setInitialFight(null);
    setScreen(next);
  }
  if (screen === 'title') return <Title onStart={() => setScreen('roster')}><Suspense fallback={null}><TitlePlayback /></Suspense></Title>;
  if (screen === 'roster') return <Roster fighter={fighterFor(fighter)} onSelect={setFighter} onBack={() => setScreen('title')} onStart={() => leave('map')} />;
  if (screen === 'duel') return <App fighter={fighter} auto={auto} onExit={() => leave('map')} />;
  if (screen === 'expedition') return <Expedition fighter={fighter} seed={runSeed} auto={auto} onMap={() => leave('map')} />;
  return <Campaign fighter={fighter} initialFight={initialFight} auto={auto}
    onDuel={() => leave('duel')} onRoster={() => leave('roster')}
    onExpedition={() => { setRunSeed(seed()); leave('expedition'); }} />;
}

createRoot(document.getElementById('melee-root')).render(<Suspense fallback={null}><Entry /></Suspense>);
