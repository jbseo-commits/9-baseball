import React, { useEffect, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import { fighterPortrait } from '../art/premiere.js';
import { GATE_ENDING, GATE_LESSONS, FIGHTER_REPLIES, saveGatePrologue } from '../campaign/gate-prologue.js';
import { readRoute } from '../campaign/route.js';
import { fighterFor } from '../engine/fighters.js';
import App from './App.jsx';
import './gate-tutorial.css';

export default function GateTutorial({ fighter, replay = false, onMap }) {
  const [chapter, setChapter] = useState(0);
  const [fighting, setFighting] = useState(false);
  const [checkpoint, setCheckpoint] = useState(null);
  const [resume] = useState(() => !replay && Object.keys(readRoute().victories).length > 0);
  const chosen = fighterFor(fighter);

  useEffect(() => {
    if (resume) onMap();
  }, [resume, onMap]);

  if (resume) return null;

  function leave(status) {
    if (!replay) saveGatePrologue(status);
    onMap();
  }

  function win(state) {
    setCheckpoint(state);
    setChapter((current) => current + 1);
    setFighting(false);
  }

  if (fighting) {
    return <App key={chapter} fighter={fighter} practice={{ index: chapter, checkpoint, onAdvance: win }}
      onExit={() => leave('skipped')} />;
  }

  const ending = chapter === GATE_LESSONS.length;
  const scene = ending ? GATE_ENDING : GATE_LESSONS[chapter];
  return <GateScene key={chapter} chapter={chapter} scene={scene} chosen={chosen} ending={ending}
    onContinue={() => ending ? leave('completed') : setFighting(true)} onSkip={() => leave('skipped')} />;
}

function GateScene({ chapter, scene, chosen, ending, onContinue, onSkip }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const speakerName = { fighter: chosen.name, archer: '관문의 사수' };

  return (
    <main className="melee-premiere gate-story" data-fighter={chosen.id} data-gate-scene={chapter + 1}
      style={{ '--gate-story-backdrop': `url(${gate})` }}>
      <div className="gate-story-shell">
        <header className="gate-story-header">
          <div className="gate-story-place">
            <span>프롤로그</span>
            <span>{scene.scene}</span>
          </div>
          {!ending && <button type="button" className="premiere-back" onClick={onSkip}>지도 바로 가기</button>}
        </header>
        <article className="gate-story-text" aria-labelledby="gate-story-title">
          <h1 id="gate-story-title" ref={heading} tabIndex={-1}>{scene.title}</h1>
          <div className="gate-story-lines">
            {scene.lines.map(([speaker, line]) => (
              <p key={line} className={`gate-story-line speaker-${speaker}`}>
                {speakerName[speaker] && <b>{speakerName[speaker]}</b>}
                {chapter === 1 && speaker === 'fighter' ? FIGHTER_REPLIES[chosen.id] : line}
              </p>
            ))}
          </div>
        </article>
        <figure className={`gate-story-actors focus-${scene.speaker}`} aria-hidden="true">
          <img className="gate-actor-player" src={fighterPortrait(chosen.id)} alt="" />
          <img className="gate-actor-archer" src={archer} alt="" />
        </figure>
        <footer className="gate-story-actions">
          <button type="button" className="premiere-primary" onClick={onContinue}>
            {ending ? '잿빛 국경으로' : '화살 받기'} <span aria-hidden="true">→</span>
          </button>
        </footer>
      </div>
    </main>
  );
}
