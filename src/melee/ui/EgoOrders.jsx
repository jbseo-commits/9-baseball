import { Speech } from './Speech.jsx';
import React from 'react';
import { egoNoteFor, fitReport, ORDER_HINT, orderLabel, orderSay, syncReason, TENDENCY_LABEL } from './ego-mode.js';
import { atTheThreshold, orderEcho } from './order-echo.js';
import EgoPicks from './EgoPicks.jsx';
import TwinPulse from './TwinPulse.jsx';
import { WeaponGrip } from './FirstBell.jsx';
import { fighterPortrait, orderPose } from '../art/premiere.js';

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
const DEFIANCE = {
  scorn: '방어는 한 장이면 충분해',
  pride: '맞고도 물러서지 않는다',
  fear: '상처가 발을 붙든다',
};
/** 말의 뜻을 몸으로 보여 준다: 막는 자세, 내지르는 자세, 맡기면 전사의 얼굴. */
export function OrderPose({ order, fighter }) {
  const pose = orderPose(fighter, order);
  return <i aria-hidden="true" className="order-pose" data-order={order} data-fighter={fighter}
    style={{ backgroundImage: `url(${pose ?? fighterPortrait(fighter, 'face')})` }} />;
}

export const orderSignal = egoNoteFor;

// The order can already have changed by the time a volley lands.
export function lastOrderReport(pending, sync, next, after, events) {
  const { before, decision, order } = pending;
  const change = Math.round(next.sync * 100) - Math.round(sync * 100);
  const signal = orderSignal(decision, order, sync);
  const motives = decision.active.filter(key => key !== decision.refused?.tendency)
    .map(key => TENDENCY_LABEL[key] + ' · ' + TELLS[key]);
  const reply = pending.united ? '말을 건네기 전에 같은 수를 골랐다.'
    : decision.refused ? `${signal.head} · ${DEFIANCE[decision.refused.reason]} · ${signal.sub}`
    : signal.head + ' · ' + signal.sub;
  return {
    turn: before.turn, order, label: orderLabel(order, before.player.fighter), united: pending.united, change, why: syncReason(decision, before, after), fit: pending.united ? null : fitReport(decision, before), echo: orderEcho(pending, after, events),
    reply: [reply, ...motives].join(' / '),
  };
}

export function PreviousOrder({ report }) {
  if (!report) return null;
  const { turn, change, reply, why, fit } = report;
  return <div className="ego-previous">
    <b>{turn}턴 · {report.united ? '합일' : report.label}</b>
    {fit && <span>{fit}</span>}
    <span>{reply}</span>
    {report.echo && <Speech as="q" live who="inner">{report.echo}</Speech>}
    <em>{change ? `신뢰 ${change > 0 ? '+' : ''}${change}%p${why ? ' · ' + why : ''}` : '신뢰 그대로' + (why ? ' · ' + why : '')}</em>
  </div>;
}

export default function EgoOrders({ onRules, plea, opening, waiting, fighter, enemy, previous, order, orders, volley, right, coach, stir, note, sync, swing, united, round, fight, playing, picks, contact, onOrder }) {
  const next = picks && !united && order !== picks.order ? '다음 턴 · ' + orderLabel(order, fighter) : null;
  const echo = previous ? previous.echo : atTheThreshold(fighter, enemy);
  const percent = Math.round(sync * 100);
  // 나만 읽는 공격이 먼저, 전사의 버릇은 그 옆에 온다. 답은 알려 주지 않는다
  const tell = stir[0] && TELLS[stir[0]];
  const cue = plea || (opening || coach?.word) && right;
  const reading = united ? { tone: 'unite', head: '합일', sub: round ? '이번 한 번, 둘이 한 몸처럼 움직여요' : '같은 수를 본다' }
    : coach ? coach
    : note && !opening ? note
    : volley && !playing ? { tone: volley.kind, head: volley.head, sub: [volley.sub, plea ? '먼저 부탁한다' : tell].filter(Boolean).join(' · ') || '전사는 아직 모른다' }
    : { head: '맞부딪치는 중', sub: '다음 턴의 지시를 미리 바꿔도 된다' };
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
    {!waiting && <div className="ego-stir ego-note" data-coach={coach && !united || undefined} data-tone={reading.tone} role="status" aria-atomic="true">
      <strong>{reading.head}</strong>
      <span>{reading.sub}</span>
    </div>}
    {!waiting && !united && <div className="ego-orders" role="group" aria-label="지시">
      {orders.map(key => <button key={key} type="button" data-cue={cue === key || undefined} disabled={round === 2 && playing}
        aria-pressed={order === key} aria-label={orderLabel(key, fighter)} aria-description={ORDER_HINT[key]} title={ORDER_HINT[key]}
        onClick={() => onOrder(key)}>
        <OrderPose order={key} fighter={fighter} />
        <b>{orderSay(key, fighter)}</b><small>{ORDER_HINT[key]}</small>
      </button>)}
    </div>}
    {onRules && !waiting && !round && <button type="button" className="ego-rules" onClick={onRules} disabled={playing}>지시 설명</button>}
    <span className="ego-duration">{next ? <>다음<span className="turn-word"> 턴</span>{next.slice(4)}</> : (united ? (round ? '이번 한 턴 동안' : '전투가 끝날 때까지') : '바꿀 때까지 유지')}</span>
  </aside>;
}
