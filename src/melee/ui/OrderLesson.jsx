import { Speech } from './Speech.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { egoOrdersFor, egoStirring, ORDER_LABEL, refusalRule, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
import { afterOrders, fightOpener, FIGHT_CUES, gateVoices, lastFight, peaceOf, warningFor } from './order-dialogue.js';
import TwinPulse from './TwinPulse.jsx';
import { OrderStamp } from './EgoOrders.jsx';
import { gateFight, GATE_FIGHTS } from '../campaign/trust-gate.js';
import { WeaponGrip } from './FirstBell.jsx';
import { ListeningPlace, PrepareMemory } from './ListeningPlace.jsx';
import sightAtlas from '../../../assets/melee/prologue/string-at-gate.png';
import sightMap from '../../../assets/melee/prologue/string-at-gate.json';
import './order-lesson.css';

// A glimpse of what drew each person's eye. By the time we pause for
// the reply, battle.intent is already the next exchange. Never read it here.
function Glimpse({ scene, liv, answer, last }) {
  let shot;
  if (scene === 'warning') shot = 'draw';
  else if (scene === 'heard' || (scene === 'choose' && ['together', 'trust'].includes(answer))) shot = liv ? 'line' : 'door';
  else if (scene === 'after' && last) shot = liv ? 'line' : 'door';
  else if (scene === 'memory') shot = liv ? 'skiff' : 'answer';
  else return null;
  const [, y, w, h] = sightMap.frames[shot][0];
  return <div key={shot} aria-hidden="true" className="order-sight" data-sight={shot} style={{
    aspectRatio: w + ' / ' + h, backgroundImage: 'url(' + sightAtlas + ')',
    backgroundSize: (100 * sightMap.width / w) + '% ' + (100 * sightMap.height / h) + '%',
    backgroundPositionY: (100 * y / (sightMap.height - h)) + '%',
  }} />;
}

const hints = {
  free: '신뢰는 그대로', hold: '충동을 누른다', guard: '자만을 누른다', press: '망설임을 거둔다',
};

export function orderFeedback({ decision, order }) {
  if (decision.refused) return '거부 · ' + REFUSAL_LABEL[decision.refused.reason];
  if (decision.held.length) return '따름 · ' + TENDENCY_LABEL[decision.held[0]] + ' 억제';
  if (order !== 'free') return decision.active.length ? TENDENCY_LABEL[decision.active[0]] + ' 그대로' : '누를 버릇 없음';
  return decision.active.length ? '스스로 판단 · ' + TENDENCY_LABEL[decision.active[0]] : '스스로 판단';
}

// Use the order captured when the cards locked in. The player's live button
// may already be set for the following exchange.
function summary({ orders, sync }) {
  return [...new Set(orders)].map(key => ORDER_LABEL[key]).join(' → ') + ' ' + sync + '%';
}

// 싸움이 끝날 때마다 두 맥박과, 신뢰가 왜 움직였는지를 합마다 한 줄로 보인다.
const still = (order, { active }) => (order === 'free' ? '맡긴 턴에는' : active?.length ? '이 지시로 말릴 버릇이 아니다.' : '말릴 버릇이 없었다.') + ' 신뢰 그대로';
export function trustRow({ order, decision, delta, why, united, sync }) {
  if (united) return { head: '합일', why: '한 박자에 두 맥박이 겹쳤다. 신뢰 그대로' };
  const change = Math.round(delta * 100);
  const rule = decision.refused && refusalRule(decision.refused.reason, sync);
  return { head: `${ORDER_LABEL[order]} → ${orderFeedback({ decision, order })}`, change,
    why: (!why ? still(order, decision) : change || !delta ? why : why + ' (더 내려갈 곳이 없다)') + (rule ? ' · ' + rule : '') };
}
function TrustRows({ rounds }) {
  return <ol>{rounds.map((round, i) => {
    const { head, change, why } = trustRow(round);
    return <li className="order-report" key={i} data-tone={change > 0 ? 'up' : round.decision.refused && round.taken || change < 0 ? 'down' : undefined}>
      <b>{i + 1}턴　{head}</b><span>{why}</span>
      <strong aria-label={'신뢰 변화 ' + (change ?? 0) + ' 퍼센트포인트'}>{change > 0 && '+'}{change ?? 0}%p</strong>
    </li>;
  })}</ol>;
}
function TrustReport({ rounds, trust, fighter }) {
  // 숫자보다 먼저 전사가 대답한다. 문 두드리는 박자 이야기는 마지막 싸움 뒤에만 이어진다
  const [reply] = afterOrders(fighter, rounds).split('\n');
  return <section className="order-book order-trust">
    <div className="order-reply"><img src={fighterPortrait(fighter, 'face')} alt="" />
      <Speech as="p" who={fighter} delay={160}>{reply}</Speech></div>
    <TwinPulse trust={trust} fighter={fighter} swing={rounds.at(-1).delta < 0 ? 'down' : null} />
    <h2 id="order-step">신뢰 {Math.round(trust * 100)}%</h2>
    <div id="order-explain"><TrustRows rounds={rounds} /></div>
  </section>;
}
function Replay({ rounds, record, previous }) {
  return <section className="order-book order-trust">
    <h2 id="order-step">네 싸움 돌아보기 <span>신뢰 {record.sync}%</span></h2>
    {previous && <p className="order-compare">앞선 연습　{summary(previous)}　/　이번　{summary(record)}</p>}
    <div id="order-explain">{[...new Set(rounds.map(r => r.fight))].map(fight => <React.Fragment key={fight}>
      <h3>{fight + 1}번째 싸움</h3><TrustRows rounds={rounds.filter(r => r.fight === fight)} />
    </React.Fragment>)}</div>
  </section>;
}

function Guide({ battle }) {
  return <section className="order-book">
    <h2 id="order-step">지시와 신뢰</h2>
    <p id="order-explain">카드는 전사가 골라요. 지시를 거부해도 다시 누를 필요는 없어요.</p>
    {egoStirring(battle).map(key => <p key={key}><b>지금은 {TENDENCY_LABEL[key]}</b>　{TENDENCY_DOES[key]}</p>)}
    <p>실전은 ‘맡긴다’로 시작해요. 그대로 두면 신뢰가 오르지 않아요.</p>
    <p>버릇을 누르고 잘 싸우면 신뢰가 올라요. 100%가 되면 그 전투 동안 버릇이 사라져요.</p>
    <p>신뢰는 한 원정 동안 이어져요. 지면 사라지고, 완주하면 조금 남아요.</p>
  </section>;
}

export default function OrderLesson({ battle, rounds, trust = 0, order, actions, onOrder, onExit, exitLabel = '캐릭터 선택', onSound, onMemory }) {
  const dialog = useRef(null);
  const done = rounds.length > 0;
  const previous = actions.previous;
  const fighter = battle.player.fighter;
  const liv = fighter === 'liv';
  const voice = gateVoices[fighter];
  const fight = actions.start.index, last = fight === GATE_FIGHTS - 1;
  const before = actions.start.rounds; // 앞 싸움들
  const told = fight > 0 && lastFight(before);
  const all = [...before, ...rounds.map(r => ({ ...r, fight }))];
  const record = done && { orders: all.map(round => round.order), sync: Math.round(trust * 100) };
  const [scene, setScene] = useState(done ? 'after' : previous || fight ? 'choose' : 'warning');
  const [answer, setAnswer] = useState(previous ? 'retry' : 'skip');
  const warning = scene === 'warning';
  const warningLine = warning && warningFor(battle.intent.shots[0]);
  const inStory = warning || scene === 'heard';
  const aside = ['memory', 'replay', 'guide'].includes(scene);
  useEffect(() => {
    if (scene !== 'memory') return;
    onMemory?.(true);
    return () => onMemory?.(false);
  }, [scene, onMemory]);
  const go = (next, sound = 'ui') => { onSound?.(sound); setScene(next); };
  const back = () => go(done ? 'after' : 'choose');
  function reply(choice) {
    setAnswer(choice);
    go('choose', 'draw');
  }
  const suggested = scene === 'choose' ? gateFight(fighter, fight).order : null;
  const text = warning ? voice.grip : scene === 'heard' ? (voice[actions.response] ?? voice.heard) : scene === 'choose' ? (fight ? fightOpener(fighter, fight, before) : voice[answer])
    : scene === 'after' ? afterOrders(fighter, rounds, actions.response) : voice.memory;
  const name = liv ? '리브' : '검은 검사';
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const el = dialog.current;
    el.scrollTop = 0;
    el.querySelector('[data-primary]')?.focus({ preventScroll: true });
  }, [scene]);
  return <dialog ref={dialog} className="order-lesson" data-person={fighter} data-scene={scene} data-fight={fight + 1}
    aria-labelledby="order-step" aria-describedby="order-explain"
    onCancel={event => { event.preventDefault(); if (aside) back(); else onExit(); }}>
    {scene === 'after' && last && <PrepareMemory liv={liv} />}
    {scene === 'memory' ? <ListeningPlace liv={liv} onSound={onSound}
      fallback={<Glimpse {...{ scene, liv, answer }} />} /> : <Glimpse {...{ scene, liv, answer, last }} />}
    <header>
      <span>{scene === 'memory' ? (liv ? '빈 배' : '쪽문 너머') : '폐허 관문'}</span>
      {inStory && <button type="button" onClick={() => go('choose')}>바로 지시</button>}
      {scene === 'choose' && <button type="button" onClick={() => go('guide')}>지시 도움말</button>}
      {scene === 'after' && last && <button type="button" className="order-review" aria-label="네 싸움 돌아보기"
        aria-description={'신뢰 ' + record.sync + '%'} onClick={() => go('replay')}>네 싸움 돌아보기 <b>신뢰 {record.sync}%</b></button>}
      <button type="button" onClick={onExit}>{exitLabel}</button>
    </header>
    <div className="order-sheet" key={scene}>
      {scene === 'replay' ? <Replay {...{ previous, record }} rounds={all} /> : scene === 'guide' ? <Guide battle={battle} /> :
        scene === 'after' && !last ? <TrustReport rounds={rounds} trust={trust} fighter={fighter} /> :
        <section className="order-speech" aria-live="polite">
          {warning ? <WeaponGrip fighter={fighter} className="order-grip" /> :
            scene !== 'memory' && <img className="order-face" src={fighterPortrait(fighter, 'face')} alt="" />}
          <div className={warning || scene === 'memory' ? 'order-thought' : 'order-utterance'}>
            <h2 id="order-step">{warning ? '나' : name}</h2>
            <Speech as="p" id="order-explain" who={warning ? 'inner' : fighter} delay={160}>{text}</Speech>
          </div>
        </section>}
      {warning && <button type="button" className="order-warning" data-primary aria-label={warningLine} aria-description="속으로 외친다"
        onClick={() => go('heard', 'breath')}><small>속으로 외친다</small>“{warningLine}”</button>}
      {scene === 'heard' && <div className="order-replies">
        <button type="button" data-primary onClick={() => reply('together')}>{voice.offer}</button>
        <button type="button" onClick={() => reply('trust')}>나를 믿어도 되겠어?</button>
      </div>}
      {scene === 'choose' && <>
        {previous && <p className="order-compare">앞선 연습　{summary(previous)}</p>}
        <p className="order-cue">{fight ? FIGHT_CUES[fight] : <><strong>셋 중 하나만</strong> 고르세요. {liv ? '리브가' : '검사가'} 카드를 내고 두 턴을 싸워요. 지시는 바꿀 때까지 유지돼요.</>}</p>
        <div className="order-choices">
          {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === suggested || undefined}
            aria-label={ORDER_LABEL[key]} aria-description={hints[key]} onClick={() => onOrder(key)}>
            <span className="lesson-order"><OrderStamp order={key} />{ORDER_LABEL[key]}</span><small>{told === 'refused' ? peaceOf(key, order) : fight && key === order ? '그대로 둔다' : hints[key]}</small>
          </button>)}
        </div>
      </>}
      {scene === 'after' && !last && <button type="button" className="order-onward" data-primary onClick={() => actions.onContinue({ hp: battle.player.hp, enemyHp: battle.enemy.hp, trust, order, rounds })}>
        {fight === 0 ? '몸을 살핀다' : fight === 1 ? '숨을 고른다' : '종줄을 따라간다'}</button>}
      {scene === 'after' && last && <>
        <div className="order-parted"><TwinPulse trust={trust} fighter={fighter} />
          <p className="order-cue">하나였던 맥박이 다시 둘로 갈라졌다. <strong>신뢰 {record.sync}%</strong></p></div>
        <button type="button" className="order-question" aria-label={voice.question} onClick={() => setScene('memory')}>{voice.question}</button>
        <div className="order-replies">
          <button type="button" onClick={() => actions.onAgain(record)}>다시 연습</button>
          <button type="button" data-primary onClick={() => actions.onContinue({ hp: battle.player.hp, enemyHp: battle.enemy.hp, trust, order, rounds })}>걸쇠를 연에게 맡긴다</button>
        </div>
      </>}
      {scene === 'memory' && <p className="order-cue">원정에서 쓰러져도 이야기는 귀환록에 남습니다.</p>}
      {aside && <button type="button" className="order-back" data-primary onClick={back}>
        {done ? '대화로 돌아가기' : '지시로 돌아가기'}
      </button>}
    </div>
  </dialog>;
}
