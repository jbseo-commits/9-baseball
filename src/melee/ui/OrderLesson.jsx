import React, { useEffect, useRef } from 'react';
import { readerOrder } from '../engine/ego.js';
import { egoOrdersFor, egoStirring, ORDER_LABEL, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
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
    <header>
      <h2 id="order-step">에고 지시 연습 <span>{done ? '두 합의 끝' : (lesson.turns + 1) + ' / 2'}</span></h2>
      <button type="button" onClick={onExit}>캐릭터 선택</button>
    </header>
    {lesson.turns > 0 && <p className="order-report">
      <b>{ORDER_LABEL[lesson.order]} → {orderFeedback(lesson)}</b>
      <span>받은 피해 {lesson.taken} · 준 피해 {lesson.dealt}</span>
    </p>}
    {done ? <>
      <p id="order-explain">실전에서는 기다려 주지 않는다. 조짐이 보이면 지시를 바꿔라. 일치율이 100%가 되면 그 전투 동안 버릇이 사라진다.</p>
      <div className="order-choices">
        <button type="button" onClick={actions.onAgain}>다시 연습</button>
        <button type="button" onClick={actions.onStory}>관문 이야기<small>직접 배치 연습</small></button>
        <button type="button" data-primary onClick={actions.onContinue}>{actions.saved ? '원정 이어하기' : '원정 덱 선택'}</button>
      </div>
    </> : <>
      <p id="order-explain">{lesson.turns === 0
        ? '카드는 전사가 놓는다. 조짐에 맞는 금빛 지시를 눌러 보자. 거부할 수도 있다.'
        : '이번엔 ‘맡긴다’를 눌러 보자. 전사가 버릇대로 싸운다.'}</p>
      <p className="order-signs">{signs.length ? signs.map(n => <span key={n}><b>{TENDENCY_LABEL[n]}</b> {TENDENCY_DOES[n]}</span>) : '지금은 특별한 조짐이 없다.'}</p>
      <div className="order-choices">
        {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === (lesson.turns === 0 ? suggested : 'free') || undefined}
          aria-label={ORDER_LABEL[key]} onClick={() => onOrder(key)}>
          {ORDER_LABEL[key]}<small>{hints[key]}</small>
        </button>)}
      </div>
    </>}
  </dialog>;
}
