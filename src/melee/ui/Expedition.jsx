import React, { useEffect, useMemo, useRef, useState } from 'react';
import relicIcons from '../../../assets/melee/relics/icons.json';
import { loadEncounter } from '../art/encounter-assets.js';
import { cardIllustration, fighterPortrait } from '../art/premiere.js';
import {
  chooseRunRelic, chooseRunReward, chooseRunTree, createRun, DECK_LIMIT, equipRunTechnique, equippedTechnique, failRun, finishRunStop, nameRunRecipe, readDeckMeta, readDeckRun, readNamedRecipes,
  recordActCleared, runOpeningCards, nextFieldPreparation, relicOptions, RELICS, RELIC_GRADES, rewardOptions, rewardPaths, runBattleMods, runTechniques, saveDeckMeta, saveDeckRun, UNLOCKS, unlockedFor,
} from '../campaign/deck-run.js';
import { conceptDeck, usesCardDraft, usesDeckConcept, usesFieldPreparation } from '../campaign/expedition-draft.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { DRAFT_FAMILIES, FIGHTER_DRAFT_CARDS } from '../engine/draft-cards.js';
import { fieldBriefing } from '../campaign/field-preparation.js';
import { expeditionBattles } from '../campaign/expedition.js';
import { doctrineFor, doctrinesFor, runDeckName } from '../campaign/deck-doctrines.js';
import { runTreeOffers, techTreeFor, treeBattleProfile } from '../campaign/tech-trees.js';
import { TechProgress, TreeBranches, TreeDestinations } from './TechTree.jsx';
import { ENEMIES } from '../campaign/route.js';
import { CARD_DEFS, deckEntryDef, DISTANCE_LABEL, fighterFor, RUN_TUNING, TUNING, ZONES } from '../engine/index.js';
import App from './App.jsx';
import DoctrineCel from './DoctrineCel.jsx';
import { CardShape } from './Premiere.jsx';
import './deck-run.css';

function newExpedition(fighter, seed, auto, doctrine) {
  return {
    ...createRun(fighter, seed, auto ? null : readDeckMeta(fighter), doctrine),
    recipes: auto ? [] : readNamedRecipes(fighter),
  };
}

export default function Expedition({ fighter, seed, auto, onMap }) {
  const [saved] = useState(() => !auto && readDeckRun(fighter));
  const [choosing, setChoosing] = useState(!auto && !saved && doctrinesFor(fighter).length > 0);
  const [run, setRun] = useState(() => saved || newExpedition(fighter, seed, auto));
  const [opened, setOpened] = useState([]); // unlocks opened by the act boss just beaten
  const current = useRef(run);
  const schedule = useMemo(() => expeditionBattles(run.seed, { fighter: run.fighter, doctrine: run.doctrine }), [run.seed, run.fighter, run.doctrine]);
  const [prepared, setPrepared] = useState(null);
  const [fight, setFight] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { index, hp, pending, finished, deck, failed } = run;
  const [abandoning, setAbandoning] = useState(false);
  const stop = schedule[index];
  const name = ENEMIES[stop.enemy]?.name ?? '관문의 사수';
  const tree = useMemo(() => techTreeFor(run.fighter, run.doctrine), [run.fighter, run.doctrine]);
  const growth = runTreeOffers(run);
  const growing = growth.length > 0;
  const learnedEntry = treeBattleProfile(run)?.entry;
  const openingCards = runOpeningCards(run, stop);
  const preparedHand = openingCards?.filter((kind) => deck?.some((entry) => deckEntryDef(entry).kind === kind));
  const loan = run.fieldPrep && !pending && !failed && !finished ? fieldBriefing(stop) : null;

  function update(change) {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    if (!auto) saveDeckRun(next);
    setRun(next);
  }

  useEffect(() => {
    if (!auto && !choosing) saveDeckRun(current.current);
  }, [auto, choosing]);

  useEffect(() => {
    if (choosing || finished || pending || failed || growing) return undefined;
    let active = true;
    const assets = stop.enemy ? loadEncounter(stop.enemy, stop.region.backdrop) : Promise.resolve(null);
    assets.then((asset) => {
      if (active) setPrepared({ index, assets: asset });
    }).catch(() => {
      if (active) setError('전투 에셋을 불러오지 못했습니다.');
    });
    return () => { active = false; };
  }, [index, stop, finished, pending, failed, retry, choosing, growing]);

  useEffect(() => {
    if (!auto || fight || finished || failed) return undefined;
    if (growing) {
      const timer = setTimeout(() => update((latest) => {
        const [node] = runTreeOffers(latest);
        const replace = latest.deck.findIndex((_, i) => i !== latest.techniqueIndex);
        return node ? chooseRunTree(latest, index, node.id, replace) : latest;
      }), 180);
      return () => clearTimeout(timer);
    }
    if (pending) {
      const timer = setTimeout(() => update((current) => {
        const [offer] = relicOptions(current);
        const latest = offer ? chooseRunRelic(current, index, offer.id) : current;
        const option = rewardOptions(latest, stop)[0];
        const replace = latest.deck.indexOf('heavy');
        const prefer = option?.from || latest.deck.length < 11 ? undefined : Math.max(0, replace);
        return chooseRunReward(latest, index, stop, option && { kind: option.kind, replace: prefer });
      }), 180);
      return () => clearTimeout(timer);
    }
    if (prepared?.index !== index) return undefined;
    const timer = setTimeout(() => setFight({ index, hp, deck, mods: deck ? runBattleMods(current.current, stop) : undefined, assets: prepared.assets }), 120);
    return () => clearTimeout(timer);
  }, [auto, prepared, index, fight, finished, failed, pending, stop, hp, deck, growing, run.tree]);

  function victory(indexWon, state) {
    const before = current.current;
    update((latest) => finishRunStop(latest, indexWon, schedule, state));
    // an act boss beaten in a deck run counts toward the fighter's unlocks (가안), once per stop
    if (auto || !before.deck || current.current === before || !schedule[indexWon].endOfAct) return;
    const recorded = recordActCleared(readDeckMeta(before.fighter), schedule[indexWon].act, indexWon === schedule.length - 1);
    saveDeckMeta(recorded.meta);
    setOpened(recorded.opened);
  }

  function beginDoctrine(doctrine) {
    const nextSeed = run.failed || run.finished ? (Date.now() ^ (Math.random() * 1e9)) >>> 0 : run.seed;
    setOpened([]);
    setPrepared(null);
    setError('');
    update(() => newExpedition(fighter, nextSeed, auto, doctrine));
    setChoosing(false);
  }

  if (choosing) return <DoctrineSelection fighter={fighter} onChoose={beginDoctrine} onMap={onMap} />;

  if (fight) {
    return <App key={fight.index} fighter={run.fighter} encounterAssets={fight.assets} expeditionDeck={fight.deck} runMods={fight.mods} playerHp={fight.hp}
      startDistance={schedule[fight.index].distance}
      seedInput={schedule[fight.index].seed} auto={auto} onExit={deck ? onMap : undefined} retry={!fight.deck}
      resume={{ run: '1', fighter: run.fighter, seed: run.seed, ...(auto ? { autoplay: '1' } : {}) }}
      onVictory={fight.deck ? (state) => victory(fight.index, state) : undefined}
      onDefeat={fight.deck ? () => update((latest) => failRun(latest, fight.index)) : undefined}
      onRoute={(won, state) => {
        if (!won && fight.deck) { update((latest) => failRun(latest, fight.index)); setFight(null); return; }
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
          <p className="campaign-kicker">{runDeckName(run)} · {stop.act + 1}막 · {stop.region.zone}</p>
          <h1>{failed ? '원정 실패' : finished ? '3막 돌파' : pending ? '전투 보상' : name}</h1>
          {failed ? <p>{index + 1}번째 전투 · {name}에게 쓰러졌다</p> : finished ? <p>원정 {schedule.length}전투 완료</p> : <p className="deck-run-progress">
            <span>전투 {index + 1} / {schedule.length}</span>
            <span className={hp <= 35 ? 'is-low' : ''}>체력 {hp} / {TUNING.playerHp}</span>
            {stop.act > 0 && <span className="is-pressure">{stop.act + 1}막 압박 · 맞으면 +{stop.act * RUN_TUNING.pressureDamage}</span>}
          </p>}
          {run.relics.length > 0 && <ul className="deck-run-relics" aria-label="유물">
            {run.relics.map((id) => {
              const { grade, name, text } = RELICS[id];
              return <li key={id} className={`r-${grade}`} title={text}>
                <RelicIcon id={id} /><b>{name}</b><small>{RELIC_GRADES[grade]}</small><span>{text}</span>
              </li>;
            })}
          </ul>}
        </div>
        <button type="button" onClick={onMap}>지도</button>
      </header>
      {opened.length > 0 && <p className="deck-run-unlock" role="status">
        해금 · {opened.map((unlock) => `${unlock.name}: ${unlock.text}`).join(' / ')} (다음 원정부터)
      </p>}
      {tree && <TechProgress key={`${index}-${run.tree?.length ?? 0}`} tree={tree} run={run} offers={growth}
        onChoose={(id, replace) => update((latest) => chooseRunTree(latest, index, id, replace))} />}
      {pending && !growing && run.relicPending && <RelicChoice key={`relic-${index}`} run={run}
        onChoose={(id) => update((latest) => chooseRunRelic(latest, index, id))} />}
      {pending && !growing && !run.relicPending && <Rewards key={index} run={run} stop={stop} finale={schedule.at(-1)}
        onChoose={(choice) => { setOpened([]); update((latest) => chooseRunReward(latest, index, stop, choice)); }} />}
      {(failed || finished) && <div className="deck-run-actions">
        <button type="button" className="deck-run-primary" onClick={() => beginDoctrine(run.doctrine)}>새 원정</button>
        <button type="button" onClick={() => setChoosing(true)}>다른 성장 트리</button>
        <button type="button" onClick={onMap}>지도</button>
      </div>}
      {!pending && !finished && !failed && !growing && <div className="deck-run-actions">
        {error && <p role="alert">{error}</p>}
        {error
          ? <button type="button" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 불러오기</button>
          : <button type="button" className="deck-run-primary" disabled={prepared?.index !== index}
            onClick={() => setFight({ index, hp, deck, mods: runBattleMods(run, stop), assets: prepared.assets })}>싸운다</button>}
        {!abandoning ? <button type="button" onClick={() => setAbandoning(true)}>원정 포기</button> : <>
          <button type="button" onClick={() => { setAbandoning(false); update((latest) => failRun(latest, index)); }}>포기 확인</button>
          <button type="button" onClick={() => setAbandoning(false)}>계속하기</button>
        </>}
      </div>}
      {!pending && !finished && !failed && (learnedEntry || preparedHand?.length) && <p className="deck-run-meta">
        {DISTANCE_LABEL[stop.distance && stop.distance !== 'far' ? stop.distance : learnedEntry ?? 'far']} 시작
        {preparedHand?.length > 0 && ` · 첫 손패 ${preparedHand.map((kind) => CARD_DEFS[kind].name).join(' · ')}`}
      </p>}
      {loan && <p className="deck-run-meta deck-field-active">{deckEntryDef(loan.entry).name} 대여 · 이번 전투 첫 손패</p>}
      {!pending && !finished && !failed && <TechniqueLoadout run={run}
        onEquip={(index) => update((latest) => equipRunTechnique(latest, index))} />}
      {!pending && !finished && !failed && <MetaLine fighter={run.fighter} />}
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

function DoctrineSelection({ fighter, onChoose, onMap }) {
  const tactics = Object.values(FIGHTER_DRAFT_CARDS).filter(({ owner }) => owner === fighter);
  return <main className="melee-campaign deck-run deck-doctrines" data-fighter={fighter}>
    <header className="deck-run-heading">
      <img src={fighterPortrait(fighter)} alt="" />
      <div><p className="campaign-kicker">{fighterFor(fighter).name}</p><h1>원정 덱 선택</h1></div>
      <button type="button" onClick={onMap}>지도</button>
    </header>
    <section className="deck-doctrine-grid" aria-label="시작 덱 후보">
      {doctrinesFor(fighter).map((doctrine) => {
        const card = CARD_DEFS[doctrine.technique];
        const tree = techTreeFor(fighter, doctrine.id);
        const concept = DECK_CONCEPTS[doctrine.id];
        const starter = conceptDeck(doctrine);
        return <article key={doctrine.id} className="deck-doctrine-card">
          <div className="deck-doctrine-figure"><DoctrineCel fighter={fighter} kind={card.kind} /></div>
          <div className="deck-doctrine-copy">
            <h2>{doctrine.name}</h2>
            <p>{concept.direction}</p>
            <dl><dt>대표 전용기</dt><dd><strong>{card.name}</strong> · 기력 {card.cost}<small>{card.text}</small></dd></dl>
          </div>
          <dl className="deck-concept-pair" aria-label={`${doctrine.name} 핵심 카드`}>
            <div><dt>시동</dt><dd>{CARD_DEFS[concept.lead].name}</dd></div>
            <div><dt>연계 보상</dt><dd>{CARD_DEFS[concept.payoff].name}</dd></div>
            <div className="deck-concept-support"><dt>함께 모을 카드</dt>
              <dd>{concept.support.map((kind) => CARD_DEFS[kind].name).join(' · ')}</dd>
            </div>
          </dl>
          <ul className="deck-doctrine-cards" aria-label="시작 카드">
            {[...new Set(starter)].map((kind) => <li key={kind}>{CARD_DEFS[kind].name} <b>×{starter.filter((entry) => entry === kind).length}</b></li>)}
          </ul>
          <TreeDestinations tree={tree} />
          <details className="deck-doctrine-tree">
            <summary>두 갈래와 완성기</summary><TreeBranches tree={tree} draft />
          </details>
          <div className="deck-doctrine-actions">
            <button type="button" className="deck-run-primary" onClick={() => onChoose(doctrine.id)}>{doctrine.name} 선택</button>
            <TechniqueDrillLink kind={card.kind} />
          </div>
        </article>;
      })}
    </section>
    <section className="deck-doctrine-tactics" aria-label="캐릭터 전술 카드">
      <h2>어느 시작 덱에서든 얻을 수 있는 전술</h2>
      {tactics.map(({ name, text }) => <p key={name}><strong>{name}</strong><span>{text}</span></p>)}
    </section>
  </main>;
}

function RiposteReviewLink() {
  return <a className="deck-riposte-review" href="?exchange=6&riposte=cross" target="_blank" rel="noopener">엇칼 반격 연습 ↗</a>;
}

function TechniqueDrillLink({ kind }) {
  return <a className="deck-riposte-review" aria-label={`${CARD_DEFS[kind].name} 연습 (새 탭)`}
    href={`?technique=${kind}`} target="_blank" rel="noopener">연습 ↗</a>;
}

function TechniqueLoadout({ run, onEquip }) {
  const techniques = runTechniques(run);
  const growth = treeBattleProfile(run);
  if (!techniques.length && !growth?.capstone) return null;
  const equipped = equippedTechnique(run);
  const hasSignature = growth?.capstone && techniques.some(({ def }) => def.kind === growth.signature);
  return <section className="deck-technique" aria-label="전용기 장착">
    {techniques.length > 0 && <label>
      <span>전용기 장착</span>
      <select value={equipped?.index ?? ''} onChange={({ target }) => onEquip(target.value === '' ? null : Number(target.value))}>
        <option value="">모두 손패에서 뽑기</option>
        {techniques.map(({ index, def }) => <option key={index} value={index}>
          {def.name} · 기력 {def.cost} · 덱 {index + 1}번
        </option>)}
      </select>
    </label>}
    {techniques.length > 0 && <p>{equipped ? `${equipped.def.text} · 매 턴 예약 가능` : '전용기 한 장을 장착하면 손패와 별도로 매 턴 예약할 수 있습니다.'}</p>}
    {growth?.capstone && <p>{growth.capstone.name} · {equipped?.def.kind === growth.signature
      ? '전투에서 바로 예약'
      : hasSignature ? '대표 전용기를 손패에서 뽑으면 예약'
        : `카드 보상에서 ${CARD_DEFS[growth.signature].name} 획득 시 예약 가능`}</p>}
    {techniques.some(({ def }) => def.kind === 'crossRiposte') && <RiposteReviewLink />}
  </section>;
}

function RewardArt({ fighter, card }) {
  if (card.role === 'followup') return <DoctrineCel fighter={fighter} kind={card.kind} className="deck-reward-cel" />;
  const img = cardIllustration(fighter, card.kind);
  return img ? <img src={img} alt="" /> : <CardShape shape={card.shape} />;
}

const PATH_LABEL = { card: '카드 얻기', field: '다음 전투 대비', upgrade: '단련', remove: '덜어내기', rest: '숨 고르기' };
const PATH_TEXT = {
  card: '새 카드를 덱에 넣는다',
  field: '첫 손패 대여 · 1전투',
  upgrade: '덱의 카드 한 장을 강하게',
  remove: '약한 카드를 빼서 덱을 압축',
  rest: `체력 +${RUN_TUNING.restHeal}`,
};
const DRAFT_LANE = { build: '주력 강화', tactic: '캐릭터 전술', pivot: '다른 콘셉트', adapt: '덱 보완' };

function RelicIcon({ id }) {
  const [x, y] = relicIcons[id];
  return <i className="deck-relic-icon" aria-hidden="true" style={{ backgroundPosition: `${x * 50}% ${y * 50}%` }} />;
}

function RelicChoice({ run, onChoose }) {
  const offers = relicOptions(run);
  return <section className="deck-run-rewards deck-run-relic-choice" aria-labelledby="deck-relic-heading">
    <h2 id="deck-relic-heading">{RELIC_GRADES[run.relicGrade] ?? '유물'} 하나를 고른다</h2>
    <div className="deck-reward-choices" role="group" aria-label="유물 후보">
      {offers.map((relic) => <button type="button" className={`deck-reward-card deck-relic r-${relic.grade}`} key={relic.id} onClick={() => onChoose(relic.id)}>
        <RelicIcon id={relic.id} />
        <span>{!run.relicGrade && <em>{RELIC_GRADES[relic.grade]}</em>}<strong>{relic.name}</strong><small>{relic.text}</small></span>
      </button>)}
    </div>
  </section>;
}

function Rewards({ run, stop, finale, onChoose }) {
  const paths = rewardPaths(run, stop);
  const next = nextFieldPreparation(run);
  const last = next && fieldBriefing(finale);
  const [path, setPath] = useState(() => usesCardDraft(run) ? 'card' : null);
  return <section className="deck-run-rewards" aria-labelledby="deck-reward-heading">
    <h2 id="deck-reward-heading">전투 보상 — 하나만 고른다</h2>
    {next && <div className="deck-field-briefing">
      <div><small>다음 전투</small><strong>{next.name}</strong><span>{next.marks.join(' · ') || next.label}</span></div>
      {last.name !== next.name && <div><small>최종 보스</small><strong>{last.name}</strong><span>{last.marks.join(' · ') || last.label}</span></div>}
    </div>}
    <div className={`deck-reward-paths${next ? ' has-field' : ''}`} role="group" aria-label="보상 종류">
      {paths.map((id) => <button type="button" key={id} className={`deck-path is-${id}`} aria-pressed={path === id}
        onClick={() => setPath(id)}>
        <strong>{PATH_LABEL[id]}</strong>
        <small>{id === 'rest' ? `체력 ${run.hp} → ${Math.min(TUNING.playerHp, run.hp + RUN_TUNING.restHeal)}` : PATH_TEXT[id]}</small>
      </button>)}
    </div>
    {path === 'card' && <CardOffers run={run} stop={stop} onChoose={onChoose} />}
    {path === 'field' && next && <div className="deck-field-offer">
      <RewardArt fighter={run.fighter} card={deckEntryDef(next.entry)} />
      <div><strong>{deckEntryDef(next.entry).name} 대여</strong><p>{next.advice}</p>
        <small>다음 전투 첫 손패 1칸에 들어갑니다. 승리하면 반납합니다.</small></div>
      <button type="button" className="deck-run-primary" onClick={() => onChoose({ field: true })}>한 전투만 대여</button>
    </div>}
    {(path === 'upgrade' || path === 'remove') && <DeckPick key={path} run={run} mode={path} onChoose={onChoose} />}
    <div className="deck-run-actions">
      {path === 'rest' && <button type="button" className="deck-run-primary" onClick={() => onChoose({ rest: true })}>숨 고르기</button>}
      <button type="button" onClick={() => onChoose(null)}>건너뛰기</button>
    </div>
  </section>;
}

function CardOffers({ run, stop, onChoose }) {
  const offers = rewardOptions(run, stop);
  const signature = doctrineFor(run.fighter, run.doctrine)?.technique;
  const [selected, setSelected] = useState(null);
  const [replace, setReplace] = useState('');
  const offer = offers.find(({ kind }) => kind === selected);
  const draft = usesCardDraft(run);
  const full = run.deck.length >= DECK_LIMIT;
  const nextEntry = offer?.entry ?? offer?.kind;
  const replacement = replace === '' ? -1 : Number(replace);
  const canReplace = replacement !== -1 && (!draft || run.deck[replacement] !== nextEntry);
  const proposed = draft && offer && (canReplace || !full) ? [...run.deck] : null;
  if (proposed && canReplace) proposed[replacement] = nextEntry;
  else if (proposed) proposed.push(nextEntry);
  const preview = proposed && usesDeckConcept(run) ? draftConceptPreview(run, proposed, offer.kind) : null;
  const coverage = usesFieldPreparation(run) ? draftCoverage(run.deck, proposed) : null;
  return <>
    {draft && <p className="deck-draft-instruction">카드 세 장 중 한 장을 얻거나 위에서 다른 보상을 고릅니다.</p>}
    <div className="deck-reward-choices" role="group" aria-label="보상 후보">
      {offers.map(({ kind, entry, from, lane }) => {
        const card = deckEntryDef(entry ?? kind);
        return <button type="button" className="deck-reward-card" key={kind} aria-pressed={selected === kind}
          onClick={() => { setSelected(kind); setReplace(''); }}>
          <RewardArt fighter={run.fighter} card={card} />
          {lane && <em className={`deck-draft-lane is-${lane}`}>{DRAFT_LANE[lane]}</em>}
          <strong>{card.name}</strong>
          <span>기력 {card.cost}{card.role === 'followup' ? ' · 후속기' : ''}{kind === signature ? ' · 트리 전용기' : ''}
            {card.family ? ` · ${DRAFT_FAMILIES[card.family]}` : ''}
            {card.concept && ` · ${doctrineFor(run.fighter, card.concept).name}`}
          </span>
          <small>{card.text}</small>
          {from && <em>{CARD_DEFS[from].name} 교체</em>}
        </button>;
      })}
    </div>
    {draft && <p className="deck-draft-preview" role="status">
      <strong>현재 덱</strong> {deckComposition(run.deck)}
      {proposed && <> <strong>{canReplace ? '교체 후' : '획득 후'}</strong> {deckComposition(proposed)}</>}
      {coverage && <small>{coverage}</small>}
      {preview && <small>{preview}</small>}
      {offer && full && !canReplace && <small>덱이 가득 찼습니다. 교체할 카드를 고르세요.</small>}
    </p>}
    <div className="deck-run-actions">
      {offer && CARD_DEFS[offer.kind].role === 'followup' && <TechniqueDrillLink kind={offer.kind} />}
      {offer?.from && <button type="button" className="deck-run-primary" onClick={() => onChoose(offer)}>강화 적용</button>}
      {offer && !offer.from && <>
        <button type="button" className="deck-run-primary" disabled={full}
          onClick={() => onChoose(offer)}>덱에 추가</button>
        <label>교체할 카드
          <select aria-label="교체할 카드" value={replace} onChange={(event) => setReplace(event.target.value)}>
            <option value="">선택</option>
            {run.deck.map((entry, index) => <option key={index} value={index} disabled={draft && entry === nextEntry}>{index + 1}. {deckEntryDef(entry).name}</option>)}
          </select>
        </label>
        <button type="button" disabled={!canReplace} onClick={() => onChoose({ ...offer, replace: replacement })}>교체</button>
      </>}
    </div>
  </>;
}

function draftConceptPreview(run, nextDeck, picked) {
  const before = new Set(run.deck.map((entry) => deckEntryDef(entry).kind));
  const after = new Set(nextDeck.map((entry) => deckEntryDef(entry).kind));
  const ideas = doctrinesFor(run.fighter).map((doctrine) => {
    const { lead, payoff } = DECK_CONCEPTS[doctrine.id];
    const technique = CARD_DEFS[payoff].requiresTechnique;
    return { name: doctrine.name, pieces: technique ? [lead, payoff, technique] : [lead, payoff] };
  });
  const removed = ideas.flatMap(({ pieces }) => pieces).find((kind) => before.has(kind) && !after.has(kind));
  if (removed) return `연계 구성 변경 · ${CARD_DEFS[removed].name} 빠짐`;
  const active = ideas.find(({ pieces }) => pieces.includes(picked));
  if (!active || before.has(picked)) return null;
  const missing = active.pieces.filter((kind) => !after.has(kind));
  return missing.length
    ? `${active.name} 연계에 필요한 카드 · ${missing.map((kind) => CARD_DEFS[kind].name).join(' · ')}`
    : `${active.name} 연계에 필요한 카드를 모두 갖췄습니다.`;
}

function deckComposition(deck) {
  const count = { cover: 0, mod: 0, followup: 0 };
  for (const entry of deck) count[deckEntryDef(entry).role]++;
  return `${deck.length}장 · 방어 ${count.cover} · 강화 ${count.mod} · 후속기 ${count.followup}`;
}

function draftCoverage(deck, proposed) {
  const counts = (entries) => {
    const result = { precise: 0, row: 0, cross: 0, point: 0 };
    for (const entry of entries) {
      const card = deckEntryDef(entry);
      const shape = card.precise ? 'precise' : card.shape;
      if (card.role === 'cover' && Object.hasOwn(result, shape)) result[shape]++;
    }
    return result;
  };
  const before = counts(deck);
  const after = proposed ? counts(proposed) : before;
  const labels = { precise: '정밀', row: '가로', cross: '십자', point: '한 부위' };
  return Object.entries(labels).map(([shape, name]) =>
    `${name} ${before[shape]}${before[shape] !== after[shape] ? ` → ${after[shape]}` : ''}`).join(' · ');
}

/** 단련 or 덜어내기: pick one card of the deck; an upgrade shows what it becomes. */
function DeckPick({ run, mode, onChoose }) {
  const [at, setAt] = useState(null);
  const can = (entry) => mode === 'remove' || (!entry.endsWith('+') && !CARD_DEFS[entry]?.basic);
  const selected = at == null ? null : run.deck[at];
  const chosen = selected && can(selected) ? selected : null;
  return <>
    <div className="deck-pick" role="group" aria-label={mode === 'upgrade' ? '단련할 카드' : '뺄 카드'}>
      {run.deck.map((entry, index) => {
        const def = deckEntryDef(entry);
        return <button type="button" key={index} disabled={!can(entry)} aria-pressed={at === index} onClick={() => setAt(index)}
          className={entry.endsWith('+') ? 'is-plus' : ''}>
          <strong>{def.name}</strong><small>기력 {def.cost}</small>
        </button>;
      })}
    </div>
    {chosen && <p className="deck-pick-preview">
      {mode === 'upgrade' ? <>{deckEntryDef(`${chosen}+`).name} · {deckEntryDef(`${chosen}+`).text}</> : <>{deckEntryDef(chosen).name}을(를) 덱에서 뺀다 · {run.deck.length - 1}장</>}
    </p>}
    <div className="deck-run-actions">
      <button type="button" className="deck-run-primary" disabled={!chosen}
        onClick={() => onChoose(mode === 'upgrade' ? { upgrade: at } : { remove: at })}>{mode === 'upgrade' ? '단련' : '덜어내기'}</button>
    </div>
  </>;
}

/** What this fighter's earlier expeditions have opened, and what is next (메타 해금, 가안). */
function MetaLine({ fighter }) {
  const meta = readDeckMeta(fighter);
  const open = unlockedFor(meta);
  const next = UNLOCKS.find((unlock) => !open.includes(unlock.id));
  return <p className="deck-run-meta">
    {open.length > 0 && <span>해금 {UNLOCKS.filter((u) => open.includes(u.id)).map((u) => u.name).join(' · ')}</span>}
    {next && <span>{next.act + 1}막 보스를 쓰러뜨리면 {next.name} 해금</span>}
    {meta.clears > 0 && <span>완주 {meta.clears}회</span>}
  </p>;
}

function DeckOverview({ run, onName }) {
  const counts = new Map();
  for (const entry of run.deck) counts.set(entry, (counts.get(entry) ?? 0) + 1);
  const packages = usesDeckConcept(run) ? doctrinesFor(run.fighter).map((doctrine) => {
    const concept = DECK_CONCEPTS[doctrine.id];
    const owned = [concept.lead, concept.payoff].filter((kind) => counts.has(kind) || counts.has(`${kind}+`));
    return { name: doctrine.name, owned };
  }).filter(({ owned }) => owned.length) : [];
  return <section className="deck-run-overview">
    <details open={run.pending || undefined}>
      <summary>{runDeckName(run)} · 덱 {run.deck.length}/{DECK_LIMIT}장</summary>
      {packages.length > 0 && <div className="deck-concepts-owned" aria-label="덱의 핵심 카드">
        {packages.map(({ name, owned }) => <p key={name}><strong>{name}</strong> {owned.map((kind) => CARD_DEFS[kind].name).join(' · ')}</p>)}
      </div>}
      <ul>
        {Array.from(counts, ([entry, count]) => <li key={entry}>
          <strong>{deckEntryDef(entry).name} ×{count}</strong><span>{deckEntryDef(entry).text}</span>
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
