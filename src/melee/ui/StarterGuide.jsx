import React, { useRef } from 'react';
import { CARD_DEFS } from '../engine/content.js';
import { CardShape } from './Premiere.jsx';
import { ChoiceArt } from './DeckChoice.jsx';
import { RunMark } from './RunMark.jsx';

// These two cards are guaranteed to be *offered*, never granted together.
// The third slot can depend on the growth choice already made at the gate.
export function StarterGuide({ fighter, doctrine, concept }) {
  const pane = useRef(null);
  const trigger = useRef(null);
  const open = () => {
    pane.current.showModal();
    pane.current.scrollTop = 0;
    pane.current.querySelector('button')?.focus({ preventScroll: true });
  };
  return <>
    <button type="button" className="starter-expand" aria-haspopup="dialog" ref={trigger} onClick={open}>
      <RunMark name="link" />첫 보상
    </button>
    <dialog className="starter-guide" ref={pane} aria-labelledby="starter-lesson" onClose={() => trigger.current?.focus({ preventScroll: true })}>
      <header>
        <h2 id="starter-lesson">{doctrine.name}의 첫 보상</h2>
        <button type="button" onClick={() => pane.current.close()}>닫기</button>
      </header>
      <p>첫 승리 뒤엔 세 장 중 한 장을 고른다. 연계와 전용기 외에 한 장이 더 나온다.</p>
      <ul className="starter-options" aria-label="시작 카드와 첫 보상 후보">
        {[[concept.lead,'처음부터 덱에'],[concept.payoff,'보상 후보 · 연계'],[doctrine.technique,'보상 후보 · 전용기']].map(([kind, name], index) => {
          const card = CARD_DEFS[kind];
          return <li key={kind} data-card={kind} data-from={index ? 'reward' : 'start'}>
            <ChoiceArt fighter={fighter} kind={kind} />
            <small>{name}</small>
            <b>{card.name}</b>
            <span>기력 {card.cost}<CardShape shape={card.shape} /></span>
            <p>{card.text}</p>
          </li>;
        })}
      </ul>
      <p className="starter-tactic">{concept.direction}</p>
    </dialog>
  </>;
}
