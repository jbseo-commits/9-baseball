import React from 'react';
import { cardIllustration } from '../art/premiere.js';
import { RESERVES } from '../engine/focus.js';
import { egoLink } from '../engine/ego.js';
import { ORDER_LABEL, REFUSAL_LABEL, TENDENCY_LABEL } from './ego-mode.js';

const orders = {
  free: ['stance', '스스로 판단'], hold: ['wide', '충동 억제'],
  guard: ['cut', '자만 억제'], press: ['advance', '주저 극복'],
};

// Read the actual legal plan, including upgrades and equipped techniques.
export function orderPreview(battle, a) {
  const link = egoLink(battle, a);
  const actions = [
    a.focus && RESERVES[a.focus.id].name,
    ...a.covers.map(c => c.def.name),
    ...a.mods.map(c => c.def.name),
    a.evade && '회피', a.move && (a.move === 'chase' ? '추격' : '돌파'),
    a.finisher && '일섬', a.followup?.mastery?.name ?? a.followup?.def.name,
  ].filter(Boolean);
  const phrase = actions.length > 3 ? [actions[0], '+' + (actions.length - 2), actions.at(-1)] : actions;
  return {
    text: phrase.join(' › ') || '관망',
    detail: actions.join(' → '),
    accent: a.counterStop === 'win' ? '결정타' : a.counterStop === 'phase' ? '단계 전환'
      : link ? link.marker + (link.step === 'release' ? ' 발동 기회' : ' 준비 기회')
      : a.connect ? '연결 ' + a.connect : null,
  };
}

export function EgoOrders({ battle, analysis, decision, options, order, choose, issue, issued, sync, swing, united, repeat, toggleRepeat }) {
  const { text, detail, accent } = orderPreview(battle, analysis);
  const response = decision.refused ? '거부 · ' + REFUSAL_LABEL[decision.refused.reason]
    : united ? '합일' : decision.held.length ? TENDENCY_LABEL[decision.held[0]] + ' 억제'
    : decision.active.length ? TENDENCY_LABEL[decision.active[0]] : '평정';
  const percent = Math.round(sync * 100);
  return <section className="ego-dock" inert={issued ? '' : undefined} aria-label="에고 전투" data-united={united || undefined}>
    <div className="ego-forecast" role="status">
      <b data-refused={!!decision.refused}>{response}</b>
      <span title={detail} aria-label={detail || text}>{text}</span>
      {accent && <em>{accent}</em>}
    </div>
    <div className="ego-rack">
      <button type="button" className="ego-repeat" aria-pressed={repeat !== 'off'} onClick={toggleRepeat}
        aria-label="같은 지시로 연속 진행" title="연속 진행을 켜면 다음 턴부터 같은 지시로 계속 싸웁니다">
        {repeat === 'running' ? '연속 중' : repeat === 'armed' ? '연속 준비' : '한 턴씩'}
        <span className="ego-sync" data-swing={swing} style={{ '--sync': sync }}><i />일치 {percent}%</span>
      </button>
      <div className="ego-orders" role="group" aria-label="지시">
        {united ? <strong>합일 · 함께 읽는 한 수</strong> : options.map(key =>
          <button key={key} type="button" aria-pressed={order === key} aria-label={ORDER_LABEL[key]} onClick={() => choose(key)}>
            <img src={cardIllustration(battle.player.fighter, orders[key][0])} alt="" />
            <span>{ORDER_LABEL[key]}<small>{orders[key][1]}</small></span>
          </button>)}
      </div>
      <button type="button" className="ego-send" onClick={issue}>{united ? '합일' : repeat === 'armed' ? '시작' : '지시'} <span aria-hidden="true">▶</span></button>
    </div>
  </section>;
}
