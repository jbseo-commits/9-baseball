// 보스 등장: 보스를 먼저 크게 보여 주고 이름과 대사는 카메라가 멈춘 뒤에 띄운다 (가안).
// 버튼은 처음부터 눌린다. 화면을 누르면 글까지 건너뛰고, 다시 누르면 전투로 간다.
import React, { useEffect, useRef, useState } from 'react';
import sunset from '../../../assets/melee/bg-gate-sunset.webp';
import { enemyAtlasUrl } from '../art/encounter-assets.js';
import { ENTRANCE_END, entranceSounds, nameAt, paintEntrance } from '../art/boss-entrance.js';
import { usePaintedCut } from './painted-cut.js';
import { finishSpeech } from './Speech.jsx';
import { Resonance, StoryVoice } from './StoryVoice.jsx';
import './boss-entrance.css';

const SAFETY = 2600; // 그림이 늦거나 못 와도 글과 길은 막히지 않는다

function Scene({ enemy, art, fighter, told, onPaint, onSound }) {
  const hero = useRef({}), redraw = useRef(null);
  useEffect(() => {
    let alive = true;
    import('../art/cast.js').then(async ({ castArt, castCell, castSheets }) => {
      const art = castArt(fighter), sheets = await castSheets(art, ['hero-ready', 'hero-idle-a']);
      if (!alive) return;
      hero.current = { hero: (pose, ms) => { const cel = castCell(art, pose, ms); return { ...cel, image: sheets[cel.sheet] }; } };
      redraw.current?.();
    }).catch(() => {});
    return () => { alive = false; };
  }, [fighter]);
  // 멈춘 그림(움직임 줄이기)은 스스로 다시 그리지 않는다
  useEffect(() => {
    const again = () => redraw.current?.();
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, []);
  const settled = nameAt(enemy) + 700;
  const paint = (g, image, ground, time) => {
      const c = g.canvas, box = c.getBoundingClientRect();
      const height = Math.min(540, Math.round(box.height * Math.min(2, window.devicePixelRatio || 1))) || 270;
      const width = Math.round(height * box.width / box.height) || 480;
      if (c.width !== width || c.height !== height) { c.width = width; c.height = height; }
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      redraw.current = still ? () => paint(g, image, ground, time) : null;
      return paintEntrance(g, { id: enemy, image, ground, time: told ? Math.max(time, settled) : time, ...hero.current, still });
  };
  const surface = usePaintedCut({
    source: enemyAtlasUrl(enemy), plate: art, end: ENTRANCE_END, poster: settled, rate: 30,
    sounds: told ? [] : entranceSounds(enemy), onSound, onPaint, paint,
  });
  return <canvas ref={surface} className="boss-entrance-scene" width={960} height={540} aria-hidden="true" />;
}

export function BossEntrance({ cut, art, fighter, ego = false, onDone, onSound, children }) {
  const dialog = useRef(null), go = useRef(null);
  const [reduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [painted, setPainted] = useState(false);
  const [told, setTold] = useState(reduced);
  useEffect(() => {
    const el = dialog.current;
    if (el.showModal) el.showModal();
    else el.open = true;
    go.current?.focus({ preventScroll: true });
    return () => el.close?.();
  }, []);
  useEffect(() => {
    if (told) return undefined;
    const id = setTimeout(() => setTold(true), painted ? nameAt(cut.enemy) : SAFETY);
    return () => clearTimeout(id);
  }, [told, painted, cut.enemy]);
  const wait = told ? 0 : nameAt(cut.enemy) + SAFETY;
  const place = cut.enemy === 'BELL-B01' && !ego ? sunset : art; // 이어질 전투와 같은 장소
  const tap = e => {
    if (e.target.closest('button')) return;
    if (told && finishSpeech(e.target)) return;
    const text = e.target.closest('.boss-entrance-text');
    if (text && text.scrollHeight > text.clientHeight) return;
    if (told) onDone(); else setTold(true);
  };
  return <dialog ref={dialog} className="world-stop-cut boss-entrance" data-enemy={cut.enemy} data-told={told}
    aria-modal="true" aria-labelledby="world-stop-title" onCancel={e => { e.preventDefault(); setTold(true); }} onClick={tap}>
    <Scene enemy={cut.enemy} art={place} fighter={fighter} told={told} onSound={onSound} onPaint={() => setPainted(true)} />
    <section className="world-cut-text boss-entrance-text" tabIndex={0} aria-labelledby="world-stop-title" data-recital="">
      <p className="world-cut-kicker">{cut.kicker}</p>
      <h2 id="world-stop-title" className="story-heading">{cut.title}</h2>
      {/* 카메라가 멈추기 전에는 말하지 않는다. 멈추면(또는 건너뛰면) 새로 시작한다. */}
      <div key={String(told)} className="boss-entrance-words">
        {cut.lines?.map(line => <p key={line} className="world-cut-line">{line}</p>)}
        {cut.narration && <p className="world-cut-line">{cut.narration}</p>}
        {cut.speech && <StoryVoice className="world-cut-speech" who={cut.speaker} portrait delay={wait + 700}>“{cut.speech}”</StoryVoice>}
        {cut.reply && (cut.reply[0]
          ? <StoryVoice className="world-cut-reply" who={cut.reply[0]} portrait delay={wait + 1500}>“{cut.reply[1]}”</StoryVoice>
          : <p className="world-cut-line world-cut-gesture"><Resonance>{cut.reply[1]}</Resonance></p>)}
      </div>
    </section>
    <nav className="world-cut-nav boss-entrance-nav">
      {children}
      {cut.stake && <span className="world-at-stake boss-entrance-stake"><small>이기면</small> {cut.stake}</span>}
      <button type="button" ref={go} className="world-cut-next" onClick={onDone}>맞선다</button>
    </nav>
  </dialog>;
}
