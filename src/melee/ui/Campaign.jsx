import React, { useEffect, useRef, useState } from 'react';
import worldUrl from '../../../assets/melee/world-route.webp';
import { loadEncounter } from '../art/encounter-assets.js';
import { ENEMIES, REGIONS, openEncounters, readRoute, saveRoute, winEncounter } from '../campaign/route.js';
import { Skirmish, newSeed } from './App.jsx';

export const TIERS = { normal: '일반', elite: '엘리트', boss: '보스' };
const columns = ['초입', '갈림길', '매복', '봉쇄'];
const worldLine = REGIONS.map((region) => `${region.x},${region.y}`).join(' ');

export default function Campaign({ onTitle = null, fight = null, seed = null } = {}) {
  const [route, setRoute] = useState(() => readRoute());
  const [selected, setSelected] = useState(() => Math.min(route.region, REGIONS.length - 1));
  const [battle, setBattle] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const visits = useRef(0);
  const region = REGIONS[selected];
  const open = openEncounters(route, selected);
  const visited = route.victories[region.id] ?? [];

  async function enter(enemyId) {
    if (pending.current || !open.includes(enemyId)) return;
    pending.current = true;
    setLoading(enemyId);
    setError('');
    try {
      const assets = await loadEncounter(enemyId, region.backdrop);
      setBattle({ enemyId, assets, region: selected, seed: newSeed(), n: ++visits.current });
    } catch (err) {
      console.error(err);
      setError('전투 에셋을 불러오지 못했습니다. 다시 선택해 주세요.');
    } finally {
      pending.current = false;
      setLoading(null);
    }
  }

  function leave(won) {
    const next = won ? winEncounter(route, battle.region, battle.enemyId) : route;
    if (next !== route) saveRoute(next);
    setRoute(next);
    if (next.region > route.region && next.region < REGIONS.length) setSelected(next.region);
    setBattle(null);
  }

  // QA hook (?fight=ASH-N01&seed=N): straight into one encounter of an open or cleared region, back to the map after
  useEffect(() => {
    if (!fight || !ENEMIES[fight]) return;
    const index = REGIONS.findIndex((r) => r.rows.flat().includes(fight));
    setSelected(index);
    (async () => {
      const assets = await loadEncounter(fight, REGIONS[index].backdrop);
      setBattle({ enemyId: fight, assets, region: index, seed: seed ?? newSeed(), n: ++visits.current, free: true });
    })().catch((err) => { console.error(err); setError('전투 에셋을 불러오지 못했습니다.'); });
  }, [fight, seed]);

  if (battle) {
    const enemy = ENEMIES[battle.enemyId];
    const reg = REGIONS[battle.region];
    const step = reg.rows.findIndex((row) => row.includes(battle.enemyId));
    const where = `${reg.zone} · ${columns[step]}`;
    const boss = enemy.tier === 'boss';
    return (
      <Skirmish key={`${battle.enemyId}:${battle.n}`}
        setup={{ seed: battle.seed, encounterAssets: battle.assets, zone: reg.zone, where, tag: battle.enemyId }}
        intro={{
          kicker: `${reg.name} · ${boss ? '봉쇄의 보스' : columns[step]}`, zone: where, title: enemy.name,
          tier: `${TIERS[enemy.tier]}${boss ? ' · 체력 절반에서 두 번째 태세' : ''}`, hints: [enemy.tell, enemy.counterplay],
        }}
        winTitle={boss ? `${reg.zone} 돌파` : '격파'} winLabel={boss ? '다음 구역으로' : '경로 계속'}
        onExit={(won) => (battle.free ? setBattle(null) : leave(won))} />
    );
  }

  return (
    <main className="melee-campaign">
      <header className="campaign-header">
        <div>
          <p className="campaign-kicker">원딜밖에 없는 세계에 근딜로 환생했다</p>
          <h1>잿빛 국경</h1>
        </div>
        <div className="campaign-header-actions">
          <span>봉쇄 돌파 <strong>{route.region} / {REGIONS.length}</strong></span>
          <a href="?duel=1">관문의 사수와 결투</a>
          {onTitle && <button type="button" className="campaign-back" onClick={onTitle}>처음 화면</button>}
        </div>
      </header>
      <div className="campaign-grid">
        <section className="campaign-world" aria-label="국경 지도" style={{ '--route-world': `url(${worldUrl})` }}>
          <svg className="campaign-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={worldLine} />
            <polyline className="is-travelled" points={REGIONS.slice(0, route.region + 1).map((stop) => `${stop.x},${stop.y}`).join(' ')} />
          </svg>
          {REGIONS.map((stop, index) => (
            <button key={stop.id} type="button" className={`campaign-landmark${selected === index ? ' is-selected' : ''}${index < route.region ? ' is-cleared' : ''}${index > route.region ? ' is-sealed' : ''}`}
              style={{ '--x': `${stop.x}%`, '--y': `${stop.y}%` }} aria-pressed={selected === index}
              aria-label={`${stop.zone}${index > route.region ? ' · 봉쇄' : index < route.region ? ' · 돌파' : ' · 진입 가능'}`}
              onClick={() => setSelected(index)} disabled={!!loading}>
              <span aria-hidden="true">{index < route.region ? '✓' : index + 1}</span>
              <b>{stop.zone}</b>
            </button>
          ))}
        </section>
        <section className="campaign-passage" aria-labelledby="passage-heading">
          <div className="campaign-passage-head">
            <p className="campaign-kicker">{region.name}</p>
            <h2 id="passage-heading">{region.zone}</h2>
            <p>{region.worldLink}</p>
          </div>
          {route.region >= REGIONS.length && <p className="campaign-progress" role="status">국경의 봉쇄를 모두 돌파했습니다.</p>}
          {selected > route.region && <p className="campaign-progress">앞 지역의 보스를 쓰러뜨리면 열립니다.</p>}
          {selected < route.region && <p className="campaign-progress">돌파한 지역에서는 지나친 적도 다시 찾아갈 수 있습니다.</p>}
          <ol className="campaign-path">
            {region.rows.map((row, index) => (
              <li key={columns[index]}>
                <span className="campaign-path-label">{columns[index]}</span>
                <div className="campaign-node-row">
                  {row.map((id) => {
                    const enemy = ENEMIES[id];
                    return <button type="button" key={id} className={`campaign-node t-${enemy.tier}${visited.includes(id) ? ' is-cleared' : ''}`}
                      onClick={() => enter(id)} disabled={!open.includes(id) || !!loading}>
                      <span>{visited.includes(id) ? '돌파' : TIERS[enemy.tier]}</span>
                      <strong>{enemy.name}</strong>
                    </button>;
                  })}
                </div>
              </li>
            ))}
          </ol>
          {loading && <p className="campaign-progress" role="status">{ENEMIES[loading].name}의 전장으로 가는 중…</p>}
          {error && <p className="campaign-progress" role="alert">{error}</p>}
        </section>
      </div>
    </main>
  );
}
