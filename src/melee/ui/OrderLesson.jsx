import React, { useEffect, useRef } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { readerOrder } from '../engine/ego.js';
import { EGO_LINES, egoOrdersFor, egoStirring, ORDER_LABEL, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
import './order-lesson.css';

const hints = {
  free: '버릇대로 싸운다', hold: '충동을 누른다', guard: '자만을 누른다', press: '망설임을 거둔다',
};

export function orderFeedback({ decision, order }) {
  if (decision.refused) return '거부 · ' + REFUSAL_LABEL[decision.refused.reason];
  if (decision.held.length) return '따름 · ' + TENDENCY_LABEL[decision.held[0]] + ' 억제';
  if (order !== 'free') return '해당하는 버릇 없음';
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
  if (lesson.turns > 1) return liv ? '기다리는 건 익숙해. 돌아오지 않는 배라도.' : '저 문이 열릴 때까진, 여기서 한 발도 못 물러서.';
  return liv ? EGO_LINES.liv[active[0]] ?? '활시위를 봐. 아직 안 풀렸어.' : '시위를 다시 당긴다. 이번엔 어쩔 셈이지?';
}

export default function OrderLesson({ battle, rounds, actions, onOrder, onExit }) {
  const dialog = useRef(null);
  const done = rounds.length > 0;
  const lesson = { ...rounds.at(-1), turns: rounds.length };
  const leftAlone = done && rounds.every(round => round.order === 'free');
  const proud = rounds.some(round => round.decision.refused?.reason === 'scorn');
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
      <h2 id="order-step">{fighter === 'liv' ? '리브' : '검은 검사'} <span>{done ? '복기 · 일치율 ' + Math.round(lesson.sync * 100) + '%' : '에고 지시 연습 · 두 합 자동 전투'}</span></h2>
      <button type="button" onClick={onExit}>캐릭터 선택</button>
      <p>“{orderVoice(fighter, lesson)}”</p>
    </header>
    {rounds.map((round, index) => <p className="order-report" key={index}>
      <b>{index + 1}합　{ORDER_LABEL[round.order]} → {orderFeedback(round)}</b>
      <span>받은 피해 {round.taken} · 준 피해 {round.dealt}</span>
    </p>)}
    {done ? <>
      <p id="order-explain">{leftAlone
        ? '‘맡긴다’는 버릇을 그대로 둬 일치율이 오르지 않습니다. ' + (fighter === 'liv' ? '머뭇거릴 땐 ‘몰아쳐’를 써 보세요.' : '자만할 땐 ‘굳혀’를 써 보세요.')
        : proud ? '검사는 멀쩡할 때 가드 한 장이면 충분하다고 고집합니다. 거부해도 지시는 유지됩니다.'
        : '조짐에 맞춰 지시를 바꿔 보세요. 일치율이 100%에 닿으면 그 전투 동안 버릇이 사라집니다.'}</p>
      <p className="order-memory"><b>기억의 단서</b> {fighter === 'liv' ? '리브는 누구를 기다렸을까?' : '검사는 문 뒤의 누구를 지키려 했을까?'} 말과 행동으로 짐작하고 원정 뒤 귀환록을 펼쳐 보세요.</p>
      <div className="order-choices">
        <button type="button" onClick={actions.onAgain}>다시 연습</button>
        <button type="button" onClick={actions.onStory}>관문 이야기<small>직접 배치 연습</small></button>
        <button type="button" data-primary onClick={actions.onContinue}>{actions.saved ? '원정 이어하기' : '원정 덱 선택'}</button>
      </div>
    </> : <>
      <div id="order-explain">
        <p><strong>셋 중 하나만 고르세요.</strong> 전사가 카드를 골라 두 합을 자동으로 싸웁니다.</p>
        <p>지시는 바꿀 때까지 유지됩니다. 실전은 ‘맡긴다’로 시작해요. 그대로 두면 일치율이 오르지 않습니다.</p>
      </div>
      <p className="order-signs">{signs.length ? signs.map(n => <span key={n}><b>{TENDENCY_LABEL[n]}</b> {TENDENCY_DOES[n]}</span>) : '지금은 특별한 조짐이 없다.'}</p>
      <div className="order-choices">
        {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === suggested || undefined}
          aria-label={ORDER_LABEL[key]} onClick={() => onOrder(key)}>
          {ORDER_LABEL[key]}<small>{hints[key]}</small>
        </button>)}
      </div>
    </>}
  </dialog>;
}
