import React, { useEffect, useRef, useState } from 'react';
import gate from '../../../assets/melee/bg-gate.webp';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import swordsman from '../../../assets/melee/premiere/hero-portrait.png';
import { keyFigure } from '../art/key-art.js';
import { fighterPortrait } from '../art/premiere.js';
import './welcome.css';

// 처음 켠 사람을 위한 환영 (작가 요청 2026-12-26: "뭘 시작해야 할지 몰라서 포기했다").
// 게임 말을 하나도 모르는 사람이 읽는다. 한 장에 한 가지, 덱·패링·원정 같은 말은 쓰지 않는다. 글은 가안이다.
const PLAY = [
  { ego: true, name: '지켜보며 한마디씩', text: '싸움은 전사가 알아서 해요. 나는 세 마디 중 하나만 골라 줘요.', feel: '누를 것이 적어요' },
  { ego: false, name: '내가 직접 막기', text: '화살이 올 자리에 카드를 놓아 막아요. 시간 제한 없이 생각해도 돼요.', feel: '손을 많이 써요' },
];
const WHO = [
  { id: 'hero', name: '검은 검사', text: '겁이 없고 세게 쳐요. 고집이 조금 있어요.' },
  { id: 'liv', name: '리브', text: '조심스럽고 넓게 막아요. 다치면 겁을 내요.' },
];
const PAGES = 4;

export default function Welcome({ ego = null, fighter = null, onDone, onLeave }) {
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState(ego);
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [page]);
  const next = () => setPage(page + 1);
  return <main className="welcome" data-page={page} style={{ '--gate': `url(${gate})` }}>
    <header>
      {page > 0 ? <button type="button" onClick={() => setPage(page - 1)}>← 뒤로</button> : <span />}
      <span className="welcome-dots" role="img" aria-label={`${PAGES}장 중 ${page + 1}장`}>{Array.from({ length: PAGES }, (_, i) => <i key={i} data-on={i <= page || undefined} />)}</span>
      <button type="button" onClick={onLeave}>해 본 적 있어요</button>
    </header>
    <section key={page}>
      {page === 0 && <>
        <img className="welcome-figure" src={keyFigure('hero', 'stand')} alt="" />
        <div className="welcome-words"><h1 ref={heading} tabIndex={-1}>어서 오세요</h1>
          <p>모두가 멀리서 활만 쏘는 세계예요.</p>
          <p>여기에 <b>칼을 든 전사</b>가 눈을 떴어요. 당신은 그 전사의 머릿속에서 함께 깨어났고요.</p></div>
      </>}
      {page === 1 && <>
        <div className="welcome-duel" aria-hidden="true"><img src={swordsman} alt="" /><span><i /><i /><i /></span><img src={archer} alt="" /></div>
        <div className="welcome-words"><h1 ref={heading} tabIndex={-1}>할 일은 하나예요</h1>
          <p>날아오는 <b>화살을 막으면서</b> 한 걸음씩 다가가요.</p>
          <p>가까이 붙을수록 세게 벨 수 있어요. 몇 번 맞아도 괜찮고, 져도 처음 자리에서 다시 일어나요.</p></div>
      </>}
      {page === 2 && <>
        <div className="welcome-words"><h1 ref={heading} tabIndex={-1}>어떻게 해 볼까요?</h1><p>하나를 누르세요. 나중에 언제든 바꿀 수 있어요.</p></div>
        <div className="welcome-choices">{PLAY.map(p => <button type="button" key={p.name} data-mode={p.ego ? 'ego' : 'deck'} onClick={() => { setMode(p.ego); next(); }}>
          <b>{p.name}</b><span>{p.text}</span><small>{p.feel}</small></button>)}</div>
      </>}
      {page === 3 && <>
        <div className="welcome-words"><h1 ref={heading} tabIndex={-1}>누구와 갈까요?</h1><p>누르면 바로 시작해요. 먼저 한 번 연습해요.</p></div>
        <div className="welcome-choices is-who">{WHO.map(w => <button type="button" key={w.id} aria-pressed={w.id === fighter || undefined} onClick={() => onDone(mode, w.id)}>
          <img src={fighterPortrait(w.id, 'face')} alt="" /><b>{w.name}</b><span>{w.text}</span></button>)}</div>
      </>}
    </section>
    {page < 2 && <footer><button type="button" className="welcome-next" onClick={next}>{page ? '알겠어요' : '다음'}</button></footer>}
  </main>;
}
