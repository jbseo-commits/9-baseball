import React, { useEffect, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import musicNotice from '../../../assets/melee/bgm/NOTICE.txt?url&no-inline';
import effectsNotice from '../../../assets/melee/sfx/NOTICE.txt?url&no-inline';
import wordmarkLicense from '../../../assets/melee/premiere/fonts/OFL.txt?url&no-inline';
import iconNotice from '../../../assets/melee/ui-icons/NOTICE.txt?url&no-inline';
import pixelUiNotice from '../../../assets/melee/ui-fx/NOTICE.txt?url&no-inline';
import pixelFontLicense from '../../../assets/melee/fonts/galmuri/OFL.txt?url&no-inline';
import { cardIllustration, fighterPortrait } from '../art/premiere.js';
import { prologueTitle } from '../campaign/gate-fighter-stories.js';
import { deckEntryDef, deckEntryKind } from '../engine/content.js';
import { doctrineFor } from '../campaign/deck-doctrines.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { canPlay, ROSTER } from '../campaign/launch-roster.js';
import { ZONES, shapeCells } from '../engine/index.js';
import TitleOpening from './TitleOpening.jsx';
import TitleAtmosphere from './TitleAtmosphere.jsx';
import './premiere.css';

const SHAPE_LABEL = { point: '한 부위', row: '가로 한 줄', cross: '십자' };

export function CardShape({ shape, extraZone }) {
  if (!shape) return null;
  const cells = shapeCells(shape, 4);
  return <em className={`melee-shape sh-${shape}`} aria-label={extraZone == null ? SHAPE_LABEL[shape] : `${SHAPE_LABEL[shape]} · 고정 추가 방어 ${ZONES[extraZone].name}`}>
    {Array.from({ length: 9 }, (_, i) => <i key={i} className={i === extraZone ? 'on is-fixed' : cells.includes(i) ? 'on' : ''} />)}
  </em>;
}

const INTRO_SEEN = 'melee-title-intro-seen';
const COLD_OPEN_MS = 1200;
// the art loads and the bell is struck a second later: if anything stalls the title still settles
const REVEAL_LIMIT_MS = 5500;

function introAlreadySeen() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches || sessionStorage.getItem(INTRO_SEEN) === '1';
  } catch { return true; }
}

/**
 * The intro runs once a session: a dark cold open with the first line, then the bell-gate art pulls back
 * and the bell is struck (lightning, a ring of light, a shake) as the title lands. Buttons work throughout;
 * a tap or key elsewhere skips to the settled title, and reduced motion, failed art or a repeat visit start there.
 */
function savedProgress(run) {
  return `${run.index + 1}전${run.pending ? ' 보상' : ''} · 체력 ${run.hp}`;
}

function EntryArrow() {
  return <svg aria-hidden="true" viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="m2 8 3-3 3 3-3 3zM8 8h28M27 2l10 6-10 6" />
  </svg>;
}

const modeNames = ['덱빌딩 모드', '에고 모드'];

function ModeSwitch({ ego, onMode }) {
  return <div className="premiere-modes" role="group" aria-label="원정 플레이 방식">
    {modeNames.map((label, index) => <button type="button" key={label} aria-pressed={ego === Boolean(index)}
      aria-label={label} aria-describedby={'mode-hint-' + index} onClick={() => onMode(Boolean(index))}>
      <strong>{label}</strong>
      <small id={'mode-hint-' + index}>{index ? '자동 전투 · 지시 변경' : '직접 카드 배치'}</small>
    </button>)}
  </div>;
}

export function Title({ ego = false, onMode, onStart, onStory, onTrial, saves = {}, onResume, children }) {
  const returning = onResume ? ROSTER.filter(({ id }) => canPlay(id) && saves[id]) : [];
  const heading = useRef(null);
  const previewDialog = useRef(null);
  const previewButton = useRef(null);
  const credits = useRef(null);
  const [previewing, setPreviewing] = useState(false);
  const [phase, setPhase] = useState(() => (introAlreadySeen() ? 'rest' : 'cold'));
  const [struck, setStruck] = useState(false);
  const [strike, setStrike] = useState(null);
  const [skipped, setSkipped] = useState(false);
  const phaseNow = useRef(phase);
  phaseNow.current = phase;
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (phase !== 'cold') return undefined;
    const timer = setTimeout(() => setPhase((now) => (now === 'cold' ? 'reveal' : now)), COLD_OPEN_MS);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'reveal') return undefined;
    const timer = setTimeout(() => { setSkipped(true); setPhase('rest'); }, REVEAL_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'rest' || document.hidden) return;
    try { sessionStorage.setItem(INTRO_SEEN, '1'); } catch { /* private mode: the intro simply plays again */ }
  }, [phase]);

  const beat = (name, point) => {
    if (name === 'contact') {
      setStrike((last) => ({ n: (last?.n ?? 0) + 1, point }));
      if (phaseNow.current !== 'rest') setStruck(true);
    }
    setPhase('rest');
  };
  const skip = (event) => {
    if (phase === 'rest' || event.target.closest('button, a, dialog') || event.key === 'Tab') return;
    setSkipped(true);
    setPhase('rest');
  };

  return (
    <main className="melee-premiere premiere-title" data-phase={phase} data-struck={struck} onPointerDown={skip} onKeyDown={skip}>
      <TitleOpening interrupted={previewing || skipped} held={phase === 'cold'} onBeat={beat} />
      <TitleAtmosphere />
      {strike && <div key={strike.n} className="premiere-impact" aria-hidden="true"
        style={strike.point ? { '--impact-x': `${strike.point.x}px`, '--impact-y': `${strike.point.y}px` } : undefined} />}
      {onTrial && <button type="button" className="premiere-night" onClick={onTrial}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M10 4V2h4v2M3 18l3-5V9a6 6 0 0 1 12 0v4l3 5ZM9 20q3 4 6 0M8 14h8" />
        </svg>오늘의 시련
      </button>}
      <section className="premiere-title-copy">
        <h1 ref={heading} tabIndex={-1}>
          <span>원딜밖에 없는 세계에</span>
          <strong>근딜로 <span>환생했다</span></strong>
        </h1>
        {onMode && <ModeSwitch ego={ego} onMode={onMode} />}
        {returning.length ? <div className="premiere-continues" role="group" aria-label="원정 이어하기">
          {returning.map(({ id, name }) => <button type="button" key={id} onClick={() => onResume(id)}>
            <img src={fighterPortrait(id)} alt="" />
            <span><strong>{name} 이어하기</strong><small>{savedProgress(saves[id])}</small></span>
            <b aria-hidden="true">→</b>
          </button>)}
        </div> : null}
        <div className="premiere-title-actions">
          <button type="button" className={returning.length ? 'premiere-preview-button' : 'premiere-primary'} onClick={onStart}>{returning.length ? '캐릭터 선택' : '게임 시작'} <EntryArrow /></button>
          <button type="button" className="premiere-preview-button" ref={previewButton} aria-haspopup="dialog" onClick={() => {
            previewDialog.current.showModal();
            setPreviewing(true);
            // the preview covers the intro: settle the title now rather than strike behind the dialog
            if (phase !== 'rest') { setSkipped(true); setPhase('rest'); }
          }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 18 20 7l1-4-4 1L6 15zM4 13l7 7m-3-4-5 5M8 10 4 6 3 3l4 1 4 4m2 8 3 3m-3 1 7-7m-4 3 5 5" />
            </svg>전투 시연
          </button>
          {onStory && <button type="button" className="premiere-preview-button" onClick={onStory}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M12 6q-5-3-10-2v14q5-1 10 2 5-3 10-2V4q-5-1-10 2v14M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1" />
            </svg>세계 이야기
          </button>}
          <button type="button" className="premiere-credits-open" aria-label="제작 출처" title="제작 출처" aria-haspopup="dialog" onClick={() => {
            if (phase !== 'rest') { setSkipped(true); setPhase('rest'); }
            credits.current.showModal();
          }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="9" /><path d="M10 11h2v6m-2 0h4m-2-11v2" />
            </svg>
          </button>
        </div>
        <dialog ref={credits} className="premiere-sound-credits" aria-labelledby="premiere-credits-heading">
          <header>
            <h2 id="premiere-credits-heading">제작 출처</h2>
            <button type="button" className="premiere-preview-button" onClick={() => credits.current.close()}>닫기</button>
          </header>
          <a href={musicNotice} target="_blank" rel="noreferrer">음악 출처</a>
          <a href={effectsNotice} target="_blank" rel="noreferrer">효과음 출처</a>
          <a href={wordmarkLicense} target="_blank" rel="noreferrer">제목 서체</a>
          <a href={iconNotice} target="_blank" rel="noreferrer">아이콘 출처</a>
          <a href={pixelUiNotice} target="_blank" rel="noreferrer">픽셀 UI 효과</a>
          <a href={pixelFontLicense} target="_blank" rel="noreferrer">픽셀 서체(Galmuri)</a>
        </dialog>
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

export function Roster({ fighter, ego, onSelect, onBack, canContinue, mapAvailable = canContinue, saves = {}, savedRun = false, onMap, onExpedition = onMap, onPrologue, onFinalDeck }) {
  const heading = useRef(null);
  const [closeUp, setCloseUp] = useState(false);
  useEffect(() => { heading.current?.focus(); }, []);
  const resume = saves[fighter.id];
  const doctrine = resume && doctrineFor(fighter.id, resume.doctrine);
  const deck = resume?.deck ?? fighter.startDeck;
  const deckTitle = resume ? '원정 덱' : '연습용 시작 덱';
  const counts = new Map();
  for (const kind of deck) counts.set(kind, (counts.get(kind) ?? 0) + 1);

  return (
    <main className="melee-premiere premiere-roster" data-fighter={fighter.id} style={{ '--roster-scene': `url(${gate})` }}>
      <div className="premiere-roster-layout">
        <header className="premiere-roster-header">
          <h1 ref={heading} tabIndex={-1}>캐릭터 선택</h1>
          {ego != null && <span className="premiere-mode-label" data-ego={ego}>{modeNames[Number(ego)]}</span>}
          <button type="button" className="premiere-back" onClick={onBack}><span aria-hidden="true">← </span>타이틀</button>
        </header>
        <div className="premiere-options" role="group" aria-label="플레이어블 캐릭터">
          {ROSTER.map(option => {
            const locked = !canPlay(option.id);
            const saved = !locked && saves[option.id];
            return <button type="button" key={option.id} data-fighter={option.id} disabled={locked}
              data-save={saved ? 'yes' : undefined} aria-pressed={option.id === fighter.id}
              aria-label={locked ? option.name + ' · 잠김' : undefined}
              aria-description={saved ? '이어할 원정이 있습니다' : undefined}
              title={locked ? option.name + ' · 출전 준비 중' : undefined} onClick={() => onSelect(option.id)}>
              <img src={fighterPortrait(option.id)} alt="" />
              {!locked && <span>{option.name}</span>}
              {locked && <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
                <path d="M4 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="2"/>
                <path fill="currentColor" fillRule="evenodd" d="M2 6h12v9H2zm5 3v3h2V9z"/>
              </svg>}
            </button>;
          })}
        </div>
        <section className="premiere-actor" aria-label={`${fighter.name} · ${fighter.weapon}`}>
          <div className="premiere-portrait" data-close={closeUp}>
            <img key={fighter.id + closeUp} src={fighterPortrait(fighter.id, closeUp ? 'face' : 'full')}
              alt={fighter.name + (closeUp ? '의 초상' : '의 전신')} />
          </div>
          <button type="button" className="premiere-view" aria-label={closeUp ? '전신 보기' : '초상 보기'} title={closeUp ? '전신 보기' : '초상 보기'} aria-pressed={closeUp} onClick={() => setCloseUp(value => !value)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="10" cy="10" r="6.5" />
              <path d="M15 15l6 6M6.5 10h7" />
              {!closeUp && <path d="M10 6.5v7" />}
            </svg>
          </button>
        </section>
        <section className="premiere-details" aria-label={deckTitle}>
          <div className="premiere-actor-caption" aria-live="polite">
            <h2>{fighter.name}</h2>
            <p>{fighter.weapon}<i aria-hidden="true" />{doctrine?.name ?? fighter.style}</p>
            {resume && <p className="premiere-save-progress">{savedProgress(resume)} · 덱 {resume.deck.length}장</p>}
          </div>
          <details key={fighter.id} className="premiere-deck">
            <summary>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 18 1 5l9-2M7 20 5 3l10-1M10 5h12v17H10z" />
                <path d="m16 10 2.5 3.5L16 17l-2.5-3.5z" fill="currentColor" />
              </svg>
              <span>{deckTitle}{!resume && <b> {deck.length}장</b>}</span>
            </summary>
            <div className="premiere-deck-caption">
              <h2>{doctrine?.name ?? fighter.deckName}</h2>
              <p className="premiere-deck-description">{DECK_CONCEPTS[doctrine?.id]?.direction ?? fighter.description}</p>
            </div>
            <div className="premiere-deck-key" aria-hidden="true"><span>카드 효과</span><span>범위</span><span>기력</span><span>수량</span></div>
            <ul>
              {Array.from(counts, ([kind, count]) => {
                const card = deckEntryDef(kind);
                return <li key={kind} className={`premiere-deck-card k-${deckEntryKind(kind)}`}>
                  <img src={cardIllustration(fighter.id, deckEntryKind(kind))} alt="" />
                  <div className="premiere-deck-card-info">
                    <strong>{card.name}</strong>
                    <small>{card.text}</small>
                  </div>
                  <CardShape shape={card.shape} extraZone={card.extraZone} />
                  <span className="premiere-deck-cost" aria-label={`기력 ${card.cost}`}>{card.cost}</span>
                  <b className="premiere-deck-count" aria-label={`${count}장`}>×{count}</b>
                </li>;
              })}
            </ul>
          </details>
        </section>
        <footer className="premiere-roster-footer">
          <div className="premiere-roster-entry">
            <div>
              <button type="button" className="premiere-back" onClick={canContinue ? onPrologue : onExpedition}>
                {canContinue ? (ego ? '에고 지시 연습' : '프롤로그 다시 보기') : '바로 원정'}
              </button>
              <button type="button" className="premiere-primary" title={canContinue || ego ? undefined : prologueTitle(fighter.id)} onClick={canContinue ? onExpedition : onPrologue}>
                {canContinue ? (savedRun ? '원정 이어하기' : '원정 출전') : (ego ? '에고 지시 연습' : '프롤로그 시작')} <EntryArrow />
              </button>
            </div>
            {(onFinalDeck || mapAvailable) && <p>
              {onFinalDeck && <button type="button" className="premiere-roster-map" onClick={onFinalDeck}>완성 덱 체험</button>}
              {mapAvailable && <button type="button" className="premiere-roster-map" onClick={onMap}>연습·도전</button>}
            </p>}
          </div>
        </footer>
      </div>
    </main>
  );
}
