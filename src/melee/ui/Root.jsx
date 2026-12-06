// Which screen the page shows: the title (entry), the expedition map and its fights, the gate duel, or the 3-act
// preview run. The address bar can open any of them directly for QA (?map=1, ?fight=ID, ?duel=1, ?run=1).

import React, { useState } from 'react';
import Campaign from './Campaign.jsx';
import RunApp, { Skirmish, newSeed, readSeed } from './App.jsx';
import Title from './Title.jsx';
import { REGIONS, emptyRoute, readRoute, saveRoute } from '../campaign/route.js';

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

function firstScreen() {
  if (params.has('run')) return 'run';
  if (params.has('duel') || params.has('start') || params.has('sockets')) return 'duel';
  if (params.has('fight') || params.has('map')) return 'map';
  return 'title';
}

export default function Root() {
  const [screen, setScreen] = useState(firstScreen);
  const [route, setRoute] = useState(() => readRoute());
  const [duelSeed, setDuelSeed] = useState(() => (params.get('seed') ? readSeed(params.get('seed')) : newSeed()));
  // a ?fight=ID / ?seed= link opens that fight once; the map reached later from the title starts clean
  const [qaFight, setQaFight] = useState(() => params.get('fight'));
  const toTitle = () => { setQaFight(null); setRoute(readRoute()); setScreen('title'); };

  if (screen === 'run') return <RunApp />;
  if (screen === 'map') {
    return <Campaign onTitle={toTitle} fight={qaFight} seed={qaFight && params.get('seed') ? readSeed(params.get('seed')) : null} />;
  }
  if (screen === 'duel') {
    return (
      <Skirmish setup={{ seed: duelSeed, tag: 'duel', zone: '폐허 관문', where: '관문 결투', tutorial: true }}
        intro={{
          kicker: '관문 결투 · 연습', zone: '폐허 관문', title: '관문의 사수', tier: '일반',
          hints: ['활을 당기는 높이가 노리는 줄입니다. 머리 위 9칸의 주황 칸을 막고, 정밀 받기로 패링하세요.'],
        }}
        winTitle="관문 돌파" winLabel="처음 화면" exitLabel="처음 화면"
        onExit={() => { setDuelSeed(newSeed()); toTitle(); }} />
    );
  }
  return (
    <Title route={route} regions={REGIONS.length}
      onExpedition={() => setScreen('map')} onDuel={() => setScreen('duel')}
      onReset={() => { saveRoute(emptyRoute()); setRoute(readRoute()); }} />
  );
}
