import React, { useEffect, useRef, useState } from 'react';
import { gatePracticeTasks, gateLessons } from '../campaign/gate-prologue.js';
import ParryReel from './ParryReel.jsx';
import { ZONES } from '../engine/zones.js';

// The precise parry is the game's core idea and the hardest to guess from a card: the first lesson that hands it over
// stops once to say what it is (shown once per session, and reopenable from the guide).
const preciseTaught = new Set();
export const PRECISE_POINTS = [
  ['일반 가드', '일반탄을 막고 일정 확률로 쳐냅니다.'],
  ['정밀 받기', '한 칸에 온 화살을 반드시 쳐냅니다. 한 턴에 한 장만 놓을 수 있습니다.'],
  ['붉은 관통탄', '일반 가드는 피해를 줄이고, 정밀 받기는 피해 없이 쳐냅니다.'],
  ['돌파와 일섬', '원·중거리에선 한 발도 맞지 않고 패링하면 예약한 돌파가 나갑니다. 밀착에선 일섬을 예약하고 패링하세요.'],
];
export const firstPreciseLesson = (fighter) => gateLessons(fighter).findIndex((l) => l.hand.includes('precise'));

// Each playable lesson puts the precise shot first. Reopening the insert
// later must use that exchange's target, including the red piercing arrow.
export function preciseExample(lesson) {
  const shot = lesson.shots[0];
  return { zone: Number(Object.keys(shot.weights)[0]), piercing: shot.profile === 'heavy' };
}

export function PreciseLesson({ fighter = 'hero', index = firstPreciseLesson(fighter), onClose }) {
  const example = preciseExample(gateLessons(fighter)[index]);
  const points = fighter === 'liv' ? [...PRECISE_POINTS.slice(0, 3),
    ['돌파와 가시 휩쓸기', '맞지 않고 패링하면 예약한 돌파가 나갑니다. 밀착에선 가슴에 자루 가로막기와 정밀 받기를 겹치고 가시 휩쓸기+를 예약하세요.']] : PRECISE_POINTS;
  const modal = useRef(null);
  useEffect(() => {
    const d = modal.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={modal} className="gate-precise-lesson" aria-labelledby="gate-precise-title"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <div>
        <section>
          <h2 id="gate-precise-title">정밀 받기 · 한 칸의 반격</h2>
          <ParryReel fighter={fighter} {...example} />
        </section>
        <ol>{points.map(([head, text]) => <li key={head}><b>{head}</b> {text}</li>)}</ol>
        <button type="button" onClick={onClose}>알겠다</button>
      </div>
    </dialog>
  );
}

export function GateGuide({ index, fighter, analysis, at }) {
  const lesson = gateLessons(fighter)[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const next = tasks.find((item) => !item.done);
  const teaches = index === firstPreciseLesson(fighter);
  const [teaching, setTeaching] = useState(() => teaches && !preciseTaught.has(fighter));
  const close = () => { preciseTaught.add(fighter); setTeaching(false); };
  return (<>
    {teaching && <PreciseLesson fighter={fighter} index={index} onClose={close} />}
    <aside className="gate-guide" aria-label="지금의 행동" style={at ? { left: at.left, width: at.width } : undefined}>
      <div className="gate-guide-heading"><span>관문</span><h2>{lesson.title}</h2></div>
      <p>{lesson.cue}</p>
      <p className="gate-next-action" role="status">{next ? next.text : '준비됐다. 결정을 눌러 실행한다.'}</p>
      {lesson.hand.includes('precise') && <button type="button" className="gate-precise-again" onClick={() => setTeaching(true)}>정밀 받기란?</button>}
      <details className="gate-guide-details"><summary>조작 도움</summary><ol>
        {tasks.map((item) => (
          <li key={item.text} className={item.done ? 'is-done' : ''}>
            <span aria-hidden="true">{item.done ? '✓' : '·'}</span> {item.text}
            {item.done && <span className="gate-sr-only"> 완료</span>}
          </li>
        ))}
      </ol></details>
    </aside>
  </>);
}

export function GatePracticeResult({ index, fighter, report, onNext, onRetry, onSkip, exitLabel = '지도' }) {
  const primary = useRef(null);
  const lesson = gateLessons(fighter)[index];
  const title = report.passed ? '공방을 넘겼다' : '아직, 닿지 못했다';
  const hit = report.shots.find((shot) => shot.kind === 'hit');
  useEffect(() => { primary.current?.focus(); }, []);
  return (
    <section className="gate-practice-result" role="dialog" aria-modal="true" aria-labelledby="gate-result-title">
      <div>
        <h2 id="gate-result-title">{title}</h2>
        <p>{hit && `${ZONES[hit.zone].name}에 ${hit.playerDamage} 피해를 입었습니다. `}{report.passed ? lesson.pass : lesson.retry}</p>
        <div className="gate-result-actions">
          <button type="button" ref={primary} onClick={report.passed ? onNext : onRetry}>
            {report.passed ? '다음 장면' : '이 장면 다시'}
          </button>
          <button type="button" className="gate-plain-button" onClick={onSkip}>{exitLabel}</button>
        </div>
      </div>
    </section>
  );
}
