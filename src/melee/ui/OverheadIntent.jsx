import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TUNING, ZONES } from '../engine/index.js';
import { shotZone } from '../engine/suggest.js';
import { planVerdict, zoneForecast } from './zone-forecast.js';

const SPECIAL_RESPONSE = {
  precise: '첫 발을 정밀 패링해 연계 차단',
  evade: '첫 장판을 회피해 연계 차단',
  connect: 'CONNECT에 연결된 카드로 첫 발을 막아 연계 차단',
};

// measure before paint in the browser; on the server (tests) there is nothing to measure
const useMeasureEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const BUBBLE_TOP = 112; // below the top bar (board px)
const BUBBLE_BELOW_HINT = 194; // below the two-line first-turn hint (board px)
const SIDE_GAP = 70; // from the head's centre to the bubble's edge when it stands beside the head
const SIDE_OVERLAP = 40; // how far the clamped bubble may cover the head before it moves beside it

/**
 * The enemy's intent as the baseball duel shows the pitcher's: one small 3x3 body map over its head. Lit cells are
 * where the volley can land (brighter = likelier), the numbers are the shot order (the same numbers sit on the
 * hero's body), red is a piercing shot only the precise catch answers, hatched is a ground attack only the evade
 * answers, teal is answered by the plan. One line under it: shots no card touches and the damage the plan still expects.
 */
export function OverheadIntent({ battle, analysis, at, keepTipClear = false }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 170, h: 190 });
  useMeasureEffect(() => {
    const el = ref.current;
    if (el && (Math.abs(el.offsetWidth - size.w) > 1 || Math.abs(el.offsetHeight - size.h) > 1)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!at) return null;
  const { label, retreat, special } = battle.intent;
  const cells = zoneForecast(battle.intent, analysis);
  const covered = new Set(analysis.covered);
  const live = battle.intent.shots.slice(0, analysis.interrupt ? 1 : analysis.shots.length);
  const numbers = ZONES.map(() => []);
  live.forEach((shot, i) => { const z = shotZone(shot); if (z != null) numbers[z].push(i); });
  const isPiercing = (i) => live[i].red != null;
  const mixed = numbers.map((order) => order.some(isPiercing) && order.some((i) => !isPiercing(i) && !live[i].ground));
  const piercingOrder = mixed.some(Boolean) ? live.flatMap((shot, i) => shot.red == null ? [] : [i + 1]) : [];
  const { prefix, hurt, safe: safeWord } = planVerdict(battle, analysis, cells);
  const red = cells.some((c) => c.piercing);
  const ground = cells.some((c) => c.ground);
  const redWord = battle.encounter ? '가드 관통' : '강공격';
  const name = retreat && !battle.encounter ? '후퇴 사격' : `${label}${retreat ? ' · 후퇴' : ''}`;
  const lead = battle.intent.shots[0];
  const leadZone = lead && ZONES[shotZone(lead)]?.name;
  // Give tall tells room beside the actor when the top bar limits vertical space.
  const needsSide = BUBBLE_TOP + size.h + 14 - at.y > (at.left == null ? SIDE_OVERLAP : 3);
  const leftEdge = Math.min(at.x - SIDE_GAP, (at.left ?? at.x) - 9);
  const rightEdge = Math.max(at.x + SIDE_GAP, (at.right ?? at.x) + 9);
  let side;
  if (needsSide && rightEdge + size.w + 14 <= 1440 - 16) side = 'right';
  else if (needsSide && leftEdge - size.w - 14 >= 16) side = 'left';
  const above = Math.max(size.w / 2 + 16, Math.min(1440 - size.w / 2 - 16, at.x));
  const left = side === 'right' ? rightEdge : side === 'left' ? leftEdge : above;
  const sideTop = keepTipClear && side === 'left' && at.left != null ? BUBBLE_BELOW_HINT : BUBBLE_TOP;
  const top = side ? Math.max(sideTop + size.h / 2, at.y + size.h / 4) : Math.max(BUBBLE_TOP + size.h + 14, at.y);
  const tail = side ? Math.max(18, Math.min(size.h - 18, at.y + 24 - (top - size.h / 2))) : Math.max(18, Math.min(size.w - 18, at.x - (left - size.w / 2)));
  const where = ZONES.filter((z) => numbers[z.id].length).map((z) => {
    if (mixed[z.id]) return numbers[z.id].map((i) => `${i + 1}번 ${z.name}${isPiercing(i) ? ` ${redWord}`
      : live[i].ground ? ' 바닥' : ''}`).join(', ');
    const c = cells[z.id];
    return `${numbers[z.id].map((i) => i + 1).join('·')}번 ${z.name}${c.piercing ? ` ${redWord}` : ''}${c.ground ? ' 바닥' : ''}`;
  }).join(', ');
  return (
    <div ref={ref} className={`melee-overhead${red ? ' is-red' : ''}${side ? ` is-side is-${side}` : ''}${special ? ' has-gimmick' : ''}`} style={{ left, top }} role="group"
      aria-label={`${battle.enemy.name}의 노림수 ${name}: ${where}. ${hurt ? `${prefix}예상 피해 ${hurt}` : safeWord}`}>
      <div className="melee-overhead-head" aria-hidden="true">
        {special && <b className="is-special">{special.tier === 'elite' ? '엘리트 연계' : '보스 특수기'}</b>}
        {red && !special && <b>{redWord}{piercingOrder.length > 0 && ` ${piercingOrder.join('·')}번`}</b>}
        {ground && !special && <b className="is-ground">바닥</b>}<span>{name}</span>
      </div>
      {special && <div className={`melee-overhead-special${analysis.interrupt ? ' is-ready' : ''}`} role="status">
        <strong>{analysis.interrupt ? '조건 충족 · 후속 공격 차단' : SPECIAL_RESPONSE[special.rule]}</strong>
        <span>{analysis.interrupt ? `후속 ${analysis.shots.length - 1}타 취소`
          : `${lead.ground ? '바닥' : leadZone}부터 · 총 ${analysis.shots.length}타${special.tier === 'elite' ? ' · 끝 타격 관통' : ''}`}</span>
      </div>}
      {battle.enemy.staggered && <div className="melee-overhead-opening" role="status">자세 붕괴 · 이번 턴 패링 +{Math.round(TUNING.staggerParry * 100)}%p</div>}
      <div className="melee-intent-grid" aria-hidden="true">
        {cells.map((c, id) => {
          // a threatened cell turns teal only when every attack on it is answered (piercing: the precise catch, ground:
          // the evade, normal: a card), so a guard cannot hide a ground or piercing attack sharing the zone
          const isCovered = c.threatened ? c.answered : covered.has(id);
          return (
            <i key={id} className={[
              c.weight > 0 && 'is-aimed', c.piercing && 'is-red', c.mitigated && 'is-mitigated', c.ground && 'is-ground', c.evaded && isCovered && 'is-evaded', isCovered && 'is-covered',
            ].filter(Boolean).join(' ')} style={c.weight > 0 && !c.piercing ? { '--w': c.weight.toFixed(2) } : undefined}>
              {mixed[id] ? <span className="melee-intent-mixed-order">{numbers[id].map((i, position) => <React.Fragment key={i}>
                {position > 0 && '·'}{isPiercing(i) ? <u>{i + 1}</u> : i + 1}
              </React.Fragment>)}</span> : numbers[id].length > 0 && <span>{numbers[id].map((i) => i + 1).join('·')}</span>}
            </i>
          );
        })}
      </div>
      <div className={`melee-intent-foot${hurt ? '' : ' is-safe'}`} aria-hidden="true">
        {hurt ? <>{prefix}예상 <strong>−{hurt}</strong></> : safeWord}
      </div>
      {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect} · 패링 {Math.round(analysis.baseChance * 100)}%</div>}

      <i className="melee-overhead-tail" style={side ? { top: tail } : { left: tail }} aria-hidden="true" />
    </div>
  );
}

/** Read the current plan in shot order, with floor attacks and interrupted shots omitted. */
export function ParryOdds({ analysis }) {
  const live = analysis.interrupt ? analysis.shots.slice(0, 1) : analysis.shots;
  if (!live.some((shot) => !shot.ground)) return null;
  return <div className="melee-intent-parry" role="group" aria-label="공격별 패링 확률">
    <b>현재 배치 패링</b>
    {live.map((shot, index) => shot.ground ? null
      : <span key={index}>{index + 1}번 {Math.round(shot.parry * 100)}%</span>)}
  </div>;
}
