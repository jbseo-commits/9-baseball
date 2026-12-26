// 타이밍 패링의 화면: 다가오는 고리, 판정 글자, 처음 몇 번의 안내. 고리와 글자는 보기만 하고 터치를 받지 않는다.
import React, { createContext, useEffect, useRef, useState } from 'react';
import { WINDOW } from '../engine/timing.js';
import { readCombatSettings, rememberCombatSetting } from './combat-settings.js';
import { drawRings } from './pixel-ring.js';
import './timing.css';

/** 지금 전투가 손으로 패링하는 전투인가. 아니면 확률을 보여 준다. */
export const TouchContext = createContext(false);

const SHOW = .6; // 닿기 몇 초 전부터 고리가 보이나
const DOT = 2, SIDE = 89; // 도트 하나는 화면 두 칸, 그림판은 가장 큰 고리가 들어가는 홀수
const GOAL = 22; // 맞춰야 할 고리의 반지름
const LEARNED = 5; // 이만큼 맞추면 안내를 거둔다
const WORD = { hit: '패링!', early: '빨랐다', late: '늦었다', guard: '막음', open: '못 막음 · 카드 없는 곳' };

/** targets(): [{ zone, offset, live, open }] 지금 고리로 보일 화살. beat(): 매 장면 부른다. onTap(): 누른 순간의 결과 또는 null */
export function TimingRings({ stage, targets, passed, beat, onTap }) {
  const layer = useRef(null);
  const [word, setWord] = useState(null);
  const [touches, setTouches] = useState(() => readCombatSettings().touches);
  const live = useRef({}), count = useRef(touches);
  live.current = { targets, passed, beat, onTap };
  useEffect(() => {
    let id = 0, frame;
    const say = got => { if (got && (got.word !== 'open' || count.current < LEARNED)) setWord({ ...got, id: ++id }); };
    const tap = (e) => {
      if (e.type === 'keydown' ? e.repeat || e.code !== 'Space' : (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0))) return;
      if (e.target.closest?.('button, dialog, a, input')) return;
      if (e.type === 'keydown') e.preventDefault();
      const got = live.current.onTap();
      if (got?.word === 'hit' && count.current < LEARNED) {
        count.current++;
        setTouches(count.current);
        rememberCombatSetting({ touches: count.current });
      }
      say(got);
    };
    window.addEventListener('pointerdown', tap);
    window.addEventListener('keydown', tap);
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const st = stage(), el = layer.current;
      if (!el) return;
      if (st?.script) { live.current.beat(); say(live.current.passed()); }
      const list = st?.script ? live.current.targets().filter(x => x.offset > -SHOW && x.offset < .08) : [];
      const shot = list.reduce((a, b) => !a || b.offset > a.offset ? b : a, null); // 가장 먼저 닿을 화살
      el.style.visibility = shot ? 'visible' : 'hidden';
      if (!shot) return;
      const p = st.toClient(st.zonePoint(shot.zone)), left = Math.max(0, -shot.offset);
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      el.style.setProperty('--ring', 1 + left / SHOW * 2.4);
      el.style.setProperty('--wide', 1 + WINDOW / SHOW * 2.4);
      const now = !shot.open && left <= WINDOW, bare = '#ff5a4a';
      el.dataset.open = now;
      el.dataset.bare = shot.open;
      const near = GOAL * (1 + left / SHOW * 2.4) / DOT, ctx = el.firstChild.getContext?.('2d');
      if (ctx) drawRings(ctx, SIDE, [
        !shot.open && { r: GOAL * (1 + WINDOW / SHOW * 2.4) / DOT, color: '#c9a659', t: 1, dash: 3 },
        { r: GOAL / DOT, color: shot.open ? bare : '#fff4c8' },
        { r: near, color: shot.open ? bare : now ? '#ffd23f' : '#7fd8e8' },
      ].filter(Boolean));
    };
    draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointerdown', tap); window.removeEventListener('keydown', tap); };
  }, [stage]);
  return <>
    <div ref={layer} className="timing-ring" aria-hidden="true"><canvas width={SIDE} height={SIDE} /></div>
    {touches < LEARNED && <p className="timing-hint">고리가 겹칠 때 화면을 탭하면 패링 · 안 눌러도 막기는 한다</p>}
    {word && <b key={word.id} className={`timing-word is-${word.word}`} style={{ left: word.x, top: word.y }} role="status">{WORD[word.word]}</b>}
  </>;
}
