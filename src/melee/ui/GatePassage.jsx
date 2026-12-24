import { StoryPlate } from './StoryPlate.jsx';
import { speechScore, replyGap } from './speech-score.js';
import { StoryVoice, Resonance } from './StoryVoice.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { emberPassage, gatePassage } from '../campaign/gate-passage.js';
import { readEgoGate } from '../campaign/ego-gate.js';
import { gateResponse, readGatePrologue } from '../campaign/gate-prologue.js';
import { paintPassage, passageArt } from '../art/gate-passage.js';
import { GateMemory } from './GateMemory.jsx';
import './gate-passage.css';

const knock = '똑, 똑… 똑.';

function Wagon({ shot, fighter, answer, repeat, replyAt }) {
  const surface = useRef(null);
  const [art, setArt] = useState(null);
  // Loading the canvas must not restart the three knocks after the line.
  const began = useRef(0);
  useLayoutEffect(() => { began.current = performance.now(); }, [shot, repeat]);
  useEffect(() => {
    let mounted = true;
    // Keep the painted field and the entire dialogue playable on image failure.
    passageArt(fighter).then(images => { if (mounted) setArt(images); }, () => {});
    return () => { mounted = false; };
  }, [fighter]);
  useLayoutEffect(() => {
    const g = surface.current?.getContext('2d');
    if (!art || !g) return undefined;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = began.current;
    let handle;
    let last = -1;
    function paint(now) {
      const time = still ? replyAt + 1 : Math.max(0, (now - start) / 1000);
      const frame = Math.floor(time * 12);
      if (frame !== last) {
        paintPassage(g, art, { shot, answer, time, still, replyAt });
        last = frame;
      }
      if (!still && time < 8) handle = requestAnimationFrame(paint);
    }
    paint(start);
    return () => cancelAnimationFrame(handle);
  }, [art, shot, answer, repeat, replyAt]);
  return <canvas ref={surface} width={832} height={384} aria-hidden="true" />;
}

export function GatePassage({ run, ego, onDone, onSound, released = false, ember = false, replay = false }) {
  const { fighter } = run;
  const [script] = useState(() => {
    if (ember) return { beats: emberPassage(fighter) };
    const memory = ego ? readEgoGate(fighter) : null;
    const response = memory?.response ?? gateResponse(fighter);
    return { response, beats: gatePassage({ fighter, ego, echo: memory?.echo, response, met: readGatePrologue(undefined, fighter) === 'completed', released }) };
  });
  const [at, setAt] = useState(0);
  const [repeat, setRepeat] = useState(0);
  const pane = useRef(null);
  const modal = useRef(null);
  const primary = useRef(null);
  const sound = useRef(onSound);
  sound.current = onSound;
  const beat = script.beats[at];
  const [speaker, line] = beat.lines[0];
  const firstDelay = released && !ember ? 1790 : line.startsWith(knock) ? 0 : 240;
  const replyAt = (firstDelay + speechScore(line, speaker).at(-1).at + replyGap(line))/1000;
  const monologue = beat.lines[0][0] === beat.lines[1][0];
  const last = at === script.beats.length - 1;
  useEffect(() => {
    const dialog = modal.current;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    primary.current?.focus({ preventScroll: true });
    return () => dialog.close?.();
  }, []);
  useEffect(() => {
    // Schedule after the previous stage has closed its sound context.
    const first = setTimeout(() => sound.current?.(beat.sound), 0);
    const roll = beat.shot === 'release' ? setTimeout(() => sound.current?.('wood'), 1680) : null;
    const creak = beat.sound === 'doorKnock' ? setTimeout(() => sound.current?.('wood'), 1190) : null;
    return () => { clearTimeout(first); clearTimeout(roll); clearTimeout(creak); };
  }, [beat, repeat]);
  useLayoutEffect(() => { pane.current.scrollTop = 0; }, [at]);
  const go = i => {
    if (i === at) setRepeat(n => n + 1);
    setAt(i);
  };
  return <dialog ref={modal} className="world-stop-cut gate-passage" aria-labelledby="passage-title"
    data-shot={beat.shot} data-fighter={fighter} onCancel={e => { e.preventDefault(); onDone(); }}>
    {!ember && <Wagon shot={beat.shot} fighter={fighter} answer={script.response} repeat={repeat} replyAt={replyAt} />}
    <StoryPlate key={beat.shot + repeat} place={beat.shot === 'release' ? 'gate' : beat.shot} fighter={fighter} />
    <header>
      <span>{ember ? '2막 · 가마의 불씨' : released ? '1막 · 빗장이 풀린 밤' : '1막 · 폐허 관문'}</span>
      {!released && <GateMemory run={run} intro onSound={onSound} />}
    </header>
    <section ref={pane} aria-live="polite" aria-atomic="true" tabIndex={0}>
      <div key={beat.shot + repeat} className="passage-beat" data-recital="">
        <h2 id="passage-title" className="story-heading">{beat.title}</h2>
        <p className="passage-caption"><Resonance>{beat.caption}</Resonance></p>
        {monologue ? <StoryVoice who={beat.lines[0][0]} className="passage-line" delay={440}>
          {beat.lines[0][1]} <span className="passage-promise">{beat.lines[1][1]}</span>
        </StoryVoice> : beat.lines.map(([speaker, text], i) =>
          <StoryVoice who={speaker} key={speaker} className="passage-line" delay={i ? 860 : firstDelay}>
            {text.startsWith(knock) ? <><span className="story-knock">{knock}</span>{text.slice(knock.length)}</> : text}
          </StoryVoice>)}
      </div>
    </section>
    <nav aria-label={ember ? '가마의 불씨' : '관문 대화'}>
      {!last && <button type="button" className="passage-skip" onClick={onDone}>들어간다</button>}
      {at > 0 && <button type="button" onClick={() => go(at - 1)}>이전</button>}
      {released && <button type="button" onClick={() => go(0)}>다시 보기</button>}
      <button type="button" className="passage-next" ref={primary} onClick={last ? onDone : () => go(at + 1)}>
        {replay ? '돌아간다' : beat.action}
      </button>
    </nav>
  </dialog>;
}
