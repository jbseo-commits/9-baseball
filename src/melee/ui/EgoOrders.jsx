import { Speech } from './Speech.jsx';
import React from 'react';
import { EGO_ORDERS, TENDENCIES } from '../engine/ego.js';
import { egoNoteFor, ORDER_HINT, ORDER_LABEL, refusalRule, syncReason, TENDENCY_LABEL } from './ego-mode.js';
import { atTheThreshold, orderEcho } from './order-echo.js';
import EgoPicks from './EgoPicks.jsx';
import TwinPulse from './TwinPulse.jsx';
import { WeaponGrip } from './FirstBell.jsx';
import stamps from '../../../assets/melee/ui-fx/order-stamps.png';

// Visible cues describe an inclination, never a hidden roll or a promised action.
// Two inclinations can fire together. Keep both in the expanded account.
const TELLS = {
  bravado: '한 장으로 버틴다',
  showoff: '끝낼 생각에 급해진다',
  berserk: '맞자마자 달려든다',
  hesitate: '한 발을 못 내딛는다',
  homeward: '돌아갈 생각에 서두른다',
  despair: '다친 몸으로 밀고 간다',
};
const RELENT = {
  bravado: '한 장 더 살핀다',
  showoff: '빈틈을 더 살핀다',
  berserk: '돌진을 참아 낸다',
  hesitate: '발을 뗄 기회를 본다',
  homeward: '숨을 고른다',
  despair: '한 번 더 몸을 지킨다',
};
const DEFIANCE = {
  scorn: '방어는 한 장이면 충분해',
  pride: '맞고도 물러서지 않는다',
  fear: '상처가 발을 붙든다',
};
const SLOT = { free: 0, hold: 1, guard: 2, press: 3 };

export function OrderStamp({ order }) {
  return <i aria-hidden="true" className="order-stamp" style={{
    backgroundImage: `url(${stamps})`, backgroundPositionX: `${SLOT[order] * 100 / 3}%`,
  }} />;
}

export function orderSignal(decision, order, sync = 0) {
  if (!decision.refused && !decision.held.length) return null;
  const { head, tone } = egoNoteFor(decision, order);
  return { head, tone, sub: decision.refused ? refusalRule(decision.refused.reason, sync) : RELENT[decision.held[0]] };
}

// The order can already have changed by the time a volley lands.
export function lastOrderReport(pending, sync, next, after, events) {
  const { before, decision, order } = pending;
  const change = Math.round(next.sync * 100) - Math.round(sync * 100);
  const signal = orderSignal(decision, order, sync);
  const motives = decision.active.filter(key => key !== decision.refused?.tendency)
    .map(key => TENDENCY_LABEL[key] + ' · ' + TELLS[key]);
  const reply = pending.united ? '말을 건네기 전에 같은 수를 골랐다.'
    : decision.refused ? `${signal.head} · ${DEFIANCE[decision.refused.reason]} · ${signal.sub}`
    : signal ? signal.head + ' · ' + signal.sub : order === 'free' ? '스스로 판단했다' : '이번엔 지시와 맞는 조짐이 없었다';
  return {
    turn: before.turn, order, united: pending.united, change, why: change && (decision.refused || decision.held.length) ? syncReason(decision, before, after) : null, echo: orderEcho(pending, after, events),
    reply: [reply, ...motives].join(' / '),
  };
}

export function PreviousOrder({ report }) {
  if (!report) return null;
  const { turn, change, order, reply, why } = report;
  return <div className="ego-previous">
    <b>{turn}턴 · {report.united ? '합일' : ORDER_LABEL[order]}</b>
    <span>{reply}</span>
    {report.echo && <Speech as="q" live who="inner">{report.echo}</Speech>}
    <em>{change ? `신뢰 ${change > 0 ? '+' : ''}${change}%p${why ? ' · ' + why : ''}` : '신뢰 그대로'}</em>
  </div>;
}

export default function EgoOrders({ onRules, plea, opening, waiting, fighter, enemy, previous, order, orders, stir, note, sync, swing, united, round, fight, playing, picks, contact, onOrder }) {
  const next = picks && !united && order !== picks.order ? '다음 턴 · ' + ORDER_LABEL[order] : null;
  const echo = previous ? previous.echo : atTheThreshold(fighter, enemy);
  const percent = Math.round(sync * 100);
  const current = picks?.order ?? order;
  const first = stir.find(key => TENDENCIES[key].kind === EGO_ORDERS[current]) ?? stir[0];
  const cue = plea || opening && (first === 'hesitate' ? 'press' : first === 'bravado' ? 'guard' : null);
  const reading = opening ? { head: '첫 지시', sub: '안 고르면 버릇대로' } : united ? { tone: 'unite', head: '합일', sub: '같은 수를 본다' }
    : plea ? { tone:'tell', head:'먼저 건넨 말', sub:ORDER_LABEL[plea] }
    : note ?? (first ? { tone: 'tell', head: stir.map(key => TENDENCY_LABEL[key]).join(' · '), sub: TELLS[first] }
      : { head: playing ? '맞부딪치는 중' : '침착', sub: playing ? '다음 지시도 유지' : '사격선을 살핀다' });
  return <aside className="ego-bar" hidden={waiting} aria-label="에고 전투">
    {!waiting && !round && echo && <div className="ego-echo" key={previous?.turn ?? 0} aria-hidden="true">
      <WeaponGrip fighter={fighter} className="ego-grip" />
      <Speech as="p" live who={fighter}>{echo}</Speech>
    </div>}
    {!waiting && playing && <EgoPicks picks={picks} contact={contact} next={next} />}
    <div className="ego-sync" data-swing={swing ?? undefined} role="meter" aria-label="신뢰"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <b>신뢰 {percent}%</b>
      {previous?.change && !round ? <span className="ego-auto ego-change" key={previous.turn}><b>{previous.change > 0 ? '+' : ''}{previous.change}%</b> {previous.why}</span>
        : <span className="ego-auto">{round ? fight + '번째 싸움 ' + round + '/2' : '자동으로 싸움'}</span>}
      <TwinPulse trust={sync} united={united} fighter={fighter} swing={swing} />
    </div>
    {!waiting && <div className="ego-stir ego-note" data-tone={reading.tone} role="status" aria-atomic="true">
      <strong>{reading.head}</strong>
      <span>{reading.sub}</span>
    </div>}
    {!waiting && !united && <div className="ego-orders" role="group" aria-label="지시">
      {orders.map(key => <button key={key} type="button" data-cue={cue === key || undefined} disabled={round === 2 && playing}
        aria-pressed={order === key} aria-label={ORDER_LABEL[key]} aria-description={ORDER_HINT[key]} title={ORDER_HINT[key]}
        onClick={() => onOrder(key)}>
        <OrderStamp order={key} />
        <b>{ORDER_LABEL[key]}</b><small>{ORDER_HINT[key]}</small>
      </button>)}
    </div>}
    {onRules && !waiting && !round && <button type="button" className="ego-rules" onClick={onRules} disabled={playing}>지시 설명</button>}
    <span className="ego-duration">{next ?? (united ? (round ? '이번 한 턴 동안' : '전투가 끝날 때까지') : '바꿀 때까지 유지')}</span>
  </aside>;
}
