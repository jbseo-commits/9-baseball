import React, { useEffect, useState } from 'react';
import { FIGHTERS, fighterFor } from '../engine/fighters.js';
import { deckEntryDef, DISTANCE_LABEL } from '../engine/content.js';
import { ZONES } from '../engine/zones.js';
import { loadEncounter } from '../art/encounter-assets.js';
import { buildExchangeReview } from '../campaign/exchange-review.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../campaign/technique-drills.js';
import { LIV_FINAL_BUILDS, finalBuild, finalDeckLoadout } from '../campaign/final-decks.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { doctrineFor } from '../campaign/deck-doctrines.js';
import App from './App.jsx';
import './final-deck.css';

const art = import.meta.glob('../../../assets/melee/final-decks/*.webp', { eager: true, import: 'default', query: '?url' });

function useFinalEncounter(backdrop, ground) {
  const [assets, setAssets] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadEncounter(ground ? 'SCRIPT-N01' : 'ASH-E02', backdrop).then((value) => {
      if (!current) return;
      const encounter = ground ? techniqueDrillEncounter(value.encounter, TECHNIQUE_DRILLS.shadowStep)
        : buildExchangeReview(value.encounter, 9);
      setAssets({ ...value, encounter });
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [backdrop, ground, attempt]);
  return { assets, error, retry: () => { setError(false); setAttempt((n) => n + 1); } };
}

export function EarnedDeckPractice({ practice, backdrop, onBack, initialMuted, onMute }) {
  const { assets, error, retry } = useFinalEncounter(backdrop, practice.ground);
  if (assets) return <App {...practice.loadout} encounterAssets={assets} initialMuted={initialMuted} onMute={onMute} onExit={onBack} onRoute={onBack}
    exitLabel="원정으로" resultRouteLabel="원정으로" />;
  return <section className="melee-campaign"><div className="campaign-expedition-panel">
    <p role="status">{error ? '연습 전장을 불러오지 못했습니다.' : '연습 전장 준비 중…'}</p>
    {error && <button type="button" onClick={retry}>다시 불러오기</button>}
    <button type="button" onClick={onBack}>원정으로</button>
  </div></section>;
}

export default function FinalDeck({ fighter, onSelect, onBack }) {
  const [choice, setChoice] = useState(0);
  const build = finalBuild(fighter, choice);
  const loadout = finalDeckLoadout(fighter, choice);
  const mastery = loadout.runMods.tech.capstone;
  const { assets, error, retry } = useFinalEncounter(build.backdrop, false);
  const [inBattle, setInBattle] = useState(false);
  const back = () => setInBattle(false);
  if (inBattle && assets) return <App {...loadout} encounterAssets={assets} onExit={back} onRoute={back}
    exitLabel="완성 덱" resultRouteLabel="완성 덱" />;
  return <main className="final-deck">
    <article className="final-deck-panel">
      <nav aria-label="완성 덱 캐릭터">{FIGHTERS.map((entry) => <button type="button" key={entry.id}
        aria-pressed={entry.id === fighter} onClick={() => onSelect(entry.id)}>{entry.name}</button>)}</nav>
      <img className="final-deck-art" src={art[`../../../assets/melee/final-decks/${fighter}.webp`]} alt={fighterFor(fighter).name + '의 ' + fighterFor(fighter).weapon + ' 전투 원화'} />
      <div className="final-deck-copy">
        {fighter === 'liv' && <div role="group" aria-label="리브 완성기" className="liv-choices">
          {LIV_FINAL_BUILDS.map((_, i) => {
            const { name } = finalDeckLoadout('liv', i).runMods.tech.capstone;
            return <button type="button" key={name} aria-pressed={choice === i} onClick={() => setChoice(i)}>{name}</button>;
          })}
        </div>}
        <small>{doctrineFor(fighter, build.doctrine).name} · {DISTANCE_LABEL[build.distance]}</small>
        <h1>{mastery.name}</h1>
        <p>{build.scene}</p>
        <p className="final-deck-rule">{capstoneRule(mastery)}</p>
        <h2>아홉 발을 받는 배치</h2>
        <ol>{build.placements.map(([entry, zone]) => <li key={entry}><span>{deckEntryDef(entry).name}</span><strong>{ZONES[zone].name} ({zone + 1})</strong></li>)}</ol>
        <p>세 장을 순서대로 놓고 <b>{mastery.name}</b>을 예약하세요.</p>
        <footer><button type="button" onClick={onBack}>캐릭터 선택</button>
          {error ? <button type="button" onClick={retry}>전장 다시 불러오기</button>
            : <button className="final-deck-start" type="button" disabled={!assets} onClick={() => setInBattle(true)}>9연타 도전</button>}</footer>
      </div>
    </article>
  </main>;
}
