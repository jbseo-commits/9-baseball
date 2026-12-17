import React, { useEffect, useRef, useState } from 'react';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import hero from '../../../assets/melee/portraits/hero.webp';
import { loadEncounter } from '../art/encounter-assets.js';
import { STRATEGIES } from '../engine/bots.js';
import { commitTurn, createBattle } from '../engine/index.js';
import { compileTurn } from '../stage/timeline.js';

const scenes = [
  { enemy: 'BELL-N01', backdrop: 'gate' },
  { enemy: 'KILN-E02', backdrop: 'kiln' },
  { enemy: 'TIDE-N01', backdrop: 'grave' },
];

export default function TitlePlayback() {
  const host = useRef(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStatus('still');
      return undefined;
    }
    const element = host.current;
    let live = true;
    let stage;
    let timer;
    let resume;
    const pause = (ms) => new Promise((resolve) => {
      resume = resolve;
      timer = setTimeout(resolve, ms);
    });
    function releaseStage() {
      // Pixi emits context loss when it disposes a canvas.
      const previous = stage;
      stage = null;
      previous?.destroy();
    }
    function stop() {
      live = false;
      clearTimeout(timer);
      resume?.();
      releaseStage();
    }
    function unavailable() {
      stop();
      setStatus('error');
    }

    async function cycle() {
      try {
        const { MeleeStage } = await import('../stage/stage.js');
        let index = 0;
        while (live) {
          if (index === 0) setStatus('loading'); // later scene changes keep the last picture instead of flashing a loading line
          const { enemy, backdrop } = scenes[index % scenes.length];
          const encounterAssets = await loadEncounter(enemy, backdrop);
          if (!live) break;
          const nextStage = new MeleeStage(element, { encounterAssets, reducedMotion: true, onCue: (cue) => {
            if (live && stage === nextStage && cue.type === 'contextLost') unavailable();
          } });
          stage = nextStage;
          await nextStage.init();
          if (!live) break;
          element.dataset.scene = enemy;
          let battle = createBattle(++index, { encounter: encounterAssets.encounter, startDistance: 'mid' });
          nextStage.showState(battle);
          setStatus('ready');
          await pause(900);
          for (let turn = 0; live && turn < 2 && battle.phase === 'plan'; turn++) {
            const next = commitTurn(battle, STRATEGIES.greedy(battle));
            await nextStage.play(compileTurn(next.events, { reducedMotion: true }), { speed: 1.35, paced: false });
            if (!live) break;
            battle = next.state;
            nextStage.showState(battle);
          }
          if (!live) break;
          await pause(850);
          if (!live) break;
          releaseStage();
        }
      } catch {
        if (live) unavailable();
      }
    }
    cycle();
    return stop;
  }, [attempt]);

  return <>
    <div className="premiere-preview-frame" data-status={status} aria-hidden="true">
      <div className="premiere-preview-still">
        <img className="premiere-preview-hero" src={hero} alt="" />
        <img className="premiere-preview-archer" src={archer} alt="" />
      </div>
      <div ref={host} className="premiere-attract" />
    </div>
    {status === 'loading' && <p className="premiere-preview-message" role="status">전투 시연을 불러오는 중…</p>}
    {status === 'still' && <p className="premiere-preview-message">모션 감소 설정으로 전투 장면을 정지 화면으로 표시합니다.</p>}
    {status === 'error' && <p className="premiere-preview-message" role="status"><span>전투 시연을 불러오지 못했습니다.</span> <button type="button" className="premiere-preview-button" onClick={() => { setStatus('loading'); setAttempt((n) => n + 1); }}>다시 시도</button></p>}
  </>;
}
