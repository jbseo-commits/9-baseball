import React, { useLayoutEffect, useRef, useState } from 'react';
import { ZONES, hitDamage } from '../engine/index.js';
import { zoneForecast } from './zone-forecast.js';

const SPECIAL_RESPONSE = {
  precise: '첫 발을 정밀 패링해 연계 차단',
  evade: '첫 장판을 회피해 연계 차단',
  connect: 'CONNECT를 만들고 첫 발을 막아 연계 차단',
};

const BUBBLE_TOP = 112; // below the top bar (board px)

/** Where the overhead number of one shot goes: a ground attack's centre, a piercing shot's target, else the likeliest zone. */
export function shotZone(shot) {
  if (shot.ground) return shot.zone;
  if (shot.red != null) return shot.red;
  let top = -1;
  let at = null;
  for (const [k, w] of Object.entries(shot.weights)) if (w > top) { top = w; at = Number(k); }
  return at;
}

/**
 * The enemy's intent as the baseball duel shows the pitcher's: one small 3x3 body map over its head. Lit cells are
 * where the volley can land (brighter = likelier), the numbers are the shot order (the same numbers sit on the
 * hero's body), red is a piercing shot only the precise catch answers, hatched is a ground attack only the evade
 * answers, teal is answered by the plan. One line under it: shots no card touches and the damage the plan still expects.
 */
export function OverheadIntent({ battle, analysis, at }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 170, h: 190 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (Math.abs(el.offsetWidth - size.w) > 1 || Math.abs(el.offsetHeight - size.h) > 1)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!at) return null;
  const { label, retreat, special } = battle.intent;
  const cells = zoneForecast(battle.intent, analysis);
  const covered = new Set(analysis.covered);
  const live = analysis.interrupt ? 1 : analysis.shots.length; // a met special condition cancels the follow-ups
  const numbers = ZONES.map(() => []);
  battle.intent.shots.slice(0, live).forEach((shot, i) => { const z = shotZone(shot); if (z != null) numbers[z].push(i); });
  // a guarded shot does no damage, so the expected damage falls with every card that covers part of the volley;
  // a bare shot is one no placed card (or evade) touches at all
  let bare = 0;
  let expected = 0;
  analysis.shots.slice(0, live).forEach((o) => {
    const miss = o.ground ? 1 - o.evade : 1 - o.guard;
    if (miss >= 0.999) bare++;
    expected += miss * hitDamage(battle.distance, o.red || o.ground, battle.enemy.aim);
  });
  const hurt = Math.round(expected);
  const red = cells.some((c) => c.piercing);
  const ground = cells.some((c) => c.ground);
  const redWord = battle.encounter ? '가드 관통' : '강공격';
  const name = retreat && !battle.encounter ? '후퇴 사격' : `${label}${retreat ? ' · 후퇴' : ''}`;
  const left = Math.max(size.w / 2 + 16, Math.min(1440 - size.w / 2 - 16, at.x));
  const top = Math.max(BUBBLE_TOP + size.h + 14, at.y);
  const tail = Math.max(18, Math.min(size.w - 18, at.x - (left - size.w / 2)));
  const where = ZONES.filter((z) => numbers[z.id].length).map((z) => {
    const c = cells[z.id];
    return `${numbers[z.id].map((i) => i + 1).join('·')}번 ${z.name}${c.piercing ? ` ${redWord}` : ''}${c.ground ? ' 바닥' : ''}`;
  }).join(', ');
  const safeWord = cells.some((c) => c.evaded) ? '모두 대응' : '모두 막음';
  return (
    <div ref={ref} className={`melee-overhead${red ? ' is-red' : ''}`} style={{ left, top }} role="group"
      aria-label={`${battle.enemy.name}의 노림수 ${name}: ${where}. ${hurt ? `${bare ? `무방비 ${bare}발, ` : ''}예상 피해 ${hurt}` : safeWord}`}>
      <div className="melee-overhead-head" aria-hidden="true">
        {special && <b className="is-special">특수</b>}{red && <b>{redWord}</b>}{ground && <b className="is-ground">바닥</b>}<span>{name}</span>
      </div>
      {special && <div className={`melee-overhead-special${analysis.interrupt ? ' is-ready' : ''}`} role="status">
        {analysis.interrupt ? '조건 충족 · 후속 공격 차단' : SPECIAL_RESPONSE[special.rule]}
      </div>}
      <div className="melee-intent-grid" aria-hidden="true">
        {cells.map((c, id) => {
          // a piercing cell counts as answered only by the precise catch, a ground-only cell only by the evade
          const isCovered = c.piercing ? analysis.preciseZone === id : c.ground && !c.normal ? false : covered.has(id);
          return (
            <i key={id} className={[
              c.weight > 0 && 'is-aimed', c.piercing && 'is-red', c.ground && 'is-ground', c.evaded && 'is-evaded', isCovered && 'is-covered',
            ].filter(Boolean).join(' ')} style={c.weight > 0 && !c.piercing ? { '--w': c.weight.toFixed(2) } : undefined}>
              {numbers[id].length > 0 && <span>{numbers[id].map((i) => i + 1).join('·')}</span>}
            </i>
          );
        })}
      </div>
      <div className={`melee-intent-foot${hurt ? '' : ' is-safe'}`} aria-hidden="true">
        {hurt ? <>{bare > 0 && `무방비 ${bare}발 · `}예상 <strong>−{hurt}</strong></> : safeWord}
      </div>
      {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect} · 패링 {Math.round(analysis.baseChance * 100)}%</div>}
      <i className="melee-overhead-tail" style={{ left: tail }} aria-hidden="true" />
    </div>
  );
}
