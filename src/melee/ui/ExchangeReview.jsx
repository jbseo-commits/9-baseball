import React, { useEffect, useState } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { buildExchangeReview, EXCHANGE_LENGTHS } from '../campaign/exchange-review.js';
import App from './App.jsx';

const deck = ['cut+', 'cut+', 'cut', 'assist', 'wide', 'stance', 'heavy'];

export default function ExchangeReview({ length: initialLength, fighter }) {
  const [length, setLength] = useState(initialLength);
  const [distance, setDistance] = useState('mid');
  const [assets, setAssets] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [fight, setFight] = useState(false);
  useEffect(() => {
    let active = true;
    loadEncounter('ASH-E02', 'grave').then((value) => {
      if (active) setAssets(value);
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, []);

  if (fight && assets) {
    return <App encounterAssets={{ ...assets, encounter: buildExchangeReview(assets.encounter, length) }}
      fighter={fighter} startDistance={distance} seedInput={18} expeditionDeck={deck}
      onExit={() => setFight(false)} exitLabel="검수 선택" />;
  }
  return <main className="melee-campaign campaign-expedition exchange-review">
    <section className="campaign-expedition-panel">
      <p className="campaign-kicker">동작 검수</p>
      <h1>연속 방어</h1>
      <p>몸통 중앙에 커트 가드, 아래 가운데에 정밀 받기를 놓으면 연속 방어를 시험할 수 있습니다.</p>
      <div className="campaign-header-actions" role="group" aria-label="연사 길이">
        {EXCHANGE_LENGTHS.map((count) => <button key={count} type="button" aria-pressed={length === count}
          onClick={() => setLength(count)}>{count}타</button>)}
      </div>
      <div className="campaign-header-actions" role="group" aria-label="전투 거리">
        <button type="button" aria-pressed={distance === 'mid'} onClick={() => setDistance('mid')}>중거리 · 투사체</button>
        <button type="button" aria-pressed={distance === 'close'} onClick={() => setDistance('close')}>밀착 · 반격</button>
      </div>
      <div className="campaign-header-actions">
        {loadError && <p role="alert">검수 전투를 불러오지 못했습니다.</p>}
        <button type="button" disabled={!assets} onClick={() => setFight(true)}>싸운다</button>
      </div>
    </section>
  </main>;
}
