import React, { useEffect, useReducer, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import { fighterPortrait } from '../art/premiere.js';
import { GATE_LESSONS, saveGatePrologue } from '../campaign/gate-prologue.js';
import { advanceStory, gateStoryScene, STORY_START, storyMemories, storyScene } from '../campaign/gate-story.js';
import { readRoute } from '../campaign/route.js';
import { fighterFor } from '../engine/fighters.js';
import { createSound } from '../audio.js';
import App from './App.jsx';
import './gate-tutorial.css';
import './gate-story.css';

export default function GateTutorial({ fighter, replay = false, onMap }) {
  const [story, dispatch] = useReducer((state, action) => advanceStory(state, action, fighter), STORY_START);
  const [chapter, setChapter] = useState(0);
  const [fighting, setFighting] = useState(false);
  const [checkpoint, setCheckpoint] = useState(null);
  const [muted, setMuted] = useState(false);
  const [resume] = useState(() => !replay && Object.keys(readRoute().victories).length > 0);
  const chosen = fighterFor(fighter);
  const sound = useRef(null);
  const touched = useRef(false);
  useEffect(() => {
    const audio = createSound({ bgm: false });
    sound.current = audio;
    return () => { audio.close(); sound.current = null; };
  }, []);
  useEffect(() => {
    sound.current?.setMuted(fighting || muted || resume);
    if (fighting || resume || !touched.current) return;
    sound.current?.unlock();
    if (story.node === 'door' || (story.node === 'answer' && story.response === 'knock')) sound.current?.play('doorKnock');
    if (story.node === 'warning') sound.current?.play('loose');
    if (story.node === 'weapon') sound.current?.play('breath');
  }, [story.node, story.response, chapter, fighting, muted, resume]);
  function interact() { touched.current = true; sound.current?.unlock(); }

  useEffect(() => { if (resume) onMap(); }, [resume, onMap]);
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
  if (fighting) return <App key={chapter} fighter={fighter}
    practice={{ index: chapter, checkpoint, onAdvance: win, initialMuted: muted, onMutedChange: setMuted }}
    onExit={() => leave('skipped')} />;

  const opening = story.node !== 'battle';
  const scene = opening ? storyScene(story, fighter) : gateStoryScene(chapter, story, fighter);
  const ending = chapter > GATE_LESSONS.length;
  const actions = opening ? scene.actions : [{ id: `chapter-${chapter}`, label: scene.action }];
  const sceneId = opening ? story.node : `exchange-${chapter}`;
  return <GateScene key={sceneId} sceneId={sceneId} scene={scene} chosen={chosen} actions={actions}
    memories={storyMemories(story)} response={story.response} muted={muted} onMutedChange={setMuted} sound={sound} onInteract={interact}
    onAct={(id) => {
      if (opening) dispatch(id);
      else if (ending) leave('completed');
      else if (chapter === GATE_LESSONS.length) setChapter((current) => current + 1);
      else setFighting(true);
    }} onSkip={() => leave('skipped')} />;
}

function SceneSymbol({ kind }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    {kind === 'water' ? <path d="M12 4h8m-7 0v6l-5 5v12h16V15l-5-5V4M9 21c5-4 9 4 14 0" />
      : kind === 'knock' ? <path d="M7 9v14m9-19v24m9-19v14M3 16h8m10 0h8" />
      : kind.includes('arrow') ? <path d="m6 26 20-20M18 6h8v8M6 20v6h6M11 15v6h6" />
      : kind.includes('mark') ? <path d="M5 9h22M5 19h22M9 5v8m7 2v8m7-18v8" />
      : <path d="m9 7 11 9L9 25m9-18 8 9-8 9" />}
  </svg>;
}

function GateScene({ sceneId, scene, chosen, actions, memories, response, muted, onMutedChange, sound, onInteract, onAct, onSkip }) {
  const heading = useRef(null);
  const memoryButton = useRef(null);
  const [journal, setJournal] = useState(false);
  useEffect(() => { heading.current?.focus(); }, []);

  const speakerName = { fighter: chosen.name, archer: '관문의 사수', voice: '문 안의 목소리', yeon: ['exchange-4', 'exchange-5'].includes(sceneId) ? '연' : '연 · 문 안쪽' };
  const actor = scene.focus === 'fighter' ? fighterPortrait(chosen.id) : scene.focus === 'archer' ? archer : null;
  function act(id) {
    onInteract();
    // The next scene also has a visual sound caption; hearing is never required to progress.
    onAct(id);
  }

  return <main className={`melee-premiere gate-cinema mood-${scene.mood} focus-${scene.focus}`}
    data-fighter={chosen.id} data-gate-scene={sceneId} style={{ '--gate-cinema-backdrop': `url(${gate})` }}>
    <div className="gate-cinema-landscape" aria-hidden="true" />
    <div className="gate-cinema-rain" aria-hidden="true" />
    <div className="gate-cinema-vignette" aria-hidden="true" />
    <div className="gate-cinema-shell">
      <header className="gate-cinema-header">
        <div className="gate-cinema-book"><span className="gate-cinema-seal" aria-hidden="true">Ⅰ</span><span>서막<small>종이 울리기 전</small></span></div>
        <nav aria-label="프롤로그 메뉴">
          <button type="button" aria-pressed={!muted} onClick={() => { onInteract(); onMutedChange(!muted); }}>소리 {muted ? '끔' : '켬'}</button>
          {memories.length > 0 && <button type="button" ref={memoryButton} aria-expanded={journal} aria-controls="gate-memories" onClick={() => setJournal((v) => !v)}>기억 {memories.length}</button>}
          <button type="button" onClick={onSkip}>지도 바로 가기</button>
        </nav>
      </header>
      {journal && <aside className="gate-cinema-memory" id="gate-memories" aria-label="지금까지의 기억">
        <h2>내가 직접 본 것</h2><ul>{memories.map((memory) => <li key={memory}>{memory}</li>)}</ul>
        <button type="button" onClick={() => { setJournal(false); memoryButton.current?.focus(); }}>닫기</button>
      </aside>}
      <section className="gate-cinema-scene" aria-labelledby="gate-cinema-heading">
        <div className="gate-cinema-copy">
          <p className="gate-cinema-chapter"><i aria-hidden="true" />{scene.chapter}</p>
          <h1 id="gate-cinema-heading" ref={heading} tabIndex={-1}>{scene.title}</h1>
          <div className="gate-cinema-lines">
            {scene.lines.map(([speaker, text], i) => <p key={i} className={`speaker-${speaker}`}>
              {speakerName[speaker] && <b>{speakerName[speaker]}</b>}{text}
            </p>)}
          </div>
        </div>
        <div className="gate-cinema-window" aria-hidden="true">
          {actor && <img className="gate-cinema-actor" src={actor} alt="" />}
          {scene.focus === 'door' && <div className={`gate-door-glow ${sceneId === 'answer' ? 'is-answered' : ''}`}><i /><i /><i /></div>}
          {sceneId === 'arrows' && <span className="gate-cinema-discovery">二十 步<br /><small>스무 걸음</small></span>}
          {sceneId === 'marks' && <span className="gate-cinema-discovery inscription">장날에도<br />고개를 들지 마시오.</span>}
          {sceneId === 'wake' && <span className="gate-cinema-pulse" />}
        </div>
      </section>
      <footer className="gate-cinema-footer">
        <div className={`gate-cinema-choices ${actions.length > 1 ? 'has-choice' : ''}`} role="group" aria-label="다음 행동">
          {actions.map((action, i) => <button type="button" key={action.id} className={`gate-story-action ${i === 0 ? 'is-primary' : ''}`}
            onClick={() => act(action.id)}>
            <SceneSymbol kind={action.id} /><span><strong>{action.label}</strong>{action.note && <small>{action.note}</small>}</span><em aria-hidden="true">↗</em>
          </button>)}
        </div>
        <div className="gate-cinema-footnote"><p className="gate-sound-caption">
          <span aria-hidden="true"><i /><i /><i /></span>{scene.sound}
        </p><span className="gate-cinema-location">잿빛 국경 · 폐허 관문</span></div>
      </footer>
    </div>
  </main>;
}
