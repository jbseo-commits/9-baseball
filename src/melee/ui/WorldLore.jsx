import { openingVoiceDelay } from '../art/opening-story.js';
import { Speech, finishSpeech } from './Speech.jsx';
import { StoryVoice, Resonance } from './StoryVoice.jsx';
import React, { useEffect, useRef, useState } from 'react';
import worldUrl from '../../../assets/melee/world-route.webp';
import { backdrops, enemyAtlasUrl } from '../art/encounter-assets.js';
import { openingPage, WORLD_INTRO } from '../campaign/world-lore.js';
import FirstClash from './FirstClash.jsx';
import IntroStage from './IntroStage.jsx';
import { createSound } from '../audio.js';
import { readCombatSettings } from './combat-settings.js';
import './world-lore.css';
import { Lamp, RoadStory } from './RoadLamp.jsx';
import { bossCues, paintOverture, tableauEnd, thresholdSheet } from '../art/boss-overture.js';
import { usePaintedCut } from './painted-cut.js';

const ART = { map: worldUrl, bell: backdrops.gate, kiln: backdrops.cinder, road: backdrops.ashroad, gate: backdrops.gate };

// The audience sees the object come to rest before reading what it meant.
export const afterAction = { bell:[0, 3710, 5280], kiln:[0, 3040], road:[0, 3030] };
const openingSpeakers = { bell: '문지기의 어머니', kiln: '문지기', road: '관문의 사수' };

function canAdvance(event) {
  // React portals bubble through this component even when the reader is a separate modal.
  if (!event.currentTarget.contains(event.target) || event.target.closest('button, details')) return false;
  if (finishSpeech(event.target)) return false;
  const text = event.target.closest('.world-cut-text');
  return !text || text.scrollHeight <= text.clientHeight;
}

/** The opening: five painted places, one or two lines each. Tap to go on; skip at any time. */
export function WorldIntro({ onDone, onGate, fighter, onPick, ego = false, replay = false, lastOnly = false }) {
  const [clash, setClash] = useState(() => !!onPick && ['hero', 'liv'].includes(fighter));
  const [slide, setSlide] = useState(lastOnly ? WORLD_INTRO.length - 1 : 0);
  const [short, setShort] = useState(lastOnly);
  const next = useRef(null);
  const last = slide === WORLD_INTRO.length - 1;
  const { art, kicker, lines } = openingPage(slide, ego);
  const speaker = openingSpeakers[art];
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [slide, clash]);
  const sound = useRef(null);
  function listen() {
    if (readCombatSettings().muted) return;
    try {
      sound.current ??= createSound({ bgm: false });
      sound.current.unlock();
    } catch { /* Blocked audio must never prevent navigation. */ }
  }
  useEffect(() => {
    if (lastOnly && !onPick) listen();
    return () => { sound.current?.close(); sound.current = null; };
  }, [lastOnly, onPick]);
  const go = index => {
    if (index) listen();
    setSlide(index);
  };
  if (clash) return <FirstClash onGate={replay ? undefined : onGate} short={lastOnly} fighter={fighter} ego={ego} onPick={onPick} listen={listen} sound={sound}
    onStory={() => { listen(); setClash(false); }} onSkip={onDone} />;
  const advance = () => (last ? onDone() : go(slide + 1));
  return <main className="world-cut world-intro" data-recital="" data-slide={slide} data-location={art} onClick={(e) => { if (canAdvance(e)) advance(); }}>
    <div key={slide} className="world-cut-art" style={{ backgroundImage: `url(${ART[art]})` }} aria-hidden="true" />
    <div className="world-cut-shade" aria-hidden="true" />
    <div className="opening-shot" aria-live="polite">
      <IntroStage key={art} art={art} sound={sound} ego={ego} />
      {speaker && <StoryVoice key={"voice-" + art} who={speaker} className="opening-voice" kind="gate"
        side={art === 'bell' ? 'left' : 'right'} delay={openingVoiceDelay}>{lines[0]}</StoryVoice>}
    </div>
    <section key={`t${slide}`} className="world-cut-text" data-after={speaker ? art : undefined} aria-live="polite">
      <p className="world-cut-kicker">{kicker}</p>
      {lines.map((line, i) => i === 0 && speaker ? null :
        <p key={line} className="world-cut-line" style={{ '--i': i }}>
          {speaker ? <Speech who="stage" delay={afterAction[art][i]}>{line}</Speech>
            : art === 'gate' ? <Speech who="inner" delay={100}>{line}</Speech> : line}
        </p>)}
    </section>
    <nav className="world-cut-nav" aria-label="세계 이야기">
      {short ? <button type="button" className="world-cut-skip" onClick={() => { setShort(false); go(0); }}>처음부터 보기</button> : <>
      <span className="world-cut-dots" aria-label={`${slide + 1} / ${WORLD_INTRO.length}`}>{WORLD_INTRO.map((_, i) => <i key={i} data-on={i <= slide} />)}</span>
      <button type="button" className="world-cut-skip" onClick={onDone}>건너뛰기</button>
      <button type="button" className="world-cut-prev" aria-label="이전 장면" disabled={!slide} onClick={() => go(slide - 1)}>←</button>
      </>}
      <button type="button" ref={next} className="world-cut-next" onClick={advance}>{last ? replay ? '돌아간다' : '인물 선택' : '다음'}</button>
    </nav>
  </main>;
}

export function EnemyStill({ enemy, className = 'world-cut-enemy', onPaint }) {
  const canvas = useRef(null);
  useEffect(() => {
    const url = enemyAtlasUrl(enemy);
    const c = canvas.current;
    if (!url || !c) return;
    const img = new Image();
    img.onload = () => {
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, 160, 160);
      g.drawImage(img, 0, 0, 160, 160, 0, 0, 160, 160);
      onPaint?.(enemy);
    };
    img.src = url;
    return () => { img.onload = null; };
  }, [enemy, onPaint]);
  return <canvas ref={canvas} className={className} width={160} height={160} aria-hidden="true" />;
}

function BossEntry({ enemy, onPaint, onSound }) {
  const surface = usePaintedCut({
    source: enemyAtlasUrl(enemy), plate: thresholdSheet, end: tableauEnd, poster: 1500, followVoice:true,
    sounds: bossCues(enemy).sound, onSound, onPaint: () => onPaint?.(enemy),
    paint: (g, image, ground, time) => paintOverture(g, enemy, image, ground, time),
  });
  return <canvas ref={surface} className="world-cut-enemy world-overture" width={192} height={164} aria-hidden="true" />;
}

/** The cut a stop opens with: an act's region, or its boss. */
export function StopCut({ cut, art, onDone, onSound, children }) {
  const [reading, setReading] = useState(false);
  const copy = useRef(null);
  const book = useRef(null);
  const read = open => {
    setReading(open);
    onSound?.('cloth');
    const target = open ? copy.current : book.current;
    if (copy.current) copy.current.scrollTop = 0;
    target?.focus({ preventScroll: true });
  };
  const go = useRef(null);
  const modal = useRef(null);
  const [painted, setPainted] = useState(null);
  const [reduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const twin = cut.enemy === 'BELL-B01';
  const reveal = !reduced && (!cut.enemy || painted === cut.enemy);
  useEffect(() => {
    const dialog = modal.current;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    go.current?.focus({ preventScroll: true });
    return () => dialog.close?.();
  }, []);
  return <dialog ref={modal} className="world-cut world-stop-cut" onCancel={(e) => { e.preventDefault(); if (reading) read(false); }}
    data-lamp={cut.road && (cut.road.lit ? 'lit' : 'empty')} data-reading={cut.road && reading}
    aria-modal="true" aria-labelledby="world-stop-title"
    data-reveal={cut.enemy && !reduced ? 'enabled' : undefined}
    data-kind={cut.enemy ? 'boss' : 'region'} data-enemy={cut.enemy} data-exchange={cut.reply ? 'first' : undefined} onClick={(e) => { if (!reading && canAdvance(e)) onDone(); }}>
    <div className="world-cut-art" style={{ backgroundImage: `url(${art})` }} aria-hidden="true" />
    <div className="world-cut-shade" aria-hidden="true" />
    {reveal && <div className="world-cut-frame" aria-hidden="true" />}
    {cut.enemy && (bossCues(cut.enemy)
      ? <BossEntry key={cut.enemy} enemy={cut.enemy} onSound={onSound} onPaint={reduced ? undefined : setPainted} />
      : <EnemyStill enemy={cut.enemy} onPaint={reduced ? undefined : setPainted} />)}
    {cut.road && <Lamp road={cut.road} onSound={onSound} />}
    <section ref={copy} className="world-cut-text" tabIndex={0} aria-labelledby="world-stop-title"
      id="world-stop-copy" data-recital="" aria-live={cut.road ? 'polite' : undefined}>
      {cut.road ? <RoadStory cut={cut} reading={reading} /> : <>
      <p className="world-cut-kicker">{cut.kicker}</p>
      <h2 id="world-stop-title" className="story-heading">{cut.title}</h2>
      {cut.lines?.map((line, i) => <p key={line} className="world-cut-line" style={{ '--i': i }}>{line}</p>)}
      {cut.narration && <p className="world-cut-line" style={{ '--i': 0 }}>{cut.narration}</p>}
      {cut.speech && <StoryVoice className="world-cut-speech" who={cut.speaker} portrait delay={twin ? 2040 : 390}>
        “{cut.speech}”
      </StoryVoice>}
      {cut.reply && (cut.reply[0]
        ? <StoryVoice className="world-cut-reply" who={cut.reply[0]} portrait delay={910}>“{cut.reply[1]}”</StoryVoice>
        : <p className="world-cut-line world-cut-gesture" style={{ '--i': 2 }}><Resonance>{cut.reply[1]}</Resonance></p>)}
      {cut.goal && <details className="world-cut-goal" style={{ '--i': cut.lines?.length ?? 2 }}>
        <summary><b>목표 · {cut.goal.goal}</b></summary>
        <p>{cut.goal.why}</p>
        {cut.goal.voice && <p className="world-cut-voice"><span>{cut.goal.voice[0]}</span><Speech who="letter">“{cut.goal.voice[1]}”</Speech></p>}
      </details>}
      {cut.stake && !cut.reply && <p className="world-cut-goal world-cut-stake" style={{ '--i': 2 }}><b>이기면</b> {cut.stake}</p>}
      </>}
    </section>
    <nav className="world-cut-nav">
      {children}
      {cut.reply && <span className="world-at-stake"><small>이기면</small> {cut.stake}</span>}
      {cut.road && <button ref={book} type="button" className="road-book" aria-expanded={reading}
        aria-controls="world-stop-copy" onClick={() => read(!reading)}>
        {reading ? '지도 접기' : cut.note ? '지도와 편지' : '지도 펼치기'}
      </button>}
      <button type="button" ref={go} className="world-cut-next" onClick={onDone}>{cut.enemy ? '맞선다' : '들어간다'}</button>
    </nav>
  </dialog>;
}
