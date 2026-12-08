import React, { useEffect, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import musicNotice from '../../../assets/melee/bgm/NOTICE.txt?url&no-inline';
import effectsNotice from '../../../assets/melee/sfx/NOTICE.txt?url&no-inline';
import { cardIllustration, fighterPortrait } from '../art/premiere.js';
import { prologueTitle } from '../campaign/gate-fighter-stories.js';
import { CARD_DEFS, FIGHTERS, shapeCells } from '../engine/index.js';
import TitleOpening from './TitleOpening.jsx';
import './premiere.css';

const SHAPE_LABEL = { point: '한 부위', row: '가로 한 줄', cross: '십자' };

export function CardShape({ shape }) {
  if (!shape) return null;
  const cells = shapeCells(shape, 4);
  return <em className={`melee-shape sh-${shape}`} aria-label={SHAPE_LABEL[shape]}>
    {Array.from({ length: 9 }, (_, i) => <i key={i} className={cells.includes(i) ? 'on' : ''} />)}
  </em>;
}

export function Title({ onStart, children }) {
  const heading = useRef(null);
  const previewDialog = useRef(null);
  const previewButton = useRef(null);
  const [previewing, setPreviewing] = useState(false);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return (
    <main className="melee-premiere premiere-title">
      <TitleOpening interrupted={previewing} />
      <section className="premiere-title-copy">
        <h1 ref={heading} tabIndex={-1}>
          <span>원딜밖에 없는 세계에</span>
          <strong>근딜로 <span>환생했다</span></strong>
        </h1>
        <div className="premiere-title-actions">
          <button type="button" className="premiere-primary" onClick={onStart}>게임 시작 <span aria-hidden="true">→</span></button>
          <button type="button" className="premiere-preview-button" ref={previewButton} aria-haspopup="dialog" onClick={() => {
            previewDialog.current.showModal();
            setPreviewing(true);
          }}>전투 시연</button>
        </div>
        <div className="premiere-sound-credits">
          <a href={musicNotice} target="_blank" rel="noreferrer">음악 출처</a>
          <a href={effectsNotice} target="_blank" rel="noreferrer">효과음 출처</a>
        </div>
      </section>
      <dialog ref={previewDialog} className="premiere-preview" aria-labelledby="premiere-preview-heading" onClose={(event) => {
        if (event.currentTarget.open) return;
        setPreviewing(false);
        previewButton.current?.focus();
      }}>
        <header>
          <h2 id="premiere-preview-heading">전투 시연</h2>
          <button type="button" className="premiere-preview-button" onClick={() => previewDialog.current.close()}>닫기</button>
        </header>
        {previewing && children}
      </dialog>
    </main>
  );
}

export function Roster({ fighter, onSelect, onBack, canContinue, onMap, onPrologue }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const counts = new Map();
  for (const kind of fighter.startDeck) counts.set(kind, (counts.get(kind) ?? 0) + 1);

  return (
    <main className="melee-premiere premiere-roster" data-fighter={fighter.id} style={{ '--roster-scene': `url(${gate})` }}>
      <div className="premiere-roster-layout">
        <header className="premiere-roster-header">
          <h1 ref={heading} tabIndex={-1}>캐릭터 선택</h1>
          <button type="button" className="premiere-back" onClick={onBack}><span aria-hidden="true">← </span>타이틀</button>
        </header>
        <section className="premiere-actor" aria-label={`${fighter.name} · ${fighter.weapon}`}>
          <div className="premiere-portrait">
            <img key={fighter.id} src={fighterPortrait(fighter.id)} alt="" />
          </div>
          <div className="premiere-actor-caption" aria-live="polite">
            <p>{fighter.weapon}</p>
            <h2>{fighter.name}</h2>
          </div>
        </section>
        <section className="premiere-details" aria-label="시작 덱">
          <div className="premiere-deck-caption">
            <p>{fighter.style}</p>
            <h2>{fighter.deckName}</h2>
            <p className="premiere-deck-description">{fighter.description}</p>
          </div>
          <div className="premiere-deck">
            <h3>시작 덱 <span>{fighter.startDeck.length}장</span></h3>
            <ul>
              {Array.from(counts, ([kind, count]) => {
                const card = CARD_DEFS[kind];
                return <li key={kind} className={`premiere-deck-card k-${kind}`}>
                  <img src={cardIllustration(fighter.id, kind)} alt="" />
                  <div className="premiere-deck-card-info">
                    <strong>{card.name}</strong>
                    <small>{card.text}</small>
                  </div>
                  <CardShape shape={card.shape} />
                  <span className="premiere-deck-cost" aria-label={`기력 ${card.cost}`}>{card.cost}</span>
                  <b className="premiere-deck-count" aria-label={`${count}장`}>×{count}</b>
                </li>;
              })}
            </ul>
          </div>
        </section>
        <footer className="premiere-roster-footer">
          <div className="premiere-options" role="group" aria-label="플레이어블 캐릭터">
            {FIGHTERS.map((option) => <button type="button" key={option.id} data-fighter={option.id} aria-pressed={option.id === fighter.id}
              onClick={() => onSelect(option.id)}>
              <img src={fighterPortrait(option.id)} alt="" />
              <span>{option.name}</span>
            </button>)}
          </div>
          <div className="premiere-roster-entry">
            <p aria-live="polite">{prologueTitle(fighter.id)}</p>
            <div>
              <button type="button" className="premiere-back" onClick={canContinue ? onPrologue : onMap}>
                {canContinue ? '프롤로그 다시 보기' : '지도 바로 가기'}
              </button>
              <button type="button" className="premiere-primary" onClick={canContinue ? onMap : onPrologue}>
                {canContinue ? '출전' : '프롤로그 시작'} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
