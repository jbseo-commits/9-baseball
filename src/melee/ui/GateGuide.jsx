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
  const quote = fighter === 'liv' ? '놈이 다음 화살을 꺼낼 때가 기회야.' : '시위를 다시 당기기 전에 들어간다.';
  const payoff = lesson.followup === 'hookReap'
    ? '같은 십자 안에서 서로 다른 두 부위를 막고 한 발을 튕기면 예약한 가시 휩쓸기가 나갑니다.'
    : lesson.secured ? '밀착했습니다. 일섬을 예약하고 한 발을 튕기면 종줄을 끊습니다.'
    : '돌파도 함께 예약하세요. 한 발도 맞지 않고 한 번 이상 튕기면 한 걸음 전진합니다.';
  const points = [
    ['정밀 받기', target + ' 한 칸을 짚으면 그곳에 오는 화살은 반드시 튕겨 냅니다. 한 턴에 한 장만 쓸 수 있어요.'],
    [example.piercing ? '붉은 관통탄' : '패링', example.piercing ? PRECISE_POINTS[2][1] : '튕겨 낸 화살은 사수에게 돌아갑니다. 일반 가드는 확률에 따라 튕깁니다.'],
    ['이번 턴', payoff],
  ];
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
          <Speech as="h2" who={fighter} id="gate-precise-title">{lesson.followup === 'hookReap' ? '한 발을 돌려주고 매듭을 걷는다' :
            lesson.distance === 'close' ? '마지막 한 발을 돌려준다' : quote}</Speech>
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
  const next = tasks.some(item => !item.done && !item.optional) && tasks.find(item => !item.done);
  const base = { tasks, cue: lesson.cue };
  if (!analysis.valid) return { ...base, text: analysis.errors[0] };
  if (!next) {
    const first = analysis.covers[0];
    let cue = lesson.cue;
    if (index === 0 && first && tasks.length === 1)
      cue = ZONES[first.zone].name + ' 중심 ' + first.cells.length + '칸 방어. 다시 누르면 회수합니다.';
    else if (analysis.move && analysis.connect && analysis.shots.length === 2)
      cue = '두 칸 연결 · 둘째 발 패링 ' + Math.round(analysis.shots[1].parry * 100) + '%';
    else if (analysis.move)
      cue = '한 발도 맞지 않고 튕겨 내면 전진합니다.';
    else if (lesson.followup === 'hookReap') cue = tasks.some(t => t.optional && !t.done)
      ? '한 발을 튕겨야 해. 정밀 받기를 보태면 확실해.'
      : '한 발은 꼭 튕겨. 단련한 휩쓸기는 기력 0.';
    else if (lesson.followup === 'ironPoint') cue = '밀착에서 정밀 패링하면 예약한 철야 찌르기가 나갑니다.';
    else if (analysis.finisher) cue = '밀착에서 패링하면 예약한 일섬이 나갑니다.';
    const result = analysis.move && analysis.moveChance != null ? '돌파 ' + Math.round(analysis.moveChance * 100) + '%' : '준비 완료';
    return { ...base, cue, text: result + ' → 결정', ready: true };
  }
  const placed = analysis.covers.find(c => c.kind === next.kind);
  const name = CARD_DEFS[next.kind]?.name;
  if (next.zone != null && placed) {
    const move = placed.source === selected;
    if (move && next.optional)
      return { ...base, cue: '정밀 받기가 ' + ZONES[placed.zone].name + '에 있어. 그쪽으론 안 와.',
        text: '가슴이나 복부를 눌러 옮기세요.', adjust: true };
    return { ...base, cue: name + ' · 지금은 ' + ZONES[placed.zone].name + ' 중심',
      text: move ? '몸의 ' + ZONES[next.zone].name + ' 칸으로 옮기세요.' : '카드를 ' + ZONES[next.zone].name + ' 칸으로 끌어 놓으세요.',
      focus: move ? null : next.kind, adjust: true };
  }
  if (index === 0 && tasks.length === 1 && next.zone != null) {
    return { ...base, focus: next.kind, text: name + ' 한 번 탭 · 자동 배치' };
  }
  let cue = lesson.cue;
  if (lesson.followup === 'hookReap' && next.kind === 'precise')
    cue = '한 발만 튕기면 돼. 확실히 하려면 정밀 받기도 써.';
  else if (next.kind === 'ironPoint') cue = '한 발을 튕기면 그 틈으로 찌른다.';
  else if (next.kind === 'hookReap') cue = '두 부위를 막고 한 발을 튕기면 쓸어 버릴 수 있어.';
  else if (next.kind === 'advance') cue = '한 발도 맞지 않고 튕기면 한 걸음 전진합니다.';
  else if (next.kind === 'finisher') cue = '밀착했으니, 튕겨 내는 순간 줄을 끊자.';
  else if (analysis.preciseZone != null && (next.zone == null || next.kind === 'assist')) {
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
      <Speech as="p" key={String(teaching)} who={fighter} live>{cue}</Speech>
      {lesson.note && <p className="gate-note">{lesson.note}</p>}
      <p className="gate-next-action" id="gate-step" role="status" data-step={adjust ? 'adjust' : ready ? 'ready' : 'choose'}>
        <b aria-hidden="true">{adjust ? '↺' : ready ? '✓' : '›'}</b> {text}
      </p>
      {lesson.hand.some(c => c.startsWith('precise')) && <button type="button" className="gate-precise-again" onClick={() => setTeaching(true)}>정밀 받기란?</button>}
      <details ref={help} className="gate-guide-details"><summary>조작 도움</summary><ol>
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
            <span>{fighterFor(fighter).name} · {index + 1}합</span>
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
