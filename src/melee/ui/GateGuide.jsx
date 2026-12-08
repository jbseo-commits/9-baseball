import React, { useEffect, useRef } from 'react';
import { gatePracticeTasks, gateLessons } from '../campaign/gate-prologue.js';
import { ZONES } from '../engine/zones.js';

export function GateGuide({ index, fighter, analysis, at }) {
  const lesson = gateLessons(fighter)[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const next = tasks.find((item) => !item.done);
  return (
    <aside className="gate-guide" aria-label="지금의 행동" style={at ? { left: at.left, width: at.width } : undefined}>
      <div className="gate-guide-heading"><span>관문</span><h2>{lesson.title}</h2></div>
      <p>{lesson.cue}</p>
      <p className="gate-next-action" role="status">{next ? next.text : '준비됐다. 결정을 눌러 실행한다.'}</p>
      <details className="gate-guide-details"><summary>조작 도움</summary><ol>
        {tasks.map((item) => (
          <li key={item.text} className={item.done ? 'is-done' : ''}>
            <span aria-hidden="true">{item.done ? '✓' : '·'}</span> {item.text}
            {item.done && <span className="gate-sr-only"> 완료</span>}
          </li>
        ))}
      </ol></details>
    </aside>
  );
}

export function GatePracticeResult({ index, fighter, report, onNext, onRetry, onSkip }) {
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
          <button type="button" className="gate-plain-button" onClick={onSkip}>지도 바로 가기</button>
        </div>
      </div>
    </section>
  );
}
