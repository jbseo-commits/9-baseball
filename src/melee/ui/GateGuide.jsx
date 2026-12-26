import { Speech } from './Speech.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gatePracticeTasks, gateLessons } from '../campaign/gate-prologue.js';
import ParryReel from './ParryReel.jsx';
import { CARD_DEFS } from '../engine/content.js';
import { ZONES } from '../engine/zones.js';
import { fighterFor } from '../engine/fighters.js';
import { fighterPortrait, paintedCard } from '../art/premiere.js';
import { gateRetry } from './gate-retry.js';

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
  const lesson = gateLessons(fighter)[index];
  const example = preciseExample(lesson);
  const target = ZONES[example.zone].name;
  // 한 문장이면 된다. 나머지는 그림이 보여 주고, 더 궁금한 사람은 지침서에서 읽는다
  const follow = lesson.followup ? '튕기고 나면 틈이 생겨요.' : lesson.secured ? '튕기면 바로 줄을 끊어요.' : '튕기고 나면 한 걸음 다가가요.';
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
          <h2 id="gate-precise-title">화살을 튕겨 내는 법</h2>
          <ParryReel fighter={fighter} {...example} />
        </section>
        <p className="gate-precise-plain">‘정밀 받기’ 카드를 누르면 {target}에 오는 화살을 꼭 튕겨 내요. {follow}</p>
        <button type="button" onClick={onClose}>해 볼게요</button>
      </div>
    </dialog>
  );
}

// One source for the lit card, the spoken hint, and the condition checked on commit.
export function gateGuidance(index, fighter, analysis, selected) {
  const lesson = gateLessons(fighter)[index];
  const tasks = gatePracticeTasks(index, analysis, fighter);
  const next = tasks.some(item => !item.done && !item.optional) && tasks.find(item => !item.done);
  const base = { tasks, cue: lesson.cue };
  if (!analysis.valid) return { ...base, text: analysis.errors[0] };
  if (!next) return { ...base, cue: !analysis.move ? '좋아. 준비됐어.' : fighter === 'liv' ? '좋아. 튕겨 내면 한 걸음 다가갈게.' : '좋아. 튕겨 내면 한 걸음 다가간다.', text: '이제 ‘결정’을 누르세요', ready: true };
  const placed = analysis.covers.find(c => c.kind === next.kind);
  const name = NAMES[next.kind] ?? CARD_DEFS[next.kind]?.name;
  if (next.zone != null && placed) {
    const move = placed.source === selected;
    return { ...base, cue: '지금은 ' + ZONES[placed.zone].name + particle(ZONES[placed.zone].name) + ' 막고 있어.',
      text: move ? '몸에서 ' + (next.optional ? '가슴이나 복부' : ZONES[next.zone].name) + ' 칸을 누르세요' : '‘' + name + '’ 카드를 ' + ZONES[next.zone].name + ' 칸으로 끌어 놓으세요',
      focus: move ? null : next.kind, adjust: true };
  }
  // 빛나는 카드를 하나씩 누르면 알맞은 자리에 놓인다. 그것만 말한다
  return { ...base, text: name ? '빛나는 ‘' + name + '’ 카드를 누르세요' : next.text, focus: next.kind };
}
const NAMES = { advance: '돌파', finisher: '일섬' };
const particle = word => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를');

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
      <div className="gate-guide-heading"><span>{index + 1}/{gateLessons(fighter).length}</span><h2>{lesson.title}</h2></div>
      <Speech as="p" key={String(teaching)} who={fighter} live>{cue}</Speech>
      <p className="gate-next-action" id="gate-step" role="status" data-step={adjust ? 'adjust' : ready ? 'ready' : 'choose'}>
        <b aria-hidden="true">{adjust ? '↺' : ready ? '✓' : '›'}</b> {text}
      </p>
      {lesson.hand.some(c => c.startsWith('precise')) && <button type="button" className="gate-precise-again" onClick={() => setTeaching(true)}>튕겨 내는 법</button>}
      <details ref={help} className="gate-guide-details"><summary>자세히</summary><ol>
        {tasks.map((item) => (
          <li key={item.text} className={item.done ? 'is-done' : ''}>
            <span aria-hidden="true">{item.done ? '✓' : '·'}</span> {item.optional && '선택 · '}{item.text}
            {item.done && <span className="gate-sr-only"> 완료</span>}
          </li>
        ))}
        {lesson.note && <li className="gate-note">{lesson.note}</li>}
        {effects.map(effect => <li key={effect.key}>{effect.text}</li>)}
      </ol></details>
    </aside>
  </>);
}

// Successful attempts go straight to the next camera cue in App.
export function GatePracticeResult({ index, fighter, report, onRetry, onSkip, exitLabel = '지도' }) {
  const modal = useRef(null);
  const primary = useRef(null);
  const lesson = gateLessons(fighter)[index];
  const retry = gateRetry(lesson, fighter, report);
  const art = report.remedy?.kind && paintedCard(fighter, report.remedy.kind);
  useEffect(() => {
    const d = modal.current;
    d.showModal();
    primary.current?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog ref={modal} data-speaker={fighter} className="gate-practice-result" aria-labelledby="gate-result-title" aria-describedby="gate-missed gate-remedy"
      onCancel={event => { event.preventDefault(); onRetry(); }}>
      <div>
        <header>
          <img src={fighterPortrait(fighter, 'face')} alt="" />
          <div>
            <span>{fighterFor(fighter).name} · {index + 1}번째 화살</span>
            <Speech as="h2" who={fighter} id="gate-result-title">“{retry.line}”</Speech>
          </div>
        </header>
        <div className="gate-remedy">
          {art && <img src={art} alt="" />}
          <div>
            <p className="gate-missed" id="gate-missed">
              <b data-hit={retry.hit || undefined}>{retry.outcome}</b>
            </p>
            <p id="gate-remedy">{retry.instruction}</p>
          </div>
        </div>
        <div className="gate-result-actions">
          <button type="button" ref={primary} onClick={onRetry}>이 장면 다시</button>
          <button type="button" className="gate-plain-button" onClick={onSkip}>{exitLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
