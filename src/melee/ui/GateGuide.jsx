import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gatePracticeTasks, gateLessons } from '../campaign/gate-prologue.js';
import ParryReel from './ParryReel.jsx';
import { CARD_DEFS } from '../engine/content.js';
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

// One source for the lit card, the spoken hint, and the condition checked on commit.
export function gateGuidance(index, fighter, analysis, selected) {
  const lesson = gateLessons(fighter)[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const next = tasks.find(item => !item.done);
  const base = { tasks, cue: lesson.cue };
  if (!analysis.valid) return { ...base, text: analysis.errors[0] };
  if (!next) {
    const first = analysis.covers[0];
    let cue = lesson.cue;
    if (index === 0 && first && tasks.length === 1)
      cue = ZONES[first.zone].name + ' 중심 · ' + first.cells.length + '칸 방어. 같은 카드를 누르면 회수합니다.';
    else if (analysis.move && analysis.connect)
      cue = '두 칸 연결 · 첫 발 패링 준비';
    else if (analysis.move)
      cue = '한 발도 맞지 않고 패링하면 전진합니다.';
    const result = analysis.move && analysis.moveChance != null ? '돌파 ' + Math.round(analysis.moveChance * 100) + '%' : '준비 완료';
    return { ...base, cue, text: result + ' → 결정', ready: true };
  }
  const placed = analysis.covers.find(c => c.kind === next.kind);
  const name = CARD_DEFS[next.kind]?.name;
  if (next.zone != null && placed) {
    const move = placed.source === selected;
    return { ...base, cue: name + ' · 지금은 ' + ZONES[placed.zone].name + ' 중심',
      text: move ? '몸의 ' + ZONES[next.zone].name + ' 칸으로 옮기세요.' : '카드를 ' + ZONES[next.zone].name + ' 칸으로 끌어 놓으세요.',
      focus: move ? null : next.kind, adjust: true };
  }
  if (index === 0 && tasks.length === 1 && next.zone != null) {
    return { ...base, focus: next.kind, text: name + ' 탭 → 추천 칸에 배치' };
  }
  let cue = lesson.cue;
  if (analysis.preciseZone != null && (next.zone == null || next.kind === 'assist')) {
    const lock = analysis.connect ? '두 칸 연결' : next.kind === 'assist' ? '다음 발 방어' : '한 칸 확정';
    cue = ZONES[analysis.preciseZone].name + ' 패링 준비 · ' + lock;
  }
  return { ...base, cue, text: next.text, focus: next.kind };
}

export function GateGuide({ index, fighter, guidance, effects, at }) {
  const lesson = gateLessons(fighter)[index];
  const { tasks, cue, text, ready, adjust } = guidance;
  const help = useRef(null);
  // Resume the live instruction when an action changes the next task, even if
  // the last item of the compact help list was scrolled into view.
  useLayoutEffect(() => {
    help.current.open = false;
    help.current.closest('.gate-guide').scrollTop = 0;
  }, [text, cue]);
  const teaches = index === firstPreciseLesson(fighter);
  const [teaching, setTeaching] = useState(() => teaches && !preciseTaught.has(fighter));
  const close = () => { preciseTaught.add(fighter); setTeaching(false); };
  return (<>
    {teaching && <PreciseLesson fighter={fighter} index={index} onClose={close} />}
    <aside className="gate-guide" aria-label="지금의 행동" style={at ? { left: at.left, width: at.width } : undefined}>
      <div className="gate-guide-heading"><span>{index + 1}/{gateLessons(fighter).length}합</span><h2>{lesson.title}</h2></div>
      <p>{cue}</p>
      <p className="gate-next-action" id="gate-step" role="status" data-step={adjust ? 'adjust' : ready ? 'ready' : 'choose'}>
        <b aria-hidden="true">{adjust ? '↺' : ready ? '✓' : '›'}</b> {text}
      </p>
      {lesson.hand.includes('precise') && <button type="button" className="gate-precise-again" onClick={() => setTeaching(true)}>정밀 받기란?</button>}
      <details ref={help} className="gate-guide-details"><summary>조작 도움</summary><ol>
        {tasks.map((item) => (
          <li key={item.text} className={item.done ? 'is-done' : ''}>
            <span aria-hidden="true">{item.done ? '✓' : '·'}</span> {item.text}
            {item.done && <span className="gate-sr-only"> 완료</span>}
          </li>
        ))}
        {effects.map(effect => <li key={effect.key}>{effect.text}</li>)}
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
        {!report.passed && <p className="gate-missed">
          <b>{hit ? ZONES[hit.zone].name + ' 피격 · 피해 ' + hit.playerDamage : '피해 없이 방어'}</b>
          {report.missing && '　빠진 행동 · ' + report.missing}
        </p>}
        <p>{report.passed ? lesson.pass : lesson.retry}</p>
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
