import { Speech } from './Speech.jsx';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { backdrops } from '../art/encounter-assets.js';
import './camp-fire.css';

// 모닥불 (가안 2026-12-18): the road on the map leads to fights; the camp is one place.
// Its three services are the objects already painted in the camp backdrop (480×270),
// so a choice is the thing itself: lie down on the bedroll, put a card in the fire, work at the anvil.
// Rules, availability and effects come from the caller exactly as for CampFork.
const ART = [480, 270];
// Object boxes in backdrop pixels. Labels sit above or below so the three never collide.
export const CAMP_SPOTS = {
  remove: { x: 134, y: 164, w: 48, h: 42, label: 'above' },
  rest: { x: 184, y: 172, w: 44, h: 24, label: 'below' },
  upgrade: { x: 272, y: 168, w: 46, h: 44, label: 'above' },
};
// At 1× the window sits a little lower so labels above the fire and below the bedroll both fit.
const FOCUS = { 2: [225, 184], 1: [225, 190] };
// One campfire line per fighter, word for word from the approved scenarios (작가 승인 2026-12-18 "좋아").
// Chapter 1 only: chapters advance per finished expedition, which the game does not track yet,
// so later lines would spoil. hero = 검은 검사 1장 모닥불, liv = 리브 RV01.
export const CAMP_LINES = {
  hero: { who: '검은 검사', line: '내가 낯선 건 이 세계인가, 이 몸인가.' },
  liv: { who: '리브', line: '불이 꺼지기 전에 돌아온다고 했어.' },
};
// Quiet per-action whispers shown only after the player actively picks a campfire service;
// initial entry keeps the approved Chapter 1 line above intact.
export const CAMP_ACTION_LINES = {
  hero: {
    rest: '불에서 손을 뗐는데도 흉터가 뜨겁군.',
    upgrade: '이 각도야. 손이 먼저 아는군.',
    remove: '이 버릇은 여기 두고 가지.',
  },
  liv: {
    rest: '불이 꺼지기 전까지만 쉴게.',
    upgrade: '갈고리 끝이 무뎌졌네. 손질해 둘까?',
    remove: '짐을 덜면 한 걸음은 더 따라잡겠지.',
  },
};
// The line goes along the top of the window, the bottom, or folded into the top-left corner,
// wherever it clears every object label; if neither edge is clear it stays hidden.
const LINE_EDGES = ['top', 'bottom', 'corner'];
const overlaps = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);

// Height a label needs above or below its object, in screen px: name (22px at 2×, 11px at 1×) ×1.1,
// effect 11px ×1.4, and the 2×2px gap. On landscape phones the 추천 pennant rides beside the name;
// elsewhere it hangs under it and adds ADVICE_ROOM.
export const LABEL_ROOM = { 2: 44, 1: 32 };
export const ADVICE_ROOM = 18;
const ABOVE_TOP = Math.min(...Object.values(CAMP_SPOTS).filter(s => s.label === 'above').map(s => s.y));
const BELOW_BOTTOM = Math.max(...Object.values(CAMP_SPOTS).filter(s => s.label === 'below').map(s => s.y + s.h));

/** Whole-pixel scale and offset that keep the painted objects centred and every label inside the window. */
export function campView(width, height, compact, shortLandscape, room) {
  const scale = compact || shortLandscape ? 1 : 2;
  const [fx, fy] = FOCUS[scale];
  const x = Math.round(width / 2 - fx * scale);
  const need = room ?? LABEL_ROOM[scale];
  // slide the scene up or down just enough that labels above and below both stay in;
  // if the window cannot hold both, split the shortfall evenly
  const lo = need - ABOVE_TOP * scale;
  const hi = height - need - BELOW_BOTTOM * scale;
  const centred = Math.round(height / 2 - fy * scale);
  const y = lo <= hi ? Math.min(hi, Math.max(lo, centred)) : Math.round((lo + hi) / 2);
  // keep the art filling the window; a window wider than the art centres it instead
  const clamp = (v, size, art) => size >= art * scale ? Math.round((size - art * scale) / 2) : Math.min(0, Math.max(size - art * scale, v));
  return { scale, x: clamp(x, width, ART[0]), y: clamp(y, height, ART[1]) };
}

export function CampFire({ fighter, early, compact, options, selected, onPick }) {
  const frame = useRef(null);
  const [view, setView] = useState({ scale: 2, x: 0, y: 0 });
  const [edge, setEdge] = useState('top');
  const [picked, setPicked] = useState(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return undefined;
    const measure = () => {
      const wide = typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
      const short = wide && window.innerHeight <= 385;
      // same breakpoint as camp-fire.css: landscape phones put the pennant beside the name
      const scale = compact || short ? 1 : 2;
      const room = LABEL_ROOM[scale] + (compact || (wide && window.innerHeight <= 559) ? 0 : ADVICE_ROOM);
      setView(campView(el.clientWidth, el.clientHeight, compact, short, room));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [compact]);
  const baseLine = CAMP_LINES[fighter];
  const actionLine = picked && picked === selected && CAMP_ACTION_LINES[fighter]?.[picked];
  const spoken = !compact && baseLine ? (actionLine ? { who: baseLine.who, line: actionLine } : baseLine) : false;
  useLayoutEffect(() => {
    const line = frame.current?.querySelector('.camp-fire-line');
    if (!line) return;
    const labels = [...frame.current.querySelectorAll('.camp-fire-label')].map(n => n.getBoundingClientRect());
    const at = LINE_EDGES.find(e => {
      line.dataset.edge = e;
      const box = line.getBoundingClientRect();
      return !labels.some(q => overlaps(q, box));
    }) ?? 'none';
    line.dataset.edge = at;
    setEdge(at);
  }, [view, spoken && spoken.line, selected, options]);
  return <div className="route-camp camp-fire" data-editing={compact} data-early={early}>
    {early && <p className="camp-timing">이번 막 1회 · 지금 쓰면 보스 앞은 통과</p>}
    <div className="camp-fire-frame" ref={frame}>
      {spoken && <p key={spoken.line} className="camp-fire-line" data-edge={edge} aria-hidden={edge === 'none' || undefined}>
        <b>{spoken.who}</b><Speech who={spoken.who}>“{spoken.line}”</Speech></p>}
      <div className="camp-fire-scene camp-options" role="group" aria-label="보상 종류"
        style={{ '--s': view.scale, '--ox': view.x + 'px', '--oy': view.y + 'px', backgroundImage: `url(${backdrops.camp})` }}>
        <span className="camp-fire-sparks" aria-hidden="true"><i /><i /><i /><i /></span>
        {options.map(({ id, name, enabled, effect, recommended }) => {
          const spot = CAMP_SPOTS[id];
          return <button type="button" key={id} className={`camp-option is-${id}`} data-label={spot.label}
            aria-pressed={enabled && selected === id} disabled={!enabled} onClick={() => { setPicked(id); onPick(id); }}
            style={{ '--x': spot.x, '--y': spot.y, '--w': spot.w, '--h': spot.h }}>
            <span className="camp-fire-label">
              <b>{name}</b>
              {enabled && recommended && <em className="camp-option-advice">추천</em>}
              <span className="camp-option-effect">{effect}</span>
            </span>
          </button>;
        })}
      </div>
    </div>
  </div>;
}
