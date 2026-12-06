import React, { useEffect, useMemo, useState } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { expeditionBattles } from '../campaign/expedition.js';
import { ENEMIES } from '../campaign/route.js';
import { TUNING } from '../engine/index.js';
import App from './App.jsx';

export default function Expedition({ fighter, seed, auto, onMap }) {
  const schedule = useMemo(() => expeditionBattles(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [hp, setHp] = useState(TUNING.playerHp);
  const [prepared, setPrepared] = useState(null);
  const [fighting, setFighting] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [finished, setFinished] = useState(false);
  const stop = schedule[index];
  const name = ENEMIES[stop.enemy]?.name ?? '관문의 사수';

  useEffect(() => {
    if (finished) return undefined;
    let active = true;
    const assets = stop.enemy ? loadEncounter(stop.enemy, stop.region.backdrop) : Promise.resolve(null);
    assets.then((asset) => {
      if (active) setPrepared({ index, assets: asset });
    }).catch(() => {
      if (active) setError('전투 에셋을 불러오지 못했습니다.');
    });
    return () => { active = false; };
  }, [index, stop, finished, retry]);

  useEffect(() => {
    if (!auto || !prepared || prepared.index !== index || fighting || finished) return undefined;
    const timer = setTimeout(() => setFighting(true), 120);
    return () => clearTimeout(timer);
  }, [auto, prepared, index, fighting, finished]);

  function finish(won, state) {
    if (!won) { onMap(); return; }
    setFighting(false);
    if (index === schedule.length - 1) { setFinished(true); return; }
    setHp(stop.endOfAct ? TUNING.playerHp : Math.min(TUNING.playerHp, state.player.hp + 30));
    setIndex(index + 1);
  }

  if (fighting && prepared?.index === index) {
    return <App key={index} fighter={fighter} encounterAssets={prepared.assets} playerHp={hp} seedInput={stop.seed} auto={auto} onRoute={finish} />;
  }

  return (
    <main className="melee-campaign campaign-expedition">
      <section className="campaign-expedition-panel">
        <p className="campaign-kicker">{stop.act + 1}막 · {stop.region.zone}</p>
        <h1>{finished ? '3막 돌파' : name}</h1>
        <p>{finished ? `원정 ${schedule.length}전투 완료` : `전투 ${index + 1} / ${schedule.length} · 체력 ${hp} / ${TUNING.playerHp}`}</p>
        {error && <p role="alert">{error}</p>}
        <div className="campaign-header-actions">
          {!finished && !error && <button type="button" disabled={prepared?.index !== index} onClick={() => setFighting(true)}>싸운다</button>}
          {error && <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>}
          <button type="button" onClick={onMap}>지도</button>
        </div>
      </section>
    </main>
  );
}
