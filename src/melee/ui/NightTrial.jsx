import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PLAYABLE } from '../campaign/launch-roster.js';
import { fighterFor } from '../engine/fighters.js';
import { TUNING } from '../engine/content.js';
import { fighterPortrait } from '../art/premiere.js';
import { backdrops, encounterBackdrop, loadEncounter } from '../art/encounter-assets.js';
import { RELICS } from '../campaign/deck-run.js';
import { FINAL_BUILDS, finalDeckLoadout } from '../campaign/final-decks.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { opensOnFloor, trialDay, trialRoute, startTrial, trialBattle, settleTrial, trialRewards,
  claimBell, healAfterBell, trialScore, personalBest, recordTrial } from '../campaign/night-trial.js';
import { EnemyStill } from './WorldLore.jsx';
import { readCombatSettings } from './combat-settings.js';
import App from './App.jsx';
import './night-trial.css';

const roman = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
const tone = { hero: '#eb7d78', liv: '#75ddbc', karna: '#ffb267', sera: '#8fceff', ines: '#f2a3dd' };
const fmt = n => n.toLocaleString('ko-KR');

function Route({ stops, run }) {
  return <ol className="bell-route" aria-label="오늘의 세 상대">
    {stops.map((stop, i) => {
      const row = run?.rounds[i];
      return <li key={stop.id} aria-current={run?.stage !== 'finish' && i === (run?.rounds.length ?? 0) ? 'step' : undefined}
        className={row ? row.won ? 'won' : 'lost' : ''}>
        <b aria-label={stop.tier}>{row ? row.won ? '✓' : '×' : roman[i]}</b>
        <span><small>{row ? row.won ? '+' + fmt(row.points) : '패배' : stop.tier}</small>{stop.name}</span>
      </li>;
    })}
  </ol>;
}

function LeaveDialog({ dialog, onLeave }) {
  return <dialog ref={dialog} className="bell-leave" aria-label="시련 끝내기" onKeyDown={e => e.stopPropagation()}>
    <h2>여기서 돌아갈까요?</h2><p>이번 도전은 끝나고, 원정 기록은 그대로 남습니다.</p>
    <button onClick={onLeave}>돌아가기</button>
    <button autoFocus onClick={() => dialog.current.close()}>계속하기</button>
  </dialog>;
}

function TrialFight({ run, stop, onFinish, onLeave, onRecord }) {
  const [assets, setAssets] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const leaving = useRef(null);
  const outcome = useRef(null);
  useEffect(() => {
    let live = true;
    loadEncounter(stop.id, stop.backdrop).then(data => {
      if (live) setAssets(data);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [stop, attempt]);
  const props = useMemo(() => assets && trialBattle(run, assets), [run, assets]);
  if (!props) return <main className="bell-night bell-wait">
    <h2 role="status">{failed ? '전장이 열리지 않았습니다' : stop.name}</h2>
    {failed && <button onClick={() => { setFailed(false); setAttempt(i => i + 1); }}>다시 불러오기</button>}
    <button onClick={() => leaving.current?.showModal()}>시련 나가기</button>
    <LeaveDialog dialog={leaving} onLeave={onLeave} />
  </main>;
  // App settles damage before playback. Record a terminal result once,
  // but keep the battle mounted through the actual finishing animation.
  function finish(battle) {
    if (outcome.current) return;
    const next = settleTrial(run, battle);
    if (next === run) return;
    outcome.current = next;
    if (next.stage === 'finish') onRecord(recordTrial(next));
  }
  function advance() {
    if (outcome.current) onFinish(outcome.current);
    else leaving.current?.showModal();
  }
  return <>
    <App {...props} retry={false} initialMuted={readCombatSettings().muted}
      onVictory={finish} onDefeat={finish} onExit={advance} exitLabel="시련 나가기"
      onRoute={advance} resultRouteLabel={result => result === 'lost' || run.rounds.length === 2 ? '기록 보기' : '시련 계속'} />
    <LeaveDialog dialog={leaving} onLeave={onLeave} />
  </>;
}

function Loadout({ fighter, choice, onFighter, onChoice, onStart }) {
  const arts = useMemo(() => FINAL_BUILDS[fighter].map((_, i) =>
    finalDeckLoadout(fighter, i).runMods.tech.capstone), [fighter]);
  return <>
    <nav className="bell-heroes" aria-label="시련 캐릭터">
      {PLAYABLE.map(({ id, name }) => <button key={id} aria-pressed={fighter === id} onClick={() => onFighter(id)}>
        <img src={fighterPortrait(id)} alt="" /><span>{name}</span>
      </button>)}
    </nav>
    <div className="bell-picks" role="group" aria-label="완성 덱">
      {arts.map((art, i) => <button key={art.name} aria-pressed={choice === i} onClick={() => onChoice(i)}>{art.name}</button>)}
    </div>
    <p className="bell-rule" aria-live="polite">{capstoneRule(arts[choice])}</p>
    <button className="bell-main" onClick={onStart}>첫 종을 울린다 <span aria-hidden="true">→</span></button>
    <details className="bell-help"><summary>세 전투와 점수 규칙</summary>
      <p>남은 체력으로 다음 상대에게 도전합니다. 전투 사이에는 유물 하나 또는 체력 30 회복을 고르세요.</p>
      <dl>
        <div><dt>승리</dt><dd>1,000점</dd></div>
        <div><dt>무피격</dt><dd>+200점</dd></div>
        <div><dt>완성기 또는 일섬 발동</dt><dd>+100점</dd></div>
        <div><dt>6턴 전에 승리</dt><dd>남은 턴당 +20점</dd></div>
      </dl>
      <p>피로 피해(덱을 다시 섞을 때의 체력 손실)는 무피격 보너스에 영향을 주지 않습니다. 패배한 전투는 0점입니다.</p>
      <p>매일 한국 시간 자정에 상대가 바뀝니다. 진행 중인 시련은 유지되며 원정과 별도로 기록됩니다.</p>
    </details>
  </>;
}

function Reward({ run, stop, onChoose }) {
  const heal = healAfterBell(run.hp);
  return <>
    <div className="bell-vitals"><span>체력 <b>{run.hp}</b> / {TUNING.playerHp}</span><span>{stop.name}</span></div>
    <h2>무엇을 가져갈까?</h2>
    <p>고르면 바로 다음 전투로 넘어갑니다. 유물은 이번 시련 동안 유지됩니다.</p>
    <div className="bell-gifts">
      {trialRewards[run.rounds.length - 1].map(id => <button key={id} onClick={() => onChoose(id)}>
        <b>{RELICS[id].name}</b><span>{RELICS[id].text}</span>
      </button>)}
      <button disabled={run.hp === heal} onClick={() => onChoose('rest')}>
        <b>숨 고르기</b><span>{run.hp === heal ? '체력이 가득 찼습니다' : '체력 ' + run.hp + ' → ' + heal}</span>
      </button>
    </div>
  </>;
}

function Ledger({ run, record, again, change }) {
  return <>
    <div className="bell-score"><strong>{fmt(trialScore(run))}<small> 점</small></strong>
      <span>{!record?.saved ? '기록 저장 불가' : record.improved ? '오늘의 개인 최고' : '오늘 최고 ' + fmt(record.best)}</span>
    </div>
    <ol className="bell-receipts">{run.rounds.map((row, i) => <li key={i}>
      <b>{roman[i]}</b><span>{row.turns}턴 · 패링 {row.parries}회 · {row.clean ? '무피격' : '피격 ' + row.hits + '회'}
        {row.fatigue > 0 && ' · 피로 ' + row.fatigue + '회'}{row.mastery && ' · ' + row.mastery}{row.finishers > 0 && ' · 일섬'}</span>
      <strong>{fmt(row.points)}</strong>
    </li>)}</ol>
    <div className="bell-again">
      <button onClick={change}>덱 바꾸기</button>
      <button className="bell-main" onClick={again}>같은 덱 재도전</button>
    </div>
  </>;
}

export default function NightTrial({ initialFighter, onBack }) {
  const [day, setDay] = useState(() => trialDay());
  const [fighter, setFighter] = useState(initialFighter);
  const [choice, setChoice] = useState(0);
  const [run, setRun] = useState(null);
  const [record, setRecord] = useState(null);
  const stops = useMemo(() => trialRoute(day), [day]);
  const stage = run?.stage ?? 'choose';
  const stop = stops[stage === 'finish' ? run.rounds.length - 1 : run?.rounds.length ?? 0];
  const title = useRef(null);
  const leaving = useRef(null);
  const best = personalBest(day, fighter);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, [stage]);
  const leave = () => { setDay(trialDay()); setRun(null); };
  function start() {
    const today = trialDay();
    if (day !== today) {
      leave();
      return;
    }
    setRecord(null);
    setRun(startTrial(day, fighter, choice));
  }
  if (stage === 'battle') return <TrialFight key={stop.id} run={run} stop={stop}
    onFinish={setRun} onRecord={setRecord} onLeave={leave} />;
  const floor = opensOnFloor(finalDeckLoadout(fighter, choice).runMods.tech);
  const won = stage === 'finish' && run.rounds.at(-1).won;
  const backdrop = backdrops[encounterBackdrop(stop.id, stop.backdrop)];
  return <main key={stage} className="bell-night" data-view={stage}
    style={{ '--tint': tone[fighter], '--arena': 'url(' + backdrop + ')' }}>
    {stage === 'reward' && <LeaveDialog dialog={leaving} onLeave={leave} />}
    <div className="bell-wall" aria-hidden="true" />
    <div className="bell-wrap">
      <header className="bell-head">
        <button onClick={stage === 'reward' ? () => leaving.current?.showModal() : onBack}>← {stage === 'reward' ? '도전 포기' : '타이틀'}</button>
        <span>오늘의 시련　{day.replaceAll('-', '.')}</span>
        <span>{stage === 'finish' ? fighterFor(fighter).name : run ? '누적 ' + fmt(trialScore(run)) : '내 최고 ' + (best == null ? '—' : fmt(best))}</span>
      </header>
      <section className="bell-scene">
        <div className="bell-illustration" aria-hidden="true">
          <img key={fighter} className="bell-portrait" src={fighterPortrait(fighter, 'full')} alt="" />
          <div className="bell-caption"><strong>{fighterFor(fighter).name}</strong>
            <span>{run?.relics.length ? run.relics.map(id => RELICS[id].name).join(' · ') : fighterFor(fighter).weapon}</span>
          </div>
        </div>
        <section className="bell-desk">
          <div className="bell-heading">
            <div><h1 ref={title} tabIndex={-1}>{stage === 'choose' ? '세 번의 종' : stage === 'reward'
              ? stop.tier + ' 앞에서' : won ? '종소리가 멎었다' : '마지막 메아리'}</h1>
              <p>{stage === 'choose' ? (floor ? '첫 수는 장판. 피한 뒤 잔영을 남겨라.' : '첫 수는 두 발. 가슴과 오른팔을 지켜라.')
                : stage === 'reward' ? stop.region : won ? '세 상대를 모두 돌파했습니다.' : stop.name + ' 앞에서 쓰러졌습니다.'}</p></div>
            <EnemyStill enemy={stop.id} className="bell-foe" />
          </div>
          <Route stops={stops} run={run} />
          {stage === 'choose' && <Loadout fighter={fighter} choice={choice} onChoice={setChoice}
            onFighter={id => { setFighter(id); setChoice(0); }} onStart={start} />}
          {stage === 'reward' && <Reward run={run} stop={stop} onChoose={id => setRun(claimBell(run, id))} />}
          {stage === 'finish' && <Ledger run={run} record={record} again={start} change={leave} />}
        </section>
      </section>
    </div>
  </main>;
}
