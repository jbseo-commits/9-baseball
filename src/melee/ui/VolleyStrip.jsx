import React, { useContext, useState } from 'react';
import { touchBonus } from '../engine/timing.js';
import { TouchContext } from './TimingLayer.jsx';
import { forecastVolleyDamage } from '../engine/content.js';
import { shotZone } from '../engine/suggest.js';
import { ZONES } from '../engine/zones.js';
import { liveShots, planVerdict } from './zone-forecast.js';
import './volley.css';

function planned(shot, odds, zone, analysis) {
  if (shot.ground) return odds.evade ? '회피' : '바닥';
  if (odds.mitigated) return '완화';
  if (odds.guard < 1) return shot.red != null ? '관통' : odds.guard > 0 ? '일부' : '무방비';
  if (odds.parry < 1) return '막음';
  return zone === analysis.preciseZone ? '정밀' : '패링';
}

function result(contact) {
  if (contact.finisher) return '일섬';
  if (contact.kind === 'hit') return contact.pierceGuard ? '완화' : '피격';
  if (contact.kind === 'parry') return (contact.exact ?? contact.precise) ? '정밀' : '패링';
  return contact.kind === 'evade' ? '회피' : '가드';
}

// The shield repeats the shape on the placed card. A spread can be safe
// through several different cards, without any one of them covering it.
function plannedReply(shot, odds, covers) {
  if (shot.ground) return odds.evade ? { shape: 'evade' } : null;
  if (odds.guard < 1 && !odds.mitigated) return null;
  const targets = shot.red != null ? [shot.red]
    : Object.keys(shot.weights).filter(z => shot.weights[z] > 0).map(Number);
  const cards = covers.filter(c => targets.some(z => c.cells.includes(z)));
  const whole = cards.find(c => targets.every(z => c.cells.includes(z)));
  return {
    shape: odds.mitigated ? 'split' : whole?.def.shape ?? 'combined',
    cards: cards.map(c => c.def.name).join(' + '),
  };
}

const shield = 'M1 2L8 0L15 2V8L13 12L8 16L3 12L1 8Z';
const patterns = {
  point: 'M8 4L11 7L8 10L5 7Z',
  row: 'M3 6H13V9H3Z',
  col: 'M6.5 3H9.5V12H6.5Z',
  cross: 'M6.5 3H9.5V6H13V9H9.5V12H6.5V9H3V6H6.5Z',
  split: 'M8 0L5 8H8L6 14L11 6H8L11 1Z',
};

function ReplyMark({ shape }) {
  return <svg className="volley-reply" data-shape={shape} viewBox="0 0 16 16" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd"
      d={shape === 'evade' ? 'M0 14L5 5H9L4 14ZM6 14L11 5H15L10 14Z' : shield + (patterns[shape] ?? '')} />
  </svg>;
}

// Only the public intent is visible until the stage emits each contact.
// Rounded prefix differences keep the sum exact and spend a ward just once.
export function volleySlots(battle, analysis, received = [], ended = false) {
  const count = liveShots(battle.intent, analysis).length;
  let total = 0;
  return battle.intent.shots.map((shot, i) => {
    const contact = received[i];
    const zone = contact?.zone ?? shotZone(shot);
    const ground = shot.ground;
    const name = ground ? '바닥' : ZONES[zone].short;
    const odds = analysis.shots[i];
    const cut = !contact && (i >= count || ended);
    const sum = i >= count ? total : Math.round(forecastVolleyDamage(battle, analysis.shots.slice(0, i + 1), analysis.depth?.shield ?? 0));
    const damage = contact ? contact.playerDamage ?? 0 : cut ? 0 : sum - total;
    total = sum;
    const mark = contact ? result(contact) : cut ? '차단' : planned(shot, odds, zone, analysis);
    const risk = contact ? contact.kind === 'hit' : !cut && (ground ? !odds.evade : odds.guard < 1);
    const reply = contact || cut ? null : plannedReply(shot, odds, analysis.covers);
    const chance = mark === '막음' ? Math.min(99, Math.round(100 * odds.parry)) : null;
    return { zone, name, mark, damage, risk, cut, done: !!contact, red: shot.red != null, ground, reply, chance };
  });
}

function Slot({ item, index, playing, current, compact, aim, aimOrder, onAim, onPlace }) {
  const { name, damage, risk, mark, zone, done, cut, red, reply, chance } = item;
  const touch = useContext(TouchContext), gain = touch && chance != null ? touchBonus(chance / 100) : 0;
  const [change, setChange] = useState({ damage, delta: 0 });
  if (change.damage !== damage) setChange({ damage, delta: damage - change.damage });
  const short = compact ? name.replace('오른', '우').replace('왼', '좌') : name;
  const linked = !playing && !cut && !item.ground;
  const show = !playing || done || cut;
  const state = cut ? 'cut' : risk ? 'risk' : mark === '정밀' || mark === '일섬' ? 'gold' : 'safe';
  const target = linked && onPlace;
  const active = linked && aim === zone && (aimOrder == null || aimOrder === index);
  const Tag = target ? 'button' : 'span';
  const action = `${index + 1}타 ${name}${target ? '에 놓기' : ''} · ${forecastText(item)}`;
  return <Tag type={target ? 'button' : undefined}
    aria-label={target ? action : undefined} title={!playing ? action : undefined}
    onFocus={target ? () => onAim?.(zone, index) : undefined}
    onBlur={target ? () => onAim?.(null) : undefined}
    onClick={target ? () => { onAim?.(null); onPlace(zone); } : undefined}
    className={'volley-cell is-' + state + (done ? ' is-done' : '')} data-zone={zone}
    data-order={index + 1} aria-current={current ? 'step' : undefined} data-linked={active || undefined}
    onPointerEnter={e => { if (linked && e.pointerType === 'mouse') onAim?.(zone, index); }}
    onPointerDown={e => { if (linked) onAim?.(zone, index); }}
    onPointerUp={e => { if (e.pointerType !== 'mouse') onAim?.(null); }}
    onPointerCancel={() => onAim?.(null)}
    onPointerLeave={() => { if (linked) onAim?.(null); }}>
    <b>{index + 1}</b>
    <em>{short}</em>
    <strong key={mark + damage + done}>
      {reply && !compact && <ReplyMark shape={reply.shape} />}
      {show && (chance != null && !compact && !playing && (!touch || gain) ? (touch ? '반격 +' + gain : '패링 ' + chance + '%') : damage && (mark === '무방비' || (compact && mark === '피격')) ? '−' + damage : mark + (damage ? ' ' + damage : ''))}
      {!show && (red ? '관통' : damage ? '−' + damage : reply && !compact ? null : '·')}
      {!playing && change.delta !== 0 && <i aria-hidden="true">{change.delta > 0 ? '+' : '−'}{Math.abs(change.delta)}</i>}
    </strong>
  </Tag>;
}

function forecastText({ reply, mark, damage, chance }) {
  const source = reply?.cards ? reply.cards + ' · ' : '';
  return source + mark + (damage ? ' ' + damage : '') + (chance != null ? ' · 패링 ' + chance + '%' : '');
}

export function VolleyStrip({ battle, analysis, received, playing, hp, onDetails, aim, aimOrder, onAim, onPlace }) {
  const phaseBreak = battle.encounter?.tier === 'boss' && battle.enemy.phase === 1
    && hp.enemy <= Math.floor(battle.enemy.maxHp / 2);
  const ended = playing && (!hp.enemy || !hp.player || phaseBreak || received.some(c => c.finisher));
  const cells = volleySlots(battle, analysis, received, ended);
  const next = playing ? cells.findIndex(c => !c.done && !c.cut) : -1;
  const verdict = planVerdict(battle, analysis);
  const details = cells.map((cell, i) => {
    const { name, mark, done, cut, red } = cell;
    const pending = playing && !done && !cut;
    const intent = red && (pending || mark !== '관통') ? ' 관통' : '';
    return (i + 1) + '타 ' + name + intent + (pending ? ' 대기' : ' ' + forecastText(cell));
  }).join(', ');
  const compact = cells.length > 4;
  const placing = !playing && onPlace && cells.some(c => !c.cut && !c.ground);
  const info = !playing && !placing;
  const Tag = info ? 'button' : 'div';
  return <Tag type={info ? 'button' : undefined} aria-haspopup={info ? 'dialog' : undefined}
    role={placing ? 'group' : undefined}
    data-resolved={playing && next < 0 || undefined}
    aria-label={playing ? details : '전투 정보 · ' + verdict.text + ' · ' + details}
    className={'volley-strip volley-note' + (playing ? ' is-replay' : ' melee-range-note') + (compact ? ' is-many' : '')}
    onClick={info ? onDetails : undefined}>
    {cells.map((item, index) => <Slot key={index} item={item} index={index}
      playing={playing} current={index === next} compact={compact} aim={aim} aimOrder={aimOrder}
      onAim={onAim} onPlace={placing ? onPlace : undefined} />)}
    {info && <span className="volley-info" aria-hidden="true">i</span>}
    {placing && <button type="button" className="volley-info" aria-label="전투 정보" onClick={onDetails}>i</button>}
  </Tag>;
}

// Keep the commit button's text and target unchanged. The matching accessible
// forecast is announced through the strip and the button description.
export function DamageTotal({ verdict, lethal = false }) {
  const { hurt, estimate } = verdict;
  const [roll, setRoll] = useState({ from: hurt, to: hurt });
  if (roll.to !== hurt) setRoll({ from: roll.to, to: hurt });
  return <span className="volley-total" data-label={lethal ? '위험' : estimate === '최대' ? '최대 받을 피해' : '받을 피해'} aria-hidden="true">
    <i key={hurt} data-old={roll.from} data-new={hurt} className={hurt !== roll.from ? 'is-changing' : ''} />
  </span>;
}
