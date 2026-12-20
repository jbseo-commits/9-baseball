import React, { useEffect, useRef } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { EGO_ORDERS, readerOrder, TENDENCIES } from '../engine/ego.js';
import { EGO_LINES, egoOrdersFor, egoStirring, ORDER_LABEL, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
import './order-lesson.css';

const hints = {
  free: '버릇대로 싸운다', hold: '충동을 누른다', guard: '자만을 누른다', press: '망설임을 거둔다',
};

export function orderFeedback({ decision, order }) {
  if (decision.refused) return '거부 · ' + REFUSAL_LABEL[decision.refused.reason];
  if (decision.held.length) return '따름 · ' + TENDENCY_LABEL[decision.held[0]] + ' 억제';
  if (order !== 'free') return decision.active.length ? TENDENCY_LABEL[decision.active[0]] + ' 그대로' : '누를 버릇 없음';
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

// Use the order captured when the cards locked in. The player's live button
// may already be set for the following exchange.
function summary({ orders, sync }) {
  return [...new Set(orders)].map(key => ORDER_LABEL[key]).join(' → ') + ' ' + sync + '%';
}

function explain(rounds) {
  const last = rounds.at(-1);
  const { decision, order, taken } = last;
  if (decision.refused) {
    const reason = taken ? '거부하고 맞으면 일치율이 떨어집니다.' : '거부했지만 다치지 않아 일치율이 조금 올랐습니다.';
    return reason + ' 지시는 그대로 남아요.';
  }
  if (decision.held.length) {
    const tip = decision.held.includes('hesitate') ? '리브가 돌파를 예약하고 무피격 패링에 성공해야 전진해요.' : '조짐이 바뀌면 지시를 바꿔 보세요.';
    return (last.sync < (rounds.at(-2)?.sync ?? 0) ? '따랐어도 큰 피해를 입었습니다. ' : '버릇을 누르는 데 성공했습니다. ') + tip;
  }
  const active = decision.active[0];
  const counter = active && Object.keys(EGO_ORDERS).find(key => EGO_ORDERS[key] === TENDENCIES[active].kind);
  const tip = counter ? TENDENCY_LABEL[active] + '에는 ‘' + ORDER_LABEL[counter] + '’를 써 보세요.' : '다음 조짐을 기다려 보세요.';
  if (rounds[0].decision.refused && !rounds[0].taken) {
    return '첫 합은 거부했지만 다치지 않아 일치율이 올랐어요. ' +
      (order === 'free' ? '둘째 합은 맡겨서 그대로입니다.' : tip);
  }
  return (order === 'free' ? '‘맡긴다’로는 일치율이 오르지 않습니다. ' : '이번 지시로 누를 버릇이 없었습니다. ') + tip;
}

export default function OrderLesson({ battle, rounds, actions, onOrder, onExit }) {
  const dialog = useRef(null);
  const done = rounds.length > 0;
  const lesson = { ...rounds.at(-1), turns: rounds.length };
  const record = done && { orders: rounds.map(round => round.order), sync: Math.round(lesson.sync * 100) };
  const previous = actions.previous;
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
    {previous && <p className="order-compare">
      앞선 연습　{summary(previous)}{done ? '　/　이번　' + summary(record) : '　·　같은 두 합에 다른 지시를 내려 보세요.'}
    </p>}
    {rounds.map((round, index) => {
      const change = Math.round(round.sync * 100) - Math.round((rounds[index - 1]?.sync ?? 0) * 100);
      return <p className="order-report" key={index}>
        <b>{index + 1}합　{ORDER_LABEL[round.order]} → {orderFeedback(round)}</b>
        <span>받은 피해 {round.taken} · 준 피해 {round.dealt}</span>
        <strong aria-label={'일치율 변화 ' + change + ' 퍼센트포인트'}>{change > 0 && '+'}{change}%p</strong>
      </p>;
    })}
    {done ? <>
      <p id="order-explain">{explain(rounds)}</p>
      <p className="order-memory"><b>기억의 단서</b> {fighter === 'liv' ? '리브가 기다리는 사람은 누구일까?' : '검사가 지키려던 문 뒤의 사람은 누구일까?'} 귀환록에 남는 단서를 모아 보세요.</p>
      <div className="order-choices">
        <button type="button" onClick={() => actions.onAgain(record)}>다시 연습</button>
        <button type="button" onClick={actions.onStory}>관문 이야기<small>직접 배치 연습</small></button>
        <button type="button" data-primary onClick={actions.onContinue}>{actions.saved ? '원정 이어하기' : '원정 덱 선택'}</button>
      </div>
    </> : <>
      <div id="order-explain">
        <p><strong>셋 중 하나만 고르세요.</strong> 전사가 카드를 골라 두 합을 자동으로 싸웁니다.</p>
        <p>지시는 바꿀 때까지 유지돼요. 실전은 ‘맡긴다’로 시작하며, 그대로 두면 일치율이 오르지 않아요.</p>
      </div>
      <p className="order-signs">{signs.length ? signs.map(n => <span key={n}><b>조짐 · {TENDENCY_LABEL[n]}</b>　{TENDENCY_DOES[n]}</span>) : '지금은 특별한 조짐이 없다.'}</p>
      <div className="order-choices">
        {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === suggested || undefined}
          aria-label={ORDER_LABEL[key]} onClick={() => onOrder(key)}>
          {ORDER_LABEL[key]}<small>{hints[key]}</small>
        </button>)}
      </div>
    </>}
  </dialog>;
}
