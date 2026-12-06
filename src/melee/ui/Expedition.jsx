import React, { useEffect, useMemo, useRef, useState } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { cardIllustration, fighterPortrait } from '../art/premiere.js';
import { chooseRunReward, createRun, DECK_LIMIT, finishRunStop, nameRunRecipe, readDeckRun, readNamedRecipes, rewardOptions, saveDeckRun } from '../campaign/deck-run.js';
import { expeditionBattles } from '../campaign/expedition.js';
import { ENEMIES } from '../campaign/route.js';
import { CARD_DEFS, fighterFor, TUNING, ZONES } from '../engine/index.js';
import App from './App.jsx';
import { CardShape } from './Premiere.jsx';
import './deck-run.css';

export default function Expedition({ fighter, seed, auto, onMap }) {
  const [run, setRun] = useState(() => {
    const saved = !auto && readDeckRun(fighter);
    return saved || { ...createRun(fighter, seed), recipes: auto ? [] : readNamedRecipes(fighter) };
  });
  const current = useRef(run);
  const schedule = useMemo(() => expeditionBattles(run.seed), [run.seed]);
  const [prepared, setPrepared] = useState(null);
  const [fight, setFight] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { index, hp, pending, finished, deck } = run;
  const stop = schedule[index];
  const name = ENEMIES[stop.enemy]?.name ?? '관문의 사수';

  function update(change) {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    if (!auto) saveDeckRun(next);
    setRun(next);
  }

  useEffect(() => {
    if (!auto) saveDeckRun(current.current);
  }, [auto]);

  useEffect(() => {
    if (finished || pending) return undefined;
    let active = true;
    const assets = stop.enemy ? loadEncounter(stop.enemy, stop.region.backdrop) : Promise.resolve(null);
    assets.then((asset) => {
      if (active) setPrepared({ index, assets: asset });
    }).catch(() => {
      if (active) setError('전투 에셋을 불러오지 못했습니다.');
    });
    return () => { active = false; };
  }, [index, stop, finished, pending, retry]);

  useEffect(() => {
    if (!auto || fight || finished) return undefined;
    if (pending) {
      const timer = setTimeout(() => update((latest) => {
        const option = rewardOptions(latest, stop)[0];
        const replace = latest.deck.indexOf('heavy');
        const prefer = option?.from || latest.deck.length < 11 ? undefined : Math.max(0, replace);
        return chooseRunReward(latest, index, stop, option && { kind: option.kind, replace: prefer });
      }), 180);
      return () => clearTimeout(timer);
    }
    if (prepared?.index !== index) return undefined;
    const timer = setTimeout(() => setFight({ index, hp, deck, assets: prepared.assets }), 120);
    return () => clearTimeout(timer);
  }, [auto, prepared, index, fight, finished, pending, stop, hp, deck]);

  function victory(indexWon, state) {
    update((latest) => finishRunStop(latest, indexWon, schedule, state));
  }

  if (fight) {
    return <App key={fight.index} fighter={run.fighter} encounterAssets={fight.assets} expeditionDeck={fight.deck} playerHp={fight.hp}
      seedInput={schedule[fight.index].seed} auto={auto} onExit={deck ? onMap : undefined}
      onVictory={fight.deck ? (state) => victory(fight.index, state) : undefined}
      onRoute={(won, state) => {
        if (!won) { onMap(); return; }
        victory(fight.index, state);
        setFight(null);
      }} />;
  }

  if (deck) {
    return <main className="melee-campaign deck-run" data-fighter={run.fighter}>
      <header className="deck-run-heading">
        <img src={fighterPortrait(run.fighter)} alt="" />
        <div>
          <p className="campaign-kicker">{stop.act + 1}막 · {stop.region.zone}</p>
          <h1>{finished ? '3막 돌파' : pending ? '전투 보상' : name}</h1>
          {finished ? <p>원정 {schedule.length}전투 완료</p> : <p className="deck-run-progress">
            <span>전투 {index + 1} / {schedule.length}</span><span>체력 {hp} / {TUNING.playerHp}</span>
          </p>}
        </div>
        <button type="button" onClick={onMap}>지도</button>
      </header>
      {pending && <Rewards key={index} run={run} stop={stop}
        onChoose={(choice) => update((latest) => chooseRunReward(latest, index, stop, choice))} />}
      {!pending && !finished && <div className="deck-run-actions">
        {error && <p role="alert">{error}</p>}
        {error
          ? <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>
          : <button type="button" className="deck-run-primary" disabled={prepared?.index !== index}
            onClick={() => setFight({ index, hp, deck, assets: prepared.assets })}>싸운다</button>}
      </div>}
      <DeckOverview run={run} onName={(id, text) => update((latest) => nameRunRecipe(latest, id, text))} />
    </main>;
  }

  return (
    <main className="melee-campaign campaign-expedition">
      <section className="campaign-expedition-panel">
        <p className="campaign-kicker">{stop.act + 1}막 · {stop.region.zone}</p>
        <h1>{finished ? '3막 돌파' : name}</h1>
        <p>{finished ? `원정 ${schedule.length}전투 완료` : `전투 ${index + 1} / ${schedule.length} · 체력 ${hp} / ${TUNING.playerHp}`}</p>
        {error && <p role="alert">{error}</p>}
        <div className="campaign-header-actions">
          {!finished && !error && <button type="button" disabled={prepared?.index !== index}
            onClick={() => setFight({ index, hp, deck, assets: prepared.assets })}>싸운다</button>}
          {error && <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>}
          <button type="button" onClick={onMap}>지도</button>
        </div>
      </section>
    </main>
  );
}

function RewardArt({ fighter, card }) {
  const img = cardIllustration(fighter, card.kind);
  return img ? <img src={img} alt="" /> : <CardShape shape={card.shape} />;
}

function Rewards({ run, stop, onChoose }) {
  const offers = rewardOptions(run, stop);
  const [selected, setSelected] = useState(null);
  const [replace, setReplace] = useState('');
  const offer = offers.find(({ kind }) => kind === selected);
  return <section className="deck-run-rewards" aria-labelledby="deck-reward-heading">
    <h2 id="deck-reward-heading">{stop.endOfAct ? '다음 막에 가져갈 카드' : offers.some((option) => option.from) ? '덱 강화' : '카드 선택'}</h2>
    <div className="deck-reward-choices" role="group" aria-label="보상 후보">
      {offers.map(({ kind, from }) => {
        const card = CARD_DEFS[kind];
        return <button type="button" className="deck-reward-card" key={kind} aria-pressed={selected === kind}
          onClick={() => { setSelected(kind); setReplace(''); }}>
          <RewardArt fighter={run.fighter} card={card} />
          <strong>{card.name}</strong>
          <span>기력 {card.cost}{card.role === 'followup' ? ' · 후속기' : ''}</span>
          <small>{card.text}</small>
          {from && <em>{CARD_DEFS[from].name} 교체</em>}
        </button>;
      })}
    </div>
    <div className="deck-run-actions">
      {offer?.from && <button type="button" className="deck-run-primary" onClick={() => onChoose(offer)}>강화 적용</button>}
      {offer && !offer.from && <>
        <button type="button" className="deck-run-primary" disabled={run.deck.length >= DECK_LIMIT}
          onClick={() => onChoose(offer)}>덱에 추가</button>
        <label>교체할 카드
          <select value={replace} onChange={(event) => setReplace(event.target.value)}>
            <option value="">선택</option>
            {run.deck.map((kind, index) => <option key={index} value={index}>{index + 1}. {CARD_DEFS[kind].name}</option>)}
          </select>
        </label>
        <button type="button" disabled={replace === ''} onClick={() => onChoose({ ...offer, replace: Number(replace) })}>교체</button>
      </>}
      <button type="button" onClick={() => onChoose(null)}>건너뛰기</button>
    </div>
  </section>;
}

function DeckOverview({ run, onName }) {
  const counts = new Map();
  for (const kind of run.deck) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return <section className="deck-run-overview">
    <details open={run.pending || undefined}>
      <summary>{fighterFor(run.fighter).deckName} · 덱 {run.deck.length}/{DECK_LIMIT}장</summary>
      <ul>
        {Array.from(counts, ([kind, count]) => <li key={kind}>
          <strong>{CARD_DEFS[kind].name} ×{count}</strong><span>{CARD_DEFS[kind].text}</span>
        </li>)}
      </ul>
    </details>
    <details>
      <summary>성공한 연계 {run.recipes.length}개</summary>
      {!run.recipes.length && <p>원정에서 성공한 연계가 여기에 기록됩니다.</p>}
      <ul>
        {run.recipes.map((recipe) => <li key={recipe.id}>
          <strong>{recipe.name || CARD_DEFS[recipe.action].name}</strong>
          <span>{recipe.covers.map((pair) => {
            const [kind, zone] = pair.split('@');
            return `${ZONES[Number(zone)].name} ${CARD_DEFS[kind].name}`;
          }).concat(recipe.mods.map((kind) => CARD_DEFS[kind].name), CARD_DEFS[recipe.action].name).join(' → ')}</span>
          <form onSubmit={(event) => {
            event.preventDefault();
            onName(recipe.id, new FormData(event.currentTarget).get('recipeName'));
          }}>
            <input name="recipeName" maxLength={24} defaultValue={recipe.name} aria-label="연계 이름" placeholder="연계 이름" />
            <button type="submit">저장</button>
          </form>
        </li>)}
      </ul>
    </details>
  </section>;
}
