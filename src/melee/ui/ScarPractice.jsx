import { rebuildTurn } from './turn-study.js';
import { Opponent } from './JourneyCuts.jsx';
import React, { useEffect, useState } from 'react';
import { loadEncounter, backdrops, encounterBackdrop } from '../art/encounter-assets.js';
import { ENEMIES, REGIONS } from '../campaign/route.js';
import { ROAD_POOLS } from '../campaign/expedition.js';
import { runBattleMods } from '../campaign/deck-run.js';
import { foeName } from '../campaign/hearth.js';
import { bondAtGate, roadReply } from '../campaign/two-voices.js';
import { TUNING, ZONES } from '../engine/index.js';
import { Speech } from './Speech.jsx';
import App from './App.jsx';
import { Tableau } from './Tableau.jsx';
import './scar-practice.css';

// Rehearse a known opponent with the current deck and that road's pressure.
// A trace alone starts a new bout. A verified receipt unlocks the single turn.
export function studyLoadout(run, trace) {
  const family = ENEMIES[trace.enemy]?.family ?? 'BELL';
  const region = REGIONS.find(r => r.id === family);
  const act = ROAD_POOLS.findIndex(pool => pool.includes(family));
  const { pressure, rage, tech, relics, techniqueIndex, exchange } = runBattleMods(run, { act });
  return { backdrop:region.backdrop, fighter:run.fighter, playerHp:TUNING.playerHp, expeditionDeck:run.deck,
    seedInput:trace.at, runMods:{ pressure, rage, tech, relics, techniqueIndex, ...(exchange && { exchange }) } };
}

export default function ScarPractice({ receipt, exact, trace, run, memory, muted, onMute, onBack }) {
  const [assets, setAssets] = useState(null);
  const [step, setStep] = useState(exact && receipt ? 'restore' : 'listen');
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(null);
  const { backdrop, ...props } = studyLoadout(run, trace);
  const { fighter } = run;
  const bond = bondAtGate(fighter, memory, trace.enemy);
  const field = encounterBackdrop(trace.enemy, backdrop);
  useEffect(() => {
    if (!['loading','restore'].includes(step)) return undefined;
    let live = true;
    const load = trace.enemy ? loadEncounter(trace.enemy, backdrop) : Promise.resolve(null);
    load.then(next => {
      if (!live) return;
      setAssets(next);
      if (step === 'restore') {
        const reconstructed = rebuildTurn(receipt, next?.encounter);
        setSaved(reconstructed);
        setStep(reconstructed ? 'turn' : 'obsolete');
      } else setStep('fight');
    }).catch(() => { if (live) setStep('error'); });
    return () => { live = false; };
  }, [step, trace.enemy, backdrop]);
  if (step === 'turn') return <App key={attempt} study allowEgo={receipt.ego}
    drill={{ ...saved, again:() => setAttempt(n => n + 1) }} fighter={fighter} encounterAssets={assets}
    seedInput={receipt.seed} prepareBattle={() => saved.before} expeditionDeck={receipt.deck}
    initialMuted={muted} onMute={onMute} retry={false} onExit={onBack} exitLabel="연습 마치기" />;
  if (step === 'fight') return <App {...props} gateBond={bond} study allowEgo encounterAssets={assets}
    initialMuted={muted} onMute={onMute} onRoute={onBack} onExit={onBack} resultRouteLabel="연습 마치기" exitLabel="연습 마치기" />;
  return <main className="scar-practice" style={{ '--scar-field':'url(' + backdrops[field] + ')' }}>
    <section data-recital="">
      <Tableau fighter={fighter} pose="stand" place={field} companion={false}><Opponent enemy={trace.enemy} /></Tableau>
      <article>
        <small>귀환록　/　{trace.answered ? '풀린 매듭' : '미완의 매듭'}</small>
        <h1>{foeName(trace)}</h1>
        <p className="scar-words"><Speech who={fighter}>{roadReply(bond)}</Speech></p>
        {bond.spot && <div className="scar-mark"><span aria-hidden="true">
          {ZONES.map(z => <i key={z.id} data-scar={z.id === trace.wound || undefined} />)}
        </span>마지막 피격 · {bond.spot}</div>}
        {receipt && step !== 'obsolete' && <div className="scar-exact">
          가장 큰 상처 · {receipt.turn}턴 {ZONES[receipt.zone].short} −{receipt.lost}
          <button type="button" disabled={step === 'restore' || step === 'loading'} onClick={() => setStep('restore')}>
            {step === 'restore' ? '기억을 더듬는 중…' : '그때의 손패로 한 합 다시 막기'}</button>
        </div>}
        {step === 'obsolete' && <p role="alert">그날의 손패를 정확히 복원할 수 없어요.</p>}
        <p>지금 덱으로 새로 겨룹니다. 체력은 가득 차고 원정 기록과 보상은 그대로입니다.</p>
        {step === 'error' && <p role="alert">전장을 불러오지 못했습니다. 다시 시도해 주세요.</p>}
        <div className="scar-actions">
          <button type="button" onClick={onBack}>돌아가기</button>
          <button type="button" disabled={step === 'loading' || step === 'restore'} onClick={() => setStep('loading')}>
            {step === 'loading' ? '준비 중…' : '기억 속에서 겨룬다'}
          </button>
        </div>
      </article>
    </section>
  </main>;
}
