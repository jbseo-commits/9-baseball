import React, { useRef } from 'react';
import { DISTANCES, DISTANCE_LABEL } from '../engine/index.js';
import { prologueTitle } from '../campaign/gate-fighter-stories.js';
import { baseCounter } from './zone-forecast.js';
import { normalOdds } from './placement.js';
import { gateForecast } from './gate-forecast.js';
import menu from '../../../assets/melee/ui-fx/battle/menu.png';
import './gate-watch.css';

function GateVolley({ battle, analysis }) {
  const { line, result, cells, danger } = gateForecast(battle, analysis);
  return <div className="gate-volley" role="status" aria-atomic="true" data-clear={!danger || undefined}>
    <span className="gate-nine" aria-hidden="true">
      {cells.map((c, i) => <i key={i} data-ink={!c.threatened ? undefined :
        c.answered ? 'closed' : c.piercing ? 'pierce' : c.ground ? 'floor' : 'arrow'} />)}
    </span>
    <span><b>{line}</b><strong>{result}</strong></span>
  </div>;
}

// The exercises borrow a 1440×810 stage. Keep reading and touch targets
// at screen size even when the stage itself fits in a 320px portrait.
export function GateWatch({ battle, analysis, hero, enemy, controls, playing, onSkip, report }) {
  const panel = useRef(null);
  const odds = analysis && normalOdds(battle, analysis);
  const step = DISTANCES.indexOf(battle.distance);
  return (
    <div className="gate-watch">
      <header>
        {hero}
        <div className="gate-proximity" aria-label={'거리 ' + DISTANCE_LABEL[battle.distance]}>
          <b>{DISTANCE_LABEL[battle.distance]}</b>
          <span aria-hidden="true">{DISTANCES.map((d,i) => <i key={d} data-near={i <= step || undefined} />)}</span>
        </div>
        {analysis ? <GateVolley battle={battle} analysis={analysis} /> : <div className="gate-volley" />}
        {enemy}
        {!report && !playing && <button type="button" className="gate-options" aria-haspopup="dialog" aria-label="연습 메뉴"
          onClick={() => panel.current.showModal()}><img src={menu} alt="" /></button>}
      </header>
      {playing && <button type="button" className="gate-skip-turn" onClick={onSkip}>넘기기</button>}
      <dialog ref={panel} aria-label="연습 메뉴">
        <h2>{prologueTitle(battle.player.fighter)}</h2>
        <p>{DISTANCE_LABEL[battle.distance]} · 기본 반격 {baseCounter(battle)}
          {!!odds?.length && <> · 일반 패링 {Math.min(...odds)}{Math.min(...odds) !== Math.max(...odds) && '–' + Math.max(...odds)}%</>}
        </p>
        <div>{controls}</div>
        <button type="button" onClick={() => panel.current.close()}>연습으로 돌아가기</button>
      </dialog>
    </div>
  );
}
