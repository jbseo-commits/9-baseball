import React, { useEffect, useRef, useState } from 'react';
import { gatePracticeTasks, gateLessons } from '../campaign/gate-prologue.js';
import { ZONES } from '../engine/zones.js';

// The precise parry is the game's core idea and the hardest to guess from a card: the first lesson that hands it over
// stops once to say what it is (shown once per session, and reopenable from the guide).
const preciseTaught = new Set();
export const PRECISE_POINTS = [
  ['일반 가드의 패링은 확률', '가드 범위 안의 일반 화살은 막습니다. 패링에 성공하면 화살을 쳐내 반격합니다.'],
  ['정밀 받기는 확정', '한 칸만 가리는 대신, 그 칸으로 온 화살은 반드시 쳐냅니다. 쳐내면 사수에게 반격 피해가 들어갑니다.'],
  ['붉은 화살', '붉은 관통탄은 일반 가드로 피해를 줄일 수 있습니다. 정밀 받기로 쳐내면 피해가 없습니다.'],
  ['앞으로 가는 조건', '돌파는 한 발도 맞지 않고 한 번 이상 패링해야 발동합니다. 일섬은 밀착에서 패링하면 발동합니다.'],
];
export const firstPreciseLesson = (fighter) => gateLessons(fighter).findIndex((l) => l.hand.includes('precise'));

export function PreciseLesson({ onClose }) {
  const ok = useRef(null);
  useEffect(() => { ok.current?.focus(); }, []);
  return (
    <section className="gate-precise-lesson" role="dialog" aria-modal="true" aria-labelledby="gate-precise-title">
      <div>
        <p className="gate-precise-kicker">새 카드</p>
        <h2 id="gate-precise-title">정밀 받기 — 확실하게 쳐내는 한 칸</h2>
        <div className="gate-precise-compare" aria-hidden="true">
          <figure><i className="is-row" /><figcaption>넓은 가드<br /><small>3칸 · 패링 확률</small></figcaption></figure>
          <span>vs</span>
          <figure><i className="is-point" /><figcaption>정밀 받기<br /><small>1칸 · 패링 확정</small></figcaption></figure>
        </div>
        <ol>{PRECISE_POINTS.map(([head, text]) => <li key={head}><b>{head}</b> {text}</li>)}</ol>
        <p className="gate-precise-rule">한 턴에 한 장만 놓을 수 있습니다. 화살이 올 칸에 정확히 놓으세요.</p>
        <button type="button" ref={ok} onClick={onClose}>알겠다</button>
      </div>
    </section>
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
    {teaching && <PreciseLesson onClose={close} />}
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
