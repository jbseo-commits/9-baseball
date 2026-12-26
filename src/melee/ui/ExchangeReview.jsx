import React, { useEffect, useState } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { backdrops, encounterBackdrop, loadEncounter } from '../art/encounter-assets.js';
import {
  buildExchangeReview, EXCHANGE_LENGTHS, EXCHANGE_REVIEW_DECK, RIPOSTE_REVIEW_DECK, RIPOSTE_REVIEWS,
  NINE_ZONE_REVIEW_DECK, NINE_ZONE_REVIEW_ENERGY, NINE_ZONE_REVIEW_LENGTH, prepareNineZoneReview,
} from '../campaign/exchange-review.js';
import { ZONES } from '../engine/zones.js';
import App from './App.jsx';

export default function ExchangeReview({ length: initialLength, fighter, initialRiposte }) {
  const [length, setLength] = useState(initialLength);
  const [distance, setDistance] = useState('mid');
  const [trainedDeck, setTrainedDeck] = useState(true);
  const [riposte, setRiposte] = useState(() => fighter === 'ines' ? RIPOSTE_REVIEWS.find(({ id }) => id === initialRiposte) ?? null : null);
  const [assets, setAssets] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [fight, setFight] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadEncounter('ASH-E02').then((value) => {
      if (active) setAssets(value);
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const nine = length === NINE_ZONE_REVIEW_LENGTH;
  const useTrainedDeck = nine && trainedDeck;
  const lengths = fighter === 'hero' ? [...EXCHANGE_LENGTHS, NINE_ZONE_REVIEW_LENGTH] : EXCHANGE_LENGTHS;
  if (fight && assets) {
    return <App touchParry={false} encounterAssets={{ ...assets, encounter: buildExchangeReview(assets.encounter, length, riposte ?? undefined) }}
      fighter={fighter} startDistance={riposte ? 'close' : distance} seedInput={18}
      expeditionDeck={riposte ? RIPOSTE_REVIEW_DECK : useTrainedDeck ? NINE_ZONE_REVIEW_DECK : EXCHANGE_REVIEW_DECK}
      prepareBattle={useTrainedDeck ? prepareNineZoneReview : undefined}
      runMods={riposte ? { techniqueIndex: RIPOSTE_REVIEW_DECK.indexOf('crossRiposte+') } : undefined}
      onExit={() => setFight(false)} exitLabel="검수 선택" />;
  }
  return <main className="melee-campaign campaign-expedition exchange-review" style={{ '--arena': `url(${backdrops[encounterBackdrop('ASH-E02')]})` }}>
    <section className="campaign-expedition-panel">
      <div className="practice-art">
      <p className="campaign-kicker">동작 검수</p>
      <h1>연속 방어</h1>
      <img src={fighterPortrait(fighter, 'full')} alt="" />
      </div>
      <div className="practice-desk">
      {nine ? <p>{trainedDeck
        ? '단련 넓은 가드 3장을 위·가운데·아래 줄에 놓으세요. 첫 턴에는 검수용 기력 6을 사용합니다.'
        : '기력 3으로 아홉 발을 받아냅니다. 어느 줄을 막을지 선택하세요.'}</p>
        : riposte ? <p>정밀 받기는 가슴, 실 잇기는 {ZONES[riposte.thread].name}, 보조 받기는 {ZONES[riposte.assist].name}에 순서대로 놓으세요. 엇칼 반격+를 예약하고 결정하세요.</p>
        : <p>몸통 중앙에 커트 가드, 아래 가운데에 정밀 받기를 놓으면 연속 방어를 시험할 수 있습니다.</p>}
      <div className="campaign-header-actions" role="group" aria-label="연사 길이">
        {lengths.map((count) => <button key={count} type="button" aria-pressed={length === count}
          onClick={() => setLength(count)}>{count}타</button>)}
      </div>
      {nine && <div className="campaign-header-actions" role="group" aria-label="9존 연습 덱">
        <button type="button" aria-pressed={!trainedDeck} onClick={() => setTrainedDeck(false)}>기본 덱 · 기력 3</button>
        <button type="button" aria-pressed={trainedDeck} onClick={() => setTrainedDeck(true)}>단련 덱 · 기력 {NINE_ZONE_REVIEW_ENERGY}</button>
      </div>}
      {fighter === 'ines' && <div className="campaign-header-actions" role="group" aria-label="덱 연습">
        <button type="button" aria-pressed={!riposte} onClick={() => setRiposte(null)}>기본 카드</button>
        {RIPOSTE_REVIEWS.map((option) => <button key={option.id} type="button" aria-pressed={riposte === option}
          onClick={() => setRiposte(option)}>{option.name}</button>)}
      </div>}
      {!riposte && <div className="campaign-header-actions" role="group" aria-label="전투 거리">
        <button type="button" aria-pressed={distance === 'mid'} onClick={() => setDistance('mid')}>중거리 · 투사체</button>
        <button type="button" aria-pressed={distance === 'close'} onClick={() => setDistance('close')}>밀착 · 반격</button>
      </div>}
      {loadError && <p role="alert">검수 전투를 불러오지 못했습니다.</p>}
      <div className="campaign-header-actions practice-actions">
        <a href="./melee.html">타이틀</a>
        {loadError ? <button type="button" onClick={() => { setLoadError(false); setAttempt(v => v + 1); }}>다시 불러오기</button>
          : <button type="button" disabled={!assets} onClick={() => setFight(true)}>싸운다</button>}
      </div>
      </div>
    </section>
  </main>;
}
