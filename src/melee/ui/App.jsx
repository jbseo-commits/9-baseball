import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ARCHER, CARD_DEFS, DISTANCES, DISTANCE_LABEL, PRECISE_SOURCE, PROVISIONAL, ROSTER_BY_ID, RUN_TUNING, TUNING, ZONES,
  analysePlan, commitTurn, createBattle, createRun, currentBattle, defOf, emptyPlan, fighterFor, finisherOption, hitDamage, jumpTo,
  moveOption, recommendZone, recordBattle, seedFrom, shotTags,
} from '../engine/index.js';
import { STRATEGIES } from '../engine/bots.js';
import { compileTurn } from '../stage/timeline.js';
import { createSound } from '../audio.js';
import { cardIllustration } from '../art/premiere.js';
import { CardShape, Roster, Title } from './Premiere.jsx';
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const START = ['far', 'mid', 'close'].includes(params.get('start')) ? params.get('start') : 'far'; // QA hook

// QA hooks: ?seed=N picks the run (the number shown on the result screens), ?act=3&battle=2 starts on 3막's second
// fight (1-based), ?attempt=K replays that fight's K-th retry, ?enemy=KITE-E01 swaps that fight's enemy,
// ?autoplay=1 lets the greedy bot plan, skips playback and walks through every screen (a smoke run, not play).
const AUTOPLAY = params.get('autoplay') === '1';
const QA_ENTRY = AUTOPLAY || ['seed', 'act', 'battle', 'attempt', 'enemy', 'start', 'sockets', 'fighter'].some((key) => params.has(key));
const TIER_LABEL = { normal: '일반', elite: '정예', boss: '보스' };
const newSeed = () => (Date.now() ^ (Math.random() * 1e9)) >>> 0;

function initialRun() {
  const s = params.get('seed');
  // a shown seed is a number: read digits as that number (text seeds are hashed, as before)
  let run = createRun(s ? (/^\d+$/.test(s) ? Number(s) >>> 0 : seedFrom(s)) : newSeed(), { fighter: params.get('fighter') });
  if (params.get('act') || params.get('battle')) run = jumpTo(run, Number(params.get('act') || 1) - 1, Number(params.get('battle') || 1) - 1);
  const forced = params.get('enemy');
  if (forced && ROSTER_BY_ID[forced]) {
    run = { ...run, acts: run.acts.map((a, i) => (i === run.act ? { ...a, battles: a.battles.map((b, j) => (j === run.battle ? forced : b)) } : a)) };
  }
  return run;
}

/**
 * The preview run (가안): three acts of roster enemies in order. Each fight is a fresh <Battle> (its own stage and
 * enemy art); between fights an interlude introduces the next enemy, or reports the heal, the act or the loss.
 */
export default function App() {
  const soundRef = useRef(null);
  if (!soundRef.current) soundRef.current = createSound();
  const [run, setRun] = useState(initialRun);
  const [attempt, setAttempt] = useState(() => Math.max(0, Number(params.get('attempt')) | 0));
  const [view, setView] = useState(QA_ENTRY ? 'intro' : 'title');
  const [selection, setSelection] = useState(run.fighter);
  const [outcome, setOutcome] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [portraitOk, setPortraitOk] = useState(false);
  const losses = useRef(0);
  const cb = currentBattle(run);
  const seed = useMemo(() => (attempt ? seedFrom(`${cb.seed}:${attempt}`) : cb.seed), [cb.seed, attempt]);

  useEffect(() => () => soundRef.current?.close(), []);
  useEffect(() => { soundRef.current?.setMuted(muted); }, [muted]);

  const onEnd = useCallback((state) => {
    const rec = state.phase === 'won' ? recordBattle(run, 'won', state.player.hp) : null;
    setOutcome({ state, rec });
    setView('end');
  }, [run]);

  const transition = (screen) => {
    soundRef.current?.unlock();
    soundRef.current?.play('ui');
    setView(screen);
  };
  const deploy = (fighter) => {
    setRun(createRun(run.seed, { fighter }));
    transition('intro');
  };
  const start = () => { soundRef.current?.unlock(); soundRef.current?.play('ui'); setView('battle'); };
  const next = () => {
    soundRef.current?.play('confirm');
    losses.current = 0;
    if (outcome.rec.runCleared) { restartRun(); return; }
    setRun(outcome.rec.run); setAttempt(0); setOutcome(null); setView('intro');
  };
  const retry = () => { soundRef.current?.play('ui'); setAttempt((a) => a + 1); setOutcome(null); setView('battle'); };
  const restartRun = () => {
    losses.current = 0;
    setRun(createRun(newSeed(), { fighter: run.fighter }));
    setAttempt(0);
    setOutcome(null);
    setView(QA_ENTRY ? 'intro' : 'roster');
  };

  // the smoke run presses the buttons by itself
  useEffect(() => {
    if (!AUTOPLAY) return undefined;
    const t = setTimeout(() => {
      if (view === 'intro') start();
      else if (view === 'end' && outcome?.rec && !outcome.rec.runCleared) next();
      else if (view === 'end' && !outcome?.rec && ++losses.current < 4) retry();
    }, 400);
    return () => clearTimeout(t);
  });

  const exportLog = () => {
    const b = outcome?.state;
    if (!b) return;
    const blob = new Blob([JSON.stringify({ seed, run: { seed: run.seed, act: run.act + 1, battle: run.battle + 1, attempt, enemy: cb.enemy, fighter: cb.fighter }, provisional: PROVISIONAL, result: b.phase, stats: b.stats, log: b.log }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `melee-log-${seed}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  if (view === 'title') return <Title onStart={() => transition('roster')} />;
  if (view === 'roster') {
    return <Roster fighter={fighterFor(selection)} onSelect={setSelection} onBack={() => transition('title')} onStart={deploy} />;
  }

  let overlay = null;
  if (view === 'intro') overlay = <Intro run={run} cb={cb} onStart={start} />;
  else if (view === 'end' && outcome) {
    overlay = <End run={run} cb={cb} outcome={outcome} attempt={attempt} onNext={next} onRetry={retry} onRestart={restartRun} onExport={exportLog} />;
  }
  return (
    <Battle key={`${run.act}:${run.battle}:${attempt}:${run.seed}:${cb.fighter}`} cb={cb} seed={seed} sound={soundRef.current}
      paused={view !== 'battle'} overlay={overlay} onEnd={onEnd}
      speed={speed} setSpeed={setSpeed} muted={muted} setMuted={setMuted} portraitOk={portraitOk} setPortraitOk={setPortraitOk}
      run={run} />
  );
}

function Battle({ cb, seed, sound, paused, overlay, onEnd, speed, setSpeed, muted, setMuted, portraitOk, setPortraitOk, run }) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const soundRef = useRef(sound);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(null);
  const [battle, setBattle] = useState(() => createBattle(seed, { startDistance: START, enemy: cb.enemy, act: cb.act, playerHp: cb.playerHp, fighter: cb.fighter }));
  const [plan, setPlan] = useState(emptyPlan);
  const [selected, setSelected] = useState(null); // source being placed by tap
  const [drag, setDrag] = useState(null); // { source, x, y, zone }
  const [playing, setPlaying] = useState(false);
  const [shownHp, setShownHp] = useState(null);
  const [labels, setLabels] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [tags, setTags] = useState([]); // shot numbers on the hero's body, matching the intent bubble's chips
  const [head, setHead] = useState(null); // the enemy's head on the 1440x810 board (where its intent floats)
  const frameRef = useRef(null);
  const [tutorial, setTutorial] = useState(cb.enemy === ARCHER.id);
  const labelId = useRef(0);
  const rootRef = useRef(null);
  const draggingRef = useRef(false);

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

  // ---- stage lifecycle -----------------------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    let stage = null;
    (async () => {
      try {
        const [{ MeleeStage }, { hasEnemyArt, loadEnemyArt }, { FIGHTER_ART }] = await Promise.all([
          import('../stage/stage.js'), import('../art/enemy-art.js'), import('../art/fighters.js'),
        ]);
        const enemyArt = hasEnemyArt(cb.enemy) ? await loadEnemyArt(cb.enemy) : null;
        if (!alive) return;
        stage = new MeleeStage(hostRef.current, {
          sound, reducedMotion, enemyArt, heroArt: FIGHTER_ART[cb.fighter], act: cb.act, debugSockets: params.get('sockets') === '1',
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
    return () => { alive = false; stage?.destroy(); stageRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCueRef = useRef(() => {});
  onCueRef.current = (c) => {
    if (c.type === 'hp') setShownHp({ player: c.player, enemy: c.enemy });
    else if (c.type === 'label') {
      const id = ++labelId.current;
      setLabels((l) => [...l.slice(-5), { id, text: c.text, tone: c.tone, x: c.client.x, y: c.client.y }]);
      setTimeout(() => setLabels((l) => l.filter((x) => x.id !== id)), 900);
    } else if (c.type === 'contextLost') setFailed('그래픽 장치가 초기화되었습니다. 새로고침해 주세요.');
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
    if (!ready || playing) { setMarkers([]); setTags([]); return undefined; }
    const shotZones = shotTags(battle);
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
        setTags((prev) => {
          const next = shotZones.map((t) => {
            const z = zones[t.zone];
            const guarded = t.shots.every((i) => (analysis.shots[i]?.guard ?? 0) > 0);
            return { ...t, guarded, ...st.toClient({ x: z.x + z.rx * 0.95, y: z.y - z.ry * 0.85 }) };
          });
          const same = prev.length === next.length && prev.every((p, i) => Math.abs(p.x - next[i].x) < 0.5 && Math.abs(p.y - next[i].y) < 0.5 && p.guarded === next[i].guarded && p.zone === next[i].zone);
          return same ? prev : next;
        });
        const frame = frameRef.current;
        if (frame) {
          const r = frame.getBoundingClientRect();
          const k = r.width / 1440;
          const c = st.toClient(st.enemyHead());
          const next = { x: (c.x - r.left) / k, y: (c.y - r.top) / k };
          setHead((prev) => (prev && Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5 ? prev : next));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, playing, analysis, battle]);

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
  // A tap places the card where it helps most this turn and keeps it held: tapping the body moves it there.
  // Tapping a placed card takes it back. Dragging onto the body still places it exactly.
  const tapCard = (source) => {
    if (playing || battle.phase !== 'plan') return;
    if (plan.covers.some((c) => c.source === source)) {
      setPlan((p) => ({ ...p, covers: p.covers.filter((c) => c.source !== source) }));
      setSelected(null);
      soundRef.current?.play('ui');
      return;
    }
    const zone = recommendZone(battle, plan, source);
    setPlan((p) => ({ ...p, covers: [...p.covers.filter((c) => c.source !== source), { source, zone }] }));
    setSelected(source);
    soundRef.current?.play('place');
  };
  const removeCover = (source) => { setPlan((p) => ({ ...p, covers: p.covers.filter((c) => c.source !== source) })); soundRef.current?.play('ui'); };
  const toggleMod = (uid) => { setPlan((p) => ({ ...p, mods: p.mods.includes(uid) ? p.mods.filter((m) => m !== uid) : [...p.mods, uid] })); soundRef.current?.play('ui'); };
  const toggleMove = () => { setPlan((p) => ({ ...p, move: !p.move, finisher: false })); soundRef.current?.play('ui'); };
  const toggleFinisher = () => { setPlan((p) => ({ ...p, finisher: !p.finisher, move: false })); soundRef.current?.play('ui'); };
  const clearPlan = () => { setPlan(emptyPlan()); setSelected(null); };

  // drag from a card onto the body
  const startDrag = (source, e) => {
    if (playing || battle.phase !== 'plan') return;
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
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setDrag(null);
      draggingRef.current = false;
      if (!moved) { tapCard(source); return; }
      const zone = st?.zoneAt(ev.clientX, ev.clientY);
      if (zone != null) placeCover(source, zone);
    };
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
  const commit = async (override = null) => {
    const use = override ?? plan;
    const valid = override ? analysePlan(battle, override).valid : analysis.valid;
    if (!ready || paused || !valid || playing || battle.phase !== 'plan') return;
    soundRef.current?.unlock();
    soundRef.current?.play('confirm');
    setTutorial(false);
    const { state, events } = commitTurn(battle, use);
    const script = compileTurn(events, { reducedMotion, retreatLabel: battle.enemy.id === ARCHER.id ? '사수 후퇴' : `${battle.enemy.name} 후퇴` });
    setPlaying(true);
    setSelected(null);
    setShownHp({ player: battle.player.hp, enemy: battle.enemy.hp });
    const st = stageRef.current;
    if (st) {
      const done = st.play(script, { speed });
      if (AUTOPLAY) st.skip();
      await done;
    }
    setBattle(state);
    setPlan(emptyPlan());
    setShownHp(null);
    setPlaying(false);
    st?.showState(state, { snap: true });
    if (state.phase !== 'plan') onEnd(state);
  };

  useEffect(() => { stageRef.current?.setSpeed(speed); }, [speed]);

  // the smoke run's bot plays each turn
  useEffect(() => {
    if (!AUTOPLAY || !ready || paused || playing || battle.phase !== 'plan') return undefined;
    const t = setTimeout(() => commit(STRATEGIES.greedy(battle)), 120);
    return () => clearTimeout(t);
  });

  // keyboard: digits 1-9 place the selected card, Enter commits, Escape clears
  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (playing) { if (e.key === ' ' || e.key === 'Escape') stageRef.current?.skip(); return; }
      if (selected && /^[1-9]$/.test(e.key)) placeCover(selected, Number(e.key) - 1);
      // a focused button handles its own Enter; a held Enter (key repeat) never commits, so it cannot carry from an
      // interlude's button into an empty, unguarded turn
      else if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) commit();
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
  const planning = ready && !playing && !paused && battle.phase === 'plan';
  const def = defOf(battle);

  return (
    <div ref={rootRef} className={`melee-root${playing ? ' is-playing' : ''}${selected ? ' is-armed' : ''}`} onPointerDown={() => soundRef.current?.unlock()}
      data-run={`${cb.act + 1}-${cb.index + 1}-${battle.phase}${paused ? '-paused' : ''}`} data-enemy={cb.enemy} data-fighter={cb.fighter}>
      <div className="melee-stage" ref={hostRef} onPointerUp={onStageTap} />
      <div className="melee-frame-wrap">
        <div className="melee-frame" ref={frameRef}>
          <TopBar battle={battle} hp={hp} def={def} where={`${cb.act + 1}막 ${cb.index + 1}/${cb.total}`} />
          {planning && <OverheadIntent battle={battle} analysis={analysis} def={def} at={head} />}
          {planning && (
            <div className="melee-plan">
              <div className="melee-hand" role="group" aria-label="손패">
                <Card fighter={cb.fighter} kind="precise" def={CARD_DEFS.precise} used={used.has(PRECISE_SOURCE)} selected={selected === PRECISE_SOURCE}
                  onPointerDown={(e) => startDrag(PRECISE_SOURCE, e)} onClick={(e) => e.detail === 0 && tapCard(PRECISE_SOURCE)} basic />
                {battle.hand.map((uid) => {
                  const def = CARD_DEFS[battle.cards[uid].kind];
                  const isMod = def.role === 'mod';
                  return (
                    <Card key={uid} fighter={cb.fighter} kind={def.kind} def={def} used={used.has(uid)} selected={selected === uid}
                      onPointerDown={isMod ? undefined : (e) => startDrag(uid, e)}
                      onClick={isMod ? () => toggleMod(uid) : (e) => e.detail === 0 && tapCard(uid)} />
                  );
                })}
                {move.allowed && (
                  <Card fighter={cb.fighter} kind="advance" def={{ ...CARD_DEFS.advance, name: move.name, text: move.mode === 'chase' ? CARD_DEFS.advance.chaseText : CARD_DEFS.advance.text }}
                    used={plan.move} toggle onClick={toggleMove} basic />
                )}
                {fin.allowed && (
                  <Card fighter={cb.fighter} kind="finisher" def={CARD_DEFS.finisher} used={plan.finisher} toggle onClick={toggleFinisher} basic danger />
                )}
              </div>
              <div className="melee-commit">
                <Energy cost={analysis.cost} energy={battle.energy} />
                <button type="button" className="melee-go" disabled={!analysis.valid} onClick={() => commit()}>
                  결정
                </button>
                <button type="button" className="melee-clear" onClick={clearPlan} disabled={!plan.covers.length && !plan.mods.length && !plan.move && !plan.finisher}>
                  되돌리기
                </button>
                {!analysis.valid && <p className="melee-error" role="alert">{analysis.errors[0]}</p>}
              </div>
            </div>
          )}
          {planning && tutorial && battle.turn === 1 && (
            <p className="melee-tip">카드를 누르면 <b>가장 위험한 곳</b>을 막습니다.<br />몸을 누르면 그 자리로 옮기고, 카드를 다시 누르면 뺍니다.<br />몸의 숫자 = 날아올 순서 (머리 위 1·2·3과 같음)</p>
          )}
          <div className="melee-tools">
            {playing && <button type="button" onClick={() => stageRef.current?.skip()}>넘기기</button>}
            <button type="button" aria-pressed={speed === 2} onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}>×{speed}</button>
            <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)}>{muted ? '소리 끔' : '소리'}</button>
          </div>
          {PROVISIONAL && <span className="melee-badge">미리보기 · 가안 수치{cb.enemy !== ARCHER.id && ' · 적 아트 후보'}</span>}
          {!ready && !failed && !overlay && <div className="melee-loading">{run.acts[cb.act].zone} 진입 중…</div>}
          {overlay}
          {failed && <div className="melee-loading" role="alert">{failed}</div>}
        </div>
      </div>
      {tags.map((t) => (
        <span key={t.zone} className={`melee-threat${t.red ? ' is-red' : ''}${t.guarded ? ' is-guarded' : ''}`} style={{ left: t.x, top: t.y }} aria-hidden="true">
          {t.shots.map((i) => i + 1).join('·')}
        </span>
      ))}
      {markers.map((m) => (
        <button key={m.source} type="button" className={`melee-marker k-${m.kind}${m.i === 0 && m.kind === 'precise' ? ' is-main' : ''}`}
          style={{ left: m.x, top: m.y }} onClick={() => removeCover(m.source)} aria-label={`${ZONES[m.zone].name}의 ${CARD_DEFS[m.kind].name} 빼기`}>
          {CARD_DEFS[m.kind].name.slice(0, 1)}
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
      {!portraitOk && <div className="melee-rotate"><p>가로로 돌리면 더 크게 보입니다.</p><button type="button" onClick={() => setPortraitOk(true)}>그대로 보기</button></div>}
    </div>
  );
}

function TopBar({ battle, hp, def, where }) {
  const d = DISTANCES.indexOf(battle.distance);
  return (
    <div className="melee-top">
      <Hp side="hero" name={fighterFor(battle.player.fighter).name} hp={hp.player} max={battle.player.maxHp} />
      <div className="melee-distance" aria-label={`거리 ${DISTANCE_LABEL[battle.distance]}`}>
        <span className="melee-turn">{where} · {battle.turn}턴</span>
        <ol>
          {DISTANCES.map((k, i) => (
            <li key={k} className={i === d ? 'is-now' : i < d ? 'is-past' : ''}>{DISTANCE_LABEL[k]}</li>
          ))}
        </ol>
        <span className="melee-range-note">
          맞으면 {hitDamage(battle.distance, false, battle.enemy.aim, def)} · 반격 {def.counter[battle.distance]}
        </span>
      </div>
      <Hp side="enemy" name={battle.enemy.name} hp={hp.enemy} max={battle.enemy.maxHp} aim={battle.enemy.aim} aimMax={def.aimMax} />
    </div>
  );
}

function Hp({ side, name, hp, max, aim, aimMax = 0 }) {
  const [ghost, setGhost] = useState(hp);
  useEffect(() => { const t = setTimeout(() => setGhost(hp), 380); return () => clearTimeout(t); }, [hp]);
  const pct = (v) => `${Math.max(0, (v / max) * 100)}%`;
  return (
    <div className={`melee-hp s-${side}${hp / max < 0.3 ? ' is-low' : ''}`}>
      <div className="melee-hp-name">{name}{aim > 0 && <span className="melee-aim">조준 {'●'.repeat(aim)}{'○'.repeat(Math.max(0, aimMax - aim))}</span>}</div>
      <div className="melee-hp-bar">
        <i className="ghost" style={{ width: pct(Math.max(hp, ghost)) }} />
        <i className="fill" style={{ width: pct(hp) }} />
        <span>{hp} / {max}</span>
      </div>
    </div>
  );
}

const BUBBLE_TOP = 118; // below the top bar (board px)

/**
 * The enemy's intent, floating over its head like the pitcher's intent icon in the baseball duel: the volley's
 * name, then one chip per shot (where it can land on a 3x3 body map, what the plan answers, the damage if it lands).
 * It sits above the enemy instead of over it, clamped inside the board, its tail pointing at the head.
 */
function OverheadIntent({ battle, analysis, def, at }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 360, h: 120 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (Math.abs(el.offsetWidth - size.w) > 1 || Math.abs(el.offsetHeight - size.h) > 1)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!at) return null;
  const covered = new Set(analysis.covered);
  const left = Math.max(size.w / 2 + 16, Math.min(1440 - size.w / 2 - 16, at.x));
  const top = Math.max(BUBBLE_TOP + size.h + 14, at.y);
  const tail = Math.max(22, Math.min(size.w - 22, at.x - (left - size.w / 2)));
  const red = analysis.shots.some((o) => o.red);
  const label = battle.intent.retreat ? '후퇴 사격' : battle.intent.label;
  return (
    <div ref={ref} className={`melee-overhead${red ? ' is-red' : ''}`} style={{ left, top }} role="group" aria-label={`${battle.enemy.name}의 노림수: ${label}`}>
      <div className="melee-overhead-head">{red && <b>강공격</b>}{label}</div>
      <div className="melee-overhead-shots">
        {analysis.shots.map((o, i) => {
          const shot = battle.intent.shots[i];
          const dmg = hitDamage(battle.distance, o.red, battle.enemy.aim, def);
          const sure = o.parry >= 0.999;
          const status = o.red && o.guard <= 0 ? '정밀만' : o.guard <= 0 ? '무방비' : sure ? '확정 패링' : `패링 ${Math.round(o.parry * 100)}%`;
          const where = o.red ? ZONES[o.target].name : Object.keys(shot.weights).map((z) => ZONES[z].short).join(' ');
          return (
            <div key={i} className={`melee-oshot${o.red ? ' is-red' : ''}${o.guard <= 0 ? ' is-open' : sure ? ' is-sure' : ''}`}
              aria-label={`${i + 1}발${o.red ? ' 강공격' : ''} ${where} · 막기 ${Math.round(o.guard * 100)}% · 패링 ${Math.round(o.parry * 100)}% · 맞으면 ${dmg}`}>
              <b aria-hidden="true">{i + 1}</b>
              <span className="melee-mini" aria-hidden="true">
                {ZONES.map((z) => {
                  const w = o.red ? (o.target === z.id ? 1 : 0) : shot.weights[z.id] ?? 0;
                  return <i key={z.id} className={[w > 0 && (o.red ? 'r' : 't'), covered.has(z.id) && 'c'].filter(Boolean).join(' ')}
                    style={w > 0 && !o.red ? { opacity: 0.4 + 0.6 * w } : undefined} />;
                })}
              </span>
              <span className="melee-oshot-text" aria-hidden="true"><em>{status}</em><strong>-{dmg}</strong></span>
            </div>
          );
        })}
      </div>
      {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect} · 패링 {Math.round(analysis.baseChance * 100)}%</div>}
      <i className="melee-overhead-tail" style={{ left: tail }} aria-hidden="true" />
    </div>
  );
}

function Card({ fighter, kind, def, used, selected, onPointerDown, onClick, basic, toggle, danger }) {
  const art = cardIllustration(fighter, kind);
  return (
    <button type="button" className={`melee-card k-${kind}${used ? ' is-used' : ''}${selected ? ' is-selected' : ''}${basic ? ' is-basic' : ''}${danger ? ' is-danger' : ''}`}
      onPointerDown={onPointerDown} onClick={onClick} aria-pressed={toggle ? !!used : undefined}>
      <span className="melee-cost">{def.cost}</span>
      <strong>{def.name}</strong>
      {art && <img className="melee-card-art" src={art} alt="" draggable={false} />}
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

function Intro({ run, cb, onStart }) {
  const act = run.acts[cb.act];
  const foe = ROSTER_BY_ID[cb.enemy];
  const first = cb.index === 0;
  return (
    <div className="melee-result melee-interlude r-intro" role="dialog" aria-label={`${cb.act + 1}막 ${cb.index + 1}번째 전투`}>
      {first && <p className="melee-act">{cb.act + 1}막 · {act.name}</p>}
      <p className="melee-zone">{act.zone}{act.zoneStatus !== 'confirmed-existing' && <em>지명 가안</em>} · 전투 {cb.index + 1}/{cb.total}</p>
      <h2>{foe ? foe.name : '관문의 사수'}</h2>
      {foe && <p className="melee-tier">{TIER_LABEL[foe.tier]}{foe.tier === 'boss' && ' · 체력 절반에서 패턴이 바뀝니다'}</p>}
      <p className="melee-hint">{foe ? foe.tell : '활을 당기는 높이가 노리는 줄입니다. 주황 칸을 가리고, 정밀 받기로 패링하세요.'}</p>
      {foe && <p className="melee-hint is-counter">{foe.counterplay}</p>}
      <p className="melee-hp-note">체력 {cb.playerHp} / {TUNING.playerHp}</p>
      <div><button type="button" className="melee-go" onClick={onStart} autoFocus>싸운다</button></div>
    </div>
  );
}

function End({ run, cb, outcome, attempt, onNext, onRetry, onRestart, onExport }) {
  const { state, rec } = outcome;
  // everything needed to replay this exact fight from the address bar
  const repro = <p className="melee-seed">?seed={run.seed}&amp;act={cb.act + 1}&amp;battle={cb.index + 1}{cb.fighter !== 'hero' && `&fighter=${cb.fighter}`}{attempt > 0 && `&attempt=${attempt}`}</p>;
  const s = state.stats;
  const stats = <p>{s.turns}턴 · 패링 {s.parries} · 막기 {s.guards} · 피격 {s.hits} · 일섬 {s.finishers}</p>;
  if (!rec) {
    return (
      <div className="melee-result melee-interlude r-lost" role="dialog" aria-label="패배">
        <h2>쓰러졌다</h2>
        <p className="melee-zone">{cb.act + 1}막 · 전투 {cb.index + 1}/{cb.total} · {state.enemy.name}</p>
        {stats}
        <p className="melee-hint">다시 하면 이 전투를 들어올 때의 체력({cb.playerHp})으로 시작합니다.</p>
        {repro}
        <div>
          <button type="button" className="melee-go" onClick={onRetry} autoFocus>이 전투 다시</button>
          <button type="button" onClick={onRestart}>처음부터</button>
          <button type="button" onClick={onExport}>기록 저장</button>
        </div>
      </div>
    );
  }
  const title = rec.runCleared ? '3막 돌파' : rec.actCleared ? `${cb.act + 1}막 돌파` : '격파';
  return (
    <div className={`melee-result melee-interlude r-won${rec.runCleared ? ' is-final' : ''}`} role="dialog" aria-label={title}>
      <h2>{title}</h2>
      <p className="melee-zone">{state.enemy.name}</p>
      {stats}
      <p className="melee-hp-note">
        {rec.healed > 0 ? `체력 +${rec.healed} 회복 → ${rec.run.playerHp}` : `체력 ${rec.run.playerHp}`}
        {rec.actCleared ? ' · 막을 넘으면 전부 회복' : ` · 승리마다 +${RUN_TUNING.healAfterWin}`}
      </p>
      {rec.runCleared && <p className="melee-hint">세 막을 모두 넘었습니다. 적 수치·회복·구성은 가안입니다.</p>}
      {repro}
      <div>
        <button type="button" className="melee-go" onClick={onNext} autoFocus>{rec.runCleared ? '처음부터 다시' : '다음'}</button>
        <button type="button" onClick={onExport}>기록 저장</button>
      </div>
    </div>
  );
}
