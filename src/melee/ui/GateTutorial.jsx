import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import { gateLessons, gateSceneFor, saveGatePrologue } from '../campaign/gate-prologue.js';
import { advanceStory, gateStoryScene, STORY_START, storyMemories, storyScene } from '../campaign/gate-story.js';
import { egoExchange, egoOpening, gateEcho, gateMemory, rememberEgoGate } from '../campaign/ego-gate.js';
import { GATE_START, nextGateFight } from '../campaign/trust-gate.js';
import { ZONES } from '../engine/zones.js';
import TwinPulse from './TwinPulse.jsx';
import { prologueTitle } from '../campaign/gate-fighter-stories.js';
import { fighterFor } from '../engine/fighters.js';
import { createSound } from '../audio.js';
import { readAtGate } from '../stage/reading-pause.js';
import { GATE_POINTS } from '../stage/prologue/direction.js';
import App from './App.jsx';
import { EntryArrow, GateMark } from './GateMark.jsx';
import { gateTurns } from './gate-speech.js';
import { GateCaption, GateVoice } from './GateVoices.jsx';
import { GateInspection } from './GateInspection.jsx';
import { readCombatSettings, rememberCombatSetting } from './combat-settings.js';
import './gate-tutorial.css';
import './gate-story.css';

function GateJournal({ memories, onClose }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  function close() { ref.current.close(); onClose(); }
  return (
    <dialog className="gate-world-memory" ref={ref} aria-labelledby="gate-journal-title"
      onCancel={e => { e.preventDefault(); close(); }}>
      <h2 id="gate-journal-title"><GateMark name="book" />내가 직접 본 것</h2>
      <ul>{memories.map(m => <li key={m}>{m}</li>)}</ul>
      <button type="button" onClick={close}>닫기</button>
    </dialog>
  );
}

export default function GateTutorial({ door = false, fighter, ego = false, replay = false, onMap, onExit, exitLabel = '지도' }) {
  const [story, dispatch] = useReducer((state, action) => advanceStory(state, action, fighter), door ? { ...STORY_START, node: 'door' } : STORY_START);
  const [chapter, setChapter] = useState(0);
  const [drill, setDrill] = useState({ attempt: 0, previous: null });
  const [carry, setCarry] = useState(GATE_START); // 네 싸움 동안 이어지는 체력과 신뢰
  const [echo, setEcho] = useState(null);
  const [step, setStep] = useState('face');
  const [secured, setSecured] = useState(false);
  const [fighting, setFighting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [checkpoint, setCheckpoint] = useState(null);
  const [muted, setMuted] = useState(() => readCombatSettings().muted);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(true);
  const [failure, setFailure] = useState(false);
  const [journal, setJournal] = useState(false);
  const [traceReady, setTraceReady] = useState(false);
  const [page, setPage] = useState(0);
  const [frameKey, setFrameKey] = useState('');
  const [reviewLayers, setReviewLayers] = useState({ fog: true, glow: true, rain: true, door: true });
  const layerReview = replay && typeof location !== 'undefined' && new URLSearchParams(location.search).get('gateReview') === 'layers';
  const chapterCount = gateLessons(fighter).length;
  const place = gateSceneFor(fighter, chapter, secured);
  // 줄을 고정하는 장면이 따로 없는 인물은 마지막 싸움 앞에서 그 장면을 한 번 더 본다
  const mustSecure = chapter === chapterCount - 1 && !place.secured;
  const chosen = fighterFor(fighter);
  const host = useRef(null), stage = useRef(null), sound = useRef(null);
  const heading = useRef(null), memoryButton = useRef(null), hotspot = useRef(null);
  const aperture = useRef(null);
  const dialogue = useRef(null), viewport = useRef(null);
  const inputLock = useRef(true), leaving = useRef(false);
  const opening = story.node !== 'battle';
  const wound = ZONES[carry.rounds.findLast(r => r.spot != null)?.spot]?.short ?? null;
  const scene = opening
    ? (ego ? egoOpening(story, fighter) : storyScene(story, fighter))
    : (ego ? egoExchange(step, story, fighter, echo, wound) : gateStoryScene(place.index, story, fighter, place.secured));
  const sceneId = opening ? story.node : ego ? 'orders-' + step : `exchange-${place.index}${place.index === 3 && place.secured ? '-secured' : ''}`;
  const actions = opening ? scene.actions : [{ id: `chapter-${chapter}`, label: scene.action }];
  const memories = storyMemories(story);
  const studying = scene.shot === 'arrows' || scene.shot === 'marks';
  const turns = gateTurns(scene.lines);
  const turn = turns[page] ?? turns[0];
  const hasMore = page + 1 < turns.length;
  const speakers = { fighter: chosen.name, archer: '관문의 사수', voice: '문 안의 목소리', yeon: '연' };
  const objects = { hero: chosen.name, door: '문 안쪽', rope: '줄', archer: '활 든 사람', bottle: '물병', arrows: '화살', marks: '흰 선' };

  useEffect(() => {
    let alive = true, built = null;
    const audio = createSound({ bgm: false }); sound.current = audio;
    (async () => {
      try {
        const [{ GateStage }, { FIGHTER_ART }] = await Promise.all([import('../stage/prologue/gate-stage.js'), import('../art/fighters.js')]);
        if (!alive) return;
        built = new GateStage(host.current, { sound: audio, openStage: ego, heroArt: FIGHTER_ART[chosen.id], reel: true, // 전투와 같은 그림으로 선다
          reducedMotion: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
          onCue: (cue) => { if (alive && cue.type === 'contextLost') setFailure(true); },
        });
        await built.init();
        if (!alive) return; // the effect cleanup already destroyed it
        stage.current = built; setReady(true);
      } catch (err) { console.error(err); if (alive) setFailure(true); }
    })();
    return () => { alive = false; built?.destroy(); stage.current = null; audio.close(); sound.current = null; };
  }, [chosen.id, ego]);
  useEffect(() => { sound.current?.setMuted(muted); }, [muted]);
  useEffect(() => {
    if (!ready || !layerReview) return;
    const st = stage.current;
    st.glowEnabled = reviewLayers.glow;
    const layers = { fog: [st.fogFront, st.fogBack], glow: [st.bgFlash, st.fxBack?.lightSprite, st.fx?.lightSprite, st.screenFx?.lightSprite, st.impactFx?.lightSprite], rain: [st.rain], door: [st.light] };
    for (const [key, items] of Object.entries(layers)) for (const item of items) if (item) item.visible = reviewLayers[key];
  }, [ready, layerReview, reviewLayers]);

  useEffect(() => {
    if (!ready || fighting) return undefined;
    let current = true;
    if (dialogue.current) dialogue.current.scrollTop = 0;
    inputLock.current = true; setBusy(true); setJournal(false);
    const st = stage.current;
    const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      st.reducedMotion = motion?.matches ?? st.reducedMotion;
      if (st.reducedMotion && st.storyClock?.active) st.skipStory();
    };
    syncMotion();
    motion?.addEventListener?.('change', syncMotion);
    st.direct(scene.shot, story.response).then(async (completed) => {
      if (!current || !completed) return;
      await follow(turns[0]);
      if (!current) return;
      inputLock.current = false; setBusy(false); heading.current?.focus({ preventScroll: true });
    });
    return () => { current = false; motion?.removeEventListener?.('change', syncMotion); };
  }, [ready, fighting, sceneId, scene.shot, story.response]);

  // Frame the current subject inside the remaining page, including when
  // font loading, rotation, or the next response changes the available space.
  useLayoutEffect(() => {
    const el = aperture.current;
    if (fighting || !ready || !el) return;
    const resize = () => {
      const r = el.getBoundingClientRect(), h = host.current?.getBoundingClientRect();
      if (!h || r.width <= 0 || r.height <= 0) return;
      stage.current?.setStoryFrame?.({ x: r.left-h.left, y: r.top-h.top, w: r.width, h: r.height });
      setFrameKey([r.x, r.y, r.width, r.height].join(':'));
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(el);
    window.addEventListener('resize', resize);
    resize();
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [ready, fighting, sceneId]);

  const covered = studying && traceReady;
  useEffect(() => {
    if (!ready || fighting || busy || layerReview || failure) return;
    return readAtGate(stage.current, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), covered);
  }, [ready, fighting, busy, layerReview, failure, covered, frameKey, sceneId]);

  // Optional object label follows the actual world point while the camera moves. All actions also have ordinary buttons.
  useEffect(() => {
    if (fighting || !ready || !opening || busy || studying || hasMore) return undefined;
    let raf;
    const update = () => {
      const element = hotspot.current, st = stage.current;
      if (element && st?.app) {
        const [x, y] = GATE_POINTS[actions[0]?.target] ?? GATE_POINTS.door;
        const p = st.toClient({ x, y });
        const r = viewport.current.getBoundingClientRect();
        const left = Math.max(24, Math.min(r.width - 24, p.x - r.left));
        const bottom = r.height - 24;
        const top = Math.max(24, Math.min(bottom, p.y - r.top));
        element.style.left = `${left}px`;
        element.style.top = `${top}px`;
        // on a short landscape screen the clamp can pull the label far off its object: hide it then (the buttons remain)
        element.style.visibility = bottom < 24 || Math.hypot(left - (p.x - r.left), top - (p.y - r.top)) > 56 ? 'hidden' : 'visible';
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [ready, fighting, sceneId, opening, busy, studying, hasMore]);

  function leave(status) {
    if (leaving.current) return;
    leaving.current = true;
    if (!replay && ego && status === 'completed') rememberEgoGate(chosen.id, story.response, echo);
    if (!replay && !ego) saveGatePrologue(status, undefined, chosen.id, story.response);
    onMap(status);
  }
  // 말하는 사람은 화면에 보여야 한다
  function follow({ who }) { return who ? stage.current?.lookAt?.(who === 'voice' ? 'yeon' : who) : null; }
  function readLine(index) {
    if (inputLock.current || leaving.current || journal || index < 0 || index >= turns.length) return;
    setPage(index);
    const pan = follow(turns[index]);
    if (pan) { inputLock.current = true; setBusy(true); pan.then(() => { inputLock.current = false; setBusy(false); }); }
    sound.current?.unlock();
    heading.current?.focus({ preventScroll: true });
  }
  function act(id) {
    if (inputLock.current || leaving.current || fighting || journal || hasMore || !actions.some((a) => a.id === id)) return;
    inputLock.current = true;
    sound.current?.unlock();
    setBusy(true); setReceipt(null); setPage(0);
    if (opening) dispatch(id);
    else if (ego) {
      if (['face', 'wound', 'gap', 'ankle'].includes(step)) { stage.current.enterBattle(); setFighting(true); }
      else if (step === 'map') leave('completed');
      else setStep({ secured: 'reunion', reunion: 'map' }[step]);
    }
    else if (chapter > chapterCount) leave('completed');
    else if (chapter === chapterCount) setChapter((value) => value + 1);
    else if (mustSecure) setSecured(true);
    else { stage.current.enterBattle(); setFighting(true); }
  }
  function win(state, result) { setBusy(true); setReceipt(result); setCheckpoint(state); setChapter((value) => value + 1); setFighting(false); }

  return <main className={`gate-world ${fighting ? 'in-combat' : ''} shot-${scene.shot} ${busy ? 'is-directing' : ''}`}
    data-gate-scene={sceneId} data-fighter={chosen.id} style={{ '--gate-backdrop': `url(${gate})` }}>
    <div className="gate-world-host" ref={host} aria-hidden="true" />
    {layerReview && ready && <aside className="gate-layer-review" aria-label="연출 레이어 비교">
      {Object.entries({ fog: '안개', glow: '발광 효과', rain: '빗줄기', door: '문 조명' }).map(([key, label]) => <button key={key} type="button" aria-pressed={reviewLayers[key]} onClick={() => setReviewLayers((v) => ({ ...v, [key]: !v[key] }))}>{label} {reviewLayers[key] ? '켬' : '끔'}</button>)}
    </aside>}
    {!fighting && <>
      <header className="gate-world-header">
        <div className="gate-world-book"><GateMark name="bell" /><div>{prologueTitle(chosen.id)}<small>잿빛 국경 · 폐허 관문</small></div></div>
        <nav aria-label="프롤로그 메뉴">
          <button type="button" aria-pressed={!muted} onClick={() => { sound.current?.unlock(); rememberCombatSetting({ muted: !muted }); setMuted(!muted); }}>소리 {muted ? '끔' : '켬'}</button>
          {!door && memories.length > 0 && <button type="button" ref={memoryButton} aria-haspopup="dialog" aria-expanded={journal} onClick={() => setJournal(true)}>기억 {memories.length}</button>}
          <button type="button" onClick={() => leave('skipped')}>{exitLabel}</button>
        </nav>
      </header>
      {journal && <GateJournal memories={memories} onClose={() => {
        setJournal(false); memoryButton.current?.focus({ preventScroll: true });
      }} />}
      <div ref={viewport} className="gate-world-view">
        <div className="gate-aperture" ref={aperture} />
        {opening && <GateInspection shot={scene.shot} fighter={chosen.id} dusk={ego} busy={busy} onReady={setTraceReady} />}
        <div className="gate-world-shade" aria-hidden="true" />
        {ready && scene.shot === 'wake' && <div className="gate-world-eyelids" aria-hidden="true" />}
        {ready && <div key={sceneId} className="gate-voices" aria-live="polite" aria-atomic="true">
          <GateCaption scene={scene} heading={heading} receipt={receipt} waking={scene.shot === 'wake'}
            thought={busy && turn.thought?.after ? null : turn.thought}>
            {!busy && turn.who && <GateVoice key={page} stage={stage} viewport={viewport} hotspot={hotspot}
              turn={turn} speaker={speakers[turn.who]} inspection={studying && scene.shot} frameKey={frameKey} />}
          </GateCaption>
        </div>}
        {ready && !busy && !hasMore && opening && !studying && actions[0]?.target && <button type="button" ref={hotspot} className="gate-object-action"
          aria-label={`장면 속 행동: ${actions[0].label}`} onClick={() => act(actions[0].id)}>
          <i aria-hidden="true" /><span>{objects[actions[0].target]}</span>
        </button>}
      </div>
      {ego && ready && <TwinPulse trust={carry.trust} fighter={fighter} />}
      <section ref={dialogue} className="gate-world-dialogue" aria-labelledby="gate-scene-title" aria-busy={busy}>
        <div className="gate-world-actions" role="group" aria-label="다음 행동">
          {hasMore ? <button type="button" className="gate-next-line is-primary" disabled={!ready || busy}
            onClick={() => readLine(page + 1)}>다음 <EntryArrow /></button>
            : actions.map((action, i) => <button key={action.id} type="button" disabled={!ready || busy} className={i === 0 ? 'is-primary' : ''} onClick={() => act(action.id)}>
              {i === 0 ? <EntryArrow /> : <GateMark name={action.id === 'water' ? 'hand' : 'in'} />}{action.label}
            </button>)}
        </div>
        {page > 0 && <button type="button" className="gate-prev-line" onClick={() => readLine(page - 1)}>이전</button>}
        <footer>
          <p className="gate-unseen">{scene.sound}</p>
          {ready && busy && <button type="button" onClick={() => { sound.current?.unlock(); stage.current?.skipStory(); }}>연출 생략</button>}
        </footer>
      </section>
    </>}
    {!ready && !failure && <div className="gate-world-loading" role="status"><span />빗소리를 따라가는 중…</div>}
    {failure && <div className="gate-world-failure" role="alert"><h2>관문을 불러오지 못했습니다.</h2><p>화면을 다시 불러오거나 프롤로그를 건너뛸 수 있습니다.</p><button onClick={() => location.reload()}>다시 불러오기</button><button onClick={() => leave('skipped')}>{exitLabel}</button></div>}
    {fighting && ego && <App key={drill.attempt + '-' + carry.index} allowEgo fighter={fighter} trust={carry.trust}
      initialMuted={muted} onMute={setMuted} exitLabel={onExit ? '캐릭터 선택' : exitLabel}
      onExit={onExit ?? (() => leave('skipped'))} orderLesson={{
        stage: stage.current, sound: sound.current, response: story.response, previous: carry.index ? null : drill.previous, start: carry,
        onAgain: previous => { setCarry(GATE_START); setDrill(({ attempt }) => ({ attempt: attempt + 1, previous })); },
        onContinue: result => {
          const next = nextGateFight(carry, result);
          const own = next.rounds.filter(r => r.fight === carry.index);
          // 발목을 보는 장면은 바로 앞 싸움에, 큰 문에서의 기억은 네 싸움 전체에 답한다
          setEcho(carry.index === 3 ? gateMemory(next.rounds) : gateEcho(own));
          setCarry(next); setBusy(true); setPage(0);
          setStep(['wound', 'gap', 'ankle', 'secured'][carry.index]); setFighting(false);
        },
      }} />}
    {fighting && !ego && <App key={chapter} fighter={fighter} exitLabel={exitLabel} practice={{ index: chapter, checkpoint, onAdvance: win, stage: stage.current, sound: sound.current }} initialMuted={muted} onMute={setMuted} onExit={() => leave('skipped')} />}
  </main>;
}
