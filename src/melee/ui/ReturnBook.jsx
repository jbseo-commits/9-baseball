import { StoryPlate } from './StoryPlate.jsx';
import { Speech, finishSpeech } from './Speech.jsx';
import { Dialogue, StoryVoice, Resonance } from './StoryVoice.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cardIllustration } from '../art/premiere.js';
import { createSound } from '../audio.js';
import { CARD_DEFS, ZONES } from '../engine/index.js';
import { fireAt, fireById, nextFire } from '../campaign/fire-talk.js';
import { foeName } from '../campaign/hearth.js';
import { openingChoices, traceFor } from '../campaign/return-traces.js';
import { returnMoment, returnShelf, traceChapter } from '../campaign/return-stories.js';
import { journeyEnding, ENDINGS } from '../campaign/journey.js';
import { readDeckMeta } from '../campaign/deck-run.js';
import { JourneyCuts } from './JourneyCuts.jsx';
import { FareStage } from './FareStage.jsx';
import { Tableau } from './Tableau.jsx';
import './return-book.css';

const names = { hero: '검은 검사', liv: '리브' };

function Traces({ memory, read }) {
  const traces = memory.traces ?? [];
  return <section aria-label="다시 마주친 적" className="return-ledger">
    <h3>다시 마주친 적</h3>
    <p>전투에서 쓰러질 때마다 연이 새긴다. 다시 만나 이기면 매듭이 풀린다.</p>
    {!traces.length && <p>아직 새겨진 이름이 없다.</p>}
    {traces.map((t, i) => <button type="button" key={t.enemy ?? 'gate'} data-answered={t.answered}
      onClick={() => read('traces', i)}>
      <b>{foeName(t)}</b><strong>{t.answered ? '매듭을 풀었다' : '다시 만날 상대'}</strong>
      <span>{t.falls}회 패배 · {t.wound == null ? '부위 미상' : '마지막 상처 ' + ZONES[t.wound].name} · 최다 패링 {t.best}회</span>
    </button>)}
  </section>;
}

function Reader({ fighter, memory, companion, initial, muted, onClose, onStudy, onReply }) {
  const dialog = useRef(null);
  const next = useRef(null);
  const sound = useRef(null);
  const [stale, setStale] = useState(false);
  const [auto, setAuto] = useState(false);
  const [beat, setBeat] = useState(0);
  const [reading, setReading] = useState(initial);
  const [ending, setEnding] = useState(null);
  const fromEnding = useRef(null);
  // Index only the common chapters earned by this fighter. A river bond
  // belongs to its own expedition and is not reconstructed from a counter.
  const [endings] = useState(() => Array.from(
    { length: Math.min(readDeckMeta(fighter).clears, ENDINGS.length + 1) },
    (_, index) => journeyEnding(index + 1, fighter),
  ));
  const [quiet, setQuiet] = useState(muted);
  const shelf = returnShelf(fighter, memory, companion);
  const trace = reading?.group === 'traces' && memory.traces[reading.index];
  const chapter = useMemo(() => trace && traceChapter(fighter, trace), [fighter, trace]);
  const offer = onReply && nextFire(fighter, memory, companion);
  const talk = reading?.group === 'talks' && fireById(fighter, reading.index);
  const record = talk && memory.talks?.find(t => t.id === talk.id);
  const answer = record && talk.answers[record.pick];
  const page = talk || chapter || (reading && shelf[reading.group][reading.index]);
  const lastBeat = talk && (!record || record.at === memory.returns) ? 1 : 2;
  const fare = talk?.id === 'fare' && fighter === 'liv';
  const shared = reading?.group === 'shared';
  const link = reading?.group === 'pages' && (reading.index + 1) % 3 === 0 ? (reading.index + 1) / 3 - 1 : -1;
  const linked = Boolean(shelf.shared[link]);
  const who = names[fighter];
  const read = (group, index) => {
    setStale(false);
    setBeat(0);
    setReading({ group, index });
  };
  const list = () => { setAuto(false); setReading(null); setEnding(null); };
  const play = (cue) => {
    try {
      if (!sound.current) {
        sound.current = createSound();
        sound.current.setScene({ fighter, arena: 'camp' });
        sound.current.unlock();
      }
      sound.current.play(cue);
    } catch { /* prose carries the same event when audio is unavailable */ }
  };
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    return () => {
      sound.current?.close();
      sound.current = null;
      d.close();
    };
  }, []);
  useEffect(() => {
    if (quiet) { sound.current?.close(); sound.current = null; }
    else if (page) play([page.cue, 'cloth', 'wood'][beat]);
  }, [page, beat, quiet]);
  useEffect(() => {
    if (ending !== null) return;
    if (fromEnding.current !== null) {
      const row = dialog.current.querySelector(`[data-volume="${fromEnding.current}"]`);
      row?.focus({ preventScroll:true });
      row?.scrollIntoView?.({ block:'nearest' });
      fromEnding.current = null;
    } else if (page && !next.current) {
      const box = dialog.current;
      const skip = box.querySelector('.hear-first');
      const choices = box.querySelector('.fire-answers button');
      const voice = box.querySelector('.return-prose .story-voice [data-voicing]');
      if (skip && voice) {
        skip.focus({ preventScroll:true });
        const observer = new MutationObserver(() => {
          if (voice.hasAttribute('data-voicing')) return;
          observer.disconnect();
          if (document.activeElement === skip || document.activeElement === document.body)
            choices?.focus({ preventScroll:true });
        });
        observer.observe(voice, { attributes:true, attributeFilter:['data-voicing'] });
        return () => observer.disconnect();
      }
      choices?.focus({ preventScroll:true });
    } else if (page) next.current.focus({ preventScroll:true });
    else dialog.current?.querySelector('.return-library button')?.focus({ preventScroll: true });
  }, [page, answer, ending]);
  useEffect(() => {
    if (!auto || !page || talk || beat === 2) return undefined;
    const timer = setTimeout(() => {
      if (document.hidden) setAuto(false);
      else {
        if (beat === 1) setAuto(false);
        setBeat(beat + 1);
      }
    }, 6500);
    return () => clearTimeout(timer);
  }, [auto, beat, page, talk]);
  const close = () => onClose();
  return <dialog className="return-reader" data-ending={ending !== null} ref={dialog} aria-label={who + '의 귀환록'}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close(); }} data-fighter={fighter}>
    {fare ? <FareStage beat={beat} pick={record?.pick} onSound={quiet ? undefined : play} /> : page &&
      <Tableau key={page.title + beat} fighter={fighter} place={talk ? page.place : beat === 1 ? 'camp' : page.place}
        pose={['wait', 'speak', 'rise'][beat]} shared={shared} closeup={beat === 2 && !shared} />}
    <header>
      <b>{talk ? '불가의 대화' : trace ? '다시 마주친 적' : shared ? '엇갈린 기억' : who + '의 귀환록'}</b>
      {page && <button type="button" onClick={list}>목차</button>}
      {ending !== null && <button type="button" aria-pressed={!quiet} onClick={() => setQuiet(!quiet)}>소리 {quiet ? '끔' : '켬'}</button>}
      <button type="button" aria-label="귀환록 닫기" onClick={close}>닫기</button>
    </header>
    {ending !== null ? <JourneyCuts archived fighter={fighter} clears={ending+1} tale={endings[ending]}
      onHome={list} onSound={quiet ? undefined : play} /> : page ? <>
      <article key={beat} tabIndex={0} aria-live="polite" className="return-prose" data-recital="" data-speaking={talk && !fare && (beat === 1 || beat === 0 && talk.voice === '연') || undefined} data-fare={fare ? beat : undefined}>
        <small>{talk ? (beat === 2 ? '다음 귀환' : beat === 1 ? '대답' : '첫마디') : trace ? (trace.answered ? '풀린 매듭' : '미완의 매듭') : reading.index + 1 + '편'}　·　{beat + 1} / {lastBeat + 1}</small>
        <h2 className="story-heading">{page.title}</h2>
        {talk ? <>
          {beat === 0 ? <><p>{fare ? <Speech who="stage" delay={1530}>{talk.detail}</Speech>
            : <Resonance>{talk.detail}</Resonance>}</p>
            <StoryVoice who={talk.voice} delay={fare ? 2780 : 390}>“{talk.question}”</StoryVoice></>
            : beat === 1 ? <><StoryVoice who={who} portrait={!fare}>“{answer.line}”</StoryVoice>
              <Dialogue text={answer.immediate} speakers={answer.speakers ?? [talk.voice.replace(/의 (전갈|쪽지)$/, ''), who]} /></> : <p><Resonance>{answer.later}</Resonance></p>}
          {stale && <p role="alert">다른 탭에 먼저 남긴 기록이 있어요. 새로고침하면 그 대화를 볼 수 있어요.</p>}
        </> : beat === 1 ? <>
          <StoryVoice who="연">“{page.question}”</StoryVoice>
          {shared ? <p><Resonance>{page.reply}</Resonance></p> :
            <StoryVoice who={who} delay={590} portrait>“{page.reply}”</StoryVoice>}
        </> : <p><Resonance>{beat === 0 ? page.detail : page.close}</Resonance></p>}
        {trace && onStudy && beat === lastBeat && <button className="scar-unlock" type="button"
          onClick={() => { close(); onStudy(trace); }}>이 상대와 연습</button>}
      </article>
      {talk && !record ? <footer className="fire-answers" aria-label={who + '의 대답'}>
        {talk.answers.map((option, i) => <button type="button" key={i} disabled={stale} onClick={() => {
          if (onReply(talk.id, i)) setBeat(1);
          else setStale(true);
        }}>{option.line}</button>)}
        <button type="button" className="hear-first" onClick={() => finishSpeech(dialog.current.querySelector('.return-prose'))}>
          대사 한 번에 보기
        </button>
      </footer> : <footer>
        <button type="button" aria-pressed={!quiet} onClick={() => setQuiet(!quiet)}>소리 {quiet ? '끔' : '켬'}</button>
        {!talk && <button type="button" aria-pressed={auto} disabled={beat === 2} onClick={() => setAuto(!auto)}>자동 {auto && beat < 2 ? '켬' : '끔'}</button>}
        <button type="button" disabled={beat === 0} onClick={() => { setAuto(false); setBeat(beat - 1); }}>이전</button>
        <button type="button" className="return-continue" ref={next} onClick={() => {
          if (beat === lastBeat) {
            if (linked) read('shared', link);
            else close();
          } else { setAuto(false); setBeat(beat + 1); }
        }}>{beat < lastBeat ? '다음' : linked ? '다른 쪽 기억' : '돌아가기'}</button>
      </footer>}
    </> : <div className="return-library">
      <section>
        {(offer || memory.talks?.length > 0) && <>
          <h3>불가의 대화</h3>
          {offer && <button type="button" className="return-continue" onClick={() => read('talks', offer.id)}>새 대화 · {offer.title}</button>}
          {memory.talks?.slice().reverse().map(t => <button type="button" key={t.id} onClick={() => read('talks', t.id)}>
            <small>{t.at}회</small> {fireById(fighter, t.id).title}</button>)}
        </>}
        {endings.length > 0 && <section aria-label="바다 성에서" className="return-volumes">
          <h3>바다 성에서</h3>
          {endings.map((tale,i) => <button key={i} type="button" data-volume={i} onClick={() => {
            fromEnding.current = i;
            setEnding(i);
          }}><small>{i < ENDINGS.length ? `${i+1}회` : '이후'}</small> {tale.title}</button>)}
        </section>}
        <h3>돌아오는 길　{shelf.pages.length} / {shelf.total}</h3>
        {shelf.pages.map((entry, i) => <button type="button" key={entry.title} onClick={() => read('pages', i)}>
          <small>{i + 1}편</small> {entry.title}</button>)}
        {shelf.next && <p>다음 귀환 · {shelf.next}</p>}
        <h3>엇갈린 기억　{shelf.shared.length} / 3</h3>
        {shelf.shared.map((entry, i) => <button type="button" key={entry.title} onClick={() => read('shared', i)}>{entry.title}</button>)}
        {shelf.crossing && <p>검은 검사와 리브가 각각 {shelf.crossing}회 귀환하면 두 시점이 이어진다.</p>}
      </section>
      <Traces memory={memory} read={read} />
    </div>}
  </dialog>;
}

export function ReturnBook({ fighter, memory, companion, muted, latest = false, opponent = false, children, talk, onStudy, onReply }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  if (!memory || !Object.hasOwn(names, fighter)) return null;
  const count = returnShelf(fighter, memory, companion).pages.length;
  if (!count && (latest || opponent || talk || !readDeckMeta(fighter).clears)) return null;
  return <>
    <button type="button" ref={button} className="return-link" aria-haspopup="dialog"
      onClick={() => setOpen(true)}>{children ?? '귀환록'}</button>
    {open && createPortal(<Reader fighter={fighter} memory={memory} companion={companion} muted={muted}
      onStudy={onStudy} onReply={onReply} initial={talk ? { group: 'talks', index: talk.id } : opponent ? { group: 'traces', index: 0 } : latest ? { group: 'pages', index: count - 1 } : null}
      onClose={() => { setOpen(false); requestAnimationFrame(() => button.current?.focus({ preventScroll: true })); }} />, document.body)}
  </>;
}

export function Homecoming({ fighter, memory, companion, muted, failed, answered, onStudy, onReply, focusOnEntry = false }) {
  const fire = useRef(null);
  useEffect(() => {
    const node = fire.current;
    if (!focusOnEntry || node.closest('main')?.querySelector('.deck-save-warning')) return;
    node.focus({ preventScroll:true });
    node.scrollIntoView?.({ block:'start' });
  }, [focusOnEntry]);
  const shelf = returnShelf(fighter, memory, companion);
  const guest = fireAt(fighter, memory)?.story ?? nextFire(fighter, memory, companion);
  const echo = fireAt(fighter, memory, memory.returns - 1);
  const fresh = memory.returns <= shelf.total;
  const crossing = fresh && memory.returns === shelf.shared.length * 3 && shelf.shared.at(-1);
  const latest = shelf.pages.at(-1);
  const trace = failed && memory.last && traceFor(memory, memory.last.enemy);
  const moment = failed && returnMoment(fighter, memory);
  return <section ref={fire} className="homecoming" tabIndex={-1} aria-label="이번 귀환에 남은 것">
    <Tableau fighter={fighter} pose={moment ? 'fallen' : 'speak'} place="camp" care={moment?.care} />
    {moment && <StoryPlate place="fire" fighter={fighter} care={moment.care} />}
    <div className="homecoming-ink" data-recital="">
      <small>귀환 {memory.returns}회　·　{moment ? '모닥불 곁에서' : fresh ? '새 기억 ' + shelf.pages.length + ' / ' + shelf.total : '연의 기록'}</small>
      <h2>{moment ? moment.title ?? '연이 기다린 자리' : fresh ? latest?.title : '다시 타오른 불'}</h2>
      {moment ? <>
        <p><Resonance>{moment.detail}</Resonance></p>
        <StoryVoice who="연" className="fire-answer" delay={350}>“{moment.answer}”</StoryVoice>
      </> : <p>{fresh ? latest?.detail : '연이 마른 장작을 더 얹었다. 이번에는 내가 먼저 돌아온 길을 그려 주었다.'}</p>}
      {echo && <p className="fire-echo"><b>{echo.story.title}</b> <Resonance>{echo.answer.later}</Resonance></p>}
      {crossing && <p className="homecoming-gift">엇갈린 기억이 이어졌다 · {crossing.title}</p>}
      {answered && !failed && <p className="homecoming-gift">{foeName(memory.last)} · 마지막 매듭을 풀었다.</p>}
      {moment && fresh && latest && <p className="fire-record">
        <b>새 기억 {shelf.pages.length} / {shelf.total}</b> 〈{latest.title}〉
      </p>}
      <div className="fire-links">
        {trace && onStudy && <button type="button" className="return-link scar-unlock" onClick={() => onStudy(trace)}>상처 되짚기</button>}
        <ReturnBook {...{ fighter, memory, companion, muted, onReply, onStudy }} latest={fresh} opponent={!fresh && !!trace}>{fresh ? '기억 펼치기' : trace ? '매듭 이야기' : '귀환록 보기'}</ReturnBook>
        {onReply && guest && <ReturnBook {...{ fighter, memory, companion, muted, onReply }} talk={guest}>
          {fireAt(fighter, memory) ? '대화 다시 보기' : guest.voice === '연' ? '연과 대화' : guest.voice}
        </ReturnBook>}
      </div>
    </div>
  </section>;
}

export function RememberGuard({ run, memory, selected, onSelect }) {
  const options = openingChoices(run, memory);
  if (!options.length) return null;
  return <section className="return-guard" aria-label="관문 첫 손패 준비">
    <p>관문 첫 손패 · 덱에서 방어 한 장을 먼저 뽑는다.</p>
    <div>
      {[null, ...options].map(kind => <button type="button" key={kind ?? 'random'} aria-pressed={selected === kind}
        onClick={() => onSelect(kind)}>
        {kind && <img src={cardIllustration(run.fighter, kind)} alt="" />}
        {kind ? CARD_DEFS[kind].name : '무작위'}
      </button>)}
    </div>
  </section>;
}
