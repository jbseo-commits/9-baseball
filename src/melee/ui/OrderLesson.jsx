import { Speech } from './Speech.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { gateEcho } from '../campaign/ego-gate.js';
import { fighterPortrait } from '../art/premiere.js';
import { EGO_ORDERS, readerOrder, TENDENCIES } from '../engine/ego.js';
import { egoOrdersFor, egoStirring, ORDER_LABEL, REFUSAL_LABEL, TENDENCY_DOES, TENDENCY_LABEL } from './ego-mode.js';
import { afterOrders, gateVoices, warningFor } from './order-dialogue.js';
import { OrderStamp } from './EgoOrders.jsx';
import { WeaponGrip } from './FirstBell.jsx';
import { ListeningPlace, PrepareMemory } from './ListeningPlace.jsx';
import sightAtlas from '../../../assets/melee/prologue/string-at-gate.png';
import sightMap from '../../../assets/melee/prologue/string-at-gate.json';
import './order-lesson.css';

// A glimpse of what drew each person's eye. By the time we pause for
// the reply, battle.intent is already the next exchange. Never read it here.
function Glimpse({ scene, liv, answer }) {
  let shot;
  if (scene === 'warning') shot = 'draw';
  else if (scene === 'heard' || (scene === 'choose' && ['together', 'trust'].includes(answer))) shot = liv ? 'line' : 'door';
  else if (scene === 'after') shot = liv ? 'line' : 'door';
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
  free: '일치율 그대로', hold: '충동을 누른다', guard: '자만을 누른다', press: '망설임을 거둔다',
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

function explain(rounds) {
  const last = rounds.at(-1);
  const { decision, order, taken } = last;
  if (decision.refused) {
    const reason = taken ? '지시를 거부하고 맞으면 일치율이 떨어져요.' : '거부했지만 다치지 않아 일치율은 조금 올랐어요.';
    return reason + ' 지시는 그대로 남아요.';
  }
  if (decision.held.length) {
    const tip = decision.held.includes('hesitate') ? '리브가 돌파를 예약하고 무피격 패링에 성공해야 전진해요.' : '조짐이 바뀌면 지시를 바꿔 보세요.';
    return (last.sync < (rounds.at(-2)?.sync ?? 0) ? '따랐지만 크게 다쳤어요. ' : '') + tip;
  }
  const active = decision.active[0];
  const counter = active && Object.keys(EGO_ORDERS).find(key => EGO_ORDERS[key] === TENDENCIES[active].kind);
  const tip = counter ? TENDENCY_LABEL[active] + '에는 ‘' + ORDER_LABEL[counter] + '’를 써 보세요.' : '다음 조짐을 기다려 보세요.';
  if (rounds[0].decision.refused && !rounds[0].taken) {
    return '첫 턴은 거부했지만 다치지 않아 일치율이 올랐어요. ' +
      (order === 'free' ? '둘째 턴은 맡겨서 그대로예요.' : tip);
  }
  return (order === 'free' ? '‘맡긴다’로는 일치율이 오르지 않아요. ' : '이번 지시로 말릴 버릇이 없었어요. ') + tip;
}

function Replay({ rounds, record, previous }) {
  return <section className="order-book">
    <h2 id="order-step">두 턴 돌아보기 <span>일치율 {record.sync}%</span></h2>
    {previous && <p className="order-compare">앞선 연습　{summary(previous)}　/　이번　{summary(record)}</p>}
    {rounds.map((round, index) => {
      const change = Math.round(round.sync * 100) - Math.round((rounds[index - 1]?.sync ?? 0) * 100);
      return <p className="order-report" key={index}>
        <b>{index + 1}턴　{ORDER_LABEL[round.order]} → {orderFeedback(round)}</b>
        <span>받은 피해 {round.taken} · 준 피해 {round.dealt}</span>
        <strong aria-label={'일치율 변화 ' + change + ' 퍼센트포인트'}>{change > 0 && '+'}{change}%p</strong>
      </p>;
    })}
    <p id="order-explain">{explain(rounds)}</p>
  </section>;
}

function Guide({ battle }) {
  return <section className="order-book">
    <h2 id="order-step">지시와 일치율</h2>
    <p id="order-explain">카드는 전사가 골라요. 지시를 거부해도 다시 누를 필요는 없어요.</p>
    {egoStirring(battle).map(key => <p key={key}><b>지금은 {TENDENCY_LABEL[key]}</b>　{TENDENCY_DOES[key]}</p>)}
    <p>실전은 ‘맡긴다’로 시작해요. 그대로 두면 일치율이 오르지 않아요.</p>
    <p>버릇을 누르고 잘 싸우면 일치율이 올라요. 100%가 되면 그 전투 동안 버릇이 사라져요.</p>
  </section>;
}

export default function OrderLesson({ battle, rounds, actions, onOrder, onExit, exitLabel = '캐릭터 선택', onSound, onMemory }) {
  const dialog = useRef(null);
  const done = rounds.length > 0;
  const previous = actions.previous;
  const fighter = battle.player.fighter;
  const liv = fighter === 'liv';
  const voice = gateVoices[fighter];
  const record = done && { orders: rounds.map(round => round.order), sync: Math.round(rounds.at(-1).sync * 100) };
  const [scene, setScene] = useState(done ? 'after' : previous ? 'choose' : 'warning');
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
  const suggested = scene === 'choose' ? readerOrder(battle, fighter) : null;
  const text = warning ? voice.grip : scene === 'heard' ? (voice[actions.response] ?? voice.heard) : scene === 'choose' ? voice[answer]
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
  return <dialog ref={dialog} className="order-lesson" data-person={fighter} data-scene={scene}
    aria-labelledby="order-step" aria-describedby="order-explain"
    onCancel={event => { event.preventDefault(); if (aside) back(); else onExit(); }}>
    {scene === 'after' && <PrepareMemory liv={liv} />}
    {scene === 'memory' ? <ListeningPlace liv={liv} onSound={onSound}
      fallback={<Glimpse {...{ scene, liv, answer }} />} /> : <Glimpse {...{ scene, liv, answer }} />}
    <header>
      <span>{scene === 'memory' ? (liv ? '빈 배' : '쪽문 너머') : '폐허 관문'}</span>
      {inStory && <button type="button" onClick={() => go('choose')}>바로 지시</button>}
      {scene === 'choose' && <button type="button" onClick={() => go('guide')}>지시 도움말</button>}
      {scene === 'after' && <button type="button" className="order-review" aria-label="두 턴 돌아보기"
        aria-description={'일치율 ' + record.sync + '%'} onClick={() => go('replay')}>두 턴 돌아보기 <b>일치율 {record.sync}%</b></button>}
      <button type="button" onClick={onExit}>{exitLabel}</button>
    </header>
    <div className="order-sheet" key={scene}>
      {scene === 'replay' ? <Replay {...{ rounds, previous, record }} /> : scene === 'guide' ? <Guide battle={battle} /> :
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
        <p className="order-cue"><strong>셋 중 하나만</strong> 고르세요. {liv ? '리브가' : '검사가'} 카드를 내고 두 턴을 싸워요. 지시는 바꿀 때까지 유지돼요.</p>
        <div className="order-choices">
          {egoOrdersFor(fighter).map(key => <button type="button" key={key} data-primary={key === suggested || undefined}
            aria-label={ORDER_LABEL[key]} aria-description={hints[key]} onClick={() => onOrder(key)}>
            <span className="lesson-order"><OrderStamp order={key} />{ORDER_LABEL[key]}</span><small>{hints[key]}</small>
          </button>)}
        </div>
      </>}
      {scene === 'after' && <>
        <button type="button" className="order-question" aria-label={voice.question} onClick={() => setScene('memory')}>{voice.question}</button>
        <div className="order-replies">
          <button type="button" onClick={() => actions.onAgain(record)}>다시 연습</button>
          <button type="button" data-primary onClick={() => actions.onContinue(gateEcho(rounds))}>종줄을 따라간다</button>
        </div>
      </>}
      {scene === 'memory' && <p className="order-cue">원정에서 쓰러져도 이야기는 귀환록에 남습니다.</p>}
      {aside && <button type="button" className="order-back" data-primary onClick={back}>
        {done ? '대화로 돌아가기' : '지시로 돌아가기'}
      </button>}
    </div>
  </dialog>;
}
