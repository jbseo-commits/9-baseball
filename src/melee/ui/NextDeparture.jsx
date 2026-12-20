import React from 'react';
import { runDeckName } from '../campaign/deck-doctrines.js';
import { unlockedFor } from '../campaign/deck-run.js';
import { TUNING } from '../engine/index.js';
import './homeward.css';

// Describe only guaranteed benefits. A random relic has not been rolled yet.
// Death and completion settle immediately and never save an extra checkpoint.
export default function NextDeparture({ run, meta, memory, onReplay, onSame, onChange, conflict, children }) {
  const open = unlockedFor(meta);
  const benefits = [
    memory?.traces?.length > 0 && '첫 손패에 방어 1장 지정',
    open.includes('startRelic') && '무작위 유물 1개',
    open.includes('startUpgrade') && '기본 방어 1장 단련',
  ].filter(Boolean);
  const label = run.failed ? '다시 일어선다' : '다시 관문에서';
  return <section className="next-launch" aria-label="다음 원정">
    <div className="next-route" id="next-route">
      <h2>새 원정 <span>1막 관문부터 · 체력 {TUNING.playerHp}</span></h2>
      <p>이번 길에서 얻은 카드와 유물, 성장은 내려놓습니다.</p>
      {benefits.length > 0 && <p className="next-kept"><b>출발 준비</b> {benefits.join(' · ')}</p>}
    </div>
    <div className="next-choices">
      <button type="button" disabled={conflict} aria-label={label} aria-describedby="same-deck next-route"
        className="next-same" onClick={onSame}>
        {label}
        <small id="same-deck">{runDeckName(run)} 시작 덱</small>
      </button>
      <button type="button" disabled={conflict} aria-describedby="next-route" onClick={onChange}>다른 덱 고르기</button>
    </div>
    <div className="next-ledger">
      {onReplay && <button type="button" className="next-replay" onClick={onReplay}>
        {run.failed ? '귀환 장면 다시 보기' : '결말 다시 보기'}
      </button>}
      {children}
    </div>
  </section>;
}
