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
import { ACT_GOALS, JOURNEY, JOURNEY_END, MAP_POINTS, mapPoint } from '../campaign/journey.js';
import { EnemyStill } from './WorldLore.jsx';
import { CampMark } from './CampMark.jsx';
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

// Project a leg of the journey onto the painting. The camp is between
// battles, so it never occupies an enemy slot or changes an encounter seed.
function trailLayout(slots, target, act, cam, box, approaching, selected, viewOnly) {
  const positions = new Map();
  if (!cam.w || !cam.h) return { positions, early: [32, 27], late: [66.5, 50] };
  const at = (x, y) => [(x * box.w - cam.x) * 100 / cam.w, (y * box.h - cam.y) * 100 / cam.h];
  const current = slots.filter(slot => slot.act === act);
  const elite = current.at(-2);
  const narrow = box.w < 440;
  for (const slot of current) {
    const beforeBoss = slot.i - elite.i;
    const col = approaching ? [0.045, 0.13, 0.565, 0.895] : [0.065, 0.24, 0.465, 0.88];
    const x = col[beforeBoss + 2];
    const active = slot.i === target;
    const rows = slot.nodes.slice().sort((a, b) => mapPoint(a, act)[1] - mapPoint(b, act)[1]);
    rows.forEach((id, i) => {
      const y = rows.length === 1 ? 0.54 : 0.22 + i * 0.56 / (rows.length - 1);
      const row = active && viewOnly ? (id === selected ? 0.56 : y)
        : active ? Math.min(box.h - 36, Math.max(44, y * box.h)) / box.h : y;
      const spread = rows.length > 1 && i % 2 ? -0.045 : 0;
      positions.set(id, at(x + (active && viewOnly ? 0 : spread), row));
    });
  }
  if (approaching) positions.set(current.at(-3).chosen, at(0.105, 0.58));
  return { positions, entry: at(0.052, 0.51), early: at(0.32, 0.27), late: at(approaching ? 0.73 : 0.665, narrow ? 0.41 : 0.5) };
}

const CAMP_NAMES = { rest: '휴식', upgrade: '단련', remove: '덜어내기' };

/**
 * 원정 지도 (가안 2026-12-14): the island painting with the expedition drawn on it. Fights are pixel diamonds on
 * the painted places, the roads already walked burn gold, the hero's token stands where the last fight was won,
 * and the camera holds on the current act (panning over when an act is crossed).
 * mode 'choose': the next stop has several roads; tap one, read it in the side sheet, [이 길로 간다] walks there.
 * mode 'view': the coming fight is marked; nothing to choose. mode 'end': the whole way to the bridge.
 */
export function RouteMap({ run, schedule, options = [], onChoose, onCamp, mode = 'choose' }) {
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
  const slots = schedule.map((s, i) => ({ i, act: s.act, chosen: s.enemy, nodes: routeLayer(schedule, i) }));
  const approaching = mode === 'view' && schedule[target + 1]?.endOfAct;
  const layout = mode === 'end' ? { positions: new Map() }
    : trailLayout(slots, target, act, cam, box, approaching, stop.enemy, !choosing);
  const point = (id, region) => (region === act && layout.positions.get(id)) || mapPoint(id, region);
  const positions = new Map(options.map(id => [id, point(id, act)]));
  const camps = [];
  const edges = [];
  slots.forEach((slot, c) => {
    const next = slots[c + 1];
    if (!next || (mode !== 'end' && (next.act !== act || (approaching && slot.i < target - 1)))) return;
    const elite = schedule[next.i].endOfAct ? slot.i : schedule[next.i + 1]?.endOfAct ? next.i : null;
    const visit = run.camps?.[elite];
    const early = elite === next.i;
    const via = elite != null && (mode === 'end' || slot.act === act)
      && (early ? visit?.when === 'early' : visit?.when !== 'early') && visit?.action !== 'skip';
    let waypoint;
    if (via) {
      if (mode === 'end') {
        const [ax, ay] = point(slot.chosen, slot.act);
        const [bx, by] = point(next.chosen, next.act);
        waypoint = [(ax + bx) / 2, (ay + by) / 2 - 5];
      } else waypoint = early ? layout.early : layout.late;
      if (waypoint) camps.push({ elite, waypoint, visit, early });
    }
    slot.nodes.forEach((a) => next.nodes.forEach((b) => {
      const sa = state(slot.i, a);
      const sb = state(next.i, b);
      if (sa === 'closed' || sb === 'closed') return;
      // Older saves seeded elites independently. Keep the route actually taken,
      // even if a new journey could no longer pick that particular connection.
      const travelled = sa === 'done' && (sb === 'done' || sb === 'next');
      if (!travelled && !linked(a, b, slot.nodes, next.nodes)) return;
      const kind = sa === 'done' && sb === 'done' ? 'done'
        : sa === 'done' && sb === 'open' ? (b === picked ? 'picked' : 'open')
          : sa === 'done' && sb === 'next' ? 'next'
            : sa === 'open' && a === picked ? 'lead'
              : 'ahead';
      const p = slot.act !== act && layout.entry ? layout.entry : point(a, slot.act);
      const q = point(b, next.act);
      const key = `${slot.i}-${a}-${b}`;
      if (waypoint) {
        if (!early || b === next.chosen) edges.push({ key: key + '-in', kind: visit && sa === 'done' ? 'done' : kind, p, q: waypoint });
        const outgoing = !early && sa === 'open' ? picked : slot.chosen;
        if (a === outgoing) edges.push({ key: key + '-out', kind: visit && sb === 'next' ? 'next' : kind, p: waypoint, q });
      } else edges.push({ key, kind, p, q });
      if (onCamp && early && layout.early && a === slot.chosen && b === next.chosen) {
        edges.push({ key: 'detour-in', kind: 'detour', p, q: layout.early },
          { key: 'detour-out', kind: 'detour', p: layout.early, q });
      }
    }));
  });
  const last = slots.at(-1);
  if (mode === 'end') edges.push({ key: 'goal', kind: 'done', p: mapPoint(last.nodes[0], last.act), q: MAP_POINTS.goal });
  const order = { ahead: 1, goal: 1, lead: 2, detour: 2, open: 3, next: 4, done: 5, picked: 6 };
  edges.sort((a, b) => order[a.kind] - order[b.kind]);

  const rested = camps.find(c => c.visit && (c.early ? c.elite : c.elite + 1) === target);
  const here = mode === 'end' ? MAP_POINTS.goal : walking ? point(picked, act)
    : rested?.waypoint ?? (from && from.act !== act && layout.entry ? layout.entry : from ? point(from.enemy, from.act) : point(null, 0));
  const goalIndex = mode === 'end' ? 3 : act;
  const hint = routeWhisper(picked, run.fighter, run);
  const lore = ROUTE_PATHS[picked];
  const enemy = ENEMIES[picked];
  const brief = enemy ? fieldBriefing({ ...stop, enemy: picked }) : null;
  const roads = options.map(id => ({
    id, path: ROUTE_PATHS[id]?.path ?? ENEMIES[id].name,
    warning: (b => b?.rule?.name ?? b?.label)(id === picked ? brief : fieldBriefing({ ...stop, enemy: id })), // 길을 가르는 것은 적의 기믹이다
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
          <div className="route-map-fog" style={{ '--fx': `${view.x}%`, '--fy': `${view.y}%` }} aria-hidden="true" />
          <svg className="route-map-lines" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {edges.map(({ key, kind, p, q }) => {
              const [x1, y1] = svgPoint(p); const [x2, y2] = svgPoint(q);
              return <line key={key} className={`is-${kind}${kind === 'picked' && walking ? ' is-walking' : ''}`} x1={x1} y1={y1} x2={x2} y2={y2} pathLength="100" />;
            })}
          </svg>
          {mode === 'end' && <span className="route-map-goal" style={{ left: `${MAP_POINTS.goal[0]}%`, top: `${MAP_POINTS.goal[1]}%` }}>
            <i aria-hidden="true" /><b>첫 종</b>
          </span>}
          {camps.map(({ waypoint: [x, y], elite, visit }) => {
            const name = CAMP_NAMES[visit?.action] ?? (approaching ? '보스 전' : '야영지');
            return <span key={elite} className={`route-camp-pin ${visit ? 'is-visited' : 'is-ahead'}`}
              role="img" aria-label={`${schedule[elite].act + 1}막 · ${name}`} title={name} style={{ left: x + '%', top: y + '%' }}>
              <CampMark action={visit?.action ?? 'rest'} />
              {mode !== 'end' && <b>{name}</b>}
            </span>;
          })}
          {onCamp && layout.early && <button type="button" className="route-camp-pin is-detour" onClick={onCamp}
            style={{ left: layout.early[0] + '%', top: layout.early[1] + '%' }}
            aria-label="전투 전 야영지 · 휴식, 단련, 덜어내기">
            <CampMark action="rest" /><b>휴식 · 단련</b>
          </button>}
          {slots.map((slot) => slot.nodes.map((id) => {
            const s = state(slot.i, id);
            if (mode !== 'end' && (slot.act !== act || s === 'closed'
              || approaching && slot.i < target - 1)) return null;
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
          <span className={`route-map-hero${walking ? ' is-walking' : ''}${rested ? ' is-camped' : ''}`} style={{ left: `${here[0]}%`, top: `${here[1]}%` }} aria-hidden="true">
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
            {brief?.rule && <p className="route-map-rule"><b>{brief.rule.name}</b> {brief.rule.text}</p>}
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
