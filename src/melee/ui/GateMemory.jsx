import { Dialogue, StoryVoice, Resonance } from './StoryVoice.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gateMemory } from '../campaign/gate-memories.js';
import { fighterPortrait } from '../art/premiere.js';
import { backdrops } from '../art/encounter-assets.js';
import sunset from '../../../assets/melee/bg-gate-sunset.webp';
import { RunMark } from './RunMark.jsx';
import { Watchtower, towerCall } from './Watchtower.jsx';
import './gate-memory.css';

const places = { ...backdrops, sunset, road: backdrops.grave, village: backdrops.causeway };

export function GateMemory({ run, intro = false, onSound }) {
  const [reading, setReading] = useState(false);
  const trigger = useRef(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !reading) trigger.current?.focus({ preventScroll: true });
    wasOpen.current = reading;
  }, [reading]);
  const book = gateMemory(run);
  if (!book) return null;
  const label = book.name + '의 기억';
  return <>
    <button type="button" ref={trigger} className={intro ? 'memory-invite' : 'bell-leave memory-seal'} data-found={book.won}
      aria-label={label} aria-haspopup="dialog" onClick={() => setReading(true)}>
      {intro ? label : <><RunMark name="scroll" />기억</>}
    </button>
    {reading && createPortal(<MemoryScene onSound={onSound} book={book} fighter={run.fighter} onDone={() => setReading(false)} />, document.body)}
  </>;
}

function MemoryScene({ book, fighter, onDone, onSound }) {
  const modal = useRef(null);
  const next = useRef(null);
  const [page, setPage] = useState(book.won ? book.scenes.length - 1 : 0);
  const [inspect, setInspect] = useState(false);
  const scene = book.scenes[page];
  const tower = scene.id === 'BS_S02';
  const last = page === book.scenes.length - 1;
  const look = n => { setPage(n); setInspect(false); };
  useEffect(() => {
    const node = modal.current;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [page, inspect]);
  return <dialog ref={modal} className="gate-memory" aria-labelledby="memory-title" data-fighter={fighter}
    onCancel={e => {
      // React also sends a portal's cancel up to the parent story dialog.
      e.stopPropagation();
      e.preventDefault();
      onDone();
    }}>
    <div className="memory-plate" key={scene.id} data-place={scene.art} data-tower={tower || undefined} aria-hidden="true">
      <img className="memory-view" src={places[scene.art]} alt="" />
      {tower ? <Watchtower prose={scene.prose} onSound={onSound} /> : <img className="memory-actor" src={fighterPortrait(fighter, page === 0 || page === 4 ? 'face' : 'full')} alt="" />}
    </div>
    <header>
      <b>{book.name} · {book.title}</b>
      <span aria-label={book.scenes.length + '장면 중 ' + (page + 1) + '번째'}>
        {book.scenes.map(({ id }, i) => <i key={id} aria-current={i === page ? 'step' : undefined} />)}
      </span>
      <button type="button" onClick={onDone}>닫기</button>
    </header>
    <article data-recital="" key={scene.id + String(inspect)} tabIndex={0} aria-live="polite">
      <small>{scene.place}{scene.found && '　◆ ' + scene.found}</small>
      <h2 id="memory-title" className="story-heading">{scene.title}</h2>
      {!inspect && scene.speakers
        ? <Dialogue text={scene.prose} speakers={scene.speakers} delay={tower ? towerCall : 300} />
        : <p><Resonance>{inspect ? scene.clue : scene.prose}</Resonance></p>}
      {!inspect && <StoryVoice who={scene.speaker ?? book.name} delay={320}>“{scene.voice}”</StoryVoice>}
    </article>
    <nav aria-label="기억 넘기기">
      {page > 0 && <button type="button" onClick={() => inspect ? setInspect(false) : look(page - 1)}>이전</button>}
      {scene.inspect && !inspect && <button className="memory-inspect" type="button" onClick={() => setInspect(true)}>{scene.inspect}</button>}
      {last && <button type="button" onClick={() => look(0)}>처음부터</button>}
      <button type="button" ref={next} className="memory-next" onClick={() => last ? onDone() : look(page + 1)}>
        {last ? '돌아간다' : scene.inspect && !inspect ? '지나간다' : '다음'}
      </button>
    </nav>
  </dialog>;
}
