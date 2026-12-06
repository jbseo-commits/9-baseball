import React, { useEffect, useRef } from 'react';
import { gatePracticeTasks, GATE_LESSONS } from '../campaign/gate-prologue.js';
import { ZONES } from '../engine/zones.js';

export function GateGuide({ index, analysis, at }) {
  const lesson = GATE_LESSONS[index];
  return (
    <aside className="gate-guide" aria-label="이번 관문 훈련" style={at ? { left: at.left, width: at.width } : undefined}>
      <div className="gate-guide-heading"><span>{index + 1} / {GATE_LESSONS.length}</span><h2>{lesson.title}</h2></div>
      <p>{lesson.cue}</p>
      <ol>
        {gatePracticeTasks(index, analysis).map((item) => (
          <li key={item.text} className={item.done ? 'is-done' : ''}>
            <span aria-hidden="true">{item.done ? '✓' : '·'}</span> {item.text}
            {item.done && <span className="gate-sr-only"> 완료</span>}
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function GatePracticeResult({ index, report, onNext, onRetry, onSkip }) {
  const primary = useRef(null);
  const lesson = GATE_LESSONS[index];
  const title = report.passed ? '화살을 받아냈다' : '다시 사선을 읽는다';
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
