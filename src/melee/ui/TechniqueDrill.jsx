import React, { useEffect, useState } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../campaign/technique-drills.js';
import { doctrinesFor } from '../campaign/deck-doctrines.js';
import { capstoneRule, techTreeFor } from '../campaign/tech-trees.js';
import { CARD_DEFS, fighterFor } from '../engine/index.js';
import App from './App.jsx';
import DoctrineCel from './DoctrineCel.jsx';
import './deck-run.css';

export default function TechniqueDrill({ kind, lane }) {
  const card = CARD_DEFS[kind];
  const lesson = TECHNIQUE_DRILLS[kind];
  const doctrine = doctrinesFor(card.owner).find(({ technique }) => technique === kind);
  const branch = techTreeFor(card.owner, doctrine?.id)?.nodes.filter((node) => node.lane === lane) ?? [];
  const tech = branch.length ? { signature: kind, ...Object.assign({}, ...branch
    .filter((node) => node.effects.variant !== 'guard').map((node) => node.effects)) } : null;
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
      <DoctrineCel fighter={card.owner} kind={kind} mastery={!!mastery} />
      <p>{mastery?.precise ? '가슴에 정밀 받기를 놓고 화덕 파쇄를 예약하세요.' : lesson.guide} 연습에서는 단련한 전용기를 사용합니다.</p>
      {mastery && <p>완성기 버튼을 누르면 전용기까지 함께 예약됩니다. {capstoneRule(mastery)}</p>}
      {error && <p role="alert">훈련 전장을 불러오지 못했습니다.</p>}
      <button type="button" disabled={!assets} onClick={() => setFighting(true)}>싸운다</button>
    </section>
  </main>;
}
