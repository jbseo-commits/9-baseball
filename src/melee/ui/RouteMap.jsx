import React, { useState } from 'react';
import { routeLayer } from '../campaign/expedition.js';
import { fieldBriefing } from '../campaign/field-preparation.js';
import { ENEMIES } from '../campaign/route.js';
import { ROUTE_PATHS, routeLayerNote } from '../campaign/route-lore.js';
import { EnemyStill } from './WorldLore.jsx';
import './route-map.css';

const TIER = { normal: '일반', elite: '엘리트', boss: '보스' };

/** Whether a road in one column leads to a road in the next: a road normal j leads to elites j and j+1. */
function linked(from, to, fromLayer, toLayer) {
  const roadsToElites = ENEMIES[fromLayer[0]]?.tier === 'normal' && ENEMIES[toLayer[0]]?.tier === 'elite';
  if (!roadsToElites || fromLayer.length !== 2 || toLayer.length !== 3) return true;
  const j = fromLayer.indexOf(from);
  return toLayer.indexOf(to) === j || toLayer.indexOf(to) === j + 1;
}

/**
 * The act's map (경로 지도 가안): columns are the act's stops, nodes the roads of each. The roads open to the next
 * stop are buttons; picking one shows where it runs and what guards it, and [이 길로 간다] keeps it.
 */
export function RouteMap({ run, schedule, options, onChoose }) {
  const next = run.index + 1;
  const stop = schedule[next];
  const [picked, setPicked] = useState(options[0]);
  const slots = schedule.map((s, i) => i).filter((i) => schedule[i].act === stop.act);
  const columns = slots.map((i) => ({ i, nodes: routeLayer(schedule, i) }));
  const state = (i, enemy) => {
    if (i < next) return enemy === schedule[i].enemy ? 'done' : 'closed';
    if (i === next) return options.includes(enemy) ? 'open' : 'closed';
    return 'ahead';
  };
  const at = (c, r) => ({ x: ((c + 0.5) / columns.length) * 100, y: ((r + 0.5) / columns[c].nodes.length) * 100 });
  const edges = columns.slice(1).flatMap((col, c) => columns[c].nodes.flatMap((from, a) => col.nodes
    .filter((to) => linked(from, to, columns[c].nodes, col.nodes))
    .map((to) => {
      const b = col.nodes.indexOf(to);
      const fromState = state(columns[c].i, from);
      const toState = state(col.i, to);
      const kind = fromState === 'done' && toState === 'done' ? 'done'
        : fromState === 'done' && toState === 'open' ? (to === picked ? 'picked' : 'open')
          : fromState === 'open' && from === picked ? 'lead'
            : fromState === 'closed' || toState === 'closed' ? 'closed' : 'ahead';
      return { key: `${c}-${a}-${b}`, kind, p: at(c, a), q: at(c + 1, b) };
    })));
  const note = routeLayerNote(ENEMIES[stop.enemy]?.tier);
  const lore = ROUTE_PATHS[picked];
  const enemy = ENEMIES[picked];
  const brief = fieldBriefing({ ...stop, enemy: picked });
  return <section className="deck-run-rewards route-map" aria-label="다음 길 선택">
    <p className="reward-howto" role="note"><b>{note.title}</b>{note.text}
      <span className="reward-steps">① 빛나는 길을 눌러 살펴보기 ② 아래 [이 길로 간다] · 고른 길은 바꿀 수 없다</span></p>
    <p className="route-map-act">{stop.act + 1}막 지도 · {stop.region.zone}</p>
    <div className="route-map-board" data-act={stop.act}>
      <svg className="route-map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {edges.map(({ key, kind, p, q }) => <line key={key} className={`is-${kind}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {columns.map((col, c) => col.nodes.map((id, r) => {
        const s = state(col.i, id);
        const { x, y } = at(c, r);
        const tier = id ? ENEMIES[id]?.tier : 'gate';
        const label = id ? ROUTE_PATHS[id]?.path ?? ENEMIES[id]?.name ?? id : '관문';
        const style = { left: `${x}%`, top: `${y}%` };
        const body = <><i className={`route-node-mark is-${tier}`} aria-hidden="true" /><span>{label}</span></>;
        return s === 'open'
          ? <button type="button" key={`${col.i}-${id}`} className={`route-node is-open${picked === id ? ' is-picked' : ''}`} style={style}
            aria-pressed={picked === id} onClick={() => setPicked(id)}>{body}</button>
          : <span key={`${col.i}-${id}`} className={`route-node is-${s}`} style={style}>{body}</span>;
      }))}
    </div>
    {enemy && <div className="route-map-detail" aria-live="polite">
      <EnemyStill enemy={picked} className="route-map-enemy" />
      <div>
        <p className="route-map-path">{lore?.path ?? enemy.name}</p>
        <p className="route-map-who"><b>{enemy.name}</b> · {TIER[enemy.tier]}{brief?.marks.length ? ` · ${brief.marks.join(' · ')}` : ''}</p>
        {lore && <p className="route-map-line">{lore.line}</p>}
      </div>
      <button type="button" className="deck-run-primary" onClick={() => onChoose(picked)}>이 길로 간다</button>
    </div>}
  </section>;
}
