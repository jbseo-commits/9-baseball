import React, { useEffect, useState } from 'react';
import { backdrops, encounterBackdrop, loadEncounter } from '../art/encounter-assets.js';
import { ASH_DRILL_CHOICES, ashDrillLoadout, drillTechnique, prepareAshDrill, TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../campaign/technique-drills.js';
import { doctrinesFor } from '../campaign/deck-doctrines.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { REGIONS } from '../campaign/route.js';
import { CARD_DEFS, fighterFor } from '../engine/index.js';
import App from './App.jsx';
import DoctrineCel from './DoctrineCel.jsx';
import './deck-run.css';

export default function TechniqueDrill({ kind, lane, ash }) {
  return ash ? <AshComparison /> : <SingleTechnique kind={kind} lane={lane} />;
}

function SingleTechnique({ kind, lane }) {
  const card = CARD_DEFS[kind];
  const lesson = TECHNIQUE_DRILLS[kind];
  const enemy = lesson.ground ? 'SCRIPT-N01' : 'ASH-E02';
  const arena = lesson.ground ? encounterBackdrop(enemy) : 'camp';
  const doctrine = doctrinesFor(card.owner).find(({ technique }) => technique === kind);
  const tech = lane && drillTechnique(card.owner, doctrine?.id, lane);
  const mastery = tech?.capstone;
  const [assets, setAssets] = useState(null);
  const [error, setError] = useState(false);
  const [fighting, setFighting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadEncounter(enemy, arena).then((value) => {
      if (active) setAssets({ ...value, encounter: techniqueDrillEncounter(value.encounter, lesson) });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [lesson, enemy, arena, attempt]);
  if (fighting) {
    const deck = ['precise', lesson.card, lesson.card, `${kind}+`, ...(tech ? [tech.support] : [])];
    const run = { techniqueIndex: 3, ...(tech ? { tech, openingCards: ['precise', lesson.card, lesson.card] } : {}) };
    return <App touchParry={false} encounterAssets={assets} fighter={card.owner} startDistance={lesson.distance} seedInput={18}
      expeditionDeck={deck} runMods={run} onExit={() => setFighting(false)} exitLabel="훈련 설명" />;
  }
  return <main className="melee-campaign campaign-expedition deck-drill" style={{ '--arena': `url(${backdrops[arena]})` }}>
    <section className="campaign-expedition-panel">
      <div className="practice-art">
      <p className="campaign-kicker">{fighterFor(card.owner).name} · {mastery ? '완성기 연습' : '전용기 연습'}</p>
      <h1>{mastery?.name ?? card.name}</h1>
      <DoctrineCel fighter={card.owner} kind={mastery ? `${kind}-${mastery.mode}` : kind} mastery={!!mastery} />
      </div>
      <div className="practice-desk">
      <p>{mastery?.precise ? '가슴에 정밀 받기를 놓고 화덕 파쇄를 예약하세요.' : lesson.guide} 연습에서는 단련한 전용기를 사용합니다.</p>
      {mastery && <p>완성기 버튼을 누르면 전용기까지 함께 예약됩니다. {capstoneRule(mastery)}</p>}
      {error && <p role="alert">훈련 전장을 불러오지 못했습니다.</p>}
      <div className="practice-actions">
        <a href="./melee.html">타이틀</a>
        {error ? <button type="button" onClick={() => { setError(false); setAttempt(v => v + 1); }}>다시 불러오기</button>
          : <button type="button" disabled={!assets} onClick={() => setFighting(true)}>싸운다</button>}
      </div>
      </div>
    </section>
  </main>;
}

function AshComparison() {
  const [tech, setTech] = useState(ASH_DRILL_CHOICES[0]);
  const [assets, setAssets] = useState(null);
  const [fighting, setFighting] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const backdrop = REGIONS.find((region) => region.id === 'ASH').backdrop;
    loadEncounter('ASH-B01', backdrop).then((value) => {
      if (active) setAssets(value);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt]);

  if (fighting) {
    const back = () => setFighting(false);
    return <App touchParry={false} {...ashDrillLoadout(tech)} encounterAssets={assets} prepareBattle={prepareAshDrill}
      retry={false} onExit={back} onRoute={back} exitLabel="완성기 비교" resultRouteLabel="완성기 비교" />;
  }
  return <main className="melee-campaign ash-comparison">
    <section aria-labelledby="ash-comparison-title">
      <header>
        <div><p className="campaign-kicker">납골 방패 세라 · 재등 행렬장 2상</p><h1 id="ash-comparison-title">재등 그늘 · 여섯 합</h1></div>
        {error ? <button type="button" onClick={() => { setError(false); setAttempt(attempt + 1); }}>다시 불러오기</button>
          : <button type="button" disabled={!assets} onClick={() => setFighting(true)}>{assets ? '싸운다' : '전장 준비 중'}</button>}
      </header>
      {error && <p role="alert">전장을 불러오지 못했습니다.</p>}
      <div className="ash-comparison-choices" role="group" aria-label="비교할 완성기">
        {ASH_DRILL_CHOICES.map((choice) => <button key={choice.capstone.name} type="button"
          onClick={() => setTech(choice)} aria-pressed={choice === tech}>
          <DoctrineCel fighter="sera" kind={`${choice.signature}-${choice.capstone.mode}`} mastery />
          <span><small>{CARD_DEFS[choice.signature].name}</small><strong>{choice.capstone.name}</strong></span>
        </button>)}
      </div>
      <p className="ash-comparison-rule">{capstoneRule(tech.capstone)}</p>
      <details className="ash-comparison-hint">
        <summary>배치 예시 보기</summary>
        <p>넓은 가드+를 <strong>가슴(5)</strong>에, 정밀 받기를 <strong>왼 팔(4)</strong>에 놓으세요.
          {' '}<strong>{tech.capstone.name}</strong>을 예약하고 결정하면 같은 여섯 발에 맞선 결과를 볼 수 있습니다.</p>
      </details>
    </section>
  </main>;
}
