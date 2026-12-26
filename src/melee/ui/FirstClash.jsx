import React, { useEffect, useRef, useState } from 'react';
import { ARCHER_ART, bgGateUrl } from '../art/assets.js';
import { fighterPortrait } from '../art/premiere.js';
import { paintParry, parryFrame, parryPoses } from './ParryReel.jsx';
import { recordAlpha } from '../alpha.js';
import GateRain from './GateRain.jsx';
import EgoRefusal, { prepareRefusal } from './EgoRefusal.jsx';
import { Speech } from './Speech.jsx';
import { EGO_LINES, orderLabel, orderSay } from './ego-mode.js';
import TwinPulse from './TwinPulse.jsx';
import './first-clash.css';

// A flash-forward. No run, cards or permanent choices are made in this scene.
const script = {
  hero: {
    name: '검은 검사', zone: 2, order: 'hold', reason: 'scorn',
    breath: '멎었던 심장이 다시 뛰었다.', ask: '……이번엔 어디지?',
    thought: '어깨를 노린다. 내가 손을 들자, 저 검도 따라 움직였다.', call: '어깨를 노린다. 막을까, 돌려줄까?',
    refuse: '…내가 다칠까 봐, 그랬나?', free: '좋은 눈이군. 다음엔 네가 짚어.',
    block: '막았다. 놈이 다음 살을 꺼내는군.', parry: '내 칼에 네 눈이라. …쓸 만하군.',
  },
  liv: {
    name: '리브', zone: 6, order: 'press', reason: 'fear',
    breath: '물 밖에서 처음 쉬는 숨이었다.', ask: '…같이 세어 줄래?',
    thought: '발끝에 화살이 겨눠졌다. 내가 숨을 삼키자 리브도 숨을 멈췄다.', call: '발끝을 노리네. 화살, 돌려줄까?',
    refuse: '앞으로 가자고? …같이 가 줄 거야?', free: '기다려 줬구나. 내 발이 움직일 때까지.',
    block: '막았어. 그래도 저쪽엔 한 발이 더 있어.', parry: '돌려보냈어. 이젠 한 걸음 더 갈 수 있어.',
  },
};

const WAKE = 'hero-brace-hit-low';
async function loadCast(fighter) {
  const { castArt, castCell, castSheets } = await import('../art/cast.js');
  const art = castArt(fighter), { zone } = script[fighter];
  const enemy = new Image();
  enemy.src = ARCHER_ART.url;
  // 물에서 일어나는 첫 숨은 맞고 버티다 일어서는 그림을 쓴다 (art/reel-hurt.js)
  const [actor] = await Promise.all([castSheets(art, [...parryPoses(art, [zone, 8 - zone]), WAKE]), enemy.decode()]);
  const { frames } = art.clip(WAKE);
  const wake = [1, 2].map(i => castCell(art, WAKE, frames.slice(0, i).reduce((n, f) => n + f.d * 1000, 1)));
  return { art, actor, enemy, wake };
}

export function flashFrame(art, zone, t, block) {
  const frame = parryFrame(art, zone, t);
  if (!block || t < 1620) return frame;
  // A wide block kills the arrow at the blade. No return flight or stagger.
  return { ...frame, enemy: parryFrame(art, zone, 2600).enemy, tip: null, returning: false };
}

export default function FirstClash({ coach = false, fighter, onPick, ego, listen, sound, onStory, onSkip, onGate, short }) {
  const draw = useRef(null);
  const [choice, setChoice] = useState(null);
  const [phase, setPhase] = useState('aim');
  const [missing, setMissing] = useState(false);
  const role = script[fighter];
  const [first, setFirst] = useState(null);
  const twoShots = !!onGate;
  const zone = first ? 8 - role.zone : role.zone;
  const block = choice === 'block' || choice === 'hold';
  const refusal = useRef(null);
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    let done = false;
    const fail = () => {
      if (done) return;
      done = true;
      clearTimeout(fallback);
      setMissing(true);
    };
    const fallback = setTimeout(fail, 2800);
    setLoaded(null);
    setMissing(false);
    loadCast(fighter).then(cast => {
      if (done) return;
      clearTimeout(fallback);
      setMissing(false);
      const ctx = draw.current.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      draw.current.paint = (t, guard, target = role.zone, rise = null) => {
        const frame = flashFrame(cast.art, target, t, guard);
        if (rise != null) frame.actor = cast.wake[rise];
        paintParry(ctx, frame, cast.actor, cast.enemy);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#130f21a6';
        for (const foot of [80,254]) {
          ctx.fillRect(foot - 40,126,80,4);
          ctx.fillRect(foot - 32,124,64,7);
        }
        ctx.globalCompositeOperation = 'source-over';
        if (guard && t >= 1620 && t < 2080) {
          const u = (t - 1620) / 460;
          const [x,y] = frame.point;
          for (let i = 0; i < 29; i++) {
            ctx.fillStyle = i < 5 ? '#ffe2b0' : '#c78844';
            ctx.fillRect(Math.round(x+6*u+i*Math.cos(4*u)),Math.round(y-16+(144-y)*u*u+i*Math.sin(4*u)),2,2);
          }
        }
      };
      draw.current.paint(720, false);
      setLoaded(fighter);
    }).catch(fail);
    if (ego) refusal.current = prepareRefusal(fighter, role.reason, 0);
    return () => { done = true; clearTimeout(fallback); };
  }, [fighter, role, ego]);
  const startAudio = useRef(listen);
  startAudio.current = listen;
  useEffect(() => {
    if (choice || loaded !== fighter || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = draw.current;
    startAudio.current();
    sound.current?.play('firstBreath');
    let start, frame;
    const breathe = now => {
      start ??= now;
      const ms = now - start;
      canvas.paint(Math.min(720, ms * .56), false, zone, ms < 880 ? 0 : ms < 1150 ? 1 : null);
      if (ms < 1300) frame = requestAnimationFrame(breathe);
    };
    frame = requestAnimationFrame(breathe);
    return () => cancelAnimationFrame(frame);
  }, [choice, fighter, loaded, sound, zone]);
  useEffect(() => {
    if (!choice || (!missing && loaded !== fighter)) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let elapsed = 0, prior, frame, last = -100, beat = 0;
    const wait = choice === 'refuse' ? 1230 : 280;
    const cues = [[810, 'loose', 'loose'], [1390, block ? 'guard' : 'parryPrecise', 'catch'],
      [2020, block ? null : 'hit', 'recover'], [2450, null, 'answer']];
    const tick = now => {
      if (!document.hidden && prior != null) elapsed += Math.min(now - prior, 80);
      prior = now;
      const t = 720 + Math.max(0, elapsed - wait);
      if (t >= cues[beat]?.[0]) {
        const [, id, next] = cues[beat++];
        if (id) sound.current?.play(id, { fighter });
        setPhase(next);
      }
      if (twoShots && !first && t >= 2450) {
        draw.current?.paint?.(720, false, 8 - zone);
        return;
      }
      const at = reduced ? (t < 1390 ? 720 : 1470) : t;
      if (at - last >= 30 && draw.current?.paint) {
        draw.current.paint(at, block, zone);
        last = at;
      }
      if (t < 2600) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [choice, zone, block, fighter, sound, missing, loaded, first, twoShots]);
  const act = action => {
    if (choice && (first || phase !== 'answer')) return;
    if (onGate) recordAlpha(ego, choice ? 'second' : 'first', fighter);
    if (choice) setFirst(choice);
    listen();
    setChoice(action);
    setPhase(action === 'refuse' ? 'rupture' : 'draw');
    sound.current?.play(action === 'refuse' ? 'defiance' : 'draw', { fighter, reason: role.reason });
  };
  const answer = phase === 'answer';
  const second = answer && !first && !!onGate;
  const asked = second && choice === 'refuse';
  const liv = fighter === 'liv';
  const next = liv ? '이번엔 어깨야!' : '다음은 발목이다!';
  const finish = ego
    ? (block ? (liv ? '응. 네가 버티라던 자리, 지켰어.' : '네 말대로 버텼다. 문 뒤에 누가 있어.')
      : first === 'refuse' ? role.free : (liv ? '둘 다 돌려줬어. …저 소리, 들려?' : '두 발째도 내 뜻대로군. 잠깐, 저 소리.'))
    : (block ? (liv ? '자루에 걸렸어. …문에서 소리가 나.' : '막았다. 저 문을 두드리는 건 누구지?')
      : (liv ? '잡았다! …저 안에서 누가 날 불러.' : '돌려줬다. …문 너머에 사람이 있다.'));
  const caption = asked ? (liv ? '어깨로 온다. 하나, 둘… 리브와 숨이 맞는다.' : '발목이다. 내가 짚어 주는 쪽으로 검이 움직인다.')
    : first ? (answer ? finish : next)
    : answer ? role[choice] : ego ? role.thought : role.call;
  return <main className="first-clash" data-recital="" data-phase={phase} data-fighter={fighter}
    style={{ '--gate': 'url(' + bgGateUrl + ')' }}>
    <header>
      {!coach && Object.entries(script).map(([id, s]) => <button key={id} type="button" disabled={!!choice} aria-pressed={id === fighter}
        onClick={() => onPick(id)}><img src={fighterPortrait(id)} alt="" />{s.name}</button>)}
      <button type="button" onClick={onSkip}>건너뛰기</button>
    </header>
    <section className="clash-shot">
      <GateRain />
      {!choice && loaded === fighter && <span key={fighter} className="clash-breath">{role.breath}</span>}
      {asked && <span className="clash-call"><Speech who={fighter}>{role.ask}</Speech></span>}
      {second && <strong className="clash-next">다음 조준 · {liv ? '어깨' : '발목'}</strong>}
      <canvas key={fighter} ref={draw} width="334" height="144" aria-hidden="true" />
      {missing && <img src={fighterPortrait(fighter, 'full')} alt="" />}
      {phase === 'rupture' && refusal.current && <EgoRefusal fighter={fighter}
        bubble={{ text: EGO_LINES[fighter].slap, duration: 1270, refusal: refusal.current }} />}
    </section>
    <footer>
      <small className="clash-where" data-ego={ego || undefined}>{!ego ? '폐허 관문 · 덱빌딩 · 직접 막기'
        : first && answer ? '실전에서는 지시를 바꿀 때까지 유지'
        : '지금은 한 발씩 · 카드는 ' + (liv ? '리브' : '검사') + '가 고른다'}</small>
      {ego && <TwinPulse trust={0} fighter={fighter} swing={choice === 'refuse' ? 'down' : null} />}
      <div className="clash-voice" aria-live="polite" key={fighter + answer + zone}>
        {answer && !asked && <img src={fighterPortrait(fighter,'face')} alt="" />}
        <b>{!asked && (answer || first || !ego) ? role.name : '나'}</b>
        <Speech who={!asked && (answer || first || !ego) ? fighter : 'inner'}>{caption}</Speech>
      </div>
      {coach && (!choice || second) && <p className="clash-coach">{second ? '한 번 더 와요. 이번에도 하나를 누르세요.' : ego ? '전사에게 해 줄 말을 하나 누르세요. 틀려도 괜찮아요.' : '아래에서 하나를 누르세요. 틀려도 괜찮아요.'}</p>}
      <div className="clash-acts">
        {answer && first && <button type="button" onClick={onGate}>쪽문으로 간다</button>}
        {(!choice || second) && (ego ? <>
          <button type="button" aria-label={orderLabel(second ? 'hold' : role.order, fighter)} onClick={() => act(second ? 'hold' : 'refuse')}>{orderSay(second ? 'hold' : role.order, fighter)}</button>
          <button type="button" aria-label={orderLabel('free')} onClick={() => act('free')}>{orderSay('free')}</button>
        </> : <>
          <button type="button" aria-label="정밀 받기" onClick={() => act('parry')}>정밀 받기<small>되돌려 보낸다</small></button>
          <button type="button" aria-label="넓은 가드" onClick={() => act('block')}>넓은 가드<small>넓게 막는다</small></button>
        </>)}
        <button type="button" className="clash-story" disabled={!!choice && !answer} onClick={onStory}>{answer && !second ? (short ? '종이 울린 순간으로' : '첫 종이 울리던 날로') : '이야기로'}</button>
      </div>
    </footer>
  </main>;
}
