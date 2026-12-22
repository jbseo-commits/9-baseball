import { Speech } from './Speech.jsx';
import { StoryVoice } from './StoryVoice.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { backdrops } from '../art/encounter-assets.js';
import yeon from '../../../assets/melee/prologue/yeon-exit.webp';
import { foeName, hearthEntry, nextPage, welcome } from '../campaign/hearth.js';
import { RememberGuard, ReturnBook } from './ReturnBook.jsx';
import './hearth.css';

export function Letters({ fighter, memory }) {
  return <ol className="hearth-letters">{memory.kept.map(id => {
    const page = hearthEntry(id, fighter);
    return <li key={id}><b>{page.title} · {page.answer}</b><Speech as="p" who="letter" live>{page.letter}</Speech></li>;
  })}</ol>;
}

export function Hearth({ memory, companion, meta, fighter, run, muted, onChoose, onReply }) {
  const dialog = useRef(null);
  const first = useRef(null);
  const [guard, setGuard] = useState(null);
  const [reading, setReading] = useState(false);
  const [openMap, setOpenMap] = useState(false);
  const page = nextPage(memory.kept, fighter);
  const greeting = welcome(fighter, memory, meta, companion);
  const latest = hearthEntry(memory.last?.delivered, fighter);
  useEffect(() => {
    const d = dialog.current;
    if (d.showModal) d.showModal();
    else d.open = true;
    first.current?.focus({ preventScroll: true });
    const timer = setTimeout(() => setOpenMap(true), 1150);
    return () => { clearTimeout(timer); d.close?.(); };
  }, []);
  const close = () => reading ? setReading(false) : onChoose('pass', guard);
  const from = memory.last && !memory.last.won ? foeName(memory.last) + ' 전투 후'
    : meta.clears > 0 ? '첫 종을 지나' : '관문 아래';
  return <dialog className="hearth world-stop-cut" ref={dialog} aria-labelledby="hearth-title"
    onCancel={e => { e.preventDefault(); close(); }}>
    <div className="hearth-scene" aria-hidden="true">
      <div className="hearth-fire" style={{ backgroundImage: `url(${backdrops.camp})` }}>
        <div className="hearth-sparks"><i /><i /><i /></div>
        <div className="hearth-yeon" data-pose={reading || openMap ? 'map' : 'unfold'} style={{ backgroundImage: `url(${yeon})` }} />
      </div>
    </div>
    <header>
      <span>{memory.returns ? `귀환 ${memory.returns}회` : '연의 모닥불'}　·　{from}</span>
      <ReturnBook {...{ fighter, memory, companion, muted, onReply }} />
      {memory.kept.length > 0 && <button type="button" aria-pressed={reading} onClick={() => setReading(!reading)}>
        {reading ? '대화로' : `연의 편지  ${memory.kept.length}`}</button>}
    </header>
    <section key={String(reading)} className="hearth-conversation" tabIndex={reading ? 0 : undefined}>
      <h2 id="hearth-title" className="story-heading">{reading ? '연의 편지' : page?.title ?? '여섯 개의 등불'}</h2>
      {reading ? <Letters memory={memory} fighter={fighter} /> : <>
        <StoryVoice className="hearth-voice" who="연">{greeting}
        {page && <span className="hearth-next">{page.other
          ? (fighter === 'liv' ? '그날 다른 약속을 했더라면 어떻게 됐을까요?' : '그날, 우리가 다른 약속을 했다면 어땠을까?')
          : page.question}</span>}
        </StoryVoice>
        {!page && <p className="hearth-question">{latest?.letter ? <Speech who="letter">{latest.letter}</Speech> : (fighter === 'hero'
          ? '문지방에 앉던 아이가 이젠 늦게 오는 사람을 위해 등을 켠다.'
          : '선착장 밭에서 거둔 감자가 모닥불 속에서 익어 간다.')}</p>}
        <RememberGuard run={run} memory={memory} selected={guard} onSelect={setGuard} />
        {page && <div className="hearth-options" role="group" aria-label="이번 원정에서 연과 맺을 약속">
          {page.choices.map((choice, i) => <button type="button" className="hearth-choice" key={choice.id}
            ref={i === 0 ? first : null} onClick={() => onChoose(choice.id, guard)}>
            <b>{choice.answer}</b><small>{choice.label}</small>
          </button>)}
        </div>}
      </>}
    </section>
    <footer>
      <span>{reading ? '관문에 남은 등불' : page ? '약속을 지키면 관문에 등불이 켜집니다.' : '관문의 등불을 모두 밝혔습니다.'}</span>
      <button type="button" ref={!page ? first : null} onClick={close}>{reading ? '돌아가기' : page ? '그냥 들어간다' : '들어간다'} <i aria-hidden="true">›</i></button>
    </footer>
  </dialog>;
}
