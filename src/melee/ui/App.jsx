import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ARCHER, CARD_DEFS, DISTANCES, DISTANCE_LABEL, EVADE_COST, PRECISE_SOURCE, PROVISIONAL, ROSTER_BY_ID, RUN_TUNING, TUNING, ZONES,
  analysePlan, commitTurn, createBattle, createRun, currentBattle, defOf, emptyPlan, finisherOption, hitDamage, jumpTo,
  moveOption, recommendZone, recordBattle, seedFrom, shotTags,
} from '../engine/index.js';
import { STRATEGIES } from '../engine/bots.js';
import { shapeCells } from '../engine/zones.js';
import { compileTurn } from '../stage/timeline.js';
import { createSound } from '../audio.js';

const SHAPE_LABEL = { point: '한 부위', row: '가로 한 줄', cross: '십자' };
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const START = ['far', 'mid', 'close'].includes(params.get('start')) ? params.get('start') : 'far'; // QA hook

// QA hooks: ?seed=N picks the run or the fight (the number shown on the result screens), ?act=3&battle=2 starts the
// 3-act run (?run=1) on 3막's second fight (1-based), ?attempt=K replays that fight's K-th retry, ?enemy=KITE-E01
// swaps the run's fight, ?autoplay=1 lets the greedy bot plan, skips playback and walks through every screen.
export const AUTOPLAY = params.get('autoplay') === '1';
export const TIER_LABEL = { normal: '일반', elite: '정예', boss: '보스' };
export const newSeed = () => (Date.now() ^ (Math.random() * 1e9)) >>> 0;
/** A seed from the address bar: digits are that number (the one the result screens show), other text is hashed. */
export const readSeed = (s) => (/^\d+$/.test(s) ? Number(s) >>> 0 : seedFrom(s));

// One sound engine and one set of viewing choices for the whole page: they carry from fight to fight.
let sharedSound = null;
export function getSound() {
  if (!sharedSound) sharedSound = createSound();
  return sharedSound;
}
const prefs = { speed: 1, muted: false, portraitOk: false };
function usePref(key) {
  const [v, setV] = useState(prefs[key]);
  const set = useCallback((next) => setV((cur) => {
    const value = typeof next === 'function' ? next(cur) : next;
    prefs[key] = value;
    return value;
  }), [key]);
  return [v, set];
}

function initialRun() {
  const s = params.get('seed');
  let run = createRun(s ? readSeed(s) : newSeed());
  if (params.get('act') || params.get('battle')) run = jumpTo(run, Number(params.get('act') || 1) - 1, Number(params.get('battle') || 1) - 1);
  const forced = params.get('enemy');
  if (forced && ROSTER_BY_ID[forced]) {
    run = { ...run, acts: run.acts.map((a, i) => (i === run.act ? { ...a, battles: a.battles.map((b, j) => (j === run.battle ? forced : b)) } : a)) };
  }
  return run;
}

function exportLog(state, extra) {
  const blob = new Blob([JSON.stringify({ ...extra, provisional: PROVISIONAL, result: state.phase, stats: state.stats, log: state.log }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `melee-log-${extra.seed}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * The 3-act preview run (?run=1, 가안): roster enemies in order, hit points carried over. Each fight is a fresh
 * <Battle> (its own stage and enemy art); between fights an interlude introduces the next enemy or reports the result.
 */
export default function RunApp() {
  const [run, setRun] = useState(initialRun);
  const [attempt, setAttempt] = useState(() => Math.max(0, Number(params.get('attempt')) | 0));
  const [view, setView] = useState('intro'); // intro → battle → end
  const [outcome, setOutcome] = useState(null);
  const losses = useRef(0);
  const cb = currentBattle(run);
  const seed = useMemo(() => (attempt ? seedFrom(`${cb.seed}:${attempt}`) : cb.seed), [cb.seed, attempt]);
  const sound = getSound();

  const onEnd = useCallback((state) => {
    const rec = state.phase === 'won' ? recordBattle(run, 'won', state.player.hp) : null;
    setOutcome({ state, rec });
    setView('end');
  }, [run]);

  const start = () => { sound.unlock(); sound.play('ui'); setView('battle'); };
  const restartRun = () => { losses.current = 0; setRun(createRun(newSeed())); setAttempt(0); setOutcome(null); setView('intro'); };
  const next = () => {
    sound.play('confirm');
    losses.current = 0;
    if (outcome.rec.runCleared) { restartRun(); return; }
    setRun(outcome.rec.run); setAttempt(0); setOutcome(null); setView('intro');
  };
  const retry = () => { sound.play('ui'); setAttempt((a) => a + 1); setOutcome(null); setView('battle'); };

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

  const act = run.acts[cb.act];
  const foe = ROSTER_BY_ID[cb.enemy];
  const save = () => outcome && exportLog(outcome.state, { seed, run: { seed: run.seed, act: run.act + 1, battle: run.battle + 1, attempt, enemy: cb.enemy } });
  let overlay = null;
  if (view === 'intro') {
    overlay = (
      <Intro kicker={cb.index === 0 ? `${cb.act + 1}막 · ${act.name}` : null}
        zone={<>{act.zone}{act.zoneStatus !== 'confirmed-existing' && <em>지명 가안</em>} · 전투 {cb.index + 1}/{cb.total}</>}
        title={foe ? foe.name : '관문의 사수'}
        tier={foe && `${TIER_LABEL[foe.tier]}${foe.tier === 'boss' ? ' · 체력 절반에서 패턴이 바뀝니다' : ''}`}
        hints={foe ? [foe.tell, foe.counterplay] : ['활을 당기는 높이가 노리는 줄입니다. 주황 칸을 가리고, 정밀 받기로 패링하세요.']}
        hp={`체력 ${cb.playerHp} / ${TUNING.playerHp}`} onStart={start} />
    );
  } else if (view === 'end' && outcome) {
    overlay = <RunEnd run={run} cb={cb} outcome={outcome} attempt={attempt} onNext={next} onRetry={retry} onRestart={restartRun} onExport={save} />;
  }
  return (
    <Battle key={`${run.act}:${run.battle}:${attempt}:${run.seed}`} paused={view !== 'battle'} overlay={overlay} onEnd={onEnd}
      setup={{ seed, enemy: cb.enemy, act: cb.act, playerHp: cb.playerHp, zone: act.zone, where: `${cb.act + 1}막 ${cb.index + 1}/${cb.total}`,
        tag: `${cb.act + 1}-${cb.index + 1}`, tutorial: cb.enemy === ARCHER.id, badge: cb.enemy !== ARCHER.id ? '적 아트 후보' : null }} />
  );
}

/**
 * One fight with its interludes: the enemy's introduction, then the result. Used by the expedition map (a route
 * encounter, `setup.encounterAssets`) and the gate duel (the archer). A loss can be fought again with a new draw;
 * `onExit(won)` leaves (back to the map, or on along the route).
 */
export function Skirmish({ setup, intro, onExit, exitLabel = '지도로', winLabel = '경로 계속', winTitle = '격파' }) {
  const [attempt, setAttempt] = useState(() => Math.max(0, Number(params.get('attempt')) | 0));
  const [view, setView] = useState('intro');
  const [outcome, setOutcome] = useState(null);
  const losses = useRef(0);
  const seed = useMemo(() => (attempt ? seedFrom(`${setup.seed}:${attempt}`) : setup.seed), [setup.seed, attempt]);
  const sound = getSound();
  const onEnd = useCallback((state) => { setOutcome(state); setView('end'); }, []);
  const start = () => { sound.unlock(); sound.play('ui'); setView('battle'); };
  const retry = () => { sound.play('ui'); setAttempt((a) => a + 1); setOutcome(null); setView('battle'); };
  const leave = (won) => { sound.play(won ? 'confirm' : 'ui'); onExit?.(won); };

  useEffect(() => {
    if (!AUTOPLAY) return undefined;
    const t = setTimeout(() => {
      if (view === 'intro') start();
      else if (view === 'end' && outcome?.phase === 'won') leave(true);
      else if (view === 'end' && ++losses.current < 4) retry();
    }, 400);
    return () => clearTimeout(t);
  });

  let overlay = null;
  if (view === 'intro') overlay = <Intro {...intro} hp={`체력 ${TUNING.playerHp} / ${TUNING.playerHp}`} onStart={start} />;
  else if (view === 'end' && outcome) {
    const s = outcome.stats;
    const won = outcome.phase === 'won';
    overlay = (
      <div className={`melee-result melee-interlude r-${won ? 'won' : 'lost'}`} role="dialog" aria-label={won ? winTitle : '패배'}>
        <h2>{won ? winTitle : '쓰러졌다'}</h2>
        <p className="melee-zone">{intro.zone} · {outcome.enemy.name}</p>
        <p>{s.turns}턴 · 패링 {s.parries} · 막기 {s.guards}{s.evades != null && ` · 회피 ${s.evades}`} · 피격 {s.hits} · 일섬 {s.finishers}</p>
        <p className="melee-seed">?{setup.tag === 'duel' ? 'duel=1&' : setup.tag ? `fight=${setup.tag}&` : ''}seed={setup.seed}{attempt > 0 && `&attempt=${attempt}`}</p>
        <div>
          {won && onExit && <button type="button" className="melee-go" onClick={() => leave(true)} autoFocus>{winLabel}</button>}
          {!won && <button type="button" className="melee-go" onClick={retry} autoFocus>다시</button>}
          {won && !onExit && <button type="button" className="melee-go" onClick={retry} autoFocus>다시</button>}
          {!won && onExit && <button type="button" onClick={() => leave(false)}>{exitLabel}</button>}
          <button type="button" onClick={() => exportLog(outcome, { seed, fight: setup.tag, attempt })}>기록 저장</button>
        </div>
      </div>
    );
  }
  return (
    <Battle key={`${setup.tag}:${setup.seed}:${attempt}`} paused={view !== 'battle'} overlay={overlay} onEnd={onEnd}
      onLeave={onExit ? () => leave(false) : null} leaveLabel={exitLabel} setup={{ ...setup, seed }} />
  );
}

/**
 * The fight itself. `setup`: seed; a roster enemy (`enemy`, `act`, `playerHp`) or an expedition encounter
 * (`encounterAssets`: its engine data, art and battlefield); `zone`/`where` for the HUD, `tag` for QA, `tutorial`.
 */
function Battle({ setup, paused, overlay, onEnd, onLeave, leaveLabel }) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const soundRef = useRef(getSound());
  const [speed, setSpeed] = usePref('speed');
  const [muted, setMuted] = usePref('muted');
  const [portraitOk, setPortraitOk] = usePref('portraitOk');
  const encounterAssets = setup.encounterAssets ?? null;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(null);
  const [battle, setBattle] = useState(() => createBattle(setup.seed, {
    startDistance: START, enemy: setup.enemy, act: setup.act ?? 0, playerHp: setup.playerHp, encounter: encounterAssets?.encounter,
  }));
  const [plan, setPlan] = useState(emptyPlan);
  const [selected, setSelected] = useState(null); // source being placed by tap
  const [drag, setDrag] = useState(null); // { source, x, y, zone }
  const [playing, setPlaying] = useState(false);
  const [shownHp, setShownHp] = useState(null);
  const [labels, setLabels] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [tags, setTags] = useState([]); // shot numbers on the hero's body, matching the numbers over the enemy's head
  const [head, setHead] = useState(null); // the enemy's head on the 1440x810 board (where its intent floats)
  const frameRef = useRef(null);
  const [tutorial, setTutorial] = useState(!!setup.tutorial);
  const labelId = useRef(0);
  const rootRef = useRef(null);
  const draggingRef = useRef(false);

  useEffect(() => { soundRef.current?.setMuted(muted); }, [muted]);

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
        const [{ MeleeStage }, { hasEnemyArt, loadEnemyArt }] = await Promise.all([import('../stage/stage.js'), import('../art/enemy-art.js')]);
        const enemyArt = !encounterAssets && setup.enemy && hasEnemyArt(setup.enemy) ? await loadEnemyArt(setup.enemy) : null;
        if (!alive) return;
        stage = new MeleeStage(hostRef.current, {
          sound: soundRef.current, reducedMotion, enemyArt, encounterAssets, act: setup.act ?? 0, debugSockets: params.get('sockets') === '1',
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

  // placed-cover badges and shot numbers follow the body on screen; the intent follows the enemy's head
  useEffect(() => {
    if (!ready || playing || paused) { setMarkers([]); setTags([]); return undefined; }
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
  }, [ready, playing, paused, analysis, battle]);

  // ---- plan edits ----------------------------------------------------------------------------------
  const kindOf = (src) => (src === PRECISE_SOURCE ? 'precise' : battle.cards[src]?.kind);
  const placeCover = useCallback((source, zone) => {
    setPlan((p) => ({ ...p, covers: [...p.covers.filter((c) => c.source !== source), { source, zone }] }));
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
  const toggleMove = () => { setPlan((p) => ({ ...p, move: !p.move, finisher: false, evade: false })); soundRef.current?.play('ui'); };
  const toggleFinisher = () => { setPlan((p) => ({ ...p, finisher: !p.finisher, move: false, evade: false })); soundRef.current?.play('ui'); };
  const toggleEvade = () => { setPlan((p) => ({ ...p, evade: !p.evade, move: false, finisher: false })); soundRef.current?.play('ui'); };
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
    if (!ready || paused || !valid || playing || stageRef.current?.script || battle.phase !== 'plan') return;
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
  const ground = !!battle.encounter && battle.intent.shots.some((shot) => shot.ground);
  const empty = !plan.covers.length && !plan.mods.length && !plan.move && !plan.finisher && !plan.evade;

  return (
    <div ref={rootRef} className={`melee-root${encounterAssets ? ' is-expedition' : ''}${playing ? ' is-playing' : ''}${selected ? ' is-armed' : ''}`}
      onPointerDown={() => soundRef.current?.unlock()}
      data-run={`${setup.tag ?? 'duel'}-${battle.phase}${paused ? '-paused' : ''}`} data-enemy={battle.enemy.id}>
      <div className="melee-stage" ref={hostRef} onPointerUp={onStageTap} />
      <div className="melee-frame-wrap">
        <div className="melee-frame" ref={frameRef}>
          <TopBar battle={battle} hp={hp} def={def} where={setup.where} />
          {planning && <OverheadIntent battle={battle} analysis={analysis} def={def} at={head} />}
          {planning && (
            <div className="melee-plan">
              <div className="melee-hand" role="group" aria-label="손패">
                <Card kind="precise" def={CARD_DEFS.precise} used={used.has(PRECISE_SOURCE)} selected={selected === PRECISE_SOURCE}
                  onPointerDown={(e) => startDrag(PRECISE_SOURCE, e)} onClick={(e) => e.detail === 0 && tapCard(PRECISE_SOURCE)} basic />
                {battle.hand.map((uid) => {
                  const cd = CARD_DEFS[battle.cards[uid].kind];
                  const isMod = cd.role === 'mod';
                  return (
                    <Card key={uid} kind={cd.kind} def={cd} used={used.has(uid)} selected={selected === uid}
                      onPointerDown={isMod ? undefined : (e) => startDrag(uid, e)}
                      onClick={isMod ? () => toggleMod(uid) : (e) => e.detail === 0 && tapCard(uid)} />
                  );
                })}
                {ground && (
                  <Card kind="evade" def={{ cost: EVADE_COST, name: '장판 회피', text: battle.distance === 'close' ? '장판 밖으로 피한 뒤 빈틈 베기' : '장판 밖으로 피한 뒤 전진' }}
                    used={plan.evade} toggle onClick={toggleEvade} basic />
                )}
                {move.allowed && (
                  <Card kind="advance" def={{ ...CARD_DEFS.advance, name: move.name, text: move.mode === 'chase' ? CARD_DEFS.advance.chaseText : CARD_DEFS.advance.text }}
                    used={plan.move} toggle onClick={toggleMove} basic />
                )}
                {fin.allowed && (
                  <Card kind="finisher" def={CARD_DEFS.finisher} used={plan.finisher} toggle onClick={toggleFinisher} basic danger />
                )}
              </div>
              <div className="melee-commit">
                <Energy cost={analysis.cost} energy={battle.energy} />
                <button type="button" className="melee-go" disabled={!analysis.valid} onClick={() => commit()}>
                  결정
                </button>
                <button type="button" className="melee-clear" onClick={clearPlan} disabled={empty}>
                  되돌리기
                </button>
                {!analysis.valid && <p className="melee-error" role="alert">{analysis.errors[0]}</p>}
              </div>
            </div>
          )}
          {planning && ground && !plan.evade && battle.turn <= 3 && (
            <p className="melee-tip">빗금 칸 = <b>바닥 공격</b>. 카드로는 못 막습니다.<br /><b>장판 회피</b> 카드로 피하세요.</p>
          )}
          {planning && !ground && tutorial && battle.turn === 1 && (
            <p className="melee-tip">머리 위 9칸 = <b>노리는 곳</b> (숫자 = 날아올 순서)<br />카드를 누르면 가장 위험한 곳을 막고, 몸을 누르면 옮깁니다.</p>
          )}
          <div className="melee-tools">
            {playing && <button type="button" onClick={() => stageRef.current?.skip()}>넘기기</button>}
            <button type="button" aria-pressed={speed === 2} onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}>×{speed}</button>
            <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)}>{muted ? '소리 끔' : '소리'}</button>
            {onLeave && !playing && !paused && <button type="button" onClick={onLeave}>{leaveLabel}</button>}
          </div>
          {PROVISIONAL && <span className="melee-badge">미리보기 · 가안 수치{setup.badge && ` · ${setup.badge}`}</span>}
          {!ready && !failed && !overlay && <div className="melee-loading">{setup.zone ?? '관문'} 진입 중…</div>}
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
      <Hp side="hero" name="나 · 검객" hp={hp.player} max={battle.player.maxHp} />
      <div className="melee-distance" aria-label={`거리 ${DISTANCE_LABEL[battle.distance]}`}>
        <span className="melee-turn">{where ? `${where} · ` : ''}{battle.turn}턴</span>
        <ol>
          {DISTANCES.map((k, i) => (
            <li key={k} className={i === d ? 'is-now' : i < d ? 'is-past' : ''}>{DISTANCE_LABEL[k]}</li>
          ))}
        </ol>
        <span className="melee-range-note">
          맞으면 {hitDamage(battle.distance, false, battle.enemy.aim, def)} · 반격 {def.counter[battle.distance]}
        </span>
      </div>
      <Hp side="enemy" name={battle.enemy.name} hp={hp.enemy} max={battle.enemy.maxHp} aim={battle.enemy.aim} aimMax={def.aimMax}
        phase={battle.encounter?.tier === 'boss' ? battle.enemy.phase : null} />
    </div>
  );
}

function Hp({ side, name, hp, max, aim, aimMax = 0, phase = null }) {
  const [ghost, setGhost] = useState(hp);
  useEffect(() => { const t = setTimeout(() => setGhost(hp), 380); return () => clearTimeout(t); }, [hp]);
  const pct = (v) => `${Math.max(0, (v / max) * 100)}%`;
  return (
    <div className={`melee-hp s-${side}${hp / max < 0.3 ? ' is-low' : ''}`}>
      <div className="melee-hp-name">{name}{phase && <span className="melee-boss-phase">{phase}상</span>}{aim > 0 && <span className="melee-aim">조준 {'●'.repeat(aim)}{'○'.repeat(Math.max(0, aimMax - aim))}</span>}</div>
      <div className="melee-hp-bar">
        <i className="ghost" style={{ width: pct(Math.max(hp, ghost)) }} />
        <i className="fill" style={{ width: pct(hp) }} />
        <span>{hp} / {max}</span>
      </div>
    </div>
  );
}

const BUBBLE_TOP = 112; // below the top bar (board px)

/** Per zone of the 3x3 body map: how hard it is aimed at, which shots most likely land there, red/ground/covered. */
export function intentCells(state, analysis) {
  const covered = new Set(analysis.covered);
  const cells = ZONES.map((z) => ({ zone: z.id, w: 0, shots: [], red: false, ground: false, covered: covered.has(z.id), evaded: false }));
  state.intent.shots.forEach((s, i) => {
    if (s.ground) {
      const zones = s.visual?.pattern?.zones ?? [s.zone];
      for (const z of zones) { cells[z].ground = true; cells[z].evaded = !!analysis.shots[i]?.evade; }
      cells[s.zone].shots.push(i);
      return;
    }
    if (s.red != null) {
      cells[s.red].red = true;
      cells[s.red].w = 1;
      cells[s.red].shots.push(i);
      return;
    }
    let top = -1;
    let at = null;
    for (const [k, w] of Object.entries(s.weights)) {
      cells[k].w = Math.min(1, cells[k].w + w);
      if (w > top) { top = w; at = Number(k); }
    }
    if (at != null) cells[at].shots.push(i);
  });
  // a red shot's cell counts as answered only when the precise catch is on it; a ground attack ignores covers
  // (only the evade card answers it), so a card on a ground-only cell does not light it as covered
  for (const c of cells) {
    if (c.red) c.covered = analysis.preciseZone === c.zone;
    else if (c.ground && c.w === 0) c.covered = false;
  }
  return cells;
}

/**
 * The enemy's intent as the baseball duel shows the pitcher's: one small 3x3 body map floating over its head. Lit
 * cells are where the volley can land (brighter = likelier), the numbers are the shot order (the same numbers sit
 * on the hero's body), red is the strong shot only the precise catch answers, hatched is a ground attack, teal is
 * covered by a placed card. One line under it: how many shots the plan leaves open and what they would cost.
 */
function OverheadIntent({ battle, analysis, def, at }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 170, h: 190 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (Math.abs(el.offsetWidth - size.w) > 1 || Math.abs(el.offsetHeight - size.h) > 1)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!at) return null;
  const cells = intentCells(battle, analysis);
  const n = analysis.shots.length;
  let open = 0;
  let worst = 0;
  analysis.shots.forEach((o) => {
    const safe = o.ground ? o.evade >= 1 : o.guard >= 0.999;
    if (safe) return;
    open++;
    worst += hitDamage(battle.distance, o.red || o.ground, battle.enemy.aim, def);
  });
  const red = analysis.shots.some((o) => o.red);
  const groundShot = analysis.shots.some((o) => o.ground);
  const redWord = battle.encounter ? '가드 관통' : '강공격';
  const label = battle.intent.retreat ? '후퇴 사격' : battle.intent.label;
  const left = Math.max(size.w / 2 + 16, Math.min(1440 - size.w / 2 - 16, at.x));
  const top = Math.max(BUBBLE_TOP + size.h + 14, at.y);
  const tail = Math.max(18, Math.min(size.w - 18, at.x - (left - size.w / 2)));
  const where = cells.filter((c) => c.shots.length).map((c) => `${c.shots.map((i) => i + 1).join('·')}번 ${ZONES[c.zone].name}${c.red ? ` ${redWord}` : ''}${c.ground ? ' 바닥' : ''}`).join(', ');
  return (
    <div ref={ref} className={`melee-overhead${red ? ' is-red' : ''}`} style={{ left, top }} role="group"
      aria-label={`${battle.enemy.name}의 노림수 ${label}: ${where}. ${open ? `막지 못한 ${open}발, 최대 ${worst} 피해` : '모두 막음'}`}>
      <div className="melee-overhead-head" aria-hidden="true">
        {red && <b>{redWord}</b>}{groundShot && <b className="is-ground">바닥</b>}<span>{label}</span>
      </div>
      <div className="melee-intent-grid" aria-hidden="true">
        {cells.map((c) => (
          <i key={c.zone} className={[
            c.w > 0 && 'is-aimed', c.red && 'is-red', c.ground && 'is-ground', c.covered && 'is-covered', c.evaded && 'is-evaded',
          ].filter(Boolean).join(' ')} style={c.w > 0 && !c.red ? { '--w': c.w.toFixed(2) } : undefined}>
            {c.shots.length > 0 && <span>{c.shots.map((i) => i + 1).join('·')}</span>}
          </i>
        ))}
      </div>
      <div className={`melee-intent-foot${open ? '' : ' is-safe'}`} aria-hidden="true">
        {open ? <>열림 {open}/{n} <strong>−{worst}</strong></> : <>모두 막음</>}
      </div>
      {analysis.connect > 0 && <div className="melee-connect">CONNECT ×{analysis.connect}</div>}
      <i className="melee-overhead-tail" style={{ left: tail }} aria-hidden="true" />
    </div>
  );
}

function Card({ kind, def, used, selected, onPointerDown, onClick, basic, toggle, danger }) {
  return (
    <button type="button" className={`melee-card k-${kind}${used ? ' is-used' : ''}${selected ? ' is-selected' : ''}${basic ? ' is-basic' : ''}${danger ? ' is-danger' : ''}`}
      onPointerDown={onPointerDown} onClick={onClick} aria-pressed={toggle ? !!used : undefined}>
      <span className="melee-cost">{def.cost}</span>
      <strong>{def.name}</strong>
      {def.shape && <em className={`melee-shape sh-${def.shape}`} aria-label={SHAPE_LABEL[def.shape]}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <i key={i} className={shapeCells(def.shape, 4).includes(i) ? 'on' : ''} />)}</em>}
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

/** Before a fight: where, who, how it attacks, how to answer it. */
function Intro({ kicker, zone, title, tier, hints = [], hp, onStart }) {
  return (
    <div className="melee-result melee-interlude r-intro" role="dialog" aria-label={`${title}과의 전투`}>
      {kicker && <p className="melee-act">{kicker}</p>}
      <p className="melee-zone">{zone}</p>
      <h2>{title}</h2>
      {tier && <p className="melee-tier">{tier}</p>}
      {hints.filter(Boolean).map((h, i) => <p key={i} className={`melee-hint${i ? ' is-counter' : ''}`}>{h}</p>)}
      {hp && <p className="melee-hp-note">{hp}</p>}
      <div><button type="button" className="melee-go" onClick={onStart} autoFocus>싸운다</button></div>
    </div>
  );
}

function RunEnd({ run, cb, outcome, attempt, onNext, onRetry, onRestart, onExport }) {
  const { state, rec } = outcome;
  // everything needed to replay this exact fight from the address bar
  const repro = <p className="melee-seed">?run=1&amp;seed={run.seed}&amp;act={cb.act + 1}&amp;battle={cb.index + 1}{attempt > 0 && `&attempt=${attempt}`}</p>;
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
