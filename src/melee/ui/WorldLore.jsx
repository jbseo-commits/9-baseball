import React, { useEffect, useRef, useState } from 'react';
import worldUrl from '../../../assets/melee/world-route.webp';
import bellUrl from '../../../assets/melee/premiere/bell-gate-wide.webp';
import { backdrops, enemyAtlasUrl } from '../art/encounter-assets.js';
import { WORLD_INTRO } from '../campaign/world-lore.js';
import './world-lore.css';

const ART = { map: worldUrl, bell: bellUrl, kiln: backdrops.kiln, road: backdrops.grave, gate: backdrops.gate };
const REGION_ART = { BELL: backdrops.gate, KILN: backdrops.kiln, ASH: backdrops.ash };

/** The opening: five painted places, one or two lines each. Tap to go on; skip at any time. */
export function WorldIntro({ onDone }) {
  const [slide, setSlide] = useState(0);
  const next = useRef(null);
  const last = slide === WORLD_INTRO.length - 1;
  const { art, kicker, lines } = WORLD_INTRO[slide];
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [slide]);
  const advance = () => (last ? onDone() : setSlide(slide + 1));
  return <main className="world-cut world-intro" data-slide={slide} onClick={(e) => { if (!e.target.closest('button')) advance(); }}>
    <div key={slide} className="world-cut-art" style={{ backgroundImage: `url(${ART[art]})` }} aria-hidden="true" />
    <div className="world-cut-shade" aria-hidden="true" />
    <section key={`t${slide}`} className="world-cut-text" aria-live="polite">
      <p className="world-cut-kicker">{kicker}</p>
      {lines.map((line, i) => <p key={line} className="world-cut-line" style={{ '--i': i }}>{line}</p>)}
    </section>
    <nav className="world-cut-nav">
      <span className="world-cut-dots" aria-label={`${slide + 1} / ${WORLD_INTRO.length}`}>{WORLD_INTRO.map((_, i) => <i key={i} data-on={i <= slide} />)}</span>
      <button type="button" className="world-cut-skip" onClick={onDone}>건너뛰기</button>
      <button type="button" ref={next} className="world-cut-next" onClick={advance}>{last ? '시작' : '다음'}</button>
    </nav>
  </main>;
}

export function EnemyStill({ enemy, className = 'world-cut-enemy' }) {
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
    };
    img.src = url;
  }, [enemy]);
  return <canvas ref={canvas} className={className} width={160} height={160} aria-hidden="true" />;
}

/** The cut a stop opens with: an act's region, or its boss. */
export function StopCut({ cut, regionId, onDone }) {
  const go = useRef(null);
  useEffect(() => { go.current?.focus({ preventScroll: true }); }, []);
  const art = REGION_ART[regionId] ?? backdrops.gate;
  return <div className="world-cut world-stop-cut" role="dialog" aria-modal="true" aria-labelledby="world-stop-title"
    data-kind={cut.enemy ? 'boss' : 'region'} onClick={(e) => { if (!e.target.closest('button')) onDone(); }}>
    <div className="world-cut-art" style={{ backgroundImage: `url(${art})` }} aria-hidden="true" />
    <div className="world-cut-shade" aria-hidden="true" />
    {cut.enemy && <EnemyStill enemy={cut.enemy} />}
    <section className="world-cut-text">
      <p className="world-cut-kicker">{cut.kicker}</p>
      <h2 id="world-stop-title">{cut.title}</h2>
      {cut.lines?.map((line, i) => <p key={line} className="world-cut-line" style={{ '--i': i }}>{line}</p>)}
      {cut.narration && <p className="world-cut-line" style={{ '--i': 0 }}>{cut.narration}</p>}
      {cut.speech && <p className="world-cut-line world-cut-speech" style={{ '--i': 1 }}>“{cut.speech}”</p>}
      {cut.goal && <div className="world-cut-goal" style={{ '--i': cut.lines?.length ?? 2 }}>
        <p><b>{cut.kicker.split(' · ')[0]} 목표 · {cut.goal.goal}</b>{cut.goal.why}</p>
        {cut.goal.voice && <p className="world-cut-voice"><span>{cut.goal.voice[0]}</span>“{cut.goal.voice[1]}”</p>}
      </div>}
      {cut.stake && <p className="world-cut-goal world-cut-stake" style={{ '--i': 2 }}><b>이기면</b>{cut.stake}</p>}
    </section>
    <nav className="world-cut-nav">
      <button type="button" ref={go} className="world-cut-next" onClick={onDone}>{cut.enemy ? '맞선다' : '들어간다'}</button>
    </nav>
  </div>;
}
