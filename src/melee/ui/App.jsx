import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ARCHER, CARD_DEFS, DISTANCES, DISTANCE_LABEL, PRECISE_SOURCE, PROVISIONAL, ZONES,
  analysePlan, commitTurn, createBattle, emptyPlan, evadeOption, fighterFor, finisherOption, hitDamage, moveOption, seedFrom,
} from '../engine/index.js';
import { shapeCells } from '../engine/zones.js';
import { compileTurn } from '../stage/timeline.js';
import { createSound } from '../audio.js';

import { STRATEGIES } from '../engine/bots.js';
import { cardIllustration } from '../art/premiere.js';
import { CardShape } from './Premiere.jsx';
import { zoneForecast } from './zone-forecast.js';
import { createGatePractice, reviewGatePractice } from '../campaign/gate-prologue.js';
import { GateGuide, GatePracticeResult } from './GateGuide.jsx';
import { FinisherCutIn, useFinisherArt } from './FinisherCutIn.jsx';

const ROW_LABEL = ['위', '가운데', '아래'];
const SPECIAL_RESPONSE = {
  precise: '첫 발을 정밀 패링해 연계 차단',
  evade: '첫 장판을 회피해 연계 차단',
  connect: 'CONNECT를 만들고 첫 발을 막아 연계 차단',
};
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const START = ['far', 'mid', 'close'].includes(params.get('start')) ? params.get('start') : 'far'; // QA hook

function initialSeed() {
  const s = params.get('seed');
  return s ? (/^\d+$/.test(s) ? Number(s) >>> 0 : seedFrom(s)) : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

export default function App({ encounterAssets, onRoute, onExit, fighter = 'hero', playerHp, seedInput, auto = false, practice } = {}) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const soundRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(null);
  const [seed, setSeed] = useState(() => seedInput ?? initialSeed());
  const makeBattle = (value) => practice
    ? createGatePractice(practice.index, fighter, practice.checkpoint)
    : createBattle(value, { startDistance: START, encounter: encounterAssets?.encounter, fighter, playerHp });
  const [battle, setBattle] = useState(() => makeBattle(seed));
  const [plan, setPlan] = useState(emptyPlan);
  const [selected, setSelected] = useState(null); // source being placed by tap
  const [drag, setDrag] = useState(null); // { source, x, y, zone }
  const [playing, setPlaying] = useState(false);
  const [shownHp, setShownHp] = useState(null);
  const [labels, setLabels] = useState([]);
  const [cutInPhase, setCutInPhase] = useState(null);
  const [result, setResult] = useState(null);
  const [practiceReport, setPracticeReport] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [markers, setMarkers] = useState([]);
  const [portraitOk, setPortraitOk] = useState(false);
  const [tutorial, setTutorial] = useState(true);
  const labelId = useRef(0);
  const rootRef = useRef(null);
  const draggingRef = useRef(false);
  const detachDrag = useRef(null);
  useEffect(() => () => detachDrag.current?.(), []);

  // The HUD is laid out on a 1440x810 board scaled to fit, the same fit the stage uses for its 480x270 world.
  useEffect(() => {
    const fit = () => {
      const el = rootRef.current;
      if (!el) return;
      const s = Math.min(el.clientWidth / 1440, el.clientHeight / 810);
      el.style.setProperty('--s', String(s));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const analysis = useMemo(() => analysePlan(battle, plan), [battle, plan]);
  const reducedMotion = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const finisherArt = useFinisherArt(battle.player.fighter, !reducedMotion && !auto);

  // ---- stage lifecycle -----------------------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    const sound = createSound();
    soundRef.current = sound;
    let stage = null;
    (async () => {
      try {
        const [{ MeleeStage }, { FIGHTER_ART }] = await Promise.all([
          import('../stage/stage.js'), import('../art/fighters.js'),
        ]);
        if (!alive) return;
        stage = new MeleeStage(hostRef.current, {
          sound: auto ? null : sound, heroArt: FIGHTER_ART[fighterFor(fighter).id], reducedMotion, debugSockets: params.get('sockets') === '1', encounterAssets,
          onCue: (c) => alive && onCueRef.current(c),
        });
        await stage.init();
        if (!alive) { stage.destroy(); return; }
        stageRef.current = stage;
        stage.showState(battle);
        setReady(true);
      } catch (err) {
        console.error(err);
        if (alive) setFailed(String(err?.message ?? err));
      }
    })();
    return () => { alive = false; stage?.destroy(); stageRef.current = null; sound.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCueRef = useRef(() => {});
  onCueRef.current = (c) => {
    if (c.type === 'hp') setShownHp({ player: c.player, enemy: c.enemy });
    else if (c.type === 'label') {
      const id = ++labelId.current;
      setLabels((l) => [...l.slice(-5), { id, text: c.text, tone: c.tone, x: c.client.x, y: c.client.y }]);
      setTimeout(() => setLabels((l) => l.filter((x) => x.id !== id)), 900);
    } else if (c.type === 'finisherCutIn') {
      if (c.phase === 'focus') setLabels([]);
      setCutInPhase(c.phase);
    } else if (c.type === 'contextLost') {
      setCutInPhase(null);
      setFailed('그래픽 장치가 초기화되었습니다. 새로고침해 주세요.');
    }
  };

  // keep the overlay in sync with the plan / drag hover
  useEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const src = drag?.source ?? selected;
    const kind = src ? (src === PRECISE_SOURCE ? 'precise' : battle.cards[src]?.kind) : null;
    const hoverZone = drag?.zone ?? null;
    st.setPlan(analysis, kind && hoverZone != null ? { zone: hoverZone, shape: CARD_DEFS[kind].shape } : null);
  }, [analysis, drag, selected, battle, ready]);

  // placed-cover badges follow the body on screen
  useEffect(() => {
    if (!ready || playing) { setMarkers([]); return undefined; }
    let raf = 0;
    const loop = () => {
      const st = stageRef.current;
      if (st?.app) {
        const zones = st.heroZones();
        setMarkers((prev) => {
          const next = analysis.covers.map((c, i) => ({ i, zone: c.zone, kind: c.kind, source: c.source, ...st.toClient(zones[c.zone]) }));
          const same = prev.length === next.length && prev.every((p, i) => Math.abs(p.x - next[i].x) < 0.5 && Math.abs(p.y - next[i].y) < 0.5 && p.source === next[i].source);
          return same ? prev : next;
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, playing, analysis]);

  // ---- plan edits ----------------------------------------------------------------------------------
  const kindOf = (src) => (src === PRECISE_SOURCE ? 'precise' : battle.cards[src]?.kind);
  const placeCover = useCallback((source, zone) => {
    setPlan((p) => {
      const covers = p.covers.filter((c) => c.source !== source);
      const next = { ...p, covers: [...covers, { source, zone }] };
      return next;
    });
    soundRef.current?.play('place');
    setSelected(null);
  }, []);
  const removeCover = (source) => { setPlan((p) => ({ ...p, covers: p.covers.filter((c) => c.source !== source) })); soundRef.current?.play('ui'); };
  const toggleMod = (uid) => { setPlan((p) => ({ ...p, mods: p.mods.includes(uid) ? p.mods.filter((m) => m !== uid) : [...p.mods, uid] })); soundRef.current?.play('ui'); };
  const toggleMove = () => { setPlan((p) => ({ ...p, move: !p.move, finisher: false, evade: false })); soundRef.current?.play('ui'); };
  const toggleFinisher = () => { setPlan((p) => ({ ...p, finisher: !p.finisher, move: false, evade: false })); soundRef.current?.play('ui'); };
  const toggleEvade = () => { setPlan((p) => ({ ...p, evade: !p.evade, move: false, finisher: false })); soundRef.current?.play('ui'); };
  const selectCover = (source) => { setSelected((current) => current === source ? null : source); soundRef.current?.play('ui'); };
  const keyboardCover = (source, event) => { if (event.detail === 0) selectCover(source); };
  const clearPlan = () => { setPlan(emptyPlan()); setSelected(null); };

  // drag from a card onto the body
  const startDrag = (source, e) => {
    if (playing || practiceReport || detachDrag.current || battle.phase !== 'plan') return;
    soundRef.current?.unlock();
    e.preventDefault();
    const id = e.pointerId;
    const st = stageRef.current;
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8) {
        moved = true;
        draggingRef.current = true;
        setSelected(null); // dragging another card disarms the tapped one
      }
      if (moved) setDrag({ source, x: ev.clientX, y: ev.clientY, zone: st?.zoneAt(ev.clientX, ev.clientY) ?? null });
    };
    const detach = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      detachDrag.current = null;
      draggingRef.current = false;
    };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      detach();
      setDrag(null);
      if (ev.type === 'pointercancel') return;
      if (!moved) { selectCover(source); return; }
      const zone = st?.zoneAt(ev.clientX, ev.clientY);
      if (zone != null) placeCover(source, zone);
    };
    detachDrag.current = detach;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // tap-card then tap-body
  const onStageTap = (e) => {
    // a mouse drag ends over the stage too: the drop is handled by the drag, not as a tap
    if (!selected || playing || draggingRef.current) return;
    const zone = stageRef.current?.zoneAt(e.clientX, e.clientY);
    if (zone != null) placeCover(selected, zone);
  };

  // ---- commit & playback ---------------------------------------------------------------------------
  const commit = async (nextPlan = plan, skip = false) => {
    if (!ready || practiceReport || !analysePlan(battle, nextPlan).valid || playing || stageRef.current?.script || battle.phase !== 'plan') return;
    if (!skip) {
      soundRef.current?.unlock();
      soundRef.current?.play('confirm');
    }
    setTutorial(false);
    const outcome = commitTurn(battle, nextPlan);
    const { state, events } = outcome;
    const script = compileTurn(events, { reducedMotion, finisherCutIn: !!finisherArt });
    setPlaying(true);
    setSelected(null);
    setShownHp({ player: battle.player.hp, enemy: battle.enemy.hp });
    const st = stageRef.current;
    if (st) {
      const play = st.play(script, { speed });
      if (skip) st.skip();
      await play;
      if (stageRef.current !== st) return;
    }
    setBattle(state);
    setPlan(emptyPlan());
    setShownHp(null);
    setCutInPhase(null);
    setPlaying(false);
    st?.showState(state, { snap: true });
    if (practice) setPracticeReport(reviewGatePractice(practice.index, outcome));
    else if (state.phase !== 'plan') setResult(state.phase);
  };

  useEffect(() => {
    if (practice || !auto || !ready || playing) return undefined;
    const timer = setTimeout(() => {
      if (result) onRoute?.(result === 'won', battle);
      else if (battle.turn <= 40) commit(STRATEGIES.greedy(battle), true);
    }, result ? 260 : 110);
    return () => clearTimeout(timer);
  });

  useEffect(() => { stageRef.current?.setSpeed(speed); }, [speed]);
  useEffect(() => { soundRef.current?.setMuted(muted); }, [muted]);

  const restart = () => {
    const s = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const b = makeBattle(s);
    setSeed(s); setBattle(b); setPlan(emptyPlan()); setResult(null); setShownHp(null);
    setPracticeReport(null);
    stageRef.current?.showState(b, { snap: true });
  };

  const exportLog = () => {
    const blob = new Blob([JSON.stringify({ seed, provisional: PROVISIONAL, result: battle.phase, stats: battle.stats, log: battle.log }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `melee-log-${seed}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // keyboard: digits 1-9 place the selected card, Enter commits, Escape clears
  useEffect(() => {
    const onKey = (e) => {
      if (practiceReport) return;
      if (playing) { if (e.key === ' ' || e.key === 'Escape') stageRef.current?.skip(); return; }
      if (selected && /^[1-9]$/.test(e.key)) placeCover(selected, Number(e.key) - 1);
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) commit(); // a focused button handles its own Enter
      else if (e.key === 'Escape') { setSelected(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- view model ----------------------------------------------------------------------------------
  const hp = shownHp ?? { player: battle.player.hp, enemy: battle.enemy.hp };
  const used = new Set([...analysis.covers.map((c) => c.source), ...plan.mods]);
  const move = moveOption(battle);
  const fin = finisherOption(battle);
  const planning = ready && !playing && !practiceReport && battle.phase === 'plan';
  const ground = evadeOption(battle);
  const dragKind = drag ? kindOf(drag.source) : selected ? kindOf(selected) : null;

  const planner = planning && (
    <div className={practice ? 'gate-planner' : `melee-plan${ground ? ' has-evade' : ''}`}>
      <ZonePad battle={battle} analysis={analysis} kind={dragKind} selected={selected} hoverZone={drag?.zone}
        onPick={(z) => selected && placeCover(selected, z)} />
      <div className="melee-hand" role="group" aria-label="손패">
        <Card fighter={battle.player.fighter} kind="precise" def={CARD_DEFS.precise} used={used.has(PRECISE_SOURCE)} selected={selected === PRECISE_SOURCE}
          onPointerDown={(e) => startDrag(PRECISE_SOURCE, e)} onClick={(e) => keyboardCover(PRECISE_SOURCE, e)} basic />
        {battle.hand.map((uid) => {
          const def = CARD_DEFS[battle.cards[uid].kind];
          const isMod = def.role === 'mod';
          return (
            <Card key={uid} fighter={battle.player.fighter} kind={def.kind} def={def} used={used.has(uid)} selected={selected === uid}
              onPointerDown={isMod ? undefined : (e) => startDrag(uid, e)}
              onClick={isMod ? () => toggleMod(uid) : (e) => keyboardCover(uid, e)} />
          );
        })}
        {move.allowed && (!practice || practice.index > 0) && (
          <Card fighter={battle.player.fighter} kind="advance" def={{ ...CARD_DEFS.advance, name: move.name, text: move.mode === 'chase' ? CARD_DEFS.advance.chaseText : CARD_DEFS.advance.text }}
            used={plan.move} toggle onClick={toggleMove} basic />
        )}
        {fin.allowed && (
          <Card fighter={battle.player.fighter} kind="finisher" def={CARD_DEFS.finisher} used={plan.finisher} toggle onClick={toggleFinisher} basic danger />
        )}
        {ground && (
          <Card fighter={battle.player.fighter} kind="evade"
            def={{ ...CARD_DEFS.evade, text: battle.distance === 'close' ? CARD_DEFS.evade.closeText : CARD_DEFS.evade.text }}
            used={plan.evade} toggle onClick={toggleEvade} basic />
        )}
      </div>
      <div className="melee-commit">
        <Energy cost={analysis.cost} energy={battle.energy} />
        <button type="button" className="melee-go" disabled={!analysis.valid} onClick={() => commit()}>
          결정
        </button>
        <button type="button" className="melee-clear" onClick={clearPlan} disabled={!plan.covers.length && !plan.mods.length && !plan.move && !plan.finisher && !plan.evade}>
          되돌리기
        </button>
        {!analysis.valid && <p className="melee-error" role="alert">{analysis.errors[0]}</p>}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={`melee-root${practice ? ' is-gate-practice' : ''}${encounterAssets ? ' is-expedition' : ''}${playing ? ' is-playing' : ''}${selected ? ' is-armed' : ''}`} data-fighter={battle.player.fighter} data-enemy={battle.enemy.id} data-battle-phase={battle.phase} data-gate-practice={practice ? practice.index + 1 : undefined}
      onPointerDown={() => soundRef.current?.unlock()}>
      <div className="melee-stage" ref={hostRef} onPointerUp={onStageTap} />
      <div className="melee-frame-wrap">
        <div className="melee-frame">
          <FinisherCutIn art={finisherArt} phase={cutInPhase} speed={speed} />
          <TopBar battle={battle} hp={hp} practice={practice} />
          {planning && <IntentStrip battle={battle} analysis={analysis} />}
          {!practice && planner}
          {!practice && planning && tutorial && battle.turn === 1 && !ground && (
            <p className="melee-tip">카드를 끌어 <b>주인공 몸</b>에 놓으세요.<br />주황 = 노리는 곳 · 정밀 받기 = 그 부위면 확정 패링</p>
          )}
          {!practiceReport && <div className="melee-tools">
            {playing && <button type="button" onClick={() => stageRef.current?.skip()}>넘기기</button>}
            <button type="button" aria-pressed={speed === 2} onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}>×{speed}</button>
            <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)}>{muted ? '소리 끔' : '소리'}</button>
            {(onExit || (onRoute && !result)) && !playing && <button type="button" onClick={onExit ?? (() => onRoute(false, battle))}>{practice ? '지도 바로 가기' : '지도'}</button>}
          </div>}
          {!practice && PROVISIONAL && <span className="melee-badge">미리보기 · 가안 수치</span>}
          {result && <Result result={result} battle={battle} seed={seed} onRestart={restart} onExport={exportLog} onRoute={onRoute} />}
          {!ready && !failed && <div className="melee-loading">관문으로 가는 중…</div>}
          {failed && <div className="melee-loading" role="alert">{failed}</div>}
        </div>
      </div>
      {practice && planning && <GateGuide index={practice.index} analysis={analysis} />}
      {practice && planner}
      {practiceReport && <GatePracticeResult index={practice.index} report={practiceReport}
        onNext={() => practice.onAdvance(practiceReport.state)} onRetry={restart} onSkip={onExit} />}
      {markers.map((m) => (
        <button key={m.source} type="button" className={`melee-marker k-${m.kind}${m.i === 0 && m.kind === 'precise' ? ' is-main' : ''}`}
          style={{ left: m.x, top: m.y }} onClick={() => removeCover(m.source)} aria-label={`${ZONES[m.zone].name}의 ${CARD_DEFS[m.kind].name} 빼기`}>
          {m.i + 1}
        </button>
      ))}
      {labels.map((l) => (
        <span key={l.id} className={`melee-label t-${l.tone}`} style={{ left: l.x, top: l.y }}>{l.text}</span>
      ))}
      {drag && (
        <div className="melee-ghost" style={{ left: drag.x, top: drag.y }}>
          {CARD_DEFS[kindOf(drag.source)].name}
          {drag.zone != null && <b>{ZONES[drag.zone].name}</b>}
        </div>
      )}
      {!practice && !portraitOk && <div className="melee-rotate"><p>가로로 돌리면 더 크게 보입니다.</p><button type="button" onClick={() => setPortraitOk(true)}>그대로 보기</button></div>}
    </div>
  );
}

function TopBar({ battle, hp, practice }) {
  const d = DISTANCES.indexOf(battle.distance);
  return (
    <div className="melee-top">
      <Hp side="hero" name={fighterFor(battle.player.fighter).name} hp={hp.player} max={battle.player.maxHp} />
      <div className="melee-distance" aria-label={`거리 ${DISTANCE_LABEL[battle.distance]}`}>
        <span className="melee-turn">{practice ? "훈련 손패" : `${battle.turn}턴`}</span>
        <ol>
          {DISTANCES.map((k, i) => (
            <li key={k} className={i === d ? 'is-now' : i < d ? 'is-past' : ''}>{DISTANCE_LABEL[k]}</li>
          ))}
        </ol>
        <span className="melee-range-note">
          맞으면 {hitDamage(battle.distance, false, battle.enemy.aim)} · 반격 {ARCHER.counter[battle.distance]}
        </span>
      </div>
      <Hp side="enemy" name={battle.enemy.name} hp={hp.enemy} max={battle.enemy.maxHp} aim={battle.enemy.aim}
        phase={battle.encounter?.tier === 'boss' ? battle.enemy.phase : null} />
    </div>
  );
}

function Hp({ side, name, hp, max, aim, phase }) {
  const [ghost, setGhost] = useState(hp);
  useEffect(() => { const t = setTimeout(() => setGhost(hp), 380); return () => clearTimeout(t); }, [hp]);
  const pct = (v) => `${Math.max(0, (v / max) * 100)}%`;
  return (
    <div className={`melee-hp s-${side}${hp / max < 0.3 ? ' is-low' : ''}`}>
      <div className="melee-hp-name">{name}{phase && <span className="melee-boss-phase">{phase}상</span>}{aim > 0 && <span className="melee-aim">조준 {'●'.repeat(aim)}{'○'.repeat(ARCHER.aimMax - aim)}</span>}</div>
      <div className="melee-hp-bar">
        <i className="ghost" style={{ width: pct(Math.max(hp, ghost)) }} />
        <i className="fill" style={{ width: pct(hp) }} />
        <span>{hp} / {max}</span>
      </div>
    </div>
  );
}

function IntentStrip({ battle, analysis }) {
  // One line per arrow: where it can land (a 3x3 body map), how much of it the plan answers (bar), one number.
  const covered = new Set(analysis.covered);
  const { label, retreat, special } = battle.intent;
  const name = retreat && !battle.encounter ? '후퇴 사격' : `${label}${retreat ? ' · 후퇴' : ''}`;
  return (
    <div className="melee-intent" aria-label="사수의 노림수">
      <div className="melee-intent-head">{special ? '특수 · ' : ''}{name}</div>
      {special && <div className={`melee-special${analysis.interrupt ? ' is-ready' : ''}`} role="status">
        {analysis.interrupt ? '조건 충족 · 후속 공격 차단' : SPECIAL_RESPONSE[special.rule]}
      </div>}
      {analysis.shots.map((o, i) => {
        const shot = battle.intent.shots[i];
        if (i > 0 && analysis.interrupt) return (
          <div key={i} className="melee-shot is-canceling"><b>{i + 1}</b><span>연계 차단</span></div>
        );
        const dmg = hitDamage(battle.distance, o.red || o.ground, battle.enemy.aim);
        if (o.ground) {
          const where = shot.visual.pattern.zones.map((id) => ZONES[id].name).join(' · ');
          return <div key={i} role="group" className="melee-shot is-ground" aria-label={`${i + 1}번 장판 · ${where} · ${o.evade ? '회피 예약' : '가드·패링 불가, 회피 필요'}`}>
            <b>{i + 1}</b><span className="melee-ground-symbol" aria-hidden="true">▨</span><span>{where}</span>
            <span className="melee-status">{o.evade ? '회피 예약' : '회피 필요'}</span><span className="melee-dmg">-{dmg}</span>
          </div>;
        }
        const sure = o.parry >= 0.999;
        const status = o.guard <= 0 ? '무방비' : sure ? '확정 패링' : `패링 ${Math.round(o.parry * 100)}%`;
        const where = o.red ? ZONES[o.target].name : Object.keys(shot.weights).map((z) => (battle.encounter ? ZONES[z].name : ZONES[z].short)).join(' ');
        return (
          <div key={i} role="group" className={`melee-shot${o.red ? ' is-red' : ''}${o.guard <= 0 ? ' is-open' : ''}`}
            aria-label={`${i + 1}발${o.red ? ' 가드 관통' : ''} ${where} · ${shot.visual?.returning ? '되돌이 · ' : ''}막기 ${Math.round(o.guard * 100)}% · 패링 ${Math.round(o.parry * 100)}% · 맞으면 ${dmg}`}>
            <b>{o.red && battle.encounter ? '◇' : shot.visual?.returning ? '↶' : i + 1}</b>
            <span className="melee-mini" aria-hidden="true">
              {ZONES.map((z) => {
                const w = o.red ? (o.target === z.id ? 1 : 0) : shot.weights[z.id] ?? 0;
                return <i key={z.id} className={[w > 0 && (o.red ? 'r' : 't'), covered.has(z.id) && 'c'].filter(Boolean).join(' ')}
                  style={w > 0 && !o.red ? { opacity: 0.4 + 0.6 * w } : undefined} />;
              })}
            </span>
            <span className="melee-odds" aria-hidden="true">
              <i className="g" style={{ width: `${o.guard * 100}%` }} />
              <i className="p" style={{ width: `${o.parry * 100}%` }} />
            </span>
            <span className={`melee-status${sure ? ' is-sure' : ''}`} aria-hidden="true">{o.red && o.guard <= 0 ? '정밀 받기만' : status}</span>
            <span className="melee-dmg" aria-hidden="true">-{dmg}</span>
          </div>
        );
      })}
      {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect} · 패링 {Math.round(analysis.baseChance * 100)}%</div>}
    </div>
  );
}

function ZonePad({ battle, analysis, kind, selected, hoverZone, onPick }) {
  const cells = zoneForecast(battle.intent, analysis);
  const covered = new Set(analysis.covered);
  const preview = kind && hoverZone != null ? new Set(shapeCells(CARD_DEFS[kind].shape, hoverZone)) : new Set();
  const safe = cells.filter((cell) => cell.threatened).every((cell) => cell.answered);
  return (
    <div className="melee-pad-wrap">
      {safe && <p className="melee-pad-safe" role="status">{cells.some((cell) => cell.evaded) ? '모두 대응' : '모두 막음'}</p>}
      <div className={`melee-pad${selected ? ' is-armed' : ''}`} role="grid" aria-label="몸 9부위">
        {ZONES.map((z) => {
          const cell = cells[z.id];
          const classes = [
            covered.has(z.id) && 'is-cover', analysis.preciseZone === z.id && 'is-precise',
            cell.piercing && 'is-red', cell.ground && 'is-ground', cell.evaded && 'is-evaded',
            cell.threatened && cell.answered && 'is-secure', preview.has(z.id) && 'is-preview',
          ].filter(Boolean).join(' ');
          const name = [z.name, cell.weight > 0 && `노림 ${Math.round(cell.weight * 100)}%`,
            cell.piercing && '가드 관통', cell.ground && (cell.evaded ? '장판 회피 예약' : '장판 회피 필요'),
            cell.threatened && cell.answered && '대응 완료'].filter(Boolean).join(' · ');
          return <button key={z.id} type="button" role="gridcell" disabled={!selected} className={classes}
            style={{ '--threat': cell.weight }} onClick={() => onPick(z.id)} aria-label={name}>
            <span>{z.short}</span>
            {z.id % 3 === 0 && <em className="row">{ROW_LABEL[z.id / 3]}</em>}
          </button>;
        })}
      </div>
    </div>
  );
}

function Card({ fighter, kind, def, used, selected, onPointerDown, onClick, basic, toggle, danger }) {
  const art = cardIllustration(fighter, kind);
  return (
    <button type="button" className={`melee-card k-${kind}${used ? ' is-used' : ''}${selected ? ' is-selected' : ''}${basic ? ' is-basic' : ''}${danger ? ' is-danger' : ''}`}
      onPointerDown={onPointerDown} onClick={onClick} aria-pressed={toggle ? !!used : onPointerDown ? !!selected : undefined}>
      <span className="melee-cost">{def.cost}</span>
      <strong>{def.name}</strong>
      {art && <img className="melee-card-art" src={art} alt="" draggable={false} />}
      {kind === 'evade' && <span className="melee-evade-mark" aria-hidden="true" />}
      <CardShape shape={def.shape} />
      <small>{def.text}</small>
    </button>
  );
}

function Energy({ cost, energy }) {
  return (
    <div className="melee-energy" aria-label={`기력 ${energy - cost} 남음`}>
      {Array.from({ length: Math.max(energy, cost) }, (_, i) => (
        <i key={i} className={i < cost ? (i < energy ? 'spent' : 'over') : 'free'} />
      ))}
      <span>기력</span>
    </div>
  );
}

function Result({ result, battle, seed, onRestart, onExport, onRoute }) {
  const s = battle.stats;
  return (
    <div className={`melee-result r-${result}`} role="dialog" aria-label={result === 'won' ? '승리' : '패배'}>
      <h2>{result === 'won' ? (onRoute ? '전투에서 살아남았다' : '관문 돌파') : '쓰러졌다'}</h2>
      <p>{s.turns}턴 · 패링 {s.parries} · 막기 {s.guards} · 피격 {s.hits} · 일섬 {s.finishers}</p>
      <p className="melee-seed">seed {seed}</p>
      <div>
        {(!onRoute || result === 'lost') && <button type="button" className="melee-go" onClick={onRestart}>다시</button>}
        {onRoute && <button type="button" className={result === 'won' ? 'melee-go' : undefined} onClick={() => onRoute(result === 'won', battle)}>{result === 'won' ? '경로 계속' : '지도로 돌아가기'}</button>}
        <button type="button" onClick={onExport}>기록 저장</button>
      </div>
    </div>
  );
}

