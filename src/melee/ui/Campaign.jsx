import { fighterFor } from '../engine/fighters.js';
import { readDeckRun } from '../campaign/deck-run.js';
import React, { useEffect, useRef, useState } from 'react';
import worldUrl from '../../../assets/melee/world-route.webp';
import { loadEncounter } from '../art/encounter-assets.js';
import { ENEMIES, REGIONS, openEncounters, readRoute, saveRoute, winEncounter } from '../campaign/route.js';
import { EnemyStill } from './WorldLore.jsx';
import App from './App.jsx';

export const TIERS = { normal: '일반', elite: '엘리트', boss: '보스' };
const columns = ['초입', '갈림길', '매복', '봉쇄'];
const worldLine = REGIONS.map((region) => `${region.x},${region.y}`).join(' ');

export default function Campaign({ ego = false, fighter = 'hero', initialFight, auto, onDuel, onRoster, onExpedition, onTutorial } = {}) {
  const [route, setRoute] = useState(() => readRoute());
  const [selected, setSelected] = useState(() => Math.min(route.region, REGIONS.length - 1));
  const [battle, setBattle] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const previewEntered = useRef(false);
  const region = REGIONS[selected];
  const open = openEncounters(route, selected);
  const visited = route.victories[region.id] ?? [];
  const savedExpedition = !auto && readDeckRun(fighter, { ego });

  async function enter(enemyId, preview = false) {
    if (pending.current || (!preview && !open.includes(enemyId))) return;
    const regionIndex = preview ? REGIONS.findIndex((entry) => entry.id === ENEMIES[enemyId]?.family) : selected;
    if (regionIndex < 0) return;
    pending.current = true;
    setLoading(enemyId);
    setError('');
    try {
      const assets = await loadEncounter(enemyId, REGIONS[regionIndex].backdrop);
      setBattle({ enemyId, assets, region: regionIndex, preview });
    } catch (err) {
      console.error(err);
      setError('전투 에셋을 불러오지 못했습니다. 다시 선택해 주세요.');
    } finally {
      pending.current = false;
      setLoading(null);
    }
  }

  useEffect(() => {
    if (previewEntered.current || !initialFight) return;
    previewEntered.current = true;
    enter(initialFight, true);
  }, [initialFight]);

  function leave(won) {
    const next = won && !battle.preview ? winEncounter(route, battle.region, battle.enemyId) : route;
    if (next !== route) saveRoute(next);
    setRoute(next);
    if (next.region > route.region && next.region < REGIONS.length) setSelected(next.region);
    setBattle(null);
  }

  if (battle) return <App allowEgo fighter={fighter} encounterAssets={battle.assets} onRoute={leave} auto={auto} />;

  return (
    <main className="melee-campaign campaign-border">
      <header className="campaign-header">
        <div>
          <p className="campaign-kicker">연습·도전 · 원정과 별도 기록</p>
          <h1>잿빛 국경</h1>
        </div>
        <div className="campaign-header-actions">
          {savedExpedition && <button type="button" className="campaign-new-expedition" disabled={!!loading} onClick={() => onExpedition?.(false)}>원정 이어하기</button>}
          <button type="button" className={savedExpedition ? undefined : 'campaign-new-expedition'} disabled={!!loading} onClick={() => onExpedition?.(true)}>
            {savedExpedition ? '새 원정' : '원정 시작'}</button>
          <button type="button" disabled={!!loading} onClick={onRoster}>캐릭터 선택</button>
        </div>
      </header>
      <div className="campaign-grid">
        <div className="campaign-atlas">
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
        <nav className="campaign-header-actions" aria-label="다른 연습">
          <span>봉쇄 돌파 <strong>{route.region} / {REGIONS.length}</strong></span>
          <button type="button" disabled={!!loading} onClick={onDuel}>관문의 사수와 결투</button>
          {onTutorial && <button type="button" disabled={!!loading} onClick={onTutorial}>{fighterFor(fighter).name} 프롤로그</button>}
        </nav>
        </div>
        <section className="campaign-passage" aria-labelledby="passage-heading">
          <div className="campaign-passage-head" aria-live="polite">
            <p className="campaign-kicker">{selected + 1}구역 · {region.name}</p>
            <h2 id="passage-heading">{region.zone}</h2>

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
                      {open.includes(id) && <EnemyStill enemy={id} className="campaign-enemy" />}
                      <span>{visited.includes(id) ? '돌파' : TIERS[enemy.tier]}</span>
                      <strong>{enemy.name}</strong>
                    </button>;
                  })}
                </div>
              </li>
            ))}
          </ol>
          <p className="campaign-world-link">{region.worldLink}</p>
          {loading && <p className="campaign-progress" role="status">{ENEMIES[loading].name}의 전장으로 가는 중…</p>}
          {error && <p className="campaign-progress" role="alert">{error}</p>}
        </section>
      </div>
    </main>
  );
}
