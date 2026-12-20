import React, { useEffect, useRef } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { readerOrder } from '../engine/ego.js';
import { EGO_LINES, egoOrdersFor, egoStirring, ORDER_LABEL, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
import './order-lesson.css';

const hints = {
  free: '스스로 판단', hold: '충동을 누른다', guard: '자만을 누른다', press: '망설임을 거둔다',
};

export function orderFeedback({ decision, order }) {
  if (decision.refused) return '거부 · ' + REFUSAL_LABEL[decision.refused.reason];
  if (decision.held.length) return '따름 · ' + TENDENCY_LABEL[decision.held[0]] + ' 억제';
  if (order !== 'free') return '지금은 이 지시로 누를 버릇이 없다';
  return decision.active.length ? '스스로 판단 · ' + TENDENCY_LABEL[decision.active[0]] : '스스로 판단';
}

// An order suppresses a tendency, not a promise to move or to avoid injury.
export function orderVoice(fighter, lesson) {
  const liv = fighter === 'liv';
  if (!lesson.turns) return liv
    ? '저 사수의 줄이 팽팽해. 한 걸음만 더 가도 될까?'
    : '문 뒤에 사람이 있어. 저 화살쯤은 내가 받지.';
  const { refused, held, active } = lesson.decision;
  if (refused) return EGO_LINES[fighter][refused.reason] ?? EGO_LINES[fighter].slap;
  if (held.length) return EGO_LINES[fighter].obey;
  if (lesson.taken) return liv ? '아파. 다음 화살은 네가 먼저 봐 줘.' : '놓쳤군. 어디서 왔는지 봤나?';
  if (lesson.turns > 1) return liv ? '이제 저 문 너머에 누가 있는지 보러 가자.' : '내가 길을 열지. 다음 한 수는 네게 맡기겠다.';
  return liv ? EGO_LINES.liv[active[0]] ?? '활시위를 봐. 아직 안 풀렸어.' : '시위를 다시 당긴다. 이번엔 어쩔 셈이지?';
}

export default function OrderLesson({ battle, lesson, actions, onOrder, onExit }) {
  const dialog = useRef(null);
  const done = lesson.turns >= 2 || battle.phase !== 'plan';
  const fighter = battle.player.fighter;
  const signs = done ? [] : egoStirring(battle);
  const suggested = done ? null : readerOrder(battle, fighter);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    el.querySelector('[data-primary]')?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return <dialog ref={dialog} className="order-lesson" aria-labelledby="order-step" aria-describedby="order-explain"
    onCancel={event => { event.preventDefault(); onExit(); }}>
    <header className="order-portrait" data-person={fighter} data-reaction={lesson.decision?.refused ? 'refuse' : lesson.decision?.held.length ? 'trust' : 'watch'}>
      <img src={fighterPortrait(fighter, 'face')} alt="" />
      <h2 id="order-step">{fighter === 'liv' ? '리브' : '검은 검사'} <span>에고 지시 연습 · {done ? '두 합의 끝' : (lesson.turns + 1) + ' / 2'}</span></h2>
      <button type="button" onClick={onExit}>캐릭터 선택</button>
      <p>“{orderVoice(fighter, lesson)}”</p>
    </header>
    {lesson.turns > 0 && <p className="order-report">
      <b>{ORDER_LABEL[lesson.order]} → {orderFeedback(lesson)}</b>
      <span>받은 피해 {lesson.taken} · 준 피해 {lesson.dealt}</span>
    </p>}
    {done ? <>
      <p id="order-explain">실전에선 다음 합이 자동으로 이어진다. 조짐에 맞춰 지시를 바꾸자. 일치율 100%가 되면 그 전투 동안 버릇이 사라진다.</p>
      <div className="order-choices">
        <button type="button" onClick={actions.onAgain}>다시 연습</button>
        <button type="button" onClick={actions.onStory}>관문 이야기<small>직접 배치 연습</small></button>
        <button type="button" data-primary onClick={actions.onContinue}>{actions.saved ? '원정 이어하기' : '원정 덱 선택'}</button>
      </div>
    </> : <>
      <p id="order-explain">{lesson.turns === 0
        ? '전사가 직접 카드를 놓는다. 금빛 지시로 버릇을 눌러 보자. 거부할 수도 있다.'
        : lesson.order === 'free' ? '이번엔 금빛 지시를 내려 보자. 조짐이 바뀌면 알맞은 지시도 달라진다.' : '이번엔 ‘맡긴다’를 눌러 보자. 전사가 버릇대로 싸운다.'}</p>
      <p className="order-signs">{signs.length ? signs.map(n => <span key={n}><b>{TENDENCY_LABEL[n]}</b> {TENDENCY_DOES[n]}</span>) : '지금은 특별한 조짐이 없다.'}</p>
      <div className="order-choices">
        {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === (lesson.turns === 0 || lesson.order === 'free' ? suggested : 'free') || undefined}
          aria-label={ORDER_LABEL[key]} onClick={() => onOrder(key)}>
          {ORDER_LABEL[key]}<small>{hints[key]}</small>
        </button>)}
      </div>
    </>}
  </dialog>;
}
