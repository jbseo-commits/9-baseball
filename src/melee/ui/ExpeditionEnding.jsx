import React, { useEffect, useRef } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { CARD_DEFS, fighterFor } from '../engine/index.js';
import { runDeckName } from '../campaign/deck-doctrines.js';
import './expedition-ending.css';

// Each coda returns to an object or gesture from the fighter's prologue.
const endings = {
  hero: ['문 너머의 숨', '검은 검사는 칼을 거둔다. 문을 두 번 두드리고, 잠시 뒤 한 번 더 두드린다. 이번에는 대답을 기다릴 시간이 있다.'],
  karna: ['쇠에 남은 각인', '카르나는 도끼에 묻은 재를 엄지로 훑는다. 제 손으로 새긴 각인이 드러난다. 장부를 펼쳐 그 모양을 종이 위에 뜬다.'],
  sera: ['다섯을 세고 나서', '세라는 방패를 낮춰 놓고 다섯 사람의 이름을 하나씩 짚는다. 마지막 손가락을 접은 뒤, 활을 내려놓았던 사수의 이름을 부를 자리도 남겨 둔다.'],
  ines: ['대답할 박자', '이네스가 첫 칼의 자루로 돌을 두 번 두드린다. 한 박자를 쉬고 다른 칼로 한 번. 두 손을 멈추고 돌아올 소리를 듣는다.'],
  liv: ['나룻줄의 무게', '리브가 갈고리를 눕혀 나룻줄을 건다. 물살 닿는 쪽에서 천천히 당겨 본다. 손을 놓아도 매듭이 버틴다.'],
};

export default function ExpeditionEnding({ run, battleCount, bossName, lastFight, alternative, clears, onAnother, onAgain, onExit }) {
  const fighter = fighterFor(run.fighter);
  const [title, coda] = endings[fighter.id];
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <section className="expedition-ending" aria-label={`${fighter.name} 원정 결말`}>
    <div className="expedition-ending-scene">
      <img src={fighterPortrait(fighter.id)} alt="" />
      <div>
        <p className="campaign-kicker">{fighter.name} · {runDeckName(run)}</p>
        <h1 tabIndex={-1} ref={heading}>3막 돌파</h1>
        <h2>{title}</h2>
        <p>{coda}</p>
      </div>
    </div>
    <div className="expedition-ending-record">
      <strong>원정 {battleCount}전투 완료</strong>
      {clears > 0 && <span>{fighter.name} 누적 {clears}회 돌파</span>}
      {lastFight && <p>{bossName}전 · {lastFight.turns}턴 · 패링 {lastFight.parries}회 · 남은 체력 {lastFight.hp}</p>}
    </div>
    <div className="expedition-ending-next">
      {alternative && <div>
        <h3>다음 원정 · {alternative.name}</h3>
        <p><b>{CARD_DEFS[alternative.technique].name}</b> · {alternative.lesson}</p>
      </div>}
      <div className="deck-run-actions">
        {alternative && <button type="button" className="deck-run-primary" onClick={onAnother}>{alternative.name} 살펴보기</button>}
        {onAgain && <button type="button" onClick={onAgain}>같은 덱으로 새 원정</button>}
        <button type="button" onClick={onExit}>나가기</button>
      </div>
    </div>
  </section>;
}
