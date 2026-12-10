import React, { useEffect, useState } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { ASH_DRILLS, ashDrillLoadout, drillTechnique, prepareAshDrill, TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../campaign/technique-drills.js';
import { doctrinesFor } from '../campaign/deck-doctrines.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { REGIONS } from '../campaign/route.js';
import { CARD_DEFS, FIGHTERS, fighterFor } from '../engine/index.js';
import App from './App.jsx';
import DoctrineCel from './DoctrineCel.jsx';
import './deck-run.css';

export default function TechniqueDrill({ kind, lane, ash, initialFighter }) {
  return ash ? <AshComparison initialFighter={initialFighter} /> : <SingleTechnique kind={kind} lane={lane} />;
}

function SingleTechnique({ kind, lane }) {
  const card = CARD_DEFS[kind];
  const lesson = TECHNIQUE_DRILLS[kind];
  const doctrine = doctrinesFor(card.owner).find(({ technique }) => technique === kind);
  const tech = lane && drillTechnique(card.owner, doctrine?.id, lane);
  const mastery = tech?.capstone;
  const [assets, setAssets] = useState(null);
  const [error, setError] = useState(false);
  const [fighting, setFighting] = useState(false);
  useEffect(() => {
    let active = true;
    loadEncounter(lesson.ground ? 'SCRIPT-N01' : 'ASH-E02', lesson.ground ? 'high' : 'grave').then((value) => {
      if (active) setAssets({ ...value, encounter: techniqueDrillEncounter(value.encounter, lesson) });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [lesson]);
  if (fighting) {
    const deck = ['precise', lesson.card, lesson.card, `${kind}+`, ...(tech ? [tech.support] : [])];
    const run = { techniqueIndex: 3, ...(tech ? { tech, openingCards: ['precise', lesson.card, lesson.card] } : {}) };
    return <App encounterAssets={assets} fighter={card.owner} startDistance={lesson.distance} seedInput={18}
      expeditionDeck={deck} runMods={run} onExit={() => setFighting(false)} exitLabel="훈련 설명" />;
  }
  return <main className="melee-campaign campaign-expedition deck-drill">
    <section className="campaign-expedition-panel">
      <p className="campaign-kicker">{fighterFor(card.owner).name} · {mastery ? '완성기 연습' : '전용기 연습'}</p>
      <h1>{mastery?.name ?? card.name}</h1>
      <DoctrineCel fighter={card.owner} kind={mastery ? `${kind}-${mastery.mode}` : kind} mastery={!!mastery} />
      <p>{mastery?.precise ? '가슴에 정밀 받기를 놓고 화덕 파쇄를 예약하세요.' : lesson.guide} 연습에서는 단련한 전용기를 사용합니다.</p>
      {mastery && <p>완성기 버튼을 누르면 전용기까지 함께 예약됩니다. {capstoneRule(mastery)}</p>}
      {error && <p role="alert">훈련 전장을 불러오지 못했습니다.</p>}
      <button type="button" disabled={!assets} onClick={() => setFighting(true)}>싸운다</button>
    </section>
  </main>;
}

function AshComparison({ initialFighter }) {
  const [fighter, setFighter] = useState(Object.hasOwn(ASH_DRILLS, initialFighter) ? initialFighter : 'sera');
  const [choiceIndex, setChoiceIndex] = useState(0);
  const lesson = ASH_DRILLS[fighter];
  const tech = lesson.choices[choiceIndex];
  function chooseFighter(id) {
    setFighter(id);
    setChoiceIndex(0);
    const url = new URL(window.location.href);
    if (url.searchParams.get('exchange') === 'ash') {
      url.searchParams.set('fighter', id);
      window.history.replaceState(window.history.state, '', url);
    }
  }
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
    return <App {...ashDrillLoadout(fighter, tech)} encounterAssets={assets} prepareBattle={prepareAshDrill}
      retry={false} onExit={back} onRoute={back} exitLabel="완성기 비교" resultRouteLabel="완성기 비교" />;
  }
  return <main className="melee-campaign ash-comparison">
    <section aria-labelledby="ash-comparison-title">
      <header>
        <div><p className="campaign-kicker">재등 행렬장 2상 · 완성기 연습</p><h1 id="ash-comparison-title">재등 그늘 · 여섯 합</h1></div>
        {error ? <button type="button" onClick={() => { setError(false); setAttempt(attempt + 1); }}>다시 불러오기</button>
          : <button type="button" disabled={!assets} onClick={() => setFighting(true)}>{assets ? '싸운다' : '전장 준비 중'}</button>}
      </header>
      {error && <p role="alert">전장을 불러오지 못했습니다.</p>}
      <div className="ash-comparison-fighter">
        <label>연습 캐릭터 <select value={fighter} onChange={(event) => chooseFighter(event.target.value)}>
          {FIGHTERS.map(({ id, name, weapon }) => <option key={id} value={id}>{name} · {weapon}</option>)}
        </select></label>
        <a href={`?roster=1&fighter=${fighter}`}>캐릭터 선택으로</a>
      </div>
      <div className="ash-comparison-choices" role="group" aria-label="비교할 완성기">
        {lesson.choices.map((choice, index) => <button key={choice.capstone.name} type="button"
          onClick={() => setChoiceIndex(index)} aria-pressed={choice === tech}>
          <DoctrineCel fighter={fighter} kind={`${choice.signature}-${choice.capstone.mode}`} mastery />
          <span><small>{CARD_DEFS[choice.signature].name}</small><strong>{choice.capstone.name}</strong></span>
        </button>)}
      </div>
      <p className="ash-comparison-rule">{capstoneRule(tech.capstone)}</p>
      <details className="ash-comparison-hint">
        <summary>배치 예시 보기</summary>
        <p>{lesson.hint} <strong>{tech.capstone.name}</strong>을 예약하고 결정하세요.</p>
      </details>
    </section>
  </main>;
}
