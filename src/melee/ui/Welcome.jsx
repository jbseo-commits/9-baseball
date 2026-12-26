import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import stone from '../../../assets/melee/prologue/vault-stone.png';
import { bgGateUrl } from '../art/assets.js';
import { bodyArt, BODIES, paintBody, paintHand, paintPuddle, paintVoice, PUDDLE, puddleArt, WAY, wayArt } from '../art/welcome-art.js';
import { createSound } from '../audio.js';
import { ARROWS, DARK, DOOR, HEARTS, KNOCK, WAKE, WATER, WAYS, WORLD } from '../campaign/welcome-story.js';
import { readCombatSettings } from './combat-settings.js';
import { loadCast, paintClash } from './FirstClash.jsx';
import GateRain from './GateRain.jsx';
import './world-lore.css'; // 비
import './welcome.css';

const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* 떨림이 없는 기기 */ } };

/** 도트 그림 한 장을 초당 14장으로 움직인다. 그림이 없어도 이야기와 단추는 그대로다 */
function Painted({ art, size, paint, className }) {
  const canvas = useRef(null), draw = useRef(paint);
  draw.current = paint;
  useEffect(() => {
    const g = canvas.current?.getContext?.('2d');
    if (!g || !art) return undefined;
    const begin = performance.now();
    if (still()) { draw.current(g, art, 3); return undefined; }
    let frame, last = -1;
    const tick = now => {
      const n = Math.floor((now - begin) / 71);
      if (n !== last && !document.hidden) { last = n; draw.current(g, art, n * .071); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [art]);
  // 움직임을 줄인 화면에서는 상태가 바뀔 때만 다시 그린다
  useEffect(() => { const g = canvas.current?.getContext?.('2d'); if (g && art && still()) draw.current(g, art, 3); });
  return <canvas ref={canvas} className={className} width={size.w} height={size.h} aria-hidden="true" />;
}
const ago = at => at == null ? null : (performance.now() - at) / 1000;

// 화살이 나는 시각은 첫 싸움과 같은 필름을 쓴다: 놓음 810, 닿음 1390, 되돌아가 맞음 2020
const AIM = 720, LOOSE = 810, NEAR = 1130, HOLD = 1330, CATCH = 1390, HURT = 2020, END = 2450;

/** 화살 한 발. 코앞에서 시간이 멈추고, 누를 때까지 기다린다. 멈추기 전에 맞춰 누르면 perfect */
function Arrow({ cast, arrow, first, play, onDone }) {
  const canvas = useRef(null), t = useRef(AIM), tapped = useRef(false), flight = useRef(null);
  const [state, setState] = useState('aim'); // aim → fly → held → caught → done
  const [perfect, setPerfect] = useState(false);
  useLayoutEffect(() => {
    const g = canvas.current?.getContext?.('2d');
    if (g) g.imageSmoothingEnabled = false;
    canvas.current.paint = (at, rise) => { if (g && cast) paintClash(g, cast, at, false, arrow.zone, rise); };
    canvas.current.paint(AIM);
  }, [cast, arrow]);
  useEffect(() => {
    let frame, prior, wait = first ? 1500 : 900, now = 'aim';
    const go = next => { if (now !== next) { now = next; setState(next); } };
    const calm = still();
    const tick = time => {
      const dt = prior == null || document.hidden ? 0 : Math.min(60, time - prior);
      prior = time;
      if (wait > 0) {
        wait -= dt;
        if (first && !calm) canvas.current?.paint(AIM, wait > 1050 ? 0 : wait > 760 ? 1 : null);
        if (wait <= 0) play('draw');
      } else {
        const from = t.current;
        // 가까워질수록 느려지다가 코앞에서 멈춘다. 누르면 제 속도로 풀린다
        const pace = tapped.current || from < NEAR ? 1 : from < HOLD ? Math.max(.08, .5 * (HOLD - from) / (HOLD - NEAR)) : 0;
        t.current = tapped.current ? from + dt : Math.min(HOLD, from + dt * (calm && from < HOLD ? 6 : pace));
        const passed = at => from < at && t.current >= at;
        if (passed(LOOSE)) { play('loose'); go('fly'); }
        if (!tapped.current && t.current >= HOLD - 4) go('held');
        if (passed(CATCH)) { play('parryPrecise'); buzz(35); go('caught'); }
        if (passed(HURT)) play('hit');
        canvas.current?.paint(calm && t.current > CATCH ? CATCH + 80 : t.current);
        if (t.current >= END) { go('done'); return; }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [arrow]);
  flight.current = () => {
    if (state === 'done') { onDone(); return; }
    if (tapped.current || t.current < LOOSE) return; // 아직 놓지 않은 화살은 막을 수 없다
    setPerfect(state === 'fly');
    tapped.current = true;
  };
  const open = state === 'fly' || state === 'held';
  return <button type="button" className="welcome-scene" data-state={state} aria-label={state === 'done' ? '계속한다' : '화살을 튕겨 낸다'} onClick={() => flight.current()}>
    <span className="welcome-field"><GateRain /><canvas ref={canvas} width="334" height="144" aria-hidden="true" />
      <i className="welcome-freeze" /><i className="welcome-flash" />
      {(state === 'caught' || state === 'done') && <strong className="welcome-stamp">{perfect ? '완벽해요!' : '막았어요!'}</strong>}</span>
    <span className="welcome-words" key={state === 'done' ? 'done' : 'see'} aria-live="polite">
      {state === 'done' ? <><q>{arrow.say}</q><b>{arrow.think}</b></> : <b>{arrow.see}</b>}
      <small data-now={open || undefined}>{state === 'done' ? '화면을 누르면 이어져요' : state === 'held' ? '지금! 화면 아무 데나 누르세요' : open ? '누르세요!' : state === 'caught' ? '챙!' : '화살이 가까이 오면…'}</small>
    </span>
  </button>;
}

export default function Welcome({ onDone, onLeave }) {
  const [step, setStep] = useState('dark'); // dark → wake → eyes → arrow 0,1 → way → knock
  const [heart, setHeart] = useState(null);
  const [beats, setBeats] = useState(0);
  const [shot, setShot] = useState(0);
  const [mode, setMode] = useState(null);
  const [cast, setCast] = useState(null);
  const [bodies, setBodies] = useState({});
  const [water, setWater] = useState(null);
  const [roads, setRoads] = useState(null);
  const [touched, setTouched] = useState(false); // 웅덩이를 건드렸다
  const [clear, setClear] = useState(false); // 물결이 가라앉아 얼굴이 보인다
  const [picked, setPicked] = useState(null);
  const hit = useRef(null), opened = useRef(0);
  const audio = useRef(null), lead = useRef(null);
  const play = (id, options) => {
    if (readCombatSettings().muted) return;
    try { audio.current ??= createSound({ bgm: false }); audio.current.unlock(); audio.current.play(id, options); } catch { /* 소리가 막혀도 이야기는 이어진다 */ }
  };
  useEffect(() => () => { audio.current?.close(); audio.current = null; }, []);
  useEffect(() => {
    let live = true;
    for (const { id } of HEARTS) bodyArt(id).then(art => { if (live) setBodies(b => ({ ...b, [id]: art })); }, () => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!heart) return undefined;
    let live = true;
    const keep = set => art => { if (live) set(art); };
    loadCast(heart.id).then(keep(setCast), () => {});
    puddleArt(heart.id).then(keep(setWater), () => {});
    wayArt(heart.id).then(keep(setRoads), () => {});
    return () => { live = false; };
  }, [heart]);
  useEffect(() => { lead.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    if (step !== 'eyes') return undefined;
    opened.current = performance.now();
    play('water');
    const timer = setTimeout(() => setClear(true), still() ? 0 : 2300);
    return () => clearTimeout(timer);
  }, [step]);
  useEffect(() => {
    if (!touched) return undefined;
    const timer = setTimeout(() => setStep('arrow'), 5200); // 누르면 바로 넘어간다
    return () => clearTimeout(timer);
  }, [touched]);
  function dip() {
    if (touched) { if (ago(hit.current) > .6) setStep('arrow'); return; }
    if (!clear) return; // 아직 앞이 흐리다
    hit.current = performance.now(); play('water'); buzz(25); setTouched(true);
  }
  function choose(ego) {
    if (picked != null) return;
    play(ego ? 'firstEcho' : 'swordLift'); buzz(25); setPicked(ego); setMode(ego);
    setTimeout(() => setStep('knock'), still() ? 0 : 1100);
  }
  useEffect(() => { if (step === 'knock') play('doorKnock'); }, [step]);

  function thump() {
    const n = beats + 1;
    if (n > 3) return;
    play('firstPulse'); buzz(20 + n * 10); hit.current = performance.now(); setBeats(n);
    if (n === 3) { play('firstInhale'); setTimeout(() => { hit.current = null; setStep('eyes'); }, still() ? 0 : 1500); }
  }
  return <main className="welcome" data-step={step} data-fighter={heart?.id} data-beats={beats} style={{ '--gate': `url(${bgGateUrl})`, '--stone': `url(${stone})` }}>
    {step === 'dark' && <section className="welcome-dark">
      <div className="welcome-words"><h1 ref={lead} tabIndex={-1}>{DARK[0]}</h1><p>{DARK[1]}</p></div>
      <div className="welcome-hearts">{HEARTS.map(h => <button type="button" key={h.id} data-heart={h.id} onClick={() => { play('firstPulse'); buzz(25); setHeart(h); setStep('wake'); }}>
        <Painted art={bodies[h.id]} size={BODIES[h.id]} className="welcome-body" paint={(g, art, t) => paintBody(g, art, { t })} /><span>{h.beat}</span></button>)}</div>
      <small className="welcome-guide">마음이 가는 심장을 눌러 보세요</small>
    </section>}
    {step === 'wake' && <section className="welcome-wake">
      <div className="welcome-words" aria-live="polite" key={beats}><h1 ref={lead} tabIndex={-1}>{WAKE[beats]}</h1></div>
      <button type="button" data-heart={heart.id} className="welcome-beat" aria-label="심장을 두드린다" onClick={thump}>
        <Painted art={bodies[heart.id]} size={BODIES[heart.id]} className="welcome-body" paint={(g, art, t) => paintBody(g, art, { t, beats, since: ago(hit.current), faint: !beats })} />
        {beats > 0 && <i key={beats} className="welcome-ring" style={{ left: BODIES[heart.id].chest[0] / BODIES[heart.id].w * 100 + '%', top: BODIES[heart.id].chest[1] / BODIES[heart.id].h * 100 + '%' }} />}</button>
      <small className="welcome-guide">심장을 두드려 깨워 주세요 <b>{'●'.repeat(beats)}{'○'.repeat(3 - beats)}</b></small>
    </section>}
    {step === 'eyes' && <button type="button" className="welcome-eyes" data-touched={touched || undefined} aria-label={touched ? '고개를 든다' : '물을 건드린다'} onClick={dip}>
      <Painted art={water} size={PUDDLE} className="welcome-water" paint={(g, art, t) => {
        const open = ago(opened.current), since = ago(hit.current);
        paintPuddle(g, art, { t, since, mood: since != null ? 'surprise' : open < 1.1 ? 'pain' : 'calm', rough: Math.max(Math.max(0, 1 - open / 2.3) ** 1.4, since == null ? 0 : .7 * Math.max(0, 1 - since / 1.2)) });
      }} />
      <i className="welcome-lid" /><i className="welcome-lid" />
      <span className="welcome-words" key={touched ? 'touch' : clear ? 'see' : 'blur'} aria-live="polite">
        {touched ? <><b>{WATER.touch}</b><strong>{heart.name}</strong><em>{heart.who}</em></> : <><b>{clear ? WATER.see : WATER.blur}</b>{clear && <small>물을 건드려 보세요</small>}</>}
      </span>
    </button>}
    {step === 'arrow' && <Arrow key={shot} cast={cast} arrow={ARROWS[heart.id][shot]} first={!shot} play={play}
      onDone={() => { if (shot) setStep('way'); else setShot(1); }} />}
    {step === 'way' && <section className="welcome-way">
      <div className="welcome-words"><p>{WORLD}</p><h1 ref={lead} tabIndex={-1}>나는 어떻게 도울까?</h1></div>
      <div className="welcome-choices" data-picked={picked ?? undefined}>{WAYS.map(w => <button type="button" key={w.name} data-mode={w.ego ? 'ego' : 'deck'} aria-label={`${w.name}. ${w.text}`} data-on={picked === w.ego || undefined} onClick={() => choose(w.ego)}>
        <Painted art={roads} size={WAY} paint={(g, art, t) => (w.ego ? paintVoice : paintHand)(g, art, { t, picked: picked === w.ego })} />
        <span><b>{w.name}<small>{w.feel}</small></b>{w.text}</span></button>)}</div>
      <small className="welcome-guide">나중에 언제든 바꿀 수 있어요</small>
    </section>}
    {step === 'knock' && <section className="welcome-knock">
      <p className="welcome-knocks" aria-label={KNOCK.join(' ')}>{KNOCK.map((k, i) => <b key={i} aria-hidden="true">{k}</b>)}</p>
      <div className="welcome-words"><h1 ref={lead} tabIndex={-1}>{DOOR}</h1></div>
      <button type="button" className="welcome-next" onClick={() => onDone(mode, heart.id)}>소리 나는 문으로 가 본다</button>
    </section>}
    {step !== 'eyes' && <button type="button" className="welcome-leave" onClick={onLeave}>해 본 적 있어요</button>}
  </main>;
}
