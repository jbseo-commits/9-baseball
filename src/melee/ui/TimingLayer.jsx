// 타이밍 패링 시험판의 화면: 다가오는 고리, 판정 글자, 규칙 고르기. 고리는 보기만 하고 터치를 받지 않는다.
import React, { useEffect, useRef, useState } from 'react';
import { TIMING_RULES, windowOf } from '../engine/timing.js';
import './timing.css';

const SHOW = .6; // 닿기 몇 초 전부터 고리가 보이나
const WORD = { perfect: '완벽!', good: '패링!', early: '빨랐다', late: '늦었다', guard: '막음', open: '못 막음 · 카드 없는 곳' };

/** targets(): [{ shot, zone, offset, chance }] 아직 판정하지 않은 화살. onTap(): 누른 순간의 결과 또는 null */
export function TimingRings({ stage, rule, targets, passed, onTap }) {
  const layer = useRef(null);
  const [word, setWord] = useState(null);
  const live = useRef({});
  live.current = { targets, passed, onTap };
  useEffect(() => {
    let id = 0;
    const tap = (e) => {
      if (e.type === 'keydown' ? e.repeat || e.code !== 'Space' : (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0))) return;
      if (e.target.closest?.('button, dialog, a, input')) return;
      if (e.type === 'keydown') e.preventDefault();
      const got = live.current.onTap();
      if (got) setWord({ ...got, id: ++id });
    };
    window.addEventListener('pointerdown', tap);
    window.addEventListener('keydown', tap);
    let frame;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const st = stage(), list = st?.script ? live.current.targets().filter(x => x.offset > -SHOW && x.offset < .08) : [];
      const news = st?.script && live.current.passed();
      if (news) setWord({ ...news, id: ++id });
      const el = layer.current, shot = list.reduce((a, b) => !a || b.offset > a.offset ? b : a, null); // 가장 먼저 닿을 화살
      if (!el) return;
      el.style.visibility = shot ? 'visible' : 'hidden';
      if (!shot) return;
      const p = st.toClient(st.zonePoint(shot.zone)), left = Math.max(0, -shot.offset), wide = windowOf(rule, shot.chance);
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      el.style.setProperty('--ring', 1 + left / SHOW * 2.4);
      el.style.setProperty('--wide', 1 + wide / SHOW * 2.4);
      el.dataset.open = !shot.open && left <= wide;
      el.dataset.bare = shot.open;
    };
    draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointerdown', tap); window.removeEventListener('keydown', tap); };
  }, [stage, rule]);
  return <>
    <div ref={layer} className="timing-ring" aria-hidden="true"><i className="timing-goal" /><i className="timing-wide" /><i className="timing-close" /></div>
    {word && <b key={word.id} className={`timing-word is-${word.word}`} style={{ left: word.x, top: word.y }} role="status">{WORD[word.word]}</b>}
  </>;
}

/** 카드를 고르는 동안만 보이는 규칙 단추와 지금까지의 성적 */
export function TimingRules({ rule, onRule, score, bare }) {
  return <div className="timing-rules" role="group" aria-label="패링 판정 방식">
    {Object.entries(TIMING_RULES).map(([key, { name }]) => <button key={key} type="button" aria-pressed={rule === key} onClick={() => onRule(key)}>{name}</button>)}
    <small>{bare && rule !== 'off' && !score.shots ? '카드로 막을 곳을 먼저 정한다. 빈 곳은 눌러도 못 막는다' : rule === 'pure' && score.shots ? `맞춤 ${score.perfect + score.good} · 막기 ${score.shots - score.perfect - score.good}`
      : rule !== 'off' && score.shots ? `완벽 ${score.perfect} · 패링 ${score.good} · 막기 ${score.shots - score.perfect - score.good}` : TIMING_RULES[rule].text}</small>
  </div>;
}
