import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import worldUrl from '../../../assets/melee/world-route.webp';
import nodeBattle from '../../../assets/ui-kit/A10-map-node-battle.png';
import nodeElite from '../../../assets/ui-kit/A10-map-node-elite.png';
import nodeBoss from '../../../assets/ui-kit/A10-map-node-boss.png';
import nodeLocked from '../../../assets/ui-kit/A10-map-node-locked.png';
import nodeDone from '../../../assets/ui-kit/A10-map-node-facility.png';
import { fighterPortrait } from '../art/premiere.js';
import { routeWhisper } from '../campaign/bonds.js';
import { HIDDEN_ROAD, routeLayer } from '../campaign/expedition.js';
import { stopSpoils } from '../campaign/deck-run.js';
import { fieldBriefing } from '../campaign/field-preparation.js';
import { ENEMIES } from '../campaign/route.js';
import { ROUTE_PATHS, routeLayerNote } from '../campaign/route-lore.js';
import { ACT_GOALS, ACT_VIEWS, JOURNEY, JOURNEY_END, MAP_POINTS, mapPoint } from '../campaign/journey.js';
import { EnemyStill } from './WorldLore.jsx';
import './route-map.css';

const TIER = { normal: '일반', elite: '엘리트', boss: '보스' };
const FRAME = { normal: nodeBattle, elite: nodeElite, boss: nodeBoss };
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const W = 160; const H = 90; // the painting's 16:9 box in SVG units
const svgPoint = ([x, y]) => [x * W / 100, y * H / 100];

/** Whether a road leads to a road of the next stop: a road normal j leads to elites j and j+1, all else to all. */
function linked(from, to, fromLayer, toLayer) {
  const roadsToElites = ENEMIES[fromLayer[0]]?.tier === 'normal' && ENEMIES[toLayer[0]]?.tier === 'elite';
  if (!roadsToElites || from === HIDDEN_ROAD || fromLayer.length < 2 || toLayer.length !== 3) return true;
  const j = fromLayer.indexOf(from);
  return toLayer.indexOf(to) === j || toLayer.indexOf(to) === j + 1;
}

/** The part of the painting an act's fights span (with room for labels and the enemies drawn above nodes). */
function actFrame(schedule, act) {
  const points = schedule.flatMap((s, i) => (s.act === act ? routeLayer(schedule, i).map((id) => mapPoint(id, act)) : []));
  if (act === 2) points.push(MAP_POINTS.goal);
  const xs = points.map(([x]) => x); const ys = points.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 2, sx: x1 - x0 + 14, sy: y1 - y0 + 26 };
}

/** Fits the act's frame in the board while the painting still covers it. */
function camera(view, box, whole) {
  if (!box.w || !box.h) return { w: 0, h: 0, x: 0, y: 0 };
  // The ending must include the gate, the foundry on the south coast and the
  // last bell. A cover crop cuts two of those off on short or narrow screens.
  if (whole) {
    const w = Math.min(box.w, box.h * 16 / 9);
    const h = w * 9 / 16;
    return { w, h, x: (box.w - w) / 2, y: (box.h - h) / 2 };
  }
  const fit = Math.min(box.w / (view.sx / 100), (box.h / (view.sy / 100)) * 16 / 9);
  const w = Math.max(fit, box.w, box.h * 16 / 9);
  const h = w * 9 / 16;
  const clamp = (v, size, room) => Math.min(0, Math.max(room - size, v));
  return { w, h, x: clamp(box.w / 2 - (view.x / 100) * w, w, box.w), y: clamp(box.h / 2 - (view.y / 100) * h, h, box.h) };
}

// Separate available roads by at least one 44px touch target.
// The line endpoints and the walking token must use the same adjusted positions.
function roadPositions(options, act, cam, box) {
  const positions = new Map(options.map((id) => [id, mapPoint(id, act)]));
  if (!cam.h || box.h < 140) return positions;
  // A pin also needs space for its name below and a small sprite above.
  for (const [id, [x, y]] of positions) {
    const row = Math.max(52, Math.min(box.h - 44, cam.y + y * cam.h / 100));
    const col = Math.max(58, Math.min(box.w - 58, cam.x + x * cam.w / 100));
    positions.set(id, [(col - cam.x) * 100 / cam.w, (row - cam.y) * 100 / cam.h]);
  }
  // Some opening decks offer three roads. Distribute them in map order, leaving
  // room for all later rows as we place each one.
  const rows = [...positions.keys()].sort((a, b) => positions.get(a)[1] - positions.get(b)[1]);
  const step = Math.min(46, (box.h - 84) / Math.max(1, rows.length - 1));
  let previous = 40 - step;
  rows.forEach((id, i) => {
    const [x, y] = positions.get(id);
    const latest = box.h - 44 - step * (rows.length - i - 1);
    const row = Math.max(previous + step, Math.min(latest, cam.y + y * cam.h / 100));
    positions.set(id, [x, (row - cam.y) * 100 / cam.h]);
    previous = row;
  });
  return positions;
}

/**
 * 원정 지도 (가안 2026-12-14): the island painting with the expedition drawn on it. Fights are pixel diamonds on
 * the painted places, the roads already walked burn gold, the hero's token stands where the last fight was won,
 * and the camera holds on the current act (panning over when an act is crossed).
 * mode 'choose': the next stop has several roads; tap one, read it in the side sheet, [이 길로 간다] walks there.
 * mode 'view': the coming fight is marked; nothing to choose. mode 'end': the whole way to the bridge.
 */
export function RouteMap({ run, schedule, options = [], onChoose, mode = 'choose' }) {
  const choosing = mode === 'choose';
  const target = mode === 'end' ? schedule.length : choosing ? run.index + 1 : run.index;
  const stop = schedule[Math.min(target, schedule.length - 1)];
  const act = mode === 'end' ? 2 : stop.act;
  const from = choosing ? schedule[run.index] : schedule[target - 1];
  const crossed = choosing && from && from.act !== act;
  const [picked, setPicked] = useState(options[0]);
  const [walking, setWalking] = useState(false);
  const [panning, setPanning] = useState(false);
  const [view, setView] = useState(() => actFrame(schedule, crossed ? from.act : act));
  const [box, setBox] = useState({ w: 0, h: 0 });
  const board = useRef(null);
  const timer = useRef(null);

  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return undefined;
    const measure = () => {
      // Never interpolate from the old viewport when the phone rotates.
      setPanning(false);
      setBox({ w: el.clientWidth, h: el.clientHeight });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!crossed) return undefined;
    const t = setTimeout(() => {
      setPanning(true);
      setView(actFrame(schedule, act));
    }, reduced() ? 0 : 650);
    return () => clearTimeout(t);
  }, [crossed, act, schedule]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const state = (i, enemy) => {
    if (i < target || mode === 'end') return enemy === schedule[i].enemy ? 'done' : 'closed';
    if (i === target) return choosing ? (options.includes(enemy) ? 'open' : 'closed') : (enemy === stop.enemy ? 'next' : 'closed');
    return 'ahead';
  };
  const cam = camera(view, box, mode === 'end');
  const pins = mode === 'view' ? [stop.enemy] : options;
  const positions = roadPositions(pins, act, cam, box);
  const point = (id, region) => (region === act && positions.get(id)) || mapPoint(id, region);
  const slots = schedule.map((s, i) => ({ i, act: s.act, nodes: routeLayer(schedule, i) }));
  const edges = [];
  slots.forEach((slot, c) => {
    const next = slots[c + 1];
    if (!next) return;
    slot.nodes.forEach((a) => next.nodes.filter((b) => linked(a, b, slot.nodes, next.nodes)).forEach((b) => {
      const sa = state(slot.i, a);
      const sb = state(next.i, b);
      const far = slot.act > act && next.act > act;
      const kind = far ? 'far' : sa === 'done' && sb === 'done' ? 'done'
        : sa === 'done' && sb === 'open' ? (b === picked ? 'picked' : 'open')
          : sa === 'done' && sb === 'next' ? 'next'
            : sa === 'open' && a === picked ? 'lead'
              : sa === 'closed' || sb === 'closed' ? 'closed' : 'ahead';
      edges.push({ key: `${slot.i}-${a}-${b}`, kind, p: point(a, slot.act), q: point(b, next.act) });
    }));
  });
  const last = slots.at(-1);
  edges.push({ key: 'goal', kind: mode === 'end' ? 'done' : 'goal', p: mapPoint(last.nodes[0], last.act), q: MAP_POINTS.goal });
  const order = { far: -1, closed: 0, ahead: 1, goal: 1, lead: 2, open: 3, next: 4, done: 5, picked: 6 };
  edges.sort((a, b) => order[a.kind] - order[b.kind]);

  const here = mode === 'end' ? MAP_POINTS.goal : walking ? point(picked, act) : from ? mapPoint(from.enemy, from.act) : MAP_POINTS.gate;
  const goalIndex = mode === 'end' ? 3 : act;
  const hint = routeWhisper(picked, run.fighter);
  const lore = ROUTE_PATHS[picked];
  const enemy = ENEMIES[picked];
  const brief = enemy ? fieldBriefing({ ...stop, enemy: picked }) : null;
  const roads = options.map(id => ({
    id, path: ROUTE_PATHS[id]?.path ?? ENEMIES[id].name,
    warning: (id === picked ? brief : fieldBriefing({ ...stop, enemy: id }))?.label,
    spoils: stopSpoils(schedule, target, id, { compact: true }),
  }));
  const otherMarks = roads.length === 1 ? brief?.marks : brief?.marks.filter(mark => mark !== brief.label);
  const sameReward = roads.every(road => road.spoils === roads[0].spoils);
  const note = routeLayerNote(ENEMIES[stop.enemy]?.tier);
  const won = crossed ? ACT_GOALS[from.act] : null;

  function go() {
    if (walking) return;
    setWalking(true);
    timer.current = setTimeout(() => onChoose(picked), reduced() ? 0 : 950);
  }

  const goals = <ol className="route-map-quest" aria-label={`원정 목표 · ${JOURNEY.title}`}>
      <li className="route-map-quest-title"><b>{JOURNEY.title}</b></li>
      {ACT_GOALS.map((g, i) => <li key={g.region} className={i < goalIndex ? 'is-done' : i === goalIndex ? 'is-now' : ''} aria-current={i === goalIndex ? 'step' : undefined}>
        <span>{i + 1}막</span> {g.goal}{i < goalIndex && <em> · {g.prize}</em>}
      </li>)}
    </ol>;

  return <section className={`route-map is-${mode}`} aria-label={choosing ? '다음 길 선택' : '원정 지도'}>
    {mode === 'end' && goals}
    <div className="route-map-stage">
      <div className="route-map-board" ref={board} data-act={act}>
        <div className={`route-map-world${panning ? ' is-panning' : ''}`} style={{ width: cam.w, height: cam.h, transform: `translate(${cam.x}px, ${cam.y}px)` }}>
          <img className="route-map-art" src={worldUrl} alt="" draggable={false} />
          <div className="route-map-fog" style={{ '--fx': `${ACT_VIEWS[act].x}%`, '--fy': `${ACT_VIEWS[act].y}%` }} aria-hidden="true" />
          <svg className="route-map-lines" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {edges.map(({ key, kind, p, q }) => {
              const [x1, y1] = svgPoint(p); const [x2, y2] = svgPoint(q);
              return <line key={key} className={`is-${kind}${kind === 'picked' && walking ? ' is-walking' : ''}`} x1={x1} y1={y1} x2={x2} y2={y2} pathLength="100" />;
            })}
          </svg>
          <span className="route-map-goal" style={{ left: `${MAP_POINTS.goal[0]}%`, top: `${MAP_POINTS.goal[1]}%` }}>
            <i aria-hidden="true" /><b>첫 종</b>
          </span>
          {slots.map((slot) => slot.nodes.map((id) => {
            const s = slot.act > act && mode !== 'end' ? 'far' : state(slot.i, id);
            const [x, y] = point(id, slot.act);
            const tier = id ? ENEMIES[id]?.tier : 'gate';
            const label = id ? ROUTE_PATHS[id]?.path ?? ENEMIES[id]?.name ?? id : '관문';
            const style = { left: `${x}%`, top: `${y}%` };
            // Keep neighboring labels clear of each other's sprites on a narrow map.
            if (s === 'open' && positions.size > 1) {
              const peers = [...positions].filter(([key]) => key !== id).map(([, pos]) => pos);
              const [ox, oy] = peers.sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0];
              // Paint upper captions above every sprite below them.
              style.zIndex = 4 + peers.filter(([, row]) => row > y).length;
              const room = cam.x + x * cam.w / 100;
              const above = cam.y + y * cam.h / 100;
              if (above < 62) style['--enemy-size'] = `${Math.max(30, Math.floor(above) - 8)}px`;
              const nearHero = !walking && Math.abs((here[1] - y) * cam.h / 100 - 48) < 30
                && Math.abs(here[0] - x) * cam.w / 100 < 96;
              if (nearHero || (Math.abs(oy - y) * cam.h / 100 < 96 && Math.abs(ox - x) * cam.w / 100 < 100)) {
                const toLeft = nearHero ? x < here[0] : x < ox;
                if (toLeft && room > 104) style['--label-x'] = '-95%';
                if (!toLeft && room < box.w - 104) style['--label-x'] = '-5%';
                if (nearHero && Math.abs(here[0] - x) * cam.w / 100 < 18) {
                  style['--label-x'] = room < box.w / 2 ? '20px' : 'calc(-100% - 20px)';
                }
              }
            }
            const frame = s === 'done' ? nodeDone : s === 'closed' ? nodeLocked : FRAME[tier] ?? nodeBattle;
            if (s === 'far') return <span key={`${slot.i}-${id}`} className="route-node is-far" style={{ left: `${x}%`, top: `${y}%` }} />;
            const show = s === 'open' || s === 'next' || (tier === 'boss' && slot.act === act && s === 'ahead');
            const body = <>
              {show && id && <EnemyStill enemy={id} className={`route-node-enemy${s === 'ahead' ? ' is-shadow' : ''}`} />}
              <img className="route-node-frame" src={frame} alt="" draggable={false} />
              <span className="route-node-label">{tier === 'boss' ? ENEMIES[id]?.name : label}</span>
            </>;
            const cls = `route-node is-${s} is-tier-${tier}${picked === id && s === 'open' ? ' is-picked' : ''}`;
            return s === 'open'
              ? <button type="button" key={`${slot.i}-${id}`} className={cls} style={style} aria-pressed={picked === id}
                aria-label={`${label} · ${ENEMIES[id]?.name}`} disabled={walking} onClick={() => setPicked(id)}>{body}</button>
              : <span key={`${slot.i}-${id}`} className={cls} style={style} title={label}>{body}</span>;
          }))}
          <span className={`route-map-hero${walking ? ' is-walking' : ''}`} style={{ left: `${here[0]}%`, top: `${here[1]}%` }} aria-hidden="true">
            <img src={fighterPortrait(run.fighter)} alt="" />
          </span>
        </div>
      </div>
      {choosing && enemy && <aside className="route-map-sheet" aria-live="polite">
        {options.length > 1 && <div className="compare-roads" role="group" aria-label="위험과 보상 비교">
          {roads.map(({ id, path, warning, spoils }) => <button key={id} type="button" aria-pressed={picked === id} disabled={walking}
            onClick={() => setPicked(id)}>
            <span className={picked === id ? 'route-map-path' : undefined}>{path}</span>
            <small>{id === HIDDEN_ROAD && '숨은 길 · '}{warning}</small>
            {!sameReward && <b>{spoils}</b>}
          </button>)}
        </div>}
        <div className="route-map-pick">
          <EnemyStill key={picked} enemy={picked} className="route-map-enemy" />
          <div>
            {roads.length === 1 && <p className="route-map-path">{lore?.path ?? enemy.name}</p>}
            <p className="route-map-who"><b>{enemy.name}</b> <small>{picked === HIDDEN_ROAD ? '숨은 길' : TIER[enemy.tier]}</small></p>
            {otherMarks?.length > 0 && <p className="route-map-marks">{otherMarks.join(' · ')}</p>}
          </div>
        </div>
        {hint && <p className="route-map-hint">{hint}</p>}
        <div className="route-map-spoils">
          {sameReward && <b>승리 시　{roads[0].spoils}</b>}
          <span>확정 후 변경 불가</span>
        </div>
        <button type="button" className="deck-run-primary" disabled={walking} onClick={go}>이 길로 간다</button>
      </aside>}
    </div>
    {mode !== 'end' && <details className="deck-note route-map-info">
      <summary>{won && <span className="route-map-won" role="status">{from.act + 1}막 완수 · {won.prize}　</span>}{choosing ? '길 정보' : `${act + 1}막 · ${ACT_GOALS[act]?.goal}`}</summary>
      {choosing && brief?.marks.length > 0 && <p className="route-map-marks">{brief.marks.join(' · ')}</p>}
      {won && <p className="route-map-caption">{won.won}</p>}
      {choosing && lore && <p className="route-map-line">{lore.line}</p>}
      {choosing && <p className="route-map-note"><b>{note.title}</b> {note.text}</p>}
      {mode === 'view' && <p className="route-map-caption">{ACT_GOALS[act]?.why}</p>}
      {goals}
    </details>}
    {mode === 'end' && <div className="route-map-caption is-end">{JOURNEY_END.map((line) => <p key={line}>{line}</p>)}</div>}
  </section>;
}
