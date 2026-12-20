import React, { useLayoutEffect, useRef, useState } from 'react';
import { cardDefOf, deckEntryDef } from '../engine/index.js';
import { CardShape } from './Premiere.jsx';
import { cardIllustration } from '../art/premiere.js';
import './deck-reader.css';

const types = [['all', '전체'], ['cover', '방어'], ['action', '기술'], ['other', '기타']];
function category({ role, strike }) {
  if (role === 'cover') return 'cover';
  if (strike || role === 'followup' || role === 'finisher') return 'action';
  return 'other';
}

// Group identical effects, including the extra zone of a trained card. Never
// expose the shuffle order or sort the actual array owned by the simulation.
function counted(cards) {
  const rows = new Map();
  for (const card of cards) {
    const key = JSON.stringify([card.name, card.cost, card.text, card.extraZone]);
    if (!rows.has(key)) rows.set(key, { key, card, count: 0 });
    rows.get(key).count++;
  }
  return [...rows.values()].sort((a, b) => a.key.localeCompare(b.key, 'ko'));
}

export function DeckReader({ battle, hand, deck, fighter, children, className, label, caution, starter = false, relic }) {
  const dialog = useRef(null);
  const [filter, setFilter] = useState('all');
  const owner = fighter ?? battle?.player?.fighter;
  const trigger = useRef(null);
  const [pile, setPile] = useState(null);
  useLayoutEffect(() => {
    if (pile) dialog.current.scrollTop = 0;
  }, [pile, filter]);
  const groups = battle
    ? [['deck', '뽑을 카드'], ['hand', '손패'], ['discard', '버린 카드']]
    : [['run', '원정 덱']];
  const cards = !pile ? [] : battle
    ? battle[pile].map(uid => {
      const card = cardDefOf(battle, uid);
      const shown = pile === 'hand' ? hand?.find(item => item.source === uid) : null;
      return shown?.cost != null ? { ...card, cost: shown.cost } : card;
    }) : deck.map(entry => deckEntryDef(entry));
  const visible = filter === 'all' ? cards : cards.filter(card => category(card) === filter);
  return <>
    <button type="button" ref={trigger} className={className} aria-label={label} aria-haspopup="dialog"
      title={caution || '덱 살펴보기'} onClick={() => {
        setFilter('all');
        setPile(groups[0][0]);
        dialog.current.showModal();
      }}>{children}</button>
    <dialog className="deck-reader" ref={dialog} aria-label="덱 살펴보기" onClose={() => {
      setPile(null);
      trigger.current?.focus({ preventScroll: true });
    }}>
      <div className="reader-toolbar">
        <header><strong>{battle ? '전투 덱' : `${starter ? '시작 덱' : '원정 덱'} · ${deck.length}장`}</strong>
          <button type="button" onClick={() => dialog.current.close()}>닫기</button></header>
        {battle && <div role="group" aria-label="카드 위치">
          {groups.map(([id, name]) => <button type="button" key={id} aria-pressed={id === pile}
            onClick={() => { setFilter('all'); setPile(id); }}>{name} {battle[id].length}</button>)}
        </div>}
        {!battle && pile && <div role="group" aria-label="종류별 보기">
          {types.map(([id, title]) => {
            const count = id === 'all' ? cards.length : cards.filter(card => category(card) === id).length;
            return <button type="button" key={id} disabled={!count} aria-pressed={filter === id}
              onClick={() => setFilter(id)}>{title} {count}</button>;
          })}
        </div>}
      </div>
      {starter && pile && relic && <p className="reader-starter-relic"><b>시작 유물 · {relic.name}</b> {relic.text}</p>}
      {pile === 'deck' && <p>이름순으로 표시합니다.{caution && ' ' + caution}</p>}
      {pile && <ul key={pile + filter} aria-label={types.find(([id]) => id === filter)[1] + ' 카드'}>
        {counted(visible).map(({ key, card, count }) => <li key={key} data-type={category(card)}>
          {owner && <img alt="" src={cardIllustration(owner, card.kind)} />}
          <div><b>{card.name} ×{count}</b><span>기력 {card.cost}</span>
            <CardShape shape={card.shape} extraZone={card.extraZone} /></div>
          <p>{card.text}</p>
        </li>)}
        {!visible.length && <li>카드가 없습니다.</li>}
      </ul>}
    </dialog>
  </>;
}
