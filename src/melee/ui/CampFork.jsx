import React from 'react';
import world from '../../../assets/melee/world-route.webp';
import { fighterPortrait } from '../art/premiere.js';
import { ACT_VIEWS } from '../campaign/journey.js';
import { CampMark } from './CampMark.jsx';
import { EnemyStill } from './WorldLore.jsx';

// The line endpoints and the interactive stops share normalized map coordinates.
const fork = [[45, 18], [54, 50], [45, 82]];
export function CampFork({ fighter, stop, early, compact, options, selected, onPick }) {
  const view = ACT_VIEWS[stop.act];
  return <div className="route-camp" data-editing={compact} data-early={early}>
    {early && <p className="camp-timing">이번 막 1회 · 지금 쓰면 보스 앞은 통과</p>}
    <div className="camp-options camp-trails" role="group" aria-label="보상 종류"
      style={{ '--island': `url("${world}")`, '--camp-center': `${view.x}% ${view.y}%` }}>
      {!compact && <>
        <svg className="camp-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {options.map(({ id, enabled }, i) => {
            const [x, y] = fork[i];
            return <path key={id} className={id === selected ? 'is-lit' : enabled ? '' : 'is-off'}
              d={`M11,50 Q24,${y} ${x},${y} Q72,${y} 89,50`} vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        <span className="camp-origin" aria-hidden="true"><img src={fighterPortrait(fighter)} alt="" /></span>
        <span className="camp-destination" aria-hidden="true">
          <EnemyStill enemy={stop.enemy} className="camp-foe" />
          <b>{early ? '엘리트' : '보스'}</b>
        </span>
      </>}
      {options.map(({ id, name, enabled, effect, recommended }, i) => (
        <button type="button" key={id} className={`camp-option is-${id}`} aria-pressed={enabled && selected === id}
          style={{ left: fork[i][0] + '%', top: fork[i][1] + '%' }} disabled={!enabled} onClick={() => onPick(id)}>
          <CampMark action={id} /><b>{name}</b>
          <span className="camp-option-effect">{effect}</span>
          {enabled && recommended && <em className="camp-option-advice">추천</em>}
        </button>
      ))}
    </div>
  </div>;
}
