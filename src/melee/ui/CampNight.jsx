import React, { useEffect, useRef, useState } from 'react';
import archer from '../../../assets/melee/premiere/archer-portrait.png';
import { backdrops } from '../art/encounter-assets.js';
import { fighterPortrait } from '../art/premiere.js';
import { campAtNight, createRun, upgradedEntry } from '../campaign/deck-run.js';
import { learnAtNight, NIGHT_SCENES, nightCards, nightSpare, nightWish, openPile, turnPile } from '../campaign/camp-night.js';
import { ARCHER_NAME, AXIS, cardPrice, nightScene, pileLine, REST } from '../campaign/camp-night-story.js';
import { doctrinesFor } from '../campaign/deck-doctrines.js';
import { WISH_LINES } from '../campaign/card-wish.js';
import { nextPage, selectPromise } from '../campaign/hearth.js';
import { readKeptTrust } from '../campaign/kept-trust.js';
import { pickRegions } from '../campaign/expedition.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { CARD_DEFS, deckEntryDef, isPlusEntry } from '../engine/content.js';
import { cardDefOf } from '../engine/plan.js';
import App from './App.jsx';
import { DeckVisual } from './KeyArt.jsx';
import { ChoiceArt, ChoiceCard } from './DeckChoice.jsx';
import { DeckReader } from './DeckReader.jsx';
import { pairCue } from './bell-cues.js';
import { RuleText } from './RuleText.jsx';
import { StoryVoice } from './StoryVoice.jsx';
import { Speech } from './Speech.jsx';
import { Tableau } from './Tableau.jsx';
import TwinPulse from './TwinPulse.jsx';
import './camp-night.css';

const NAME = { hero: '검은 검사', liv: '리브' };

function Lines({ lines }) {
  return <div className="night-lines">{lines.map(([who, text], i) => who === '나'
    ? <p key={i} className="night-thought"><Speech who="inner">{text}</Speech></p>
    : <div key={i} className="night-line">
      {who === ARCHER_NAME && <img className="night-face" src={archer} alt="" />}
      <StoryVoice who={who} portrait side="left" delay={i * 700}>{text}</StoryVoice>
    </div>)}</div>;
}

/** 열 가지 동작을 셋씩 넘겨 본다. 다 쓰면 다시 섞이고 지친다. */
function Pile({ run, onNext }) {
  const [state, setState] = useState(() => openPile(run));
  const [turns, setTurns] = useState(0);
  const tired = state.fatigue.damage;
  return <>
    <ul className="night-hand" key={turns}>{state.hand.map(uid => {
      const def = cardDefOf(state, uid);
      return <li key={uid}><ChoiceArt fighter={run.fighter} kind={def.kind} /><b>{def.name}</b><small>기력 {def.cost}</small></li>;
    })}</ul>
    <p className="night-count" aria-live="polite"><span>덱 <b>{state.deck.length}</b></span><span>손 <b>{state.hand.length}</b></span><span>버림 <b>{state.discard.length}</b></span>
      <span data-tired={!!tired || undefined}>체력 <b>{state.player.hp}</b></span></p>
    <p className="night-note">{pileLine({ deck: state.deck.length, fatigue: tired }, turns)}</p>
    <div className="night-actions">
      <DeckReader deck={run.deck} fighter={run.fighter} label={`덱 ${run.deck.length}장 살펴보기`} starter>덱 살펴보기</DeckReader>
      {tired ? <button type="button" className="is-primary" onClick={onNext}>눈을 뜨길 기다린다</button>
        : <button type="button" className="is-primary" onClick={() => { setState(turnPile(state)); setTurns(turns + 1); }}>다음 동작을 본다</button>}
    </div>
  </>;
}

function Decks({ fighter, selected, onSelect, onNext }) {
  const doctrine = doctrinesFor(fighter).find(d => d.id === selected), concept = DECK_CONCEPTS[selected];
  const lead = CARD_DEFS[concept.lead], next = pairCue(lead);
  return <>
    <div className="night-decks" role="group" aria-label="몸이 기억하는 두 싸움">
      {doctrinesFor(fighter).map(d => <button type="button" key={d.id} aria-pressed={d.id === selected} onClick={() => onSelect(d.id)}>
        <DeckVisual fighter={fighter} doctrine={d.id} /><b>{d.name}</b></button>)}
    </div>
    <p className="night-note">{concept.direction}</p>
    <p className="night-chain"><b>{lead.name}</b> → <b>{next.name}</b><span>앞 합이 다음 합을 부른다</span></p>
    <div className="night-actions"><button type="button" className="is-primary" onClick={onNext}>{doctrine.name}, 이 싸움을 고른다</button></div>
  </>;
}

function Trade({ run, ego, onLearn }) {
  const [wish] = useState(() => ego ? nightWish(run) : null);
  const [kind, setKind] = useState(() => nightCards(run)[0]);
  const say = wish && WISH_LINES[run.fighter][wish.why];
  return <>
    {say && <div className="night-line"><StoryVoice who={NAME[run.fighter]} portrait>{say}</StoryVoice></div>}
    <div className="night-cards" role="group" aria-label="배울 동작">{nightCards(run).map(k => {
      const def = CARD_DEFS[k];
      return <ChoiceCard key={k} title={def.name} label={def.name} selected={k === kind} onSelect={() => setKind(k)}
        wished={wish?.kind === k} tags={cardPrice(def, AXIS[run.fighter])} art={<ChoiceArt fighter={run.fighter} kind={k} />} />;
    })}</div>
    <p className="night-note" aria-live="polite"><RuleText text={CARD_DEFS[kind].text} /><br />대신 <b>{CARD_DEFS[nightSpare(run)].name}</b> 한 장을 버린다.</p>
    <div className="night-actions"><button type="button" className="is-primary" onClick={() => onLearn(kind, wish)}>{CARD_DEFS[kind].name}, 배운다</button></div>
  </>;
}

function Vow({ page, onChoose }) {
  return <>
    <div className="night-options" role="group" aria-label="연과 맺을 약속">{page.choices.map(c => <button type="button" key={c.id} onClick={() => onChoose(c.id)}>
      <b>{c.answer}</b><small>{c.label}</small></button>)}</div>
    <p className="night-note">약속을 지키면 관문에 등불이 켜지고 연의 편지가 온다.</p>
    <div className="night-actions"><button type="button" onClick={() => onChoose('pass')}>약속은 다음에 한다</button></div>
  </>;
}

function Rest({ run, onRest }) {
  const [way, setWay] = useState('rest');
  const [at, setAt] = useState(null);
  const open = way === 'upgrade' ? run.deck.map((e, i) => [e, i]).filter(([e]) => !isPlusEntry(e) && !CARD_DEFS[e]?.basic) : run.deck.map((e, i) => [e, i]);
  const list = open.filter(([e], i) => open.findIndex(([x]) => x === e) === i); // 같은 카드는 한 번만 보인다
  const picked = at != null && (way === 'upgrade' ? deckEntryDef(upgradedEntry(run, at)) : deckEntryDef(run.deck[at]));
  return <>
    <div className="night-options" role="group" aria-label="오늘 밤 할 일">{Object.entries(REST).map(([id, [name, text]]) =>
      <button type="button" key={id} aria-pressed={way === id} onClick={() => { setWay(id); setAt(null); }}><b>{name}</b><small>{text}</small></button>)}</div>
    {way !== 'rest' && <div className="night-deck" role="group" aria-label={way === 'upgrade' ? '단련할 동작' : '버릴 동작'}>{list.map(([e, i]) =>
      <button type="button" key={i} aria-pressed={at === i} onClick={() => setAt(i)}>{deckEntryDef(e).name}</button>)}</div>}
    <p className="night-note" aria-live="polite">{way === 'rest' ? '야영은 막마다 한 번뿐이다. 다친 뒤에 쓰면 체력도 채울 수 있다.'
      : picked ? <><b>{picked.name}</b> · <RuleText text={picked.text} /></> : '오늘 하면 1막의 야영을 미리 쓰는 것이다. 보스 앞에서는 쉴 수 없다.'}</p>
    <div className="night-actions"><button type="button" className="is-primary" disabled={way !== 'rest' && at == null}
      onClick={() => onRest(way === 'rest' ? { rest: true } : { [way]: at })}>{way === 'rest' ? '눈을 붙인다' : way === 'upgrade' ? '날을 간다' : '불에 태운다'}</button></div>
  </>;
}

function Leave({ run, learned, replay, ego, onDone }) {
  const rows = [['덱', doctrinesFor(run.fighter).find(d => d.id === run.doctrine).name], learned && ['배운 동작', CARD_DEFS[learned].name],
    ['야영', run.night === 'rest' ? '1막에 남김' : '오늘 씀']].filter(Boolean);
  return <>
    <dl className="night-sum">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {ego && <TwinPulse trust={run.trust ?? 0} fighter={run.fighter} />}
    <p className="night-note">{replay ? '다시 본 밤이다. 저장된 원정은 그대로다.' : '원정을 떠난 뒤에도 덱은 바뀌고 자란다.'}</p>
    <div className="night-actions"><button type="button" className="is-primary" onClick={onDone}>{replay ? '돌아간다' : '큰 문으로 간다'}</button></div>
  </>;
}

/**
 * 2장 모닥불. 밤에 정한 것은 이 화면 안의 원정 한 벌(run)에만 모았다가 큰 문으로 갈 때 한 번에 넘긴다.
 * replay면 아무것도 넘기지 않는다.
 */
export default function CampNight({ reroll = null, fighter, seed: given, meta, memory, ego, replay = false, muted, onMute, onSound, onDone, onSkip }) {
  const [seed] = useState(() => reroll?.() ?? given); // 지거나 완주한 뒤의 밤은 새 원정으로 이어진다
  const fresh = id => ({ ...createRun(fighter, seed, meta, id), regions: pickRegions(seed), ...(ego && readKeptTrust(fighter) ? { trust: readKeptTrust(fighter) } : {}) });
  const [run, setRun] = useState(() => fresh(doctrinesFor(fighter)[0].id));
  const [scene, setScene] = useState('pile');
  const [shooting, setShooting] = useState(false);
  const [learned, setLearned] = useState(null);
  const [reply, setReply] = useState(null);
  const heading = useRef(null), sheet = useRef(null);
  const page = nextPage(memory?.kept ?? [], fighter);
  const scenes = page ? NIGHT_SCENES : NIGHT_SCENES.filter(id => id !== 'promise');
  const at = scene === 'leave' ? scenes.length : scenes.indexOf(scene);
  const go = id => { setScene(id); onSound?.('ui'); };
  const next = () => go(scenes[at + 1] ?? 'leave');
  useEffect(() => { if (sheet.current) sheet.current.scrollTop = 0; heading.current?.focus({ preventScroll: true }); }, [scene, shooting]);

  if (shooting) return <App key={scene} fighter={fighter} initialMuted={muted} onMute={onMute} exitLabel="모닥불로" retry={false}
    onExit={() => setShooting(false)} range={{ scene, watch: ego, onDone: () => { setShooting(false); next(); } }} />;

  const told = scene === 'promise' ? { title: page.title, lines: [['연', page.question]] } : nightScene(scene, fighter);
  const lines = reply && scene === 'promise' ? [[NAME[fighter], WISH_LINES[fighter][reply]], ...told.lines] : told.lines;
  const ranged = scene === 'range' || scene === 'break', shown = ranged || scene === 'trade'; // 사수가 말하는 장면
  return <main className="camp-night" data-scene={scene} data-fighter={fighter} style={{ '--camp': `url(${backdrops.camp})` }}>
    <div className="night-view"><Tableau fighter={fighter} place="camp" pose={scene === 'pile' ? 'fallen' : scene === 'rest' || scene === 'leave' ? 'wait' : 'speak'} companion={!shown}>{shown && <img className="night-archer" src={archer} alt="" />}</Tableau></div>
    <header><span>2장 · 모닥불 <small>{Math.min(at + 1, scenes.length)}/{scenes.length}</small></span>
      <button type="button" onClick={onSkip}>{replay ? '그만 본다' : '건너뛰고 덱 고르기'}</button></header>
    <section ref={sheet} data-recital="" key={scene}>
      <h1 ref={heading} tabIndex={-1}>{told.title}</h1>
      <Lines lines={lines} />
      {scene === 'pile' && <Pile run={run} onNext={next} />}
      {scene === 'deck' && <Decks fighter={fighter} selected={run.doctrine} onSelect={id => { onSound?.('nock'); setRun(fresh(id)); }} onNext={next} />}
      {ranged && <div className="night-actions">
        <button type="button" onClick={next}>말로만 듣는다</button>
        <button type="button" className="is-primary" onClick={() => setShooting(true)}>{ego ? '옆에서 지켜본다' : '받아 본다'}</button>
      </div>}
      {scene === 'trade' && <Trade run={run} ego={ego} onLearn={(kind, wish) => {
        const result = learnAtNight(run, kind, wish);
        setRun(result.run); setLearned(kind); setReply(result.reply); next();
      }} />}
      {scene === 'promise' && <Vow page={page} onChoose={id => { setRun(selectPromise(run, memory, id)); next(); }} />}
      {scene === 'rest' && <Rest run={run} onRest={choice => { setRun(campAtNight(run, choice)); next(); }} />}
      {scene === 'leave' && <Leave {...{ run, learned, replay, ego }} onDone={() => onDone(run)} />}
    </section>
  </main>;
}
