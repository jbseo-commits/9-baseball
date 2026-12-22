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
// The trace has no original hand, attack roll or seed. This is a new bout.
export function studyLoadout(run, trace) {
  const family = ENEMIES[trace.enemy]?.family ?? 'BELL';
  const region = REGIONS.find(r => r.id === family);
  const act = ROAD_POOLS.findIndex(pool => pool.includes(family));
  const { pressure, rage, tech, relics, techniqueIndex } = runBattleMods(run, { act });
  return { backdrop:region.backdrop, fighter:run.fighter, playerHp:TUNING.playerHp, expeditionDeck:run.deck,
    seedInput:trace.at, runMods:{ pressure, rage, tech, relics, techniqueIndex } };
}

export default function ScarPractice({ trace, run, memory, muted, onMute, onBack }) {
  const [assets, setAssets] = useState(null);
  const [step, setStep] = useState('listen');
  const { backdrop, ...props } = studyLoadout(run, trace);
  const { fighter } = run;
  const bond = bondAtGate(fighter, memory, trace.enemy);
  const field = encounterBackdrop(trace.enemy, backdrop);
  useEffect(() => {
    if (step !== 'loading') return undefined;
    let live = true;
    const load = trace.enemy ? loadEncounter(trace.enemy, backdrop) : Promise.resolve(null);
    load.then(next => {
      if (live) { setAssets(next); setStep('fight'); }
    }).catch(() => { if (live) setStep('error'); });
    return () => { live = false; };
  }, [step, trace.enemy, backdrop]);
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
        </span>지난 상처 · {bond.spot}</div>}
        <p>지금 덱으로 새로 겨룹니다. 체력은 가득 차고 원정 기록과 보상은 그대로입니다.</p>
        {step === 'error' && <p role="alert">전장을 불러오지 못했습니다. 다시 시도해 주세요.</p>}
        <div className="scar-actions">
          <button type="button" onClick={onBack}>돌아가기</button>
          <button type="button" disabled={step === 'loading'} onClick={() => setStep('loading')}>
            {step === 'loading' ? '준비 중…' : '기억 속에서 겨룬다'}
          </button>
        </div>
      </article>
    </section>
  </main>;
}
