import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { touchBonus } from '../engine/timing.js';
import { touchGain } from '../engine/touch-text.js';
import { TouchContext } from './TimingLayer.jsx';
import { TUNING, ZONES } from '../engine/index.js';
import { landedDamage, splitPower } from '../engine/content.js';
import { shotZone } from '../engine/suggest.js';
import { normalOdds } from './placement.js';
import { liveShots, planVerdict, zoneForecast } from './zone-forecast.js';
import './intent-lane.css';

const SPECIAL_RESPONSE = {
  precise: '첫 발을 정밀 패링해 연계 차단',
  evade: '첫 장판을 회피해 연계 차단',
  connect: 'CONNECT에 연결된 카드로 첫 발을 막아 연계 차단',
};
const SHORT_RESPONSE = {
  precise: '첫 발 정밀 패링으로 차단',
  evade: '첫 장판 회피로 차단',
  connect: '첫 발 CONNECT로 차단',
};

// measure before paint in the browser; on the server (tests) there is nothing to measure
const useMeasureEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const BUBBLE_TOP = 112; // below the top bar (board px)
const BUBBLE_BELOW_HINT = 194; // below the two-line first-turn hint (board px)
const SIDE_GAP = 70; // from the head's centre to the bubble's edge when it stands beside the head
const SIDE_OVERLAP = 40; // how far the clamped bubble may cover the head before it moves beside it

// A wide or tall foe can leave no gap between its launcher and the guard.
// Give the tell a lane on the far side of the foe instead of filling that gap.
// All positions are in board units, including any exposed landscape margins.
export function intentLane({ lane, x, right, clearTop, outside }) {
  if (!lane || outside) return null;
  const em = Math.max(19, 11 / lane.scale);
  const edge = Math.min(lane.end, 1440 + 180);
  const left = Math.max(lane.hero, Math.min(edge - 8.7 * em, Math.max(x + SIDE_GAP, (right ?? x) + 18)));
  const width = Math.min(80 + 13 * em, edge - left);
  const top = left < lane.strip ? Math.max(lane.top, clearTop ?? BUBBLE_TOP) : lane.top;
  return { left, top, width };
}

const kindOf = (shot) => (shot.ground ? 'ground' : shot.red != null ? 'piercing' : 'normal');

/**
 * The volley grouped by kind (normal, piercing, ground): the damage one hit does, how many hits, which shots, and
 * whether the plan answers them. The screen shows only the small 3x3 (as the baseball pitcher's tell: pale for a
 * weak shot, deep saturated red for a strong piercing one, hatched for ground); this is what the bubble says aloud.
 */
export function intentChips(battle, analysis) {
  const live = liveShots(battle.intent, analysis);
  const groups = new Map();
  live.forEach((shot, i) => {
    const kind = kindOf(shot);
    const odds = analysis.shots[i] ?? {};
    const answered = kind === 'ground' ? odds.evade >= 0.999 : odds.guard >= 0.999;
    const group = groups.get(kind) ?? { kind, damage: 0, count: 0, answered: 0, mitigated: 0, partial: 0, orders: [] };
    const damage = splitPower(landedDamage(battle, kind !== 'normal', shot.power), shot.split);
    if (shot.split || group.total != null) group.total = (group.total ?? group.count * group.damage) + damage;
    group.damage = Math.max(group.damage, damage);
    group.count += 1;
    group.orders.push(i + 1);
    if (answered) group.answered += 1;
    else if (odds.mitigated) group.mitigated += 1;
    else if ((kind === 'ground' ? odds.evade : odds.guard) > 0) group.partial += 1;
    groups.set(kind, group);
  });
  // in the order each kind first flies
  return [...groups.values()].map((g) => {
    const state = g.answered === g.count ? 'answered' : g.answered + g.mitigated === g.count && g.mitigated ? 'mitigated'
      : g.answered + g.mitigated + g.partial > 0 ? 'partial' : 'open';
    return { ...g, state };
  });
}

export function OverheadIntent({ battle, analysis, at, keepTipClear = false }) {
  const touch = useContext(TouchContext);
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 76, h: 76 });
  useMeasureEffect(() => {
    const el = ref.current;
    if (el && (Math.abs(el.offsetWidth - size.w) > 1 || Math.abs(el.offsetHeight - size.h) > 1)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!at) return null;
  const { label, retreat, special } = battle.intent;
  const cells = zoneForecast(battle.intent, analysis);
  const chips = intentChips(battle, analysis);
  const chances = normalOdds(battle, analysis);
  const low = Math.min(...chances);
  const high = Math.max(...chances);
  const parryOdds = low === high ? low : `${low}–${high}`;
  const { prefix, hurt, estimate, safe: safeWord } = planVerdict(battle, analysis, cells);
  const red = chips.some((c) => c.kind === 'piercing');
  const redWord = battle.encounter ? '가드 관통' : '강공격';
  const kindWord = { normal: '일반', piercing: redWord, ground: '바닥' };
  const name = retreat && !battle.encounter ? '후퇴 사격' : `${label}${retreat ? ' · 후퇴' : ''}`;
  const lead = battle.intent.shots[0];
  // a new intent pops in again (the turn and the label change with it)
  const intentKey = `${battle.turn}:${label}`;
  const leadZone = lead && ZONES[shotZone(lead)]?.name;
  // A bare intent floats over the head with no frame (as a card game's enemy intent); only a tell with words in it
  // (a special, a stagger) gets the framed bubble, and moves beside a tall actor when the top bar limits space.
  const hasDetails = !!special || !!battle.enemy.staggered || analysis.connect > 0;
  const dock = hasDetails && intentLane(at);
  const compact = hasDetails && at.lane;
  const framed = hasDetails && !compact && !at.outside;
  // The forecast keeps a minimum font size on phones. Its rendered lower
  // edge can extend past the fixed board inset, especially at close range.
  const ceiling = Math.max(0, at.clearTop ?? BUBBLE_TOP);
  const needsSide = ceiling + size.h + 14 - at.y > (at.left == null ? SIDE_OVERLAP : 3);
  const leftEdge = framed ? Math.min(at.x - SIDE_GAP, (at.left ?? at.x) - 9) : at.x - SIDE_GAP;
  const rightEdge = framed ? Math.max(at.x + SIDE_GAP, (at.right ?? at.x) + 9) : at.x + SIDE_GAP;
  let side;
  if (!dock && needsSide && rightEdge + size.w + 14 <= 1440 - 16) side = 'right';
  else if (!dock && needsSide && leftEdge - size.w - 14 >= (at.lane?.hero ?? 16)) side = 'left';
  const above = Math.max(size.w / 2 + 16, Math.min(1440 - size.w / 2 - 16, at.x));
  const left = side === 'right' ? rightEdge : side === 'left' ? leftEdge : above;
  const sideTop = keepTipClear && side === 'left' && at.left != null ? Math.max(ceiling, BUBBLE_BELOW_HINT) : ceiling;
  const top = side ? Math.max(sideTop + size.h / 2, at.y + size.h / 4) : Math.max(ceiling + size.h + 14, at.y);
  // Reserve room for the portrait grid's 21 CSS px lift and 5 art px bob.
  const lift = Math.min(0, ceiling + 5 - (side ? top - size.h / 2 : top - size.h - 14));
  const tail = side ? Math.max(18, Math.min(size.h - 18, at.y + 24 - (top - size.h / 2))) : Math.max(18, Math.min(size.w - 18, at.x - (left - size.w / 2)));
  const said = chips.map((c) => c.total != null ? `${kindWord[c.kind]} ${c.count}발 합계 ${c.total}` : `${kindWord[c.kind]} ${c.damage}${c.count > 1 ? `×${c.count}` : ''} (${c.orders.join('·')}번)`).join(', ');
  const order = liveShots(battle.intent, analysis).map((s, i) => `${i + 1}타 ${s.ground ? '바닥' : ZONES[shotZone(s)]?.name}`).join(', ');
  const heading = special && <div className="melee-overhead-head" aria-hidden="true"><b className="is-special">{special.tier === 'elite' ? '엘리트 연계' : '보스 특수기'}</b></div>;
  const cancelled = analysis.shots.length - (analysis.liveCount ?? analysis.shots.length);
  const brief = compact && <div className="melee-intent-brief" role="status">
    {special && <div className={cancelled ? 'is-ready' : 'is-threat'}>
      <b>{special.text ? special.name : special.tier === 'elite' ? '엘리트 연계' : '보스 특수기'}</b>
      {cancelled ? <span>후속 {cancelled}타 차단</span> : <>
        <span aria-label={SPECIAL_RESPONSE[special.rule]}>{SHORT_RESPONSE[special.rule]}</span>
        {special.text ? <span>끊으면 틈이 난다</span> : special.tier === 'elite' && <span>끝 타격 관통</span>}
      </>}
    </div>}
    {battle.enemy.staggered && <div>자세 붕괴 · {touch ? '맞추면 반격 +' + touchGain(TUNING.staggerParry) : `패링 +${Math.round(TUNING.staggerParry * 100)}%p`}</div>}
    {analysis.connect > 0 && <div className="is-linked">
      <b>CONNECT ×{analysis.connect}</b>
      {chances.length > 0 && <span>{touch ? '맞추면 반격 +' + touchBonus(high / 100) : `일반 패링 ${parryOdds}%`}</span>}
      {analysis.preciseZone != null && <span>정밀 1곳 확정</span>}
    </div>}
  </div>;
  const details = <>
    {special && <div className={`melee-overhead-special${analysis.interrupt ? ' is-ready' : ''}`} role="status">
      <strong>{analysis.interrupt ? '조건 충족 · 후속 공격 차단' : analysis.liveCount ? '반격으로 후속 공격 차단' : SPECIAL_RESPONSE[special.rule]}</strong>
      <span>{analysis.liveCount ? `후속 ${analysis.shots.length - analysis.liveCount}타 취소`
        : `${lead.ground ? '바닥' : leadZone}부터 · 총 ${analysis.shots.length}타${special.text ? ' · 끊으면 틈이 난다' : special.tier === 'elite' ? ' · 끝 타격 관통' : ''}`}</span>
    </div>}
    {battle.enemy.staggered && <div className="melee-overhead-opening" role="status">자세 붕괴 · 이번 턴 {touch ? '맞추면 반격 +' + touchGain(TUNING.staggerParry) : `패링 +${Math.round(TUNING.staggerParry * 100)}%p`}</div>}
    {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect}{chances.length > 0 && (touch ? ' · 맞추면 반격 +' + touchBonus(high / 100) : ` · 일반 패링 ${parryOdds}%`)}{analysis.preciseZone != null && <small>정밀 1곳 확정</small>}</div>}
  </>;
  return (<>
    <div ref={ref} className={`melee-overhead${framed ? '' : ' is-bare'}${red ? ' is-red' : ''}${side ? ` is-side is-${side}` : ''}${special && !compact ? ' has-gimmick' : ''}${dock ? ' is-docked' : ''}`} style={dock || { left, top, '--intent-lift':lift + 'px' }} role="group"
      aria-label={`${battle.enemy.name}의 노림수 ${name}: ${said}. ${order}. ${hurt ? `${prefix}${estimate} 피해 ${hurt}` : safeWord}`}>
      {framed && heading}
      <div key={intentKey} className="melee-intent-float" aria-hidden="true"><div className="melee-intent-grid">
        {cells.map((c, id) => {
          // a threatened cell turns teal only when every attack on it is answered (piercing: the precise catch,
          // ground: the evade, normal: a card), so a guard cannot hide a ground or piercing attack sharing the zone
          const isCovered = c.threatened && c.answered;
          return <i key={id} className={[c.weight > 0 && 'is-aimed', c.piercing && 'is-red', c.mitigated && 'is-mitigated',
            c.piercing && c.ground && !analysis.evade && (analysis.preciseZone === id ? 'needs-step' : 'needs-both'),
            c.ground && 'is-ground', isCovered && 'is-covered'].filter(Boolean).join(' ')}
            style={c.weight > 0 && !c.piercing ? { '--w': c.weight.toFixed(2) } : undefined} />;
        })}
      </div></div>
      {dock && brief}
      {framed && details}
      {framed && <i className="melee-overhead-tail" style={side ? { top: tail } : { left: tail }} aria-hidden="true" />}
    </div>
    {hasDetails && at.outside && <div className="melee-portrait-details">{brief || <>{heading}{details}</>}</div>}
  </>);
}
