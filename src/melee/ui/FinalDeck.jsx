import React, { useEffect, useState } from 'react';
import { PLAYABLE } from '../campaign/launch-roster.js';
import { fighterFor } from '../engine/fighters.js';
import { deckEntryDef, DISTANCE_LABEL } from '../engine/content.js';
import { ZONES } from '../engine/zones.js';
import { backdrops, loadEncounter } from '../art/encounter-assets.js';
import { fighterPortrait } from '../art/premiere.js';
import { buildExchangeReview } from '../campaign/exchange-review.js';
import { TECHNIQUE_DRILLS, techniqueDrillEncounter } from '../campaign/technique-drills.js';
import { FINAL_BUILDS, finalBuild, finalDeckLoadout } from '../campaign/final-decks.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { doctrineFor } from '../campaign/deck-doctrines.js';
import { chainHint, chainPractice, CHAIN_PRACTICES } from '../campaign/chain-practice.js';
import App from './App.jsx';
import './final-deck.css';

function useFinalEncounter(backdrop, ground) {
  const [loaded, setLoaded] = useState(null);
  const key = backdrop + (ground ? '-ground' : '-volley');
  const assets = loaded?.key === key ? loaded.assets : null;
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadEncounter(ground ? 'SCRIPT-N01' : 'ASH-E02', backdrop).then((value) => {
      if (!current) return;
      const encounter = ground ? techniqueDrillEncounter(value.encounter, TECHNIQUE_DRILLS.shadowStep)
        : buildExchangeReview(value.encounter, 9);
      setLoaded({ key, assets: { ...value, encounter, source: value.encounter } });
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [backdrop, ground, attempt, key]);
  return { assets, error, retry: () => { setError(false); setAttempt((n) => n + 1); } };
}

export function EarnedDeckPractice({ practice, backdrop, onBack, initialMuted, onMute }) {
  const { assets, error, retry } = useFinalEncounter(backdrop, practice.ground);
  if (assets) return <App {...practice.loadout} encounterAssets={assets} initialMuted={initialMuted} onMute={onMute} onExit={onBack} onRoute={onBack}
    exitLabel="원정으로" resultRouteLabel="원정으로" />;
  return <section className="melee-campaign campaign-expedition"><div className="campaign-expedition-panel">
    <p role="status">{error ? '연습 전장을 불러오지 못했습니다.' : '연습 전장 준비 중…'}</p>
    {error && <button type="button" onClick={retry}>다시 불러오기</button>}
    <button type="button" onClick={onBack}>원정으로</button>
  </div></section>;
}

export default function FinalDeck({ fighter, onSelect, onBack }) {
  const [choice, setChoice] = useState(0);
  const build = finalBuild(fighter, choice);
  const [slots, setSlots] = useState([0, 1, 2]);
  const full = slots.length === 3;
  const standard = slots.join() === '0,1,2';
  const loadout = finalDeckLoadout(fighter, choice, full ? slots : undefined);
  const cards = loadout.expeditionDeck.slice(0, -1).map(deckEntryDef);
  const school = DECK_CONCEPTS[build.doctrine];
  const select = (i) => {
    setChoice(i);
    setSlots([0, 1, 2]);
  };
  const toggle = (i) => setSlots(old => old.includes(i) ? old.filter(s => s !== i)
    : old.length < 3 ? [...old, i] : old);
  const mastery = loadout.runMods.tech.capstone;
  const { assets, error, retry } = useFinalEncounter(build.backdrop, !!build.ground);
  const [inBattle, setInBattle] = useState(false);
  const back = () => setInBattle(false);
  const lesson = CHAIN_PRACTICES[build.doctrine];
  if (inBattle === 'chain' && assets) {
    const chain = chainPractice(fighter, build.doctrine, assets.source);
    return <App {...chain.loadout} encounterAssets={{ ...assets, encounter: chain.encounter }}
      chainHints={[chainHint(lesson.first), chainHint(lesson.second)]}
      onExit={back} onRoute={back} exitLabel="완성 덱" resultRouteLabel="완성 덱" />;
  }
  if (inBattle && assets) return <App {...loadout} encounterAssets={assets} onExit={back} onRoute={back}
    exitLabel="완성 덱" resultRouteLabel="완성 덱" />;
  return <main className="final-deck" style={{ '--arena': `url(${backdrops[build.backdrop]})` }}>
    <article className="final-deck-panel">
      <nav aria-label="완성 덱 캐릭터">{PLAYABLE.map((entry) => <button type="button" key={entry.id}
        aria-pressed={entry.id === fighter} onClick={() => onSelect(entry.id)}>
        <img src={fighterPortrait(entry.id)} alt="" />{entry.name}
      </button>)}</nav>
      <img className="final-deck-art" src={fighterPortrait(fighter, 'full')} alt={fighterFor(fighter).name + '의 ' + fighterFor(fighter).weapon + ' 전투 원화'} />
      <div className="final-deck-copy">
        <div role="group" aria-label={fighterFor(fighter).name + ' 완성기'} className="liv-choices">
          {FINAL_BUILDS[fighter].map((_, i) => {
            const { name } = finalDeckLoadout(fighter, i).runMods.tech.capstone;
            return <button type="button" key={name} aria-pressed={choice === i} onClick={() => select(i)}>{name}</button>;
          })}
        </div>
        <small>완성 덱 · {doctrineFor(fighter, build.doctrine).name} · {DISTANCE_LABEL[build.distance]}</small>
        <h1>{mastery.name}</h1>
        <p className="final-deck-rule" aria-live="polite">{capstoneRule(mastery)}</p>
        <footer><button type="button" onClick={onBack}>캐릭터 선택</button>
          {error ? <button type="button" onClick={retry}>전장 다시 불러오기</button>
            : <button className="final-deck-start" type="button" disabled={!assets || !full} onClick={() => setInBattle(true)}>{!full ? `손패 ${3 - slots.length}장 더 선택` : build.ground ? '장판 회피 도전' : '9연타 도전'}</button>}</footer>
        {standard ? <details key={`recommended-${choice}`} name="final-practice" className="final-deck-hand recommended-hand">
          <summary>{build.ground ? '장판 회피 배치 보기' : '9연타 방어 배치 보기'}</summary>
          <p>{build.scene}</p>
          <ol>{build.placements.map(([entry, zone]) => <li key={entry}><span>{deckEntryDef(entry).name}</span>
            <strong>{zone == null ? '강화 켜기' : ZONES[zone].name + ' (' + (zone + 1) + ')'}</strong></li>)}</ol>
          <p>{build.ground ? '잔영 남기기를 켜고' : '왼쪽 손패부터 차례로 사용하고'} <b>{mastery.name}</b>을 예약하세요.</p>
        </details> : <p role="status">{full ? slots.map(i => cards[i].name).join(' → ') : '첫 손패를 세 장 골라 주세요.'}
          <br />{deckEntryDef(loadout.expeditionDeck.at(-1)).text}</p>}
        <details key={`hand-${choice}`} name="final-practice" className="final-deck-hand">
          <summary>첫 손패 직접 고르기 · {slots.length}/3</summary>
          <p>{school.direction}</p>
          <p className="final-deck-rule">눌러서 빼고 원하는 순서로 세 장을 고르세요. 나머지는 섞입니다.</p>
          <div className="final-deck-slots">
            {cards.map((card, i) => {
              const order = slots.indexOf(i);
              return <button type="button" key={i} onClick={() => toggle(i)} title={card.text}
                aria-pressed={order >= 0} disabled={order < 0 && full}>
                <span>{order >= 0 ? (order + 1) + ' · ' : ''}{card.name}</span>
                <small>{card.kind === school.lead ? '시동' : card.kind === school.payoff ? '연계'
                  : card.role === 'mod' ? '강화' : ({ row: '가로', point: '한 곳', cross: '십자' })[card.shape]} · 기력 {card.cost}</small>
              </button>;
            })}
          </div>
          <button type="button" onClick={() => setSlots([0, 1, 2])}>추천 배치로 복원</button>
        </details>
        <details name="final-practice" className="final-deck-hand chain-lesson">
          <summary>두 턴 연계 연습 · {school.marker}</summary>
          <p>{school.direction}</p>
          <p><b>1턴</b>　{chainHint(lesson.first)}</p>
          <p><b>2턴</b>　{chainHint(lesson.second)}</p>
          <button disabled={!assets} type="button" onClick={() => setInBattle('chain')}>연습 덱으로 시작</button>
        </details>
      </div>
    </article>
  </main>;
}
