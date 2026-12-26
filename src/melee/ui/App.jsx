import { recordAlpha } from '../alpha.js';
import { compareTurn } from './turn-study.js';
import { useHighlights, HighlightButton } from './Highlights.jsx';
import { askForHelp, bondSpeech, afterFight, guardedScar, lastAccord, nextUnderstanding } from '../campaign/two-voices.js';
import { Speech } from './Speech.jsx';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RESERVES } from '../engine/focus.js';
import { axisFor, depthLines } from './depth-forecast.js';
import { depthRoles } from '../engine/depth-cards.js';
import { capstoneText } from '../engine/capstones.js';
import { planUses, useLine } from './use-feedback.js';
import {
  ARCHER, CARD_DEFS, DISTANCES, DISTANCE_LABEL, PROVISIONAL, WATCHTOWER_ARCHER, ZONES,
  analysePlan, commitTurn, createBattle, emptyPlan, evadeOption, fighterFor, finisherOption, landedDamage, moveOption, cardDefOf, seedFrom,
} from '../engine/index.js';
import { conceptModCost, conceptStatus } from '../engine/concept-play.js';
import { DRAFT_DISCOUNT_NAMES } from '../engine/draft-combos.js';
import { nextDrawPreview } from '../engine/battle.js';
import { rageCountdown } from '../engine/encounter.js';
import { EnemyRule } from './EnemyRule.jsx';
import { nextCoverCost, strikeCost } from '../engine/plan.js';
import { capstoneRule } from '../campaign/tech-trees.js';
import { FOLLOWUP_ADVANCE, FOLLOWUP_OPENINGS, followupOption } from '../engine/followups.js';
import DoctrineCel from './DoctrineCel.jsx';
import { NineDefenseReplay } from './ApprovedNineCinematic.jsx';
import { needsGateSignal, readCombatSettings, rememberCombatSetting, rememberGateSignal } from './combat-settings.js';
import { readAtGate } from '../stage/reading-pause.js';
import { hasEarnedFullNine } from '../stage/approved-nine-cinematic.js';
import { compileTurn } from '../stage/timeline.js';
import { createSound } from '../audio.js';

import { STRATEGIES } from '../engine/bots.js';
import { recommendZone } from '../engine/suggest.js';
import { cardIllustration, cardLook, fighterPortrait, paintedCard } from '../art/premiere.js';
import { DeckReader } from './DeckReader.jsx';
import { CardShape } from './Premiere.jsx';
import { Glyph, RoleTags } from './Glyph.jsx';
import { ROLE_GLYPH } from './glyphs.js';
import { OverheadIntent } from './OverheadIntent.jsx';
import { DamageTotal, VolleyStrip, volleySlots } from './VolleyStrip.jsx';
import { LoadRecovery } from './LoadRecovery.jsx';
import { GateWatch } from './GateWatch.jsx';
import { createGatePractice, gateLessons, reviewGatePractice } from '../campaign/gate-prologue.js';
import { GateGuide, GatePracticeResult, gateGuidance } from './GateGuide.jsx';
import { placeGuide } from './guide-place.js';
import { WinningExchange } from './WinningExchange.jsx';
import { editTurn, newTurnHistory } from './plan-history.js';
import { dragAnchor, pieceAt, placeAt } from './piece-drag.js';
import { describeDefeat, worstContact } from './defeat-recap.js';
import { trySignature } from '../campaign/first-exchange.js';
import { carryPreview, echoText, placementChange } from './placement.js';
import './placement.css';
import { baseCounter, planVerdict, zoneForecast } from './zone-forecast.js';
import { FinisherCutIn, useFinisherArt } from './FinisherCutIn.jsx';
import { Cinema, useFilm } from './Cinema.jsx';
import { isBoss, rememberFilm, watchedFilm } from '../art/cinema.js';
import { BellCut, isBellCut } from './BellCut.jsx';
import './battle-desk.css';
import './bell-fight.css';
import { EGO_GO, knownOrder, orderAdvice, orderGuide, orderHelp, orderRefusals, orderLabel, orderSay, volleyReading, egoAfterTurn, egoBeat, LESSON_BEAT, egoModeOn, egoDecoy, egoLine, egoOrdersFor, egoSpeechKey, egoStirring, egoTimeline, fitReport, syncReason } from './ego-mode.js';
import { lockedPicks } from './EgoPicks.jsx';
import { blockReason, dealForecast, dealText } from './deal-forecast.js';
import EgoOrders, { lastOrderReport, orderSignal, PreviousOrder } from './EgoOrders.jsx';
import OrderLesson from './OrderLesson.jsx';
import { lessonCoach } from './order-dialogue.js';
import { createNightRange, followNight, nightDemo, nightRounds } from '../campaign/camp-night.js';
import { RangeHint } from './RangeHint.jsx';
import { backdrops } from '../art/encounter-assets.js';
import EgoCursor from './EgoCursor.jsx';
import EgoBubble from './EgoBubble.jsx';
import EgoRefusal, { prepareRefusal } from './EgoRefusal.jsx';
import { carryTrust, egoDecide, readVolley, rightOrder } from '../engine/ego.js';
import { darkSpan } from '../stage/blackout.js';
import { LATE, grade, pickTarget, timed } from '../engine/timing.js';
import { TimingRings, TouchContext } from './TimingLayer.jsx';
import { createGateFight, gateAnswer, gatePlans, gateUnion, GATE_ROUNDS, setGateRound } from '../campaign/trust-gate.js';
import { moodOf, restingMood } from '../art/key-art.js';
import { KeyFigure, MoodFace } from './KeyArt.jsx';
import './ego-mode.css';

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const CONTACT_LABEL = { guard: '가드', parry: '패링', hit: '피격', evade: '회피' };
const START = ['far', 'mid', 'close'].includes(params.get('start')) ? params.get('start') : 'far'; // QA hook

const battleStamps = import.meta.glob('../../../assets/melee/ui-fx/battle/*.png', { eager: true, import: 'default', query: '?url' });

function BattleIcon({ name }) {
  return <img className="battle-icon" alt="" draggable={false}
    src={battleStamps[`../../../assets/melee/ui-fx/battle/${name}.png`]} />;
}

function initialSeed() {
  const s = params.get('seed');
  return s ? (/^\d+$/.test(s) ? Number(s) >>> 0 : seedFrom(s)) : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
}

/** Where a card sits, in words: the zone for one-zone cards, the row for a row, the centre for a cross. */
const spotName = (shape, zone) => (shape === 'row' ? `${['위', '가운데', '아래'][Math.floor(zone / 3)]} 줄` : shape === 'cross' ? `${ZONES[zone].name} 중심` : ZONES[zone].name);

/**
 * Under the dragged card's name: the plan's verdict as the overhead intent says it, and why the card does not block a
 * shot it covers (reduced piercing damage or a floor attack that calls for an evade).
 */
function DragVerdict({ battle, analysis, change }) {
  if (change) return <em className={analysis.valid && change.priority < 4 ? 'is-safe' : ''}>{change.text}</em>;
  const verdict = planVerdict(battle, analysis);
  return <em className={verdict.hurt ? '' : 'is-safe'}>{verdict.text}</em>;
}

export default function App(props) {
  const [failure, setFailure] = useState(null);
  if (failure) return <LoadRecovery title={failure} resume={props.resume} onBack={props.onExit}
    backLabel={props.exitLabel} />;
  return <Battle {...props} onStageFailure={setFailure} />;
}

function Battle({ touchParry = true, range, drill, onDrill, trust: startTrust = 0, gateBond, study = false, allowEgo = false, orderLesson, firstSignal = false, encounterAssets, onRoute, onExit, onVictory, onDefeat, onStageFailure, nextStop, expeditionDeck, runMods, gateLights = 0, retry = true, fighter = 'hero', playerHp, seedInput, auto = false, practice, prepareBattle, resultRouteLabel, chainHints, openingFight = !encounterAssets, startDistance: askedDistance, exitLabel = '지도', initialMuted = false, onMute }) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const soundRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [seed, setSeed] = useState(() => seedInput ?? initialSeed());
  // 에고 모드 (?ego=1, 가안): 사람은 지시만, 캐릭터가 스스로 둔다. 꺼져 있으면 아무것도 바뀌지 않는다.
  const egoMode = allowEgo && !practice && !auto && egoOrdersFor(fighter).length > 1 &&
    typeof location !== 'undefined' && egoModeOn(location.search);
  // 맞붙은 첫 전투 (가안). QA hook: ?rally=0 또는 ?start= 이면 이전 거리와 규칙으로 시작한다.
  const rally = openingFight && !egoMode && !practice && !orderLesson && askedDistance == null && !params.has('start') && params.get('rally') !== '0';
  // 타이밍 패링 (작가 확정 2026-12-26): 손으로 두는 전투에서 막은 화살을 맞춰 누르면 패링한다. 설정의 '자동 패링'이면 확률로 정한다.
  // 배우는 관문, 되짚는 연습, 지시만 하는 에고 모드는 예전 그대로다. QA hook: ?touch=0
  const canTouch = touchParry && !egoMode && !practice && !auto && !orderLesson && !study && !drill && !range?.watch && params.get('touch') !== '0';
  const [autoParry, setAutoParry] = useState(() => readCombatSettings().autoParry);
  const timingTurn = useRef(null);
  const startDistance = askedDistance ?? START;
  const makeBattle = (value) => {
    if (practice) return createGatePractice(practice.index, fighter, practice.checkpoint);
    if (orderLesson) return createGateFight(fighter, orderLesson.start);
    if (range) return createNightRange(fighter, range.scene);
    const initial = createBattle(value, { startDistance, encounter: encounterAssets?.encounter, fighter, playerHp, expeditionDeck, run: runMods, rally });
    // The one freed at the postern does not come back as the first foe.
    if (openingFight && !encounterAssets) initial.enemy = { ...initial.enemy, name: WATCHTOWER_ARCHER };
    return prepareBattle ? prepareBattle(initial) : initial;
  };
  const [battle, setBattle] = useState(() => makeBattle(seed));
  const [history, dispatch] = useReducer(editTurn, null, newTurnHistory);
  const plan = history.preview ?? history.current;
  const [inspectSource, setInspected] = useState(null);
  const tactics = useRef(null);
  const largestHit = useRef(null);
  const played = useRef([]);
  const [comparison, setComparison] = useState(null);
  const highlights = useHighlights({ fighter, enabled: !practice && !auto && !orderLesson && !study && !range });
  const shotAt = useRef([]); // 과녁에서 겪은 합 (2장 모닥불)
  // The parent can persist a victory or a death before its playback ends.
  const [bond] = useState(() => gateBond);
  const [request, setRequest] = useState(null);
  const understanding = useRef(bond?.path?.answer === 'rift' ? { order:bond.path.order, phase:'rift' } : null);
  const [accord, setAccord] = useState(null);
  const scar = useRef(false);
  const [farewell, setFarewell] = useState(null);
  const lastExchange = useRef(null);
  const [replay, setReplay] = useState(null);
  const [selected, setSelected] = useState(null); // source being placed by tap
  const [drag, setDrag] = useState(null); // { source, x, y, zone }
  const [playing, setPlaying] = useState(false);
  const pause = useRef(null);
  const pauseBattle = () => {
    const stage = stageRef.current;
    if (!stage?.script || !pause.current || pause.current.open) return;
    if (!pause.current.showModal) return;
    stage.setPaused(true);
    try { pause.current.showModal(); } catch { stage.setPaused(false); }
  };
  const resumeBattle = () => {
    stageRef.current?.setPaused(false);
    if (onDrill && !replay) recordAlpha(egoMode, 'resume', fighter);
    soundRef.current?.unlock();
    pause.current?.close();
    if (onDrill && !replay && !muted) {
      const sound = soundRef.current;
      setTimeout(() => {
        if (sound && soundRef.current === sound && !document.hidden && !sound.muted) {
          recordAlpha(egoMode, sound.running ? 'sound' : 'silent', fighter);
        }
      }, 350);
    }
  };
  useEffect(() => {
    if (!playing || practice || auto) return;
    const hide = () => {
      if (document.hidden) {
        if (onDrill && !replay) recordAlpha(egoMode, 'hide', fighter);
        pauseBattle();
      }
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', pauseBattle);
    hide();
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', pauseBattle);
    };
  }, [playing, practice, auto]);
  const [playedOrder, setPlayedOrder] = useState(null);
  const [shownHp, setShownHp] = useState(null);
  const [fatigue, setFatigue] = useState(null);
  const [labels, setLabels] = useState([]);
  const [cutWind, setCutWind] = useState(false);
  const [contact, setContact] = useState(null);
  const [received, setReceived] = useState([]);
  const [hoveredShot, setHoveredShot] = useState(null);
  const [earnedZones, setEarnedZones] = useState(null);
  const [cutInPhase, setCutInPhase] = useState(null);
  const [result, setResult] = useState(null);
  const [practiceReport, setPracticeReport] = useState(null);
  // Only the first choice pauses practice. The same order carries into the next exchange.
  const [lesson, setLesson] = useState({ rounds: [], running: false });
  const awaitingOrder = egoMode && !!orderLesson && !lesson.running;
  const [inMemory, setInMemory] = useState(false);
  const lessonComplete = awaitingOrder && lesson.rounds.length > 0;
  const [speed, setSpeed] = useState(() => auto ? 1 : readCombatSettings().speed);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [muted, setMuted] = useState(initialMuted);
  const [markers, setMarkers] = useState([]);
  const [head, setHead] = useState(null); // the enemy's head on the 1440x810 board (where its intent floats)
  const [guideAt, setGuideAt] = useState(null); // the gate lesson card, kept clear of both heads and the intent bubble
  const frameRef = useRef(null);
  const [tutorial, setTutorial] = useState(true);
  const labelId = useRef(0);
  const rootRef = useRef(null);
  const detachDrag = useRef(null);
  useEffect(() => () => detachDrag.current?.(), []);
  // Keep a fast or skipped reshuffle legible into the next hand, unless the
  // player has already started a new action.
  useEffect(() => {
    if (!fatigue) return undefined;
    const timer = setTimeout(() => setFatigue(null), 1600);
    return () => clearTimeout(timer);
  }, [fatigue]);

  // Fit the battlefield to the space left by the orders, not to the device.
  // The lesson and the result restore the full frame without a window resize.
  const hasOrders = egoMode && !result && !awaitingOrder;
  useLayoutEffect(() => {
    const fit = () => {
      const el = rootRef.current;
      if (!el) return;
      const field = frameRef.current?.parentElement;
      const s = Math.min((field?.clientWidth || el.clientWidth) / 1440, el.clientHeight / 810);
      el.style.setProperty('--s', String(s));
    };
    fit();
    if (egoMode) stageRef.current?.app?.resize?.();
    else if (!practice) stageRef.current?.layout?.();
    const rotate = () => { if (onDrill) recordAlpha(egoMode, 'rotate', fighter); };
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', rotate);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', rotate);
    };
  }, [egoMode, hasOrders, playing]);

  const analysis = useMemo(() => analysePlan(battle, plan), [battle, plan]);
  const reserve = !practice && battle.pilot?.charge != null && RESERVES[battle.player.fighter];
  const axis = !practice && axisFor(battle);
  const reducedMotion = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const touch = canTouch && !autoParry && !reducedMotion;
  // 첫 전투의 실행 무대와 종 컷 (가안). QA hook: ?stagecut=0 이면 이전 연출 그대로다.
  const actionStage = openingFight && !egoMode && !practice && !orderLesson && params.get('stagecut') !== '0' && params.get('night') !== '1';
  // 일섬으로 끝내면 전체 화면 컷신. QA hook: ?cinema=0
  const { film, watched, renew } = useFilm(battle.player.fighter, battle.enemy.id, !reducedMotion && !auto && !practice && !orderLesson && params.get('cinema') !== '0');
  const [showing, setShowing] = useState(null);
  const finisherArt = useFinisherArt(battle.player.fighter, !reducedMotion && !auto);

  // ---- stage lifecycle -----------------------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    const gate = practice ?? orderLesson;
    const borrowed = gate?.stage;
    const sound = gate?.sound ?? createSound({ bgm: !auto });
    // The order bar changes the playable viewport. Reparent the same
    // canvas for these two exchanges, then give it back to the cutscene.
    const restoreGate = orderLesson?.stage?.useBattleFrame(hostRef.current);
    sound.setScene?.({ fighter: fighterFor(fighter).id, arena: encounterAssets?.backdropKey, enemy: battle.enemy.id });
    soundRef.current = sound;
    let stage = null;
    const previousCue = borrowed?.onCue;
    (async () => {
      try {
        if (borrowed) {
          stage = borrowed;
          stage.sound = sound;
          stage.onCue = (c) => alive && onCueRef.current(c);
          stageRef.current = stage;
          stage.showState(battle);
          setReady(true);
          return;
        }
        const [{ MeleeStage }, { FIGHTER_ART }] = await Promise.all([
          import('../stage/stage.js'), import('../art/fighters.js'),
        ]);
        if (!alive) return;
        stage = new MeleeStage(hostRef.current, {
          openStage: !practice, gateLights, place: range ? { key: 'camp', url: backdrops.camp } : null,
          // Keep the original moonlit gate in the #309 preview. Manual play keeps the hearth scene.
          sunset: !egoMode && params.get('night') !== '1',
          actionStage,
          // 결정 뒤 물러나는 구도 (가안). QA hook: ?wide=0
          wideShot: practice || params.get('wide') === '0' ? null : actionStage ? 'opening' : battle.enemy.id,
          // 이어 그린 공격 동작 (가안). QA hook: ?reel=0
          reel: params.get('reel') !== '0',
          dark: params.get('dark') !== '0', // 암전 연출. QA hook: ?dark=0
          flow: params.get('reel') !== '0' && params.get('flow') !== '0', // 동작 잇기. QA hook: ?flow=0
          sound: auto ? null : sound, heroArt: FIGHTER_ART[fighterFor(fighter).id], reducedMotion, debugSockets: params.get('sockets') === '1', encounterAssets,
          hitFeel: params.get('feel') !== '0', // hit-feel trial; QA hook: ?feel=0 plays the old shake and no bloom
          cameraSnap: params.get('snap') !== '0', // camera snap trial; QA hook: ?snap=0 keeps the old zoom punch only
          valueMass: params.get('mass') !== '0', // QA hook: ?mass=0 shows the arena without the value-mass trial
          depthLayers: params.get('depth') !== '0', // QA hook: ?depth=0 shows the arena without the depth layers (option C)
          onCue: (c) => alive && onCueRef.current(c),
        });
        await stage.init();
        if (!alive) { stage.destroy(); return; }
        stageRef.current = stage;
        stage.showState(battle);
        setReady(true);
      } catch (err) {
        console.error(err);
        if (alive) onStageFailure('전투 화면을 불러오지 못했습니다');
      }
    })();
    return () => {
      alive = false;
      if (borrowed) { borrowed.onCue = previousCue; borrowed.setPlan(null); borrowed.setMarksHidden(true); }
      else stage?.destroy();
      stageRef.current = null;
      restoreGate?.();
      if (!gate?.sound) sound.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [stageNow] = useState(() => () => stageRef.current);
  const timingTargets = () => {
    const shots = timingTurn.current?.shots() ?? [];
    // 방금 막은 자세가 보이도록 다음 고리는 조금 뒤에 띄운다
    return shots.some(x => x.offset > 0 && x.offset < .22) ? shots.filter(x => x.live && x.offset > 0) : shots.filter(x => x.live || x.open);
  };
  const timingPassed = () => timingTurn.current?.passed() ?? null;
  const timingTap = () => timingTurn.current?.tap() ?? null;
  const timingBeat = () => timingTurn.current?.beat();
  useEffect(() => {
    const leave = () => timingTurn.current?.settle();
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, []);
  const skipTurn = () => { timingTurn.current?.finish(); stageRef.current?.skip(); };
  // 체력 옆의 얼굴: 일어난 일에 잠깐 표정을 짓고, 가만히 있을 때의 표정으로 돌아온다
  const [mood, setMood] = useState(null);
  const moodTimer = useRef(0);
  useEffect(() => () => clearTimeout(moodTimer.current), []);
  const onCueRef = useRef(() => {});
  onCueRef.current = (c) => {
    const feel = moodOf(c);
    if (feel) {
      setMood(feel);
      clearTimeout(moodTimer.current);
      moodTimer.current = setTimeout(() => setMood(null), 1000);
    }
    if (c.type === 'hp') {
      setShownHp({ player: c.player, enemy: c.enemy });
      if (c.fatigue) {
        setContact(null);
        setFatigue({ damage: c.fatigue, playerHp: c.player });
      }
    }
    else if (c.type === 'cutReceiptEnd') {
      setCutWind(!!c.windup);
      if (c.windup) setContact(null);
      setLabels(l => l.filter(x => !x.cut));
    } else if (c.type === 'label') {
      if (!practice && /^(정밀 패링!|패링!|막기|강공격 막기!|장판 회피)$/.test(c.text)) return;
      const id = ++labelId.current;
      // A mastery takes over the same headroom as the previous shot's receipt.
      if (c.at === 'mastery') setContact(null);
      setLabels((l) => [...(c.at === 'mastery' ? [] : l.filter(x => x.at !== c.at).slice(-2)), { id, at: c.at, text: c.text, tone: c.tone, cut: c.cut, x: c.client.x, y: c.client.y }]);
      // A cut clears the space over the blade. Its receipt follows playback
      // time even if a slow device holds a drawing for several refreshes.
      if (!c.cut) setTimeout(() => setLabels((l) => l.filter((x) => x.id !== id)), 900);
    } else if (c.type === 'contact') {
      setContact(c);
      setReceived(previous => {
        const next = previous.slice();
        next[c.shot] = c;
        return next;
      });
    } else if (c.type === 'cinema') {
      setLabels([]);
      if (film) setShowing(film); else stageRef.current?.hold(false);
    } else if (c.type === 'finisherCutIn') {
      if (c.phase === 'focus' || c.phase === 'bell') setLabels([]);
      setCutInPhase(c.phase);
    } else if (c.type === 'contextLost') onStageFailure('전투 그래픽 연결이 끊겼습니다');
  };

  const carry = useMemo(() => carryPreview(battle, plan, analysis), [battle, plan, analysis]);
  useEffect(() => {
    if (!drag) soundRef.current?.setLinks?.(playing || replay || !analysis.valid ? 0 : analysis.connect);
  }, [drag, playing, replay, analysis.valid, analysis.connect]);
  const change = drag?.pinned && placementChange(battle, drag.before, analysis, drag.source);
  const aim = drag ? change?.zone : hoveredShot?.zone;
  const displayPlan = useMemo(() => ({ ...analysis, benefits: carry.zones, changedZone: aim,
    aimOrder: drag ? undefined : hoveredShot?.index, stance: drag || practice ? undefined : (plan.covers.at(-1)?.zone ?? null) }),
    [analysis, carry, aim, drag, hoveredShot, plan, practice]);

  // keep the overlay in sync with the plan; the card in hand or under the finger is outlined on the body as one piece
  useEffect(() => {
    const st = stageRef.current;
    if (!st || replay) return;
    const src = drag?.source ?? selected;
    const kind = battle.cards[src]?.kind;
    const cover = src ? plan.covers.find((c) => c.source === src) : null;
    st.setPlan(displayPlan, kind && cover ? { zone: cover.zone, shape: CARD_DEFS[kind].shape, extra: cardDefOf(battle, src)?.extraZone } : null);
    st.setMarksHidden(Boolean(practiceReport) || awaitingOrder);
  }, [displayPlan, plan, drag, selected, battle, ready, practiceReport, awaitingOrder, replay]);

  useEffect(() => {
    if (!ready || !awaitingOrder || practice || playing || replay) return;
    return readAtGate(stageRef.current, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), inMemory);
  }, [ready, awaitingOrder, practice, playing, replay, inMemory]);

  // the placed cards' keyboard remove buttons follow the body on screen (the stage draws the marks); the intent follows the enemy's head
  useEffect(() => {
    if (!ready || playing || awaitingOrder) { setMarkers([]); return undefined; }
    let raf = 0;
    const loop = () => {
      const st = stageRef.current;
      if (st?.app) {
        const zones = st.heroZones();
        setMarkers((prev) => {
          const next = analysis.covers.map((c) => ({ zone: c.zone, kind: c.kind, source: c.source, ...st.toClient(zones[c.zone]) }));
          const same = prev.length === next.length && prev.every((p, i) => Math.abs(p.x - next[i].x) < 0.5 && Math.abs(p.y - next[i].y) < 0.5 && p.source === next[i].source);
          return same ? prev : next;
        });
        const frame = frameRef.current;
        if (frame && !practice) {
          const r = frame.getBoundingClientRect();
          const k = r.width / 1440;
          const note = frame.querySelector('.volley-note')?.getBoundingClientRect();
          const c = st.toClient(st.enemyHead());
          const span = st.enemySpan?.();
          // Reserve the whole pose, even untouched cells and the outer number tags.
          // Project once at the furthest socket instead of reading the canvas nine times.
          const edge = zones.length && st.toClient({ x: Math.max(...zones.map(z => z.x + z.rx)), y: 0 });
          const meter = edge && frame.querySelector('.melee-hp.s-enemy')?.getBoundingClientRect();
          const lane = meter && k ? {
            hero: Math.ceil((edge.x - r.left + 16) / k),
            end: Math.floor(((hasOrders ? frame.parentElement.getBoundingClientRect().right : window.innerWidth) - r.left - 10) / k),
            top: Math.ceil((meter.bottom - r.top + 7) / k),
            strip: note && Math.ceil((note.right - r.left + 6) / k),
            scale: k,
          } : null;
          const next = { x: (c.x - r.left) / k, y: (c.y - r.top) / k,
            lane,
            outside: note && note.top < r.top,
            clearTop: k && note ? Math.ceil((note.bottom - r.top + 4) / k) + 5 : null,
            left: span && (st.toClient(span[0]).x - r.left) / k,
            right: span && (st.toClient(span[1]).x - r.left) / k };
          setHead((prev) => (prev && prev.outside === next.outside && prev.clearTop === next.clearTop && Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5
            && Math.abs(prev.left - next.left) < 0.5 && Math.abs(prev.right - next.right) < 0.5
            && prev.lane?.hero === lane?.hero && prev.lane?.end === lane?.end && prev.lane?.top === lane?.top
            && prev.lane?.strip === lane?.strip && prev.lane?.scale === lane?.scale ? prev : next));
        }
        const root = practice && rootRef.current;
        if (root) {
          const r = root.getBoundingClientRect();
          const reach = list => st.toClient({ x: Math.max(...list.map(z => z.x + z.rx)), y: 0 }).x - r.left;
          // The last row (Liv's right leg in exchange three) can extend
          // past the hand. Reserve all nine zones, not just the head.
          const keep = r.width > r.height && zones.length ? Math.ceil(reach(zones) + 12) + 'px' : '';
          if (root.style.getPropertyValue('--gate-reach') !== keep) root.style.setProperty('--gate-reach', keep);
          const next = r.width > r.height ? placeGuide({
            width: r.width,
            hero: st.toClient(st.heroHead()).x - r.left,
            heroReach: reach(zones.slice(0, 6)),
            enemy: st.toClient(st.enemyHead()).x - r.left,
          }) : null;
          setGuideAt((prev) => (prev === next || (prev && next && Math.abs(prev.left - next.left) < 6 && Math.abs(prev.width - next.width) < 6) ? prev : next));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, playing, analysis, practice, hasOrders, awaitingOrder]);

  // ---- plan edits ----------------------------------------------------------------------------------
  const setPlan = useCallback(change => {
    if (!detachDrag.current && !egoMode) dispatch({ type: 'edit', change });
  }, [egoMode]);
  const kindOf = (src) => battle.cards[src]?.kind;
  const placeCover = useCallback((source, zone) => {
    setPlan(p => {
      const covers = placeAt(p.covers, source, zone);
      return covers === p.covers ? p : { ...p, covers };
    });
    soundRef.current?.play('place');
    setSelected(null);
    setInspected(null);
  }, [setPlan]);
  const removeCover = (source) => { if (detachDrag.current) return; setPlan((p) => ({ ...p, covers: p.covers.filter((c) => c.source !== source) })); soundRef.current?.play('ui'); };
  const toggleMod = (uid) => { setPlan((p) => ({ ...p, mods: p.mods.includes(uid) ? p.mods.filter((m) => m !== uid) : [...p.mods, uid] })); soundRef.current?.play('ui'); };
  const toggleMove = () => { setPlan((p) => ({ ...p, move: !p.move, finisher: false, evade: false, followup: null, mastery: false })); soundRef.current?.play('ui'); };
  const toggleFinisher = () => { setPlan((p) => ({ ...p, finisher: !p.finisher, move: false, evade: false, followup: null, mastery: false })); soundRef.current?.play('ui'); };
  const toggleEvade = () => { setPlan((p) => ({ ...p, evade: !p.evade, move: false, finisher: false, followup: null, mastery: false })); soundRef.current?.play('ui'); };
  const toggleFollowup = (uid) => {
    if (!planEditable()) return;
    setPlan((p) => ({ ...p, followup: p.followup === uid ? null : uid, mastery: false, move: false, finisher: false, evade: false }));
    soundRef.current?.play('ui');
  };
  // A tap places the card where it helps most this turn and keeps it held: tapping the body moves it there,
  // tapping the placed card takes it back. Dragging onto the body still places it exactly. The gate tutorial uses the
  // same input, so what it teaches is what every fight asks for.
  const tapCard = (source) => {
    if (egoMode || detachDrag.current || playing || practiceReport || battle.phase !== 'plan') return;
    if (plan.covers.some((c) => c.source === source)) {
      setPlan((p) => ({ ...p, covers: p.covers.filter((c) => c.source !== source) }));
      setSelected(null);
      soundRef.current?.play('ui');
      return;
    }
    const zone = recommendZone(battle, plan, source);
    if (zone == null) {
      // It helps nowhere this turn: hold it so the player can place it or tap again to let go.
      setSelected((current) => (current === source ? null : source));
      soundRef.current?.play('ui');
      return;
    }
    setPlan((p) => ({ ...p, covers: placeAt(p.covers, source, zone) }));
    setSelected(source);
    soundRef.current?.play('place');
  };
  // Some touch clicks have detail 0 even after a full pointer sequence.
  // Pointer-up already placed the card. Only non-pointer activation is left.
  const keyboardCover = (source, event) => {
    if (event.detail === 0 && !event.nativeEvent.pointerType) tapCard(source);
  };
  const revise = (type) => {
    if (!planEditable()) return;
    const next = type === 'undo' ? history.past.at(-1) : type === 'redo' ? history.future.at(-1) : emptyPlan();
    if (!next) return;
    // Restoring a plan never counts as playing the cards again.
    usedPlan.current = next;
    setUses([]);
    setSelected(null);
    setInspected(null);
    setHoveredShot(null);
    tactics.current?.close();
    if (type === 'clear') setPlan(next);
    else dispatch({ type });
    soundRef.current?.play('ui');
  };

  // A card follows the finger and the body marks show what each spot blocks while the finger is still down. From the hand the card's centre sits under the finger;
  // on the body it is picked up by any of its cells and slides with that cell kept under the finger.
  //   before  the card's cover when the gesture began (null if it was not on the body); the covers as they were then
  //           come back whole if the gesture is cancelled or ends off the body, so the CONNECT order cannot change
  //   anchor, grab  (body) the centre and the pressed cell at the start;  jumped: a held card was pressed elsewhere
  //   held    (body) the card was held in hand before the press
  const follow = (source, e, { fromHand = false, before = null, anchor = null, grab = null, jumped = false, held = false }) => {
    const id = e.pointerId;
    const st = stageRef.current;
    const start = { x: e.clientX, y: e.clientY };
    const restore = () => dispatch({ type: 'cancel' });
    let moved = false;
    let at = fromHand ? before?.zone ?? null : jumped ? null : anchor; // the zone the card's centre is on now
    let over = fromHand ? null : grab; // the zone under the finger
    const put = (zone) => {
      if (zone === at) return;
      at = zone;
      dispatch({ type: 'preview', change: p => ({ ...p, covers: placeAt(p.covers, source, zone) }) });
      if (zone != null) soundRef.current?.play('ui');
    };
    // the card's name and spot float at the finger while it is carried, and over the hero's head once it is on the
    // body, so the label never hides the marks the finger is trying to read
    const show = (x, y) => {
      const head = at != null && st ? st.toClient(st.heroHead()) : null;
      if (!head) { setDrag({ source, before: analysis, x, y, zone: at }); return; }
      // kept inside the screen's sides; a pinned label that has not moved is not set again on every pointermove
      const hx = Math.min(window.innerWidth - 116, Math.max(116, head.x));
      setDrag((d) => (d?.pinned && d.source === source && d.zone === at && d.x === hx && d.y === head.y ? d : { source, before: analysis, x: hx, y: head.y, zone: at, pinned: true }));
    };
    if (jumped) put(anchor); // a held card goes where the body was pressed
    if (!fromHand) show(start.x, start.y);
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8) {
        moved = true;
        if (fromHand) setSelected(null); // dragging another card disarms the tapped one
      }
      if (!moved) return;
      over = st?.zoneAt(ev.clientX, ev.clientY) ?? null;
      if (fromHand && over == null) { if (at !== (before?.zone ?? null)) { at = before?.zone ?? null; restore(); } } // off the body it goes back where it was
      else if (fromHand) put(over);
      else if (over != null) put(dragAnchor(anchor, grab, over)); // off the body it stays on the last spot
      show(ev.clientX, ev.clientY);
    };
    const detach = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      detachDrag.current = null;
    };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      detach();
      setDrag(null);
      if (ev.type === 'pointercancel') { restore(); return; }
      if (fromHand && !moved) { tapCard(source); return; }
      if (fromHand && over == null) { restore(); return; } // let go off the body: nothing changed
      dispatch({ type: 'finish' });
      if (!fromHand && !moved && !jumped && !held) { // a tap on a placed card picks it up; the next press moves it
        setSelected(source);
        soundRef.current?.play('ui');
        return;
      }
      setSelected(null);
      setInspected(null);
      soundRef.current?.play('place');
    };
    detachDrag.current = detach;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const planEditable = () => !result && !comparison && !egoMode && !range?.watch && ready && !playing && !practiceReport && !detachDrag.current && battle.phase === 'plan' && !stageRef.current?.script;

  // drag from a card onto the body
  const startDrag = (source, e) => {
    if (!planEditable()) return;
    soundRef.current?.unlock();
    e.preventDefault();
    follow(source, e, { fromHand: true, before: plan.covers.find((c) => c.source === source) ?? null });
  };

  // press on the body: a held card goes there (and slides from there); with nothing held, a placed card is picked up
  // by any cell of its shape and slides with the finger
  const onBodyDown = (e) => {
    if (!planEditable() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const zone = stageRef.current?.zoneAt(e.clientX, e.clientY);
    if (zone == null) return;
    const shapeOf = (src) => CARD_DEFS[kindOf(src)].shape;
    if (selected) {
      const before = plan.covers.find((c) => c.source === selected) ?? null;
      const onIt = before != null && pieceAt([before], shapeOf, zone) != null;
      e.preventDefault();
      follow(selected, e, { before, anchor: onIt ? before.zone : zone, grab: zone, jumped: !onIt, held: true });
      return;
    }
    const piece = pieceAt(plan.covers, shapeOf, zone);
    if (!piece) return;
    e.preventDefault();
    follow(piece.source, e, { before: piece, anchor: piece.zone, grab: zone });
  };

  // ---- commit & playback ---------------------------------------------------------------------------
  const commit = async (nextPlan = plan, skip = false, watch = false) => {
    if (egoMode && !watch) return; // 에고 모드: 사람은 손패를 두지 않는다
    if (result || comparison || detachDrag.current || !ready || practiceReport || !analysePlan(battle, nextPlan).valid || playing || stageRef.current?.script || battle.phase !== 'plan') return;
    if (!skip) {
      soundRef.current?.unlock();
      soundRef.current?.play('confirm');
    }
    setTutorial(false);
    // 과녁은 다음 합의 손패와 화살을 정해 두었다. 나머지는 진짜 규칙이 정한다
    const resolve = (...args) => range ? followNight(commitTurn(battle, ...args), range.scene, battle.turn - 1) : commitTurn(battle, ...args);
    let outcome = resolve(nextPlan);
    // 누를 화살이 하나도 없는 턴은 결과가 이미 정해져 있다
    const timing = touch && !skip && outcome.events.some(e => e.type === 'shot' && timed(e)) ? { marks: [] } : null;
    if (timing) outcome = resolve(nextPlan, timing);
    if (orderLesson && lesson.rounds.length + 1 < GATE_ROUNDS) {
      // 1장의 다음 합: 규칙이 정한 체력과 거리에 정해 둔 손패와 화살만 얹는다
      outcome.state = setGateRound(outcome.state, fighter, orderLesson.start.index, lesson.rounds.length + 1);
      const turn = outcome.events.findLast(e => e.type === 'turn');
      if (turn) turn.intent = outcome.state.intent;
    }
    let { state, events } = outcome;
    if (onDrill || drill) recordAlpha(egoMode, drill ? 'study' : 'combat', fighter);
    setInspected(null);
    // 일섬의 새 찌르기: 보통 적과 보스가 다르고, 처음 한 번만 힘을 모으는 장면을 다 보인다
    const heroArt = stageRef.current?.heroArt, thrust = !practice && heroArt?.finishers?.[isBoss(battle.enemy.id) ? 1 : 0];
    const thrustId = thrust && `strike-${heroArt.id}-${thrust.name}`;
    const finisherFilm = thrust && { ...thrust, whole: !auto && !skip && !watchedFilm(thrustId) };
    const spin = !practice && heroArt?.spins?.length ? heroArt.spins[battle.turn % heroArt.spins.length] : null;
    // 기력, 손패, 체력을 다루는 준비 카드를 냈으면 턴을 빛기둥으로 연다
    const readied = !practice && !skip && outcome.analysis.mods?.some(({ def }) => !def.strike && (def.energyNow || def.energyNext || def.draw || def.hpCost));
    // 턴을 여는 장면이 따로 있는 카드는 그 장면으로 연다
    const riteKind = !practice && !skip && outcome.analysis.mods?.find(({ kind }) => heroArt?.rites?.[kind])?.kind, rite = heroArt?.rites?.[riteKind];
    const opening = rite ?? (readied && heroArt?.empower);
    const pillarId = opening && (rite ? `rite-${riteKind}` : `pillar-${heroArt.id}`), seenPillar = auto || (pillarId && watchedFilm(pillarId));
    const direct = events => compileTurn(events, {
      lead: timing ? .7 : 0,
      finisherFilm, spin, empower: pillarId ? { span: opening[seenPillar ? 'quick' : 'whole'], quick: seenPillar, pose: opening.pose } : null,
      reducedMotion, finisherCutIn: !!finisherArt, defenseFlow: !practice,
      tech: battle.pilot?.tech,
      exchangeMoves: stageRef.current?.heroArt?.exchangeMoves,
      liveDefense: stageRef.current?.heroArt?.liveDefense, whirl: stageRef.current?.heroArt?.whirl, cutChain: stageRef.current?.heroArt?.cutChain,
      plunge: !!stageRef.current?.heroArt?.plunge, drawnCuts: stageRef.current?.heroArt?.drawnCuts, slip: !!stageRef.current?.heroArt?.slip, guardFilms: stageRef.current?.heroArt?.catches, filmTechniques: stageRef.current?.heroArt?.filmTechniques, sprint: !reducedMotion && stageRef.current?.heroArt?.sprint, leapThrust: !!stageRef.current?.heroArt?.climax, darkFilm: stageRef.current?.blackout ? darkSpan(stageRef.current.blackout.film) : null, grandWin: isBoss(battle.enemy.id), cinema: !!film && !skip,
      doctrineArt: !!stageRef.current?.heroArt?.doctrineUrl,
      masteryMotion: stageRef.current?.heroArt?.masteryMotion,
      cutFighter: stageRef.current?.heroArt?.cutFighter,
      drawnParry: !reducedMotion && battle.player.fighter === 'hero',
      overlap: actionStage, bellCut: actionStage && !auto,
    });
    const first = direct(events);
    if (pillarId && !seenPillar && !reducedMotion) rememberFilm(pillarId);
    if (finisherFilm?.whole && !reducedMotion && first.cues.some(c => c.lead === thrust.full)) rememberFilm(thrustId);
    setFatigue(null);
    // 이 턴의 결과를 남긴다. 손으로 패링하는 턴은 마지막 판정이 끝나야 결과가 정해진다
    let script = first, recorded = false, together, response;
    const record = () => {
      if (recorded) return;
      recorded = true;
      if (onDrill) played.current.push({ plan:nextPlan, order:egoOrder, sync:egoSync, united:egoUnited, ...(timing && { marks:timing.marks }) });
      if (!practice) largestHit.current = worstContact(largestHit.current, battle, outcome);
      if (!practice && !auto) lastExchange.current = { before: battle, analysis: outcome.analysis, events, script, seed: stageRef.current?.seed };
      // A resolved expedition outcome is final, even if playback never reaches its result screen.
      const pending = egoMode && egoPending.current;
      const heard = pending && egoAfterTurn(egoSync, pending.before, state, pending.decision);
      if (pending && !pending.united) egoHistory.current.push({ kind: readVolley(pending.before).kind, right: pending.decision.right, order: pending.order, refusal: pending.decision.refused });
      if (bond && pending) {
        // A refused order may already have been answered during the tell.
        // Settle the observed slap once, even when the player replanned.
        const seen = refusals.current.turn === battle.turn;
        if (seen || pending.decision.refused) refusals.current.count++;
        if (seen) understanding.current = { order:refusals.current.order, phase:'rift' };
        understanding.current = nextUnderstanding(understanding.current, pending, heard);
      }
      scar.current ||= guardedScar(bond, events);
      together = bond && heard?.united && !pending.united && state.phase === 'won';
      if (together) setAccord(lastAccord(fighter, events));
      if (!practice && state.phase === 'won') onVictory?.(state, {
        refusals:refusals.current.count, understanding:understanding.current, united:!!(heard?.united || pending?.united), scar:scar.current,
        ...(egoMode ? { trust:carryTrust(heard ? heard.sync : egoSync, !!(heard?.united || pending?.united)) } : {}),
      });
      if (!practice && state.phase === 'lost') {
        const finalOrder = egoMode && egoPending.current;
        // Capture only what she heard, before the playback effect clears it.
        // Guard and order changes during playback belong to a later decision.
        const worst = largestHit.current;
        const at = worst?.battle;
        onDefeat?.(state, finalOrder ? {
          refusals:refusals.current.count, understanding:understanding.current,
          order: finalOrder.order, refused: !!finalOrder.decision.refused,
          checked: finalOrder.order !== 'free' && !finalOrder.decision.refused, united: !!(heard?.united || finalOrder.united),
        } : null, at && onDrill ? {
          seed, deck:expeditionDeck, startDistance, rally, hp:playerHp, mods:runMods,
          opening:encounterAssets?.encounter?.openingMove, pair:!!encounterAssets?.encounter?.pairMove,
          enemyHp:encounterAssets?.encounter?.hp,
          plans:played.current.slice(0, at.turn), turn:at.turn, pattern:at.intent.patternId,
          hand:at.hand.join(), zone:worst.shot.zone, lost:worst.lost,
        } : null);
      }
      if (bond) {
        if (together) response = fighter === 'liv' ? '내가 숨을 들이쉬자 네가 내쉬었어. 딱 한 번, 같이.' : '어느 쪽 손이 먼저 움직였지? …나도 모르겠군.';
        else if (state.phase !== 'plan') response = afterFight(bond, state.phase === 'won', understanding.current, scar.current);
      }
    };
    if (!timing) record();
    setHoveredShot(null);
    setReceived([]);
    if (egoMode && egoPending.current) setPlayedOrder(lockedPicks(egoPending.current, outcome.analysis));
    setPlaying(true);
    setSelected(null);
    setShownHp({ player: battle.player.hp, enemy: battle.enemy.hp });
    const st = stageRef.current;
    if (st) {
      st.setGateResolution?.(practice ? { last: practice.index === gateLessons(fighter).length - 1, passed: reviewGatePractice(practice.index, outcome).passed } : null);
      const pending = egoPending.current;
      // 명장면은 모두 맞춘 턴으로 준비했다가, 실제로 다르면 버린다
      const ideal = timing && resolve(nextPlan, { marks: Array(16).fill('hit') });
      const end = highlights.begin(st, { before:battle, ...(ideal ? { events: ideal.events, state: ideal.state, script: direct(ideal.events) } : { events, state, script }),
        accord:together ? lastAccord(fighter, events) : null,
        refusal:pending?.decision.refused?.reason, order:pending?.order, line:pending?.reply ?? response });
      try {
        const play = st.play(first, { speed: timing ? 1 : speed });
        const told = new Set();
        const rewrite = (from) => {
          outcome = resolve(nextPlan, timing);
          ({ state, events } = outcome);
          script = direct(events);
          st.retarget(script, from);
        };
        if (timing) timingTurn.current = {
          shots: () => st.script ? events.filter(e => e.type === 'shot').flatMap(e => {
            const at = st.script.cues.find(c => c.type === 'contact' && c.shot === e.index)?.t;
            return at == null ? [] : [{ shot: e.index, zone: e.zone, kind: e.kind, at, offset: -st.until(at),
              open: !e.covered && !e.ground, live: timed(e) && timing.marks[e.index] == null }];
          }) : [],
          // 누를 화살이 남은 동안은 제 속도로. 다 지나면 결과를 남기고 고른 속도로 돌아간다
          beat: () => {
            const waiting = timingTurn.current.shots().some(x => x.live && x.offset <= LATE);
            st.setSpeed(waiting ? 1 : speedRef.current);
            if (!waiting) record();
          },
          // 누르지 않았거나 놓친 화살도 무엇이 됐는지 한 번씩 알린다
          passed: () => {
            const x = timingTurn.current.shots().find(x => x.offset > LATE && !told.has(x.shot) && (x.kind === 'guard' || x.open));
            if (!x) return null;
            told.add(x.shot);
            const p = st.toClient(st.zonePoint(x.zone));
            return { word: x.open ? 'open' : 'guard', x: p.x, y: p.y - 74 };
          },
          tap: () => {
            const aim = pickTarget(timingTurn.current.shots().filter(x => x.live));
            if (!aim || st.paused || st.held) return null;
            const mark = grade(aim.offset), p = st.toClient(st.zonePoint(aim.zone));
            timing.marks[aim.shot] = mark;
            if (mark === 'hit') rewrite(aim.offset > 0 ? aim.at : null);
            return { word: mark === 'hit' ? 'hit' : aim.offset < 0 ? 'early' : 'late', x: p.x, y: p.y - 74 };
          },
          // 넘기거나 도중에 나가면 남은 화살은 확률로 정하고 바로 남긴다. 지는 턴을 꺼서 피할 수는 없다
          settle: () => {
            if (recorded) return;
            const gone = new Set(timingTurn.current.shots().filter(x => x.offset > LATE).map(x => x.shot));
            for (let i = 0; i < 16; i++) if (!gone.has(i)) timing.marks[i] ??= 'auto';
            outcome = resolve(nextPlan, timing);
            ({ state, events } = outcome);
            script = direct(events);
            record();
          },
          finish: () => {
            if (recorded) return;
            timingTurn.current.settle();
            st.retarget(script);
          },
        };
        if (skip && !watch) st.skip();
        await play;
      } finally {
        end?.(ideal && { before:battle, events, state, script, line:response });
        timingTurn.current = null;
        if (timing) st.setSpeed(speedRef.current);
      }
      if (stageRef.current !== st) return;
    }
    record();
    setEarnedZones(!practice && !auto && fighter === 'hero' && hasEarnedFullNine(events)
      ? events.filter((e) => e.type === 'shot').map((e) => e.zone) : null);
    if (response) setFarewell(response);
    setBattle(state);
    dispatch({ type: 'reset' });
    setShownHp(null);
    setCutInPhase(null);
    setLabels([]);
    setCutWind(false);
    setContact(null);
    setReceived([]);
    setPlayedOrder(null);
    setPlaying(false);
    st?.showState(state, { snap: true });
    if (range) {
      shotAt.current.push(outcome.done);
      if (shotAt.current.length === nightRounds(range.scene).length) range.onDone(shotAt.current);
    } else if (drill) {
      setComparison(compareTurn(drill, outcome));
      setResult('study');
    } else if (practice) {
      const report = reviewGatePractice(practice.index, outcome);
      if (report.passed) practice.onAdvance(state, report.receipt);
      else setPracticeReport(report);
    }
    else if (!orderLesson && state.phase !== 'plan') setResult(state.phase);
  };

  // 에고의 과녁: 전사가 받는 것을 지켜본다. 말을 읽을 틈을 두고 수를 놓은 뒤 받는다
  useEffect(() => {
    if (!range?.watch || !ready || playing || shotAt.current.length >= battle.turn) return undefined;
    const demo = nightDemo(battle, range.scene, battle.turn - 1);
    const lay = setTimeout(() => setPlan(() => demo), 1500), go = setTimeout(() => commit(demo, false, true), 3400);
    return () => { clearTimeout(lay); clearTimeout(go); };
  }, [range?.watch, ready, playing, battle]);

  useEffect(() => {
    if (practice || !auto || !ready || playing) return undefined;
    const timer = setTimeout(() => {
      if (result) onRoute?.(result === 'won', battle);
      else if (battle.turn <= 40) commit(STRATEGIES.greedy(battle), true);
    }, result ? 260 : 110);
    return () => clearTimeout(timer);
  });

  const [egoOrder, setEgoOrder] = useState(knownOrder(drill?.attempt.order ?? orderLesson?.start.order ?? 'free'));
  const [showSignal, setShowSignal] = useState(() => egoMode && (drill ? !drill.attempt.united : firstSignal && !orderLesson && needsGateSignal(fighter)));
  const [egoSync, setEgoSync] = useState(drill?.attempt.sync ?? startTrust ?? 0);
  const [egoSwing, setEgoSwing] = useState(null);
  const [reachedUnion, setEgoUnited] = useState(drill?.attempt.united ?? false);
  // 1장의 마지막 합: 연의 박자에 맞춰 딱 한 합 동안만 하나가 된다. 신뢰는 움직이지 않는다
  const lentUnion = !!orderLesson && gateUnion(fighter, orderLesson.start.index, Math.min(lesson.rounds.length, GATE_ROUNDS - 1)) && lesson.rounds.length < GATE_ROUNDS;
  const egoUnited = reachedUnion || lentUnion;
  const [egoNote, setEgoNote] = useState(null);
  // 1장: 무엇을 누를지 짚어 준다. 셋째 싸움은 먼저 스스로 고르게 하고, 빗나갔을 때만 짚는다
  const lessonRight = orderLesson && egoMode && battle.phase === 'plan' ? rightOrder(battle, fighter) : null;
  const coached = lessonRight && (gateAnswer(battle, fighter, orderLesson.start.index) || lesson.rounds.at(-1)?.order !== lesson.rounds.at(-1)?.decision.right && lesson.rounds.length);
  const coachWord = coached ? orderLabel(lessonRight, fighter) : null;
  const [previousOrder, setPreviousOrder] = useState(null);
  const egoPending = useRef(null);
  const gaveOrder = useRef(false);
  const refusals = useRef({ turn:null, count:0, seen:{} });
  const egoHistory = useRef([]); // 진 뒤에 짚어 줄, 놔둔 버릇과 거절
  const [egoMenuOpen, setEgoMenuOpen] = useState(false);
  const [egoHidden, setEgoHidden] = useState(false);
  useEffect(() => {
    if (!egoMode) return undefined;
    const update = () => setEgoHidden(document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [egoMode]);
  const egoOrders = useMemo(() => egoOrdersFor(battle.player.fighter), [battle.player.fighter]);
  // 조짐: 다음 결정 전에 지금 꿈틀대는 버릇을 보여준다. 패턴을 읽을 틈.
  const reading = useMemo(() => egoMode && battle.phase === 'plan' ? volleyReading(battle) : null, [egoMode, battle]);
  // 이번 턴의 지시를 이미 눌렀다면 더 기다리지 않는다
  const [answeredTurn, setAnsweredTurn] = useState(null);
  const egoStir = useMemo(() => egoMode && battle.phase === 'plan' ? egoStirring(battle) : [], [egoMode, battle]);
  // 그녀의 커서: 몸에서 뻗은 줄 끝의 손이 손패를 훑고, 카드를 집어 자기 몸에 꽂고, 거부면 사람의 지시를 쳐낸다.
  const [egoCursor, setEgoCursor] = useState(null);
  const [egoAnchor, setEgoAnchor] = useState(null);
  const [egoBubble, setEgoBubble] = useState(null);
  const egoSaid = useRef(new Set());
  const egoBubbleId = useRef(0);
  // 말풍선: 그녀 머리 위. 같은 대사는 이 전투에서 한 번만.
  // Freeze her first request. Obeying it must not light up a different
  // tendency when the same decision is recalculated after a tap.
  const plea = !egoMode || drill || egoUnited || showSignal || playing ? null
    : request ? (request.turn === battle.turn && !request.answered ? request : null)
    : askForHelp(bond, understanding.current, battle, egoStir, egoOrder, egoSync);
  const egoSay = (key, tone, refusal) => {
    if (!key) return;
    const line = key === 'plea' ? plea?.line : bondSpeech(bond, key, egoOrder, understanding.current);
    const said = egoSaid.current;
    const text = line ? (said.has(key) || said.has(line) ? null : line) : egoLine(battle.player.fighter, key, said);
    if (refusal) refusals.current.quote = text;
    if (text && line) { said.add(key); said.add(line); }
    const st = stageRef.current;
    if ((!text && !refusal) || !st?.toClient) return;
    const head = st.toClient(st.zonePoint(1));
    // 보드 배율(--s)을 따라 글자 크기를 맞춘다. 보드 밖(body) 포털이라 직접 넘긴다.
    const scale = Number(rootRef.current?.style.getPropertyValue('--s')) || 1;
    // Give a full sentence longer than the flash of the portrait. No line,
    // no extra pause, and neither clock delays her next card.
    let duration = tone === 'unite' ? 2600 : 1700;
    if (refusal && !text) duration = refusal.artMs;
    else if (refusal && text.length <= 7) duration = 1280;
    setEgoBubble({ id: ++egoBubbleId.current, text, tone, x: head.x, y: head.y, scale, refusal, duration, fast: speed === 2 });
  };
  // The rupture belongs to her hand striking the order, never to the later
  // volley, a replay, or the similarly coloured line after a drop in sync.
  const cancelRebuff = !!egoBubble?.refusal && (egoMenuOpen || egoHidden || playing || !!result);
  useEffect(() => {
    if (!egoBubble) return undefined;
    if (cancelRebuff) { setEgoBubble(null); return undefined; }
    const timer = setTimeout(() => setEgoBubble(null), egoBubble.duration);
    return () => clearTimeout(timer);
  }, [egoBubble, cancelRebuff]);
  const rupture = !cancelRebuff && !!egoBubble?.refusal;
  // Cancel the scheduled second heartbeat and restore the score on a new
  // decision. A normal timeout must never cut the next combat sound.
  const interruptOrder = () => {
    if (!playing && egoBubble?.refusal) soundRef.current?.stopCombat?.();
    setEgoBubble(null);
  };
  // Only the first expedition gate. A tap (including 맡긴다) starts the normal
  // hand animation immediately. A hidden tab or an open menu spends no time.
  useEffect(() => {
    if (drill || !showSignal || !ready || egoMenuOpen || egoHidden || document.hidden) return;
    if (egoStir.length) egoSay(egoStir[0], 'tell');
    const timer = setTimeout(() => {
      rememberGateSignal(fighter);
      setShowSignal(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [showSignal, ready, egoMenuOpen, egoHidden, egoStir, fighter]);
  useEffect(() => {
    // Wait for the previous commit's receipt before scheduling another practice turn.
    // A free order can leave sync unchanged, so wake on the round count as well.
    if (orderLesson && egoPending.current) return undefined;
    if (!egoMode || showSignal || awaitingOrder || !ready || playing || result || practiceReport || battle.phase !== 'plan' || egoMenuOpen || egoHidden) { setEgoCursor(null); return undefined; }
    const decision = egoDecide(battle, { fighter: battle.player.fighter, order: egoOrder, trust: egoSync, united: egoUnited },
      orderLesson ? plans => gatePlans(fighter, orderLesson.start.index, lesson.rounds.length, plans) : undefined);
    // Decode during the tell, but only advance a portrait when the hand
    // actually strikes. Replanning, a hidden tab or a menu can cancel it.
    const reason = decision.refused?.reason;
    const reaction = reason && refusals.current.turn !== battle.turn
      ? prepareRefusal(battle.player.fighter, reason, refusals.current.seen[reason] ?? 0)
      : null;
    // 고른 뒤에는 바로, 아니면 공격을 읽을 만큼 기다린다. 합일하면 고를 것이 없다
    // 1장의 둘째 합은 공격이 바뀐 걸 알아챌 틈을 더 준다
    const think = egoUnited ? 700 : answeredTurn === battle.turn ? EGO_GO : orderLesson && lesson.rounds.length === 1 ? LESSON_BEAT : egoBeat;
    const { events } = egoTimeline(decision.plan, {
      refused: !!decision.refused, decoy: egoUnited ? null : egoDecoy(battle.hand, decision.plan, decision.active), think,
    });
    dispatch({ type: 'reset' });
    const root = rootRef.current;
    const st = stageRef.current;
    const center = (el) => { const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.35 } : null; };
    const locate = (target) => {
      if (target.type === 'card') return center(root?.querySelector(`.melee-hand [data-source="${target.source}"]`));
      if (target.type === 'order') return center(root?.querySelector('.ego-orders button[aria-pressed=true] .order-pose'));
      if (target.type === 'hand') return center(root?.querySelector('.melee-hand'));
      if (!st?.toClient) return null;
      return st.toClient(st.zonePoint(target.type === 'zone' ? target.zone : 4));
    };
    const mark = (attr, el, on) => { root?.querySelectorAll(`[${attr}]`).forEach((n) => n.removeAttribute(attr)); if (on && el) el.setAttribute(attr, ''); };
    const name = (uid) => cardDefOf(battle, uid)?.name ?? null;
    let carry = null, answeredNote = false;
    const timers = events.map((ev) => setTimeout(() => {
      if (document.hidden || tactics.current?.open || st !== stageRef.current) return;
      const p = locate(ev.target);
      if (ev.kind === 'show') {
        setEgoAnchor(p);
        setEgoCursor(p && { ...p, mode: 'idle', carry: null });
        setEgoNote(null);
        const key = egoUnited ? null : bondSpeech(bond, 'leaveRoom', egoOrder, understanding.current)
          ? 'leaveRoom' : egoSpeechKey(decision);
        if (plea) {
          if (!request) setRequest({ ...plea, turn:battle.turn });
          egoSay('plea', 'tell');
        } else if (lentUnion) egoSay('unite', 'unite');
        else if (key && key !== 'obey') egoSay(key, 'tell');
        return;
      }
      if (ev.kind === 'move') {
        // 읽을 틈이 끝나고 손이 움직이기 시작할 때 비로소 대답한다
        if (!answeredNote) { answeredNote = true; setEgoNote(egoUnited ? null : orderSignal(decision, egoOrder, egoSync)); if (!plea && !egoUnited && egoSpeechKey(decision) === 'obey') egoSay('obey', 'obey'); }
        if (ev.carry) carry = name(ev.carry);
        mark('data-ego-look', ev.target.type === 'card' ? root?.querySelector(`.melee-hand [data-source="${ev.target.source}"]`) : null, ev.target.type === 'card');
      }
      if (ev.kind === 'slap') {
        mark('data-ego-slapped', root?.querySelector('.ego-orders button[aria-pressed=true]'), true);
        setEgoNote(orderSignal(decision, egoOrder, egoSync));
        if (reaction && refusals.current.turn !== battle.turn) {
          refusals.current.turn = battle.turn;
          refusals.current.order = egoOrder;
          refusals.current.seen[reason] = reaction.count;
          const who = battle.player.fighter;
          const line = who === 'liv' && reason === 'pride' ? 'homeward'
            : egoSaid.current.has('slap') ? reason : 'slap';
          egoSay(line, 'refuse', reaction);
          soundRef.current?.play(reaction.first ? 'defiance' : 'defianceSnap', { fighter: who, reason });
        }
      }
      if (ev.kind === 'drop' || ev.kind === 'tap') {
        dragged.current = ev.kind === 'drop'; // 그녀가 끌어다 꽂았으니 손패에서 다시 날아오지 않는다
        dispatch({ type: 'edit', change: ev.plan });
        soundRef.current?.play(ev.kind === 'drop' ? 'place' : 'ui');
        carry = null;
        mark('data-ego-look', null, false);
      }
      if (ev.kind === 'commit') {
        mark('data-ego-slapped', null, false);
        setEgoCursor(null);
        if (st?.script || egoPending.current) return;
        // The command and link at this decision survive any new order
        // (or reaching 100%) while the volley is playing.
        egoPending.current = { before: battle, decision, order: egoOrder, united: egoUnited, given:gaveOrder.current,
          reply: decision.refused && refusals.current.turn === battle.turn && refusals.current.order === egoOrder
            ? refusals.current.quote : null };
        gaveOrder.current = false;
        commit(decision.plan, true, true);
        return;
      }
      if (p) setEgoCursor({ ...p, mode: ev.kind === 'move' ? (carry ? 'grab' : 'idle') : ev.kind, carry });
    }, ev.t));
    return () => { timers.forEach(clearTimeout); mark('data-ego-look', null, false); mark('data-ego-slapped', null, false); };
  }, [egoMode, showSignal, awaitingOrder, lesson.rounds.length, ready, playing, result, practiceReport, battle, egoOrder, egoSync, egoUnited, speed, egoMenuOpen, egoHidden, plea?.key, answeredTurn]);
  useEffect(() => {
    const pending = egoPending.current;
    if (!pending || pending.before === battle) return;
    egoPending.current = null;
    const next = egoAfterTurn(egoSync, pending.before, battle, pending.decision);
    if (orderLesson) setLesson(prev => {
      const rounds = [...prev.rounds, {
        order: pending.order, decision: pending.decision, sync: next.sync,
        taken: pending.before.player.hp - battle.player.hp, dealt: pending.before.enemy.hp - battle.enemy.hp,
        delta: next.sync - egoSync, why: syncReason(pending.decision, pending.before, battle), fit: fitReport(pending.decision, pending.before), united: pending.united,
        spot: lastExchange.current?.events.findLast(e => e.type === 'shot' && e.kind === 'hit')?.zone ?? null,
      }];
      return { rounds, running: rounds.length < GATE_ROUNDS && battle.phase === 'plan' };
    });
    setPreviousOrder(lastOrderReport(pending, egoSync, next, battle, lastExchange.current?.events ?? []));
    setEgoSwing(next.delta ? (next.delta > 0 ? 'up' : 'down') : null);
    setEgoNote(null);
    const { refused, right, order: said } = pending.decision;
    if (!next.united && next.delta) egoSay(...(next.delta <= -0.1 ? ['fall', 'refuse'] : refused ? [said === right ? 'admit' : 'better', said === right ? 'obey' : 'refuse'] : [null]));
    setEgoSync(next.sync);
    if (next.united && !reachedUnion) {
      setEgoUnited(true);
      egoSay('unite', 'unite');
    }
  }, [battle]);

  useEffect(() => { if (!timingTurn.current) stageRef.current?.setSpeed(speed); }, [speed]);
  useEffect(() => { soundRef.current?.setMuted(muted); }, [muted]);

  // Reuse the resolved script. Never draw, sample RNG, spend a card, or
  // commit a second campaign result when reviewing the last exchange.
  const replayLast = async () => {
    const clip = lastExchange.current;
    const st = stageRef.current;
    if (!clip || playing || !ready || !st || st.script || detachDrag.current) return;
    tactics.current?.close();
    setEgoMenuOpen(false);
    setHoveredShot(null);
    setSelected(null);
    setInspected(null);
    setReplay(clip);
    setFatigue(null);
    setPlaying(true);
    setShownHp({ player: clip.before.player.hp, enemy: clip.before.enemy.hp });
    st.showState(clip.before, { snap: true });
    st.setPlan(clip.analysis);
    try {
      await st.play(clip.script, { speed: 1, replaySeed: clip.seed });
    } finally {
      if (stageRef.current === st) {
        st.showState(battle, { snap: true });
        st.setSpeed(speed);
        setShownHp(null);
        setContact(null);
        setReceived([]);
        setCutInPhase(null);
        setLabels([]);
        setCutWind(false);
        setPlaying(false);
        setReplay(null);
      }
    }
  };

  const restart = () => {
    renew();
    highlights.reset();
    scar.current = false;
    understanding.current = null;
    setRequest(null);
    setFarewell(null);
    lastExchange.current = null;
    setFatigue(null);
    const s = expeditionDeck ? seedInput : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const b = makeBattle(s);
    setAccord(null);
    largestHit.current = null;
    played.current = [];
    gaveOrder.current = false;
    setInspected(null);
    setEarnedZones(null);
    setSeed(s); setBattle(b); dispatch({ type: 'reset' }); setResult(null); setShownHp(null);
    setPracticeReport(null);
    setPreviousOrder(null);
    refusals.current = { turn:null, count:0, seen:{} }; egoHistory.current = []; setAnsweredTurn(null); setEgoOrder('free'); setEgoCursor(null); setEgoAnchor(null);
    egoPending.current = null; setEgoSync(startTrust ?? 0); setEgoUnited(false); setEgoSwing(null); setEgoNote(null); egoSaid.current = new Set(); setEgoBubble(null);
    setReceived([]);
    stageRef.current?.showState(b, { snap: true, fresh: true });
  };

  const exportLog = () => {
    const blob = new Blob([JSON.stringify({ seed, provisional: PROVISIONAL, result: battle.phase, stats: battle.stats, log: battle.log }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `melee-log-${seed}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // Digits place a card. History is local to planning and never spans a resolved turn.
  useEffect(() => {
    const onKey = (e) => {
      if (result || comparison || practiceReport || detachDrag.current || rootRef.current?.querySelector('dialog[open]')) return;
      if (playing) { if (e.key === 'Escape' || (e.key === ' ' && !timingTurn.current)) skipTurn(); return; }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && /^(z|y)$/i.test(e.key) && planEditable()) {
        if (e.target?.closest?.('input, textarea, [contenteditable]')) return;
        e.preventDefault();
        if (!e.repeat) revise(e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo');
        return;
      }
      if (selected && /^[1-9]$/.test(e.key)) placeCover(selected, Number(e.key) - 1);
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) commit(); // a focused button handles its own Enter
      else if (e.key === 'Escape') { setSelected(null); setInspected(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- view model ----------------------------------------------------------------------------------
  const hp = shownHp ?? { player: battle.player.hp, enemy: battle.enemy.hp };
  const used = new Set([...analysis.covers.map((c) => c.source), ...plan.mods]);
  const move = moveOption(battle);
  const fin = finisherOption(battle);
  const planning = ready && !result && !playing && !practiceReport && !awaitingOrder && battle.phase === 'plan';
  const ground = evadeOption(battle);
  // The gate teaches placement. Later fights keep the same instructions in the menu.
  const firstLesson = !practice && !encounterAssets && !chainHints && !range && tutorial;
  const showPlanningTip = firstLesson && planning && !selected && !drag && !inspectSource && plan.covers.length === 0 && battle.turn === 1 && !ground && !analysis.followup && !battle.pilot?.opening;
  const suggestion = useMemo(() => !auto && !practice &&
    (battle.encounter?.openingMove != null || battle.enemy.id === 'BELL-B01') ? trySignature(battle) : null, [battle, auto, practice]);
  const untouched = !plan.focus && !plan.covers.length && !plan.mods.length && !plan.move && !plan.finisher && !plan.evade && !plan.followup;
  const technique = battle.pilot?.technique;
  const techniqueDef = technique ? cardDefOf(battle, technique) : null;
  const techniqueReason = techniqueDef ? followupOption(battle, techniqueDef.kind) : null;
  const opening = FOLLOWUP_OPENINGS[battle.pilot?.opening];
  const tech = battle.pilot?.tech;
  const mastery = tech?.capstone;
  const masterySpent = !!battle.pilot?.masterySpent;
  const masterySource = mastery && (
    (analysis.followup?.kind === tech.signature && analysis.followup.source)
    || (techniqueDef?.kind === tech.signature && technique)
    || battle.hand.find((uid) => battle.cards[uid].kind === tech.signature)
  );
  const hasSignature = mastery && Object.values(battle.cards).some(({ kind }) => kind === tech.signature);
  const masteryBlock = mastery && (masterySpent ? '이 전투에서 사용함'
    : !hasSignature ? '대표 전용기가 덱에 없습니다.'
    : !masterySource ? '대표 전용기를 손패에서 뽑아야 합니다.'
    : followupOption(battle, tech.signature));
  const canReserveMastery = Boolean(mastery && !masteryBlock);
  // Re-price the actual reservation, including the action it would replace.
  const windowOpen = useMemo(() => {
    if (egoMode || !canReserveMastery || plan.mastery || !plan.covers?.length) return false;
    const offer = analysePlan(battle, { ...plan, followup: masterySource, mastery: true,
      move: false, finisher: false, evade: false });
    return offer.valid && offer.followup?.possible;
  }, [battle, plan, canReserveMastery, egoMode, masterySource]);
  const masteryHint = mastery && (masterySpent ? '사용 완료'
    : !hasSignature ? '전용기 없음'
    : !masterySource ? '뽑기 대기'
    : masteryBlock ? techniqueCondition(tech.signature, battle.intent.retreat)
    : plan.mastery ? '예약' : windowOpen ? '지금 예약'
    : tech.signature === 'ironPoint' ? '정밀 패링'
    : tech.signature === 'hookReap' ? (analysis.concept.reapDamage ? '십자 패링' : '십자 두 곳')
    : '완성기');
  const followup = analysis.followup;
  const activation = followup?.interruption === 'strike-phase' ? '베기로 페이즈 전환'
    : followup?.interruption === 'strike-win' ? '베기로 전투 종료'
    : followup?.interruption === 'phase' ? '반격으로 페이즈 전환'
    : followup?.interruption === 'win' ? '반격으로 전투 종료'
    : followup?.closing ? '마무리 연계'
    : followup?.possible ? '발동 가능' : '조건 미충족';
  const ward = battle.pilot?.techWard;
  const echo = battle.pilot?.echo;
  const marks = conceptStatus(battle);
  const draftDiscounts = battle.pilot?.draftDiscounts ?? [];
  const displayedCost = (source, def) => {
    if (def.role !== 'mod') return analysis.covers.find((cover) => cover.source === source)?.cost ?? nextCoverCost(analysis, def);
    const placed = analysis.mods.find((mod) => mod.source === source);
    if (placed) return placed.cost;
    if (def.strike) return strikeCost(battle, def, analysis.mods.some(mod => mod.def.strike));
    return analysis.concept.cinder ? def.cost : conceptModCost(battle, def);
  };

  // ---- what a card just did ------------------------------------------------------------------------
  // Every placed or reserved card says so on screen: a guard flies from the hand and pins to the body where it blocks,
  // a toggled card pops its effect over the hero. Diffed from the plan, so tap, drag and keyboard all speak alike.
  const [uses, setUses] = useState([]);
  const usedPlan = useRef(plan), dragged = useRef(false), useId = useRef(0);
  const describeUse = (source) => {
    if (source === 'focus' && reserve) return { name: reserve.name, text: reserve.effect.split('.')[0] };
    if (source === 'advance') return move.allowed ? { name: move.name, text: move.mode === 'chase' ? CARD_DEFS.advance.chaseText : CARD_DEFS.advance.text } : null;
    if (source === 'finisher') return CARD_DEFS.finisher;
    if (source === 'evade') return { ...CARD_DEFS.evade, text: battle.distance === 'close' ? CARD_DEFS.evade.closeText : CARD_DEFS.evade.text };
    if (source === 'mastery') return mastery ? { name: mastery.name, text: '완성기 예약' } : null;
    return battle.cards[source] ? cardDefOf(battle, source) : null;
  };
  useEffect(() => {
    if (drag) { dragged.current = true; return; }
    const prev = usedPlan.current;
    usedPlan.current = plan;
    const fly = !dragged.current;
    dragged.current = false;
    if (playing || auto || battle.phase !== 'plan') return;
    const fresh = planUses(prev, plan, describeUse, analysis);
    const st = stageRef.current;
    if (!fresh.length || !st?.app) {
      if (prev !== plan) setUses([]);
      return;
    }
    // Once placed, replace the preview with the actual coverage and odds.
    setInspected(null);
    const original = analysePlan(battle, prev);
    if (analysis.valid && analysis.connect > original.connect) {
      soundRef.current?.play(analysis.connect > 1 ? 'chord' : 'link');
    }
    const items = fresh.map((use) => {
      const delta = use.zone != null && placementChange(battle, original, analysis, use.source);
      const to = st.toClient(st.zonePoint(use.zone ?? 4));
      const card = rootRef.current?.querySelector(`[data-source="${use.source}"]`)?.getBoundingClientRect();
      const from = fly && card && use.zone != null ? { x: card.left + card.width / 2, y: card.top + card.height / 2 } : null;
      return { ...use, id: ++useId.current, to, from, line: delta?.text ?? useLine(use, touch) };
    });
    setUses((list) => [...list.slice(-2), ...items]);
    const ids = new Set(items.map((u) => u.id));
    setTimeout(() => setUses((list) => list.filter((u) => !ids.has(u.id))), reducedMotion ? 1600 : 2400);
  }, [plan, drag]);
  useEffect(() => { if (playing) setUses([]); }, [playing]);

  const toggleMastery = () => {
    if (!canReserveMastery || !planEditable()) return;
    setInspected(null);
    setSelected(null);
    setPlan((p) => p.mastery ? { ...p, mastery: false }
      : { ...p, followup: masterySource, mastery: true, move: false, finisher: false, evade: false });
    soundRef.current?.play('ui');
  };

  // The inspector and the button read the same render's cost and eligibility, including one-use discounts.
  const strikes = analysis.depth?.strikeCards;
  const strikeOrder = strikes?.length > 1 ? new Map(strikes.map(({ source }, i) => [source, i + 1])) : null;
  const hand = battle.hand.map((uid) => {
    const def = cardDefOf(battle, uid);
    if (def.role === 'followup') {
      const reason = followupOption(battle, def.kind);
      return { source: uid, def, used: plan.followup === uid, toggle: true,
        disabled: !!reason, title: reason, onClick: () => toggleFollowup(uid) };
    }
    const mod = def.role === 'mod';
    const preciseLimit = def.precise && !analysis.covers.some((cover) => cover.source === uid) && analysis.preciseZone != null;
    return { source: uid, def, cost: displayedCost(uid, def), used: used.has(uid), selected: selected === uid,
      strikeOrder: strikeOrder?.get(uid),
      loan: battle.cards[uid].loan, disabled: preciseLimit,
      title: preciseLimit ? '정밀 받기는 한 턴에 한 장만 놓을 수 있습니다.' : def.concept ? def.text : undefined,
      onPointerDown: mod ? undefined : (event) => startDrag(uid, event),
      onClick: mod ? () => toggleMod(uid) : (event) => keyboardCover(uid, event) };
  });
  if (move.allowed && (!practice || practice.index > 0)) hand.push({
    source: 'advance', def: { ...CARD_DEFS.advance, name: move.name, text: move.mode === 'chase' ? CARD_DEFS.advance.chaseText : CARD_DEFS.advance.text },
    used: plan.move, cost: CARD_DEFS.advance.cost - (echo?.mobility ?? 0), toggle: true, onClick: toggleMove, basic: true,
  });
  if (fin.allowed && (!practice || gateLessons(fighter)[practice.index].secured)) hand.push({
    source: 'finisher', def: CARD_DEFS.finisher, cost: CARD_DEFS.finisher.cost - (echo?.mobility ?? 0),
    used: plan.finisher, toggle: true, onClick: toggleFinisher, basic: true, danger: true,
  });
  else if (fin.reason) hand.push({
    source: 'finisher', def: { ...CARD_DEFS.finisher, name: '일섬 · 다음 턴', text: fin.reason }, cost: CARD_DEFS.finisher.cost,
    used: false, disabled: true, title: fin.reason, onClick: () => {}, basic: true, danger: true,
  });
  if (ground) hand.push({
    source: 'evade', def: { ...CARD_DEFS.evade, text: battle.distance === 'close' ? CARD_DEFS.evade.closeText : CARD_DEFS.evade.text },
    used: plan.evade || echo?.dodge, cost: echo?.dodge ? 0 : CARD_DEFS.evade.cost, disabled: !!echo?.dodge,
    toggle: true, onClick: toggleEvade, basic: true,
  });
  const inspected = inspectSource && inspectSource === technique
    ? { def: techniqueDef, title: techniqueReason } : hand.find(({ source }) => source === inspectSource);
  const inspect = (source) => {
    setUses([]);
    setInspected(source);
  };
  const guide = practice && planning ? gateGuidance(practice.index, fighter, analysis, selected) : null;
  const verdict = planning && !practice && planVerdict(battle, analysis);
  const deal = useMemo(() => planning && !practice && !egoMode ? dealForecast(battle, plan, analysis, touch) : null,
    [battle, plan, analysis, planning, practice, egoMode, touch]);
  const blocked = planning && !practice ? blockReason(battle, analysis, reserve) : null;
  // Reuse the same resolved forecast for the short rail and its expanded reading.
  // HP payments and one-use costs must not be buried by routine carry-over effects.
  const depth = depthLines(battle, analysis.depth, analysis.liveCount);
  const effects = depth.filter(line => line.tone === 'cost');
  if (analysis.move) {
    const chance = Math.round((analysis.moveChance ?? 0) * 100);
    const bonus = analysis.concept.advance === 'far' ? ' · 두 거리 전진' : analysis.concept.advance === 'mid' ? ' · 다음 기력 +1' : '';
    effects.push({ key: 'move', ready: analysis.moveChance > 0,
      text: analysis.counterStop === 'win' ? '반격 처치 시 전투 종료' : `${move.name} ${chance}%${bonus}` });
  }
  if (followup && (!plan.mastery || analysis.concept.reapDamage > 0)) {
    const reap = analysis.concept.reapDamage;
    const text = [!plan.mastery && `${followup.def.name} · ${activation}`, reap > 0 && '첫 십자 기력 −1',
      reap > 0 && followup.possible && `적중 피해 +${reap}`].filter(Boolean).join(' · ');
    effects.push({ key: 'technique', text, ready: followup.possible });
  }
  effects.push(...depth.filter(line => line.tone !== 'cost'));
  if (opening) effects.push({ key: 'opening', text: opening.text });
  for (const shape of draftDiscounts) effects.push({ key: shape, text: `첫 ${DRAFT_DISCOUNT_NAMES[shape]} 가드 기력 −1` });
  for (const { marker, zone } of marks) {
    const value = marker === '걸쇠 축' && carry.hinge ? carry.hinge : zone == null ? '준비' : ZONES[zone].name;
    effects.push({ key: marker, text: marker + ' ' + value });
  }
  if (ward > 0) effects.push({ key: 'ward', text: `첫 피격 피해 −${ward}` });
  if (echo && echoText(echo)) effects.push({ key: 'echo', text: echoText(echo), ready: true });
  const visibleEffects = effects.slice(0, 2);
  const openTactics = () => {
    if (!tactics.current) return;
    tactics.current.showModal();
    if (egoMode) {
      if (egoBubble?.refusal) interruptOrder();
      setEgoMenuOpen(true);
    }
    tactics.current.scrollTop = 0;
  };
  // 지시 설명은 설정 버튼들 아래에 묻히지 않게 규칙 자리에서 연다
  const openRules = () => {
    openTactics();
    const rules = tactics.current?.querySelector('.tactic-ego');
    if (rules) tactics.current.scrollTop = Math.max(0, rules.offsetTop - 12);
  };
  const controls = <>
      <button type="button" title="전투 속도 전환" aria-pressed={speed === 2} onClick={() => {
        const next = speed === 1 ? 2 : 1;
        setSpeed(next);
        rememberCombatSetting({ speed: next });
      }}><span className="tactic-only">속도 </span>×{speed}</button>
      <button type="button" className="melee-audio" aria-pressed={muted} aria-label={muted ? '소리 끔' : '소리'}
        title={muted ? '소리 켜기' : '소리 끄기'}
        onClick={() => { setMuted(!muted); rememberCombatSetting({ muted: !muted }); onMute?.(!muted); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
          <path d="M3 9h4l5-4v14l-5-4H3z" />
          <path d={muted ? 'M16 9l6 6m0-6-6 6' : 'M16 9q3 3 0 6m3-9q6 6 0 12'} />
        </svg><span className="tactic-only">소리 {muted ? '끔' : '켬'}</span>
      </button>
      {(onExit || (onRoute && !result)) && !playing && <button type="button" onClick={onExit ?? (() => onRoute(false, battle))}>{exitLabel}</button>}
  </>;

  const planner = planning && (
    <div data-capstone={mastery && !masterySpent ? 'ready' : undefined} className={practice ? 'gate-planner' : `melee-plan${ground ? ' has-evade' : ''}`}>
      <div className="melee-plan-reading">
      {showPlanningTip && untouched && <p className="melee-hand-guide"><b>방어 카드</b> 탭 → 자동 배치</p>}
      {firstLesson && battle.turn === 1 && selected && !drag && !inspected && !uses.length && !mastery && analysis.valid &&
        <p className="melee-hand-guide"><b>부위</b> 탭으로 이동 · 카드 탭으로 회수</p>}
      {!practice && (effects.length > 0 || mastery) && <div className="melee-followup-forecast">
        <div className="melee-followup-state" role="status">
          {visibleEffects.map(({ key, tone, text, ready }) => <span key={key}
            className={ready ? 'is-possible' : tone ? 'melee-depth-line' : undefined} data-tone={tone}>
            {key === 'exhaust' ? `소모 ${analysis.depth.exhaust.length}장` : text}
          </span>)}
          {effects.length > visibleEffects.length && <button type="button" className="melee-more-effects"
            aria-label="이번 턴 효과 모두 보기" aria-haspopup="dialog" onClick={openTactics} title="이번 턴 효과 모두 보기">+{effects.length - visibleEffects.length}</button>}
        </div>
        {mastery && <button type="button" className="melee-mastery" data-window={windowOpen || undefined} aria-pressed={!!plan.mastery}
          aria-label={`${mastery.name} · 완성기 · ${masteryBlock ?? capstoneRule(mastery)}${windowOpen ? ' · 지금 예약 가능' : ''}`}
          aria-disabled={!canReserveMastery} title={masteryBlock ?? capstoneRule(mastery)} onClick={toggleMastery}>
          {encounterAssets && !practice && !masterySpent && <img className="melee-mastery-face"
            src={fighterPortrait(battle.player.fighter, 'face')} alt="" draggable={false} />}
          <strong>{mastery.name}</strong><small>{plan.mastery && !masteryBlock ? activation : masteryHint}</small>
        </button>}
      </div>}
      {uses.length > 0 && typeof document !== 'undefined' && createPortal(<div className="melee-uses" aria-live="polite">
        {uses.map((u) => <div key={u.id} className={`melee-use${u.from ? ' is-fly' : ''}${u.zone == null ? ' is-toggle' : ''}`}
          style={{ left: u.to.x, top: u.to.y, '--dx': `${u.from ? u.from.x - u.to.x : 0}px`, '--dy': `${u.from ? u.from.y - u.to.y : 0}px` }}>
          {u.zone != null && <span className="melee-use-pin" aria-hidden="true">{u === uses.at(-1) && <i className="is-spark" />}</span>}
          {u === uses.at(-1) && !practice && analysis.valid && !['advance', 'mastery', plan.followup].includes(u.source) && !CARD_DEFS[battle.cards[u.source]?.kind]?.strike &&
            <UseResult root={rootRef} stage={stageRef} item={u} fighter={battle.player.fighter} />}
        </div>)}
      </div>, document.body)}
      {inspected && !drag && <aside className="melee-card-inspect" aria-label="선택한 카드">
        <strong>{inspected.def.name} · 기력 {inspected.cost ?? inspected.def.cost}</strong> <span>{inspected.title ?? inspected.def.text}</span>
        {selected && inspected.source === selected && !inspected.used && <small>몸 위의 부위에 놓기</small>}
      </aside>}
      </div>
      <div className="melee-hand" role="group" aria-label="손패">
        {hand.map(({ source, def, ...props }) => <Card teach={guide?.focus === def.kind} token={!props.used && carry.token(def)} key={source} source={source} fighter={battle.player.fighter} distance={battle.distance} kind={def.kind} def={def}
          mode={plan.mastery && masterySource === source ? mastery?.mode : null}
          onInspect={practice ? undefined : () => inspect(source)} {...props} />)}
      </div>
      <div className="melee-commit">
        {egoMode && mastery && <span className="ego-art-status" data-ready={canReserveMastery || undefined}
          data-shared-condition={(techniqueDef?.kind === tech.signature && techniqueReason && techniqueReason === masteryBlock) || undefined}>
          <img src={cardIllustration(fighter, tech.signature, mastery.mode)} alt="" />
          <b>{mastery.name}</b><small>{masteryHint}</small>
        </span>}
        <Energy cost={analysis.cost} energy={battle.energy} />
        {techniqueDef && <TechniqueButton onInspect={practice ? undefined : () => inspect(technique)} fighter={battle.player.fighter} def={techniqueDef}
          mode={plan.mastery && masterySource === technique ? mastery?.mode : null}
          active={plan.followup === technique} reason={techniqueReason} retreat={battle.intent.retreat} onClick={() => toggleFollowup(technique)} />}
        {battle.fatigue && <DeckPile battle={battle} analysis={analysis} hand={hand} />}
        <button type="button" className="melee-go" aria-describedby={guide?.ready ? 'gate-step' : undefined} disabled={!analysis.valid}
          data-risk={!verdict || !analysis.valid ? undefined : verdict.hurt >= hp.player ? 'lethal' : verdict.hurt ? 'hit' : 'clear'}
          aria-description={verdict ? (verdict.hurt >= hp.player ? '위험 · ' : '') + '받을 피해 · ' + verdict.text : undefined} onClick={() => commit()}>
          {verdict && !blocked && <DamageTotal verdict={verdict} lethal={verdict.hurt >= hp.player} />}
          {blocked ? <span className="melee-go-blocked">{blocked}</span> : '결정'}
        </button>
        {untouched && suggestion ? <button type="button" className="melee-clear melee-suggest"
          title="전용기에 맞춰 배치합니다. 결정 전 카드를 바꿀 수 있습니다."
          onClick={() => { if (planEditable()) { setSelected(null); setInspected(null); setPlan(suggestion.plan); } }}>
          연계 보기{suggestion.hurt > 0 ? ' −' + Math.ceil(suggestion.hurt) : ''}
        </button> : <button type="button" className="melee-clear" title="마지막 변경만 되돌리기"
          aria-keyshortcuts="Control+Z Meta+Z" onClick={() => revise('undo')} disabled={!history.past.length}>
          {practice ? '되돌리기' : <><BattleIcon name="undo" /><span className="battle-caption">되돌리기</span></>}
        </button>}
        {!analysis.valid && <p className="melee-error" role="alert">{analysis.errors[0]}{!practice && analysis.cost > battle.energy && ' 켜진 카드를 다시 누르면 빠집니다.'}</p>}
      </div>
    </div>
  );

  return (
    <TouchContext.Provider value={touch}>
    <div ref={rootRef} className={`melee-root${practice ? ' is-gate-practice' : ''}${practice?.stage ? ' is-gate-embedded' : ''}${encounterAssets ? ' is-expedition' : ''}${playing ? ' is-playing' : ''}${selected ? ' is-armed' : ''}`} data-cut-wind={cutWind || undefined} data-fighter={battle.player.fighter} data-ego={egoMode || undefined} data-orders={hasOrders || undefined} data-enemy={battle.enemy.id} data-battle-phase={battle.phase} data-gate-practice={practice ? practice.index + 1 : undefined}
      onPointerDown={() => soundRef.current?.unlock()}>
      {playing && !replay && accord && !cutInPhase && (contact?.shot >= accord.shot || shownHp?.enemy === 0) &&
        <div className="last-accord" role="status"><span>{accord.call}</span><b>합일</b><span>{accord.reply}</span></div>}
      <div className="melee-stage" ref={hostRef} onPointerDown={onBodyDown} />
      {showing && <Cinema film={showing} speed={replay ? 1 : speed} sound={soundRef.current} fighter={battle.player.fighter}
        onEnd={() => { watched(showing.id); setShowing(null); stageRef.current?.hold(false); }} />}
      {actionStage && !reducedMotion && <BellCut phase={cutInPhase} speed={replay ? 1 : speed} />}
      {practice?.stage && <div className="gate-architecture" aria-hidden="true" />}
      {practice && <GateWatch battle={battle} analysis={planning ? analysis : null} controls={controls}
        playing={playing} onSkip={skipTurn} report={practiceReport}
        hero={<Hp side="hero" mood={mood} result={result} fighter={battle.player.fighter} name={fighterFor(battle.player.fighter).name}
          hp={hp.player} max={battle.player.maxHp} forecast={analysis.valid ? verdict : null} />}
        enemy={<Hp side="enemy" name={battle.enemy.name} hp={hp.enemy} max={battle.enemy.maxHp} />} />}
      <div className="melee-frame-wrap" data-order-scene={awaitingOrder || undefined}>
        <div className="melee-frame" ref={frameRef} data-aim={aim} data-ego-united={egoUnited || undefined}>
          <FinisherCutIn art={finisherArt} phase={isBellCut(cutInPhase) ? null : cutInPhase} speed={replay ? 1 : speed} />
          {egoMode && !egoBubble?.refusal && <EgoBubble bubble={egoBubble} fighter={battle.player.fighter} />}
          {egoMode && <EgoCursor cursor={playing ? null : egoCursor} anchor={egoAnchor} fighter={battle.player.fighter} united={egoUnited} severed={rupture} />}
          {!practice && <TopBar mood={mood} result={result} lessonComplete={lessonComplete} forecast={analysis.valid ? verdict : null} deal={deal} battle={replay?.before ?? battle} hp={hp} analysis={planning || (playing && !cutInPhase) ? replay?.analysis ?? analysis : null}
            playing={playing} received={received} fatigue={fatigue} aim={aim} aimOrder={displayPlan.aimOrder}
            onPlace={planning && selected && !drag ? zone => { if (planEditable()) placeCover(selected, zone); } : undefined}
            onAim={(zone, index) => setHoveredShot(zone == null ? null : { zone, index })}
            onDetails={openTactics} />}
          {playing && contact && !cutInPhase && <div key={contact.shot} className={`melee-contact is-${contact.kind}`} data-contact-order={contact.shot + 1}>
            <span>{contact.shot + 1}타 · {contact.ground ? '바닥' : ZONES[contact.zone].name}</span>
            <strong>{contact.finisher ? '일섬' : (contact.exact ?? contact.precise) ? '정밀 패링' : CONTACT_LABEL[contact.kind]}</strong>
          </div>}
          {!practice && !result && !cutInPhase && <EnemyRule intent={(replay?.before ?? battle).intent} turn={battle.turn} playing={playing} place="floor" />}
          {planning && !practice && <OverheadIntent battle={battle} analysis={analysis} at={head} keepTipClear={false} />}
          {planning && chainHints?.[battle.turn - 1] && !selected && !drag && !inspectSource && !plan.covers.length && (
            <p className="melee-tip chain-tip"><b>{battle.turn}턴</b>　{battle.turn === 2 && !marks.length
              ? '시동 불발 · 완성 덱에서 다시 연습할 수 있습니다.'
              : chainHints[battle.turn - 1].replace('전진', move.name)}</p>
          )}
          {!practice && (!result || replay) && <div className="melee-tools">
            {planning && !egoMode && reserve && <button type="button" className="melee-reserve"
              title={reserve.effect} aria-pressed={!!plan.focus} disabled={battle.pilot.charge < 2}
              onClick={() => {
                if (!planEditable()) return;
                setPlan(p => ({ ...p, focus: !p.focus }));
                soundRef.current?.play('ui');
              }}>
                {reserve.name} <span className="battle-caption">{plan.focus ? '사용 예정' : battle.pilot.charge + '/2'}</span>
                <span className="battle-charge" aria-hidden="true">
                  {plan.focus ? '✓' : [1, 2].map(n => <i key={n} className={n <= battle.pilot.charge ? 'is-full' : ''} />)}
                </span>
              </button>}
            {planning && axis && <span className="melee-axis" title={axis.text} aria-label={`${axis.name} ${axis.stacks}`}>
              {axis.name} <b>{axis.stacks}</b></span>}
            {playing && <>
              <button type="button" onClick={skipTurn}>넘기기</button>
              <button type="button" className="pause-battle" aria-haspopup="dialog"
                onPointerDown={event => { if (event.isPrimary && event.button === 0) pauseBattle(); }} onClick={pauseBattle}>멈춤</button>
            </>}
            {planning && !practice
              ? <button type="button" className="melee-menu" data-earned={earnedZones ? 'yes' : undefined}
                  aria-haspopup="dialog" aria-label={earnedZones ? '전투 메뉴 · 9존 검무 원화 보기' : '전투 메뉴'}
                  onClick={openTactics} title="전투 메뉴">{earnedZones ? '검무 ▸' : <BattleIcon name="menu" />}</button>
              : replay ? <span className="replay-note">다시 보기</span> : controls}
          </div>}
          {!ready && <div className="melee-loading">관문으로 가는 중…</div>}
        </div>
        {rupture && <EgoRefusal key={egoBubble.id} fighter={battle.player.fighter} bubble={egoBubble} />}
      </div>
      {planning && drill && !comparison && !drag && !inspected && !selected && <div className="study-anchor" role="status">
        <b>연습 · {drill.index + 1}타 {drill.ground ? '바닥' : ZONES[drill.zone].short} −{drill.lost}</b>
        <span>원정 기록은 그대로</span>
      </div>}
      {range && ready && (playing || planning) && !cutInPhase && <RangeHint scene={range.scene} at={battle.turn - 1} was={shotAt.current[battle.turn - 2]} fighter={fighter} watch={range.watch} touch={touch} playing={playing} />}
      {touch && playing && !replay && !cutInPhase && <TimingRings stage={stageNow} targets={timingTargets} passed={timingPassed} beat={timingBeat} onTap={timingTap} />}
      {playing && contact && !egoMode && !practice && !cutInPhase && <ExchangeScore contact={contact} received={received} />}
      {playing && !practice && <dialog ref={pause} className="pause-sheet" aria-label="일시 정지"
        onCancel={event => { event.preventDefault(); resumeBattle(); }}>
        <strong>잠시 숨 고르기</strong>
        <p>{battle.enemy.name} · {battle.turn}턴</p>
        <button type="button" onClick={resumeBattle}>계속 싸우기</button>
        <button type="button" onClick={() => { resumeBattle(); skipTurn(); }}>이번 턴 넘기기</button>
      </dialog>}
      {egoMode && !result && <EgoOrders onRules={openRules} plea={request && plea?.key} opening={showSignal && ready} waiting={awaitingOrder || (showSignal && !ready)} fighter={fighter} enemy={battle.enemy.id} previous={previousOrder} volley={reading} right={egoMode && battle.phase === 'plan' ? rightOrder(battle, fighter) : null} order={egoOrder} orders={egoOrders} stir={egoStir} note={egoNote} sync={egoSync} swing={egoSwing}
        picks={cutInPhase ? null : playedOrder} contact={contact} united={egoUnited} coach={orderLesson && !egoUnited ? { word: coachWord, ...lessonCoach({ note: egoNote, playing, volley: reading, word: coachWord, choose: '무슨 말을 해 줄까요?' }) } : null} round={orderLesson && lesson.rounds.length + 1} fight={orderLesson && orderLesson.start.index + 1} playing={playing} onOrder={key => {
          if (onDrill) recordAlpha(true, 'order', fighter);
          if (request?.turn === battle.turn && !request.answered) {
            setRequest({ ...request, answered:true });
            interruptOrder();
          }
          gaveOrder.current = true;
          if (!playing) setAnsweredTurn(battle.turn);
          if (showSignal) {
            if (!drill) rememberGateSignal(fighter);
            setShowSignal(false);
          }
          if (!playing) { setEgoNote(null); interruptOrder(); }
          setEgoOrder(key);
        }} />}
      {!practice && planning && <div className="melee-frame melee-planner-frame" inert={egoMode || range?.watch ? '' : undefined} data-ego-mode={egoMode || undefined}>{planner}</div>}
      {!practice && planning && <dialog ref={tactics} onClose={() => setEgoMenuOpen(false)} className="melee-tactics" aria-label="전투 정보">
        <header>
          <h2>전투 정보</h2>
          <button type="button" onClick={() => tactics.current.close()}>닫기</button>
        </header>
        <div className="battle-settings" role="group" aria-label="전투 설정">{controls}
          {canTouch && !reducedMotion && <button type="button" aria-pressed={autoParry} onClick={() => { setAutoParry(!autoParry); rememberCombatSetting({ autoParry: !autoParry }); }}>자동 패링 {autoParry ? '켬' : '끔'}</button>}
          {!egoMode && untouched && suggestion && history.past.length > 0 &&
            <button type="button" onClick={() => revise('undo')}>되돌리기</button>}
          {!egoMode && history.future.length > 0 && <button type="button" onClick={() => revise('redo')}>다시 적용</button>}
          {!egoMode && !untouched && <button type="button" onClick={() => revise('clear')}>배치 초기화</button>}
        
          {canTouch && !reducedMotion && <small className="touch-note">{autoParry ? '확률로 패링한다. 카드의 “맞추면 반격 +1”은 패링 확률 +5%로 바뀐다.' : '막은 화살이 닿는 순간 탭하면 패링한다. PC는 스페이스바.'}</small>}</div>
        {study && <p>기억 속 연습 · 체력과 원정 기록은 바뀌지 않습니다.</p>}
        {!study && expeditionDeck && onExit && <p>전투 중에 나가면 이 전투를 처음부터 다시 시작합니다.</p>}
        {lastExchange.current && <div className="battle-settings exchange-review">
          <button type="button" onClick={replayLast}>직전 턴 다시 보기</button>
          <HighlightButton highlight={highlights.highlight} />
          {earnedZones && <NineDefenseReplay zones={earnedZones} reducedMotion={reducedMotion} onReturn={() => tactics.current?.close()} />}
        </div>}
        {egoMode && <section className="tactic-ego">
          <h3>에고 전투 · {egoUnited ? '합일' : orderLabel(egoOrder, fighter)}</h3>
          <PreviousOrder report={previousOrder} />
          <p>카드는 전사가 고릅니다. 전사는 공격이 어디로 얼마나 올지 모릅니다. <b>당신만 봅니다.</b> 공격을 읽고, 이 전사에게 맞는 말을 고르세요. 지시는 바꿀 때까지 유지되고, 다음 전투는 다시 ‘네가 정해’로 시작합니다.{expeditionDeck && ' 신뢰는 이번 원정이 끝날 때까지 이어집니다.'}</p>
          <h4>{fighter === 'liv' ? '리브' : '검사'}에게 맞는 말</h4>
          <dl>{orderGuide(fighter).map(({ kind, volley, order, why }) => <div key={kind}><dt>{volley}</dt>
            <dd><b>{order}</b> · {why}</dd></div>)}</dl>
          <h4>지시</h4>
          <dl>{egoOrders.map(key => <div key={key}><dt>{orderSay(key, fighter)}</dt><dd>{orderHelp(key)}</dd></div>)}</dl>
          <h4>거절</h4>
          <p>{orderRefusals(fighter, egoSync).join(' ')} 신뢰가 오를수록 더 잘 듣습니다. 운으로 정해지지 않습니다.</p>
          <h4>신뢰 {Math.round(egoSync * 100)}%</h4>
          <p>누가 옳았는지로 움직입니다. 맞는 말을 따르면 +15%, 맡기는 게 맞을 때 맡기면 +3%, 맞는 말을 거절하고 다치면 “네 말이 맞았다”며 +5%입니다. 틀린 말을 따르다 다치거나, 맡기면 안 될 때 맡겼다가 다치면 −20%입니다. 틀린 말을 거절하면 −5%입니다. 신뢰가 높을수록 지시를 따를 때 화살을 더 많이 듣습니다. 100%가 되면 그 전투 동안 모든 화살을 함께 보고, 다음 전투는 60%에서 다시 맞춰 갑니다.</p>
        </section>}
        <section className="tactic-order">
          {battle.intent?.gimmick && <><h3>{battle.enemy.name} · {battle.intent.gimmick.name}</h3><p>{battle.intent.gimmick.text}</p><p>지금: {battle.intent.gimmick.note}{battle.intent.armor ? ` · 주는 피해 ×${battle.intent.armor}` : ''}</p></>}
          <h3>{battle.turn}턴 · 공격 순서</h3>
          <ol>{volleySlots(battle, analysis).map(({ zone, ground, red, mark, risk, damage, cut }, i) =>
            <li key={i} data-risk={cut ? 'cut' : risk ? 'hit' : 'clear'}>
              <b>{i + 1}타</b> {ground ? '바닥' : ZONES[zone]?.name}
              {red && (battle.encounter ? ' · 관통' : ' · 강타')}
              <strong>{mark}{damage > 0 && ' −' + damage}</strong>
            </li>)}</ol>
          <p>{verdict.text} · 기본 반격 {baseCounter(battle)}</p>
        </section>
        {effects.length > 0 && <section className="battle-effects" aria-label="이번 턴 효과">
          <h3>이번 턴 효과</h3>
          <ul>{effects.map(({ key, text, tone }) => <li key={key} data-tone={tone}>{text}</li>)}</ul>
        </section>}
        {reserve && <details>
          <summary>{reserve.name} · {battle.pilot.charge}/2 {plan.focus && '· 사용 예정'}</summary>
          <div>{reserve.effect} 관통탄에는 통하지 않으니 정밀 받기를 쓰세요.</div>
          <div>두 칸이 차면 {reserve.needs}와 함께 쓸 수 있고, 쓰면 모두 비워집니다.</div>
          <div>모으는 법: 정밀 받기가 아닌 카드로 막으면 +1, {reserve.refill} 시 +2. 쓴 턴에는 모이지 않습니다.</div>
          <small>{touch ? '정밀 받기 없이 막는 턴에는 맞췄을 때의 반격이 카드 중심에서 6, 바깥 칸에서 2 오릅니다.' : '정밀 받기 없이 막는 턴에는 패링 확률이 카드 중심에서 30%p, 이어 놓은 중심에서 40%p, 바깥 칸에서 10%p 오릅니다.'}</small>
        </details>}
        {axis && <details>
          <summary>{axis.name} · {axis.stacks}</summary>
          <div>{axis.text} 카드로 쌓고, 쓰는 카드가 한 번에 모두 쓴다. 전투가 끝나면 사라진다.</div>
        </details>}
        {echo && <p>{mastery.name} · {capstoneText(echo.key).replace('다음 턴', '이번 턴')}</p>}
        <details>
        <summary>손패와 기술 · 기력 {battle.energy - analysis.cost}/{battle.energy}</summary>
        {battle.fatigue && <DeckPile battle={battle} analysis={analysis} detailed />}
        <dl>
          {hand.map(({ source, def, cost, title }) => <div key={source}>
            <dt>{def.name} · 기력 {cost ?? def.cost}</dt><dd>{title ?? def.text}</dd>
          </div>)}
          {techniqueDef && <div><dt>{techniqueDef.name} · 기력 {techniqueDef.cost}</dt><dd>{techniqueReason ?? techniqueDef.text}</dd></div>}
          {mastery && <div><dt>{mastery.name} · 완성기</dt><dd>{masteryBlock ?? capstoneRule(mastery)}</dd></div>}
        </dl>
        </details>
        {!egoMode && <details>
          <summary>카드 놓는 법</summary>
          <p>방어 카드를 누르면 추천 부위에 놓입니다. 추천이 없거나 위치를 바꾸려면 몸 위의 부위나 공격 순번을 누르세요. 카드를 다시 누르면 회수합니다.</p>
          <p>직접 끌어 놓을 수도 있습니다. 숫자 키 1~9는 왼쪽 위부터 차례로 아홉 부위에 대응합니다.</p>
        </details>}
      </dialog>}
      {drill && comparison && <div className="melee-result" role="dialog" aria-modal="true" aria-label="다시 막은 결과">
        <h2>{ZONES[drill.zone].name} · {comparison.status}</h2>
        <p>이번 턴 체력 소모　{drill.total} → {comparison.taken}</p>
        <strong>{comparison.delta === 0 ? '이전과 같은 피해' : Math.abs(comparison.delta) + (comparison.delta > 0 ? '만큼 덜 다쳤다' : '만큼 더 다쳤다')}</strong>
        <div className="melee-end-actions">
          <button className="melee-go" type="button" onClick={drill.again}>같은 손패로 다시</button>
          <button type="button" onClick={onExit}>연습 마치기</button>
        </div>
      </div>}
      {result && !drill && !replay && <Result onDrill={onDrill} accord={accord} farewell={farewell} study={study} highlight={highlights.highlight} ego={egoMode} advice={egoMode && result === 'lost' ? orderAdvice(egoHistory.current, battle.player.fighter) : null} events={lastExchange.current?.events} onReplay={lastExchange.current ? replayLast : null} result={result} battle={battle} worst={largestHit.current} seed={seed}
        onRestart={retry ? restart : null} onExport={exportLog} nextStop={nextStop} onExit={onExit} exitLabel={exitLabel} onRoute={onRoute} routeLabel={typeof resultRouteLabel === 'function' ? resultRouteLabel(result) : resultRouteLabel} />}
      {ready && awaitingOrder && <OrderLesson battle={battle} rounds={lesson.rounds} trust={egoSync} order={egoOrder} actions={orderLesson} onMemory={setInMemory}
        onExit={onExit} exitLabel={exitLabel} onSound={cue => soundRef.current?.play(cue)} onOrder={(key) => {
          setEgoNote(null);
          setEgoBubble(null);
          setEgoOrder(key);
          setAnsweredTurn(battle.turn); // 공격은 방금 대화에서 읽었다
          setLesson(prev => ({ ...prev, running: true }));
        }} />}
      {guide && <GateGuide index={practice.index} fighter={fighter} guidance={guide} effects={effects} at={guideAt} />}
      {practice && planner}
      {practiceReport && <GatePracticeResult exitLabel={exitLabel} index={practice.index} fighter={fighter} report={practiceReport}
        onRetry={restart} onSkip={onExit} />}
      {!egoMode && markers.map((m) => (
        <button key={m.source} type="button" className="melee-marker"
          style={{ left: m.x, top: m.y }} onClick={() => removeCover(m.source)} aria-label={`${ZONES[m.zone].name}의 ${CARD_DEFS[m.kind].name} 빼기`} />
      ))}
      {labels.map((l) => (
        <span key={l.id} data-at={l.at} className={`melee-label t-${l.tone}`}
          style={l.at === 'mastery' && encounterAssets && !practice ? undefined : { left: l.x, top: l.y }}>{l.text}</span>
      ))}
      {drag && (
        <div className={`melee-ghost${drag.pinned ? ' is-pinned' : ''}`} style={{ left: drag.x, top: drag.y }}>
          {cardDefOf(battle, drag.source).name}
          {drag.zone != null && <b>{spotName(CARD_DEFS[kindOf(drag.source)].shape, drag.zone)}</b>}
          {drag.pinned && <DragVerdict battle={battle} analysis={analysis} change={change} />}
        </div>
      )}
    </div>
    </TouchContext.Provider>
  );
}

// Measure after the preview closes, when the mastery button has returned to its resting place.
const RESERVE_NOTE = {
  hero: '첫 일반 방어\n중심 패링 확정',
  liv: '첫 십자 중심\n패링 확정',
  sera: '첫 가로 가드\n기력 −1',
  karna: '모두 강반격\n반격 피해 +6',
  ines: '연결 중심\n반격 +6',
};

function UseResult({ root, stage, item, fighter }) {
  const note = item.source === 'focus' && RESERVE_NOTE[fighter];
  const line = useRef(null);
  useLayoutEffect(() => {
    const fit = () => {
      const board = root.current;
      if (!board || !line.current) return;
      const tools = board.querySelector('.melee-tools')?.getBoundingClientRect();
      const w = window.innerWidth, h = window.innerHeight;
      // Keep the confirmation on the rail of the button the player just
      // used. The centre of the hand is also the hero's leading foot.
      const rail = item.zone == null && tools && w > h && board.classList.contains('is-expedition');
      line.current.classList.toggle('is-rail', !!rail);
      if (rail) {
        const width = note ? Math.max(99, Math.min(148, tools.width)) : Math.max(62, Math.min(w * .19 - 10, w * .5 - .76 * h + 28, 172));
        line.current.classList.toggle('is-short', width < 118);
        const above = tools.top > h / 2;
        Object.assign(line.current.style, {
          bottom: above ? `${h - tools.top + 9}px` : 'auto',
          top: above ? 'auto' : `${tools.bottom + 7}px`,
          left: `${width / 2 + (note && w >= 800 ? tools.left : 6)}px`, maxWidth: `${width}px`,
        });
        return;
      }
      const top = board.querySelector('.melee-hand')?.getBoundingClientRect().top ?? window.innerHeight * .8;
      const neighbours = Array.from(board.querySelectorAll('.melee-mastery, .melee-technique, .melee-followup-state, .melee-error'),
        el => el.getBoundingClientRect()).filter(r => r.width && r.height && r.top < top);
      const left = Math.min(window.innerWidth, ...neighbours.map(r => r.left));
      // In landscape a low catch occupies the same strip as the old
      // centred confirmation. Use space outside the painted limbs instead.
      const actor = stage?.current;
      if (item.zone != null && actor && w > h) {
        const sockets = Array.from({ length: 9 }, (_, i) => actor.toClient(actor.zonePoint(i)).x);
        const room = Math.floor(Math.min(left, ...sockets) - Math.min(62, .07 * w) - 8);
        const width = Math.min(w * .28, 194, Math.max(76, room));
        const ceiling = tools && tools.top > h * .5 && tools.left < width + 8 ? Math.min(top, tools.top) : top;
        line.current.classList.add('is-short');
        Object.assign(line.current.style, {
          top: 'auto', bottom: `${h - ceiling + 8}px`, left: `${width / 2 + 6}px`, maxWidth: `${width}px`,
        });
        return;
      }
      const stack = left < 270 && (left < 145 || window.innerHeight > 690);
      const width = stack ? window.innerWidth : left;
      const edge = stack ? Math.min(top, ...neighbours.map(r => r.top)) : top;
      Object.assign(line.current.style, {
        top: 'auto', bottom: `${window.innerHeight - edge + 6}px`, left: `${width / 2}px`, maxWidth: `${width - 16}px`,
      });
      line.current.classList.toggle('is-short', width < 270);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [root, stage, item, note]);
  return <p className={`melee-use-pop${note ? ' is-focus' : ''}`} ref={line} aria-label={note || item.zone != null ? `${item.name} ${item.line}` : undefined}>
    <b>{item.name}</b> <span>{note || item.line}</span>
  </p>;
}

function ExchangeScore({ contact, received }) {
  const hits = received.filter(Boolean);
  let held = 0;
  for (const hit of hits) held = !hit.pierceGuard && !hit.playerDamage &&
    ['guard', 'parry'].includes(hit.kind) ? held + 1 : 0;
  const outcome = contact.pierceGuard ? '관통 완화' : contact.finisher ? '일섬'
    : (contact.exact ?? contact.precise) ? '정밀 패링' : CONTACT_LABEL[contact.kind];
  return <div className="exchange-score" aria-hidden="true">
    <div>{hits.map(hit => <i key={hit.shot} data-kind={hit.pierceGuard ? 'pierce' : hit.kind} />)}</div>
    <strong key={contact.shot}>{contact.ground ? '바닥' : ZONES[contact.zone].name}　{outcome}</strong>
    <small>{held >= 2 ? held + '합 연속 방어' : contact.playerDamage ? '체력 −' + contact.playerDamage : contact.shot + 1 + '번째 공격'}</small>
  </div>;
}

function TopBar({ battle, hp, lessonComplete, forecast, deal, analysis, onDetails, playing, received, fatigue, aim, aimOrder, onPlace, onAim, mood, result }) {
  const d = DISTANCES.indexOf(battle.distance);
  return (
    <div className="melee-top">
      <Hp side="hero" mood={mood} result={result} forecast={forecast} fatigue={fatigue} fighter={battle.player.fighter} name={battle.pilot?.vow ?? fighterFor(battle.player.fighter).name} hp={hp.player} max={battle.player.maxHp} />
      {lessonComplete ? <div aria-hidden="true" /> : <div className="melee-distance" aria-label={`거리 ${DISTANCE_LABEL[battle.distance]}`}>
        <span className="melee-turn">{battle.turn}턴</span>
        <ol className="battle-range" aria-label="접근 거리">
          {DISTANCES.map((k, i) => (
            <li key={k} aria-current={i === d ? 'step' : undefined} className={i === d ? 'is-now' : i < d ? 'is-past' : ''}>
              <span className={i === d ? undefined : 'battle-caption'}>{DISTANCE_LABEL[k]}</span>
            </li>
          ))}
        </ol>
        {analysis ? <VolleyStrip key={battle.turn} battle={battle} analysis={analysis} hp={hp}
          playing={playing} received={received} aim={aim} aimOrder={aimOrder} onPlace={onPlace} onAim={onAim} onDetails={onDetails} /> : <span className="melee-range-note">
          일반 {landedDamage(battle, false)} · 반격 {baseCounter(battle)}
        </span>}
        <EnemyRule intent={battle.intent} turn={battle.turn} playing={playing} place="top" />
      </div>}
      <Hp side="enemy" name={battle.intent?.adapted ? battle.enemy.name + ' · 수 읽기' : battle.enemy.name} hp={hp.enemy} max={battle.enemy.maxHp} aim={battle.enemy.aim} deal={deal}
        phase={battle.encounter?.tier === 'boss' ? battle.enemy.phase : null} rage={rageCountdown(battle)} />
    </div>
  );
}

/** 격앙 (가안 2026-12-16): the turns left before an expedition enemy adds a shot every turn, then the rage itself. */
function RageClock({ left }) {
  return left === 0
    ? <span className="melee-rage is-on" title="격앙 · 매 턴 빈 부위에 1발 추가">격앙 +1발</span>
    : <span className="melee-rage" title={`${left}턴 뒤 격앙 · 매 턴 빈 부위에 1발 추가`}>격앙까지 {left}턴</span>;
}

function Hp({ side, fighter, name, hp, max, aim, phase, rage = null, forecast, fatigue, deal, mood, result }) {
  const [ghost, setGhost] = useState(hp);
  useEffect(() => { const t = setTimeout(() => setGhost(hp), 380); return () => clearTimeout(t); }, [hp]);
  const pct = (v) => `${Math.max(0, (v / max) * 100)}%`;
  return (
    <div className={`melee-hp s-${side}${hp / max < 0.3 ? ' is-low' : ''}`} data-fatigue={fatigue?.damage}>
      {fighter && <MoodFace fighter={fighter} mood={mood ?? restingMood(hp, max, result)}><img className="melee-hp-face" src={fighterPortrait(fighter)} alt="" /></MoodFace>}
      <div className="melee-hp-name">
        {fighter ? <>
          <span className="battle-identity">{name}</span>
          <span className="battle-fatigue" role="status" aria-atomic="true">
            {fatigue && <>
              <BattleIcon name="deck" />덱을 다시 섞음 · 피로 −{fatigue.damage}
              <span className="battle-caption"> · 남은 체력 {fatigue.playerHp}</span>
            </>}
          </span>
        </> : name}
        {phase && <span className="melee-boss-phase">{phase}상</span>}{aim > 0 && <span className="melee-aim">조준 {'●'.repeat(aim)}{'○'.repeat(ARCHER.aimMax - aim)}</span>}{rage != null && <RageClock left={rage} />}
      </div>
      <div className="melee-hp-bar">
        <i className="ghost" style={{ width: pct(Math.max(hp, ghost)) }} />
        <i className="fill" style={{ width: pct(hp) }} />
        {forecast?.hurt > 0 && <i className="melee-pending-loss" aria-hidden="true"
          style={{ left: pct(hp - forecast.hurt), width: pct(Math.min(hp, forecast.hurt)) }} />}
        {deal?.max > 0 && <i className="melee-pending-deal" aria-hidden="true" style={{ left: pct(hp - deal.max), width: pct(deal.max) }} />}
        <span>{hp} / {max}</span>
      </div>
      {deal && <span className="melee-deal" data-kill={deal.kill ?? undefined} role="status">{dealText(deal)}</span>}
    </div>
  );
}

function techniqueCondition(kind, retreat) {
  if (kind === 'shadowStep') return '장판 전용';
  if (FOLLOWUP_ADVANCE[kind]) return retreat ? '적 후퇴 중' : '원·중거리 전용';
  return '밀착 전용';
}

function TechniqueButton({ fighter, def, mode, active, reason, retreat, onClick, onInspect }) {
  const painting = paintedCard(fighter, def.kind, mode);
  return <button type="button" className={`melee-technique k-${def.kind}${def.plus ? ' is-plus' : ''}`}
    aria-pressed={active} aria-disabled={Boolean(reason)} aria-label={`전용기 ${def.name} · 기력 ${def.cost}${reason ? ` · ${reason}` : ''}`}
    onFocus={onInspect} onPointerDown={onInspect}
    title={reason ?? def.text} onClick={reason ? undefined : onClick}>
    {painting
      ? <img src={painting} className="melee-technique-cel" style={cardLook(fighter, def.kind, mode)} alt="" draggable={false} />
      : <DoctrineCel fighter={fighter} kind={mode ? def.kind + '-' + mode : def.kind} mastery={!!mode} className="melee-technique-cel" />}
    <strong>{def.name}</strong>
    <b>{def.cost}</b>
    {reason && <small>{techniqueCondition(def.kind, retreat)}</small>}
  </button>;
}

function Card({ teach, token, fighter, distance, kind, mode, def, source, onInspect, used, strikeOrder, selected, onPointerDown, onClick, basic, toggle, danger, disabled, title, loan, cost = def.cost }) {
  const painting = paintedCard(fighter, kind, mode);
  const art = painting ?? (def.role === 'followup' ? null : cardIllustration(fighter, kind));
  // Show fixed damage at this distance. Conditional strikes keep their risk/axis tags.
  // A guard card already shows its shape in this corner; name only what it adds.
  const roles = depthRoles(def).filter(role => role !== '방어');
  const fixedStrike = def.strike && roles.length === 1;
  return (
    <button type="button" disabled={disabled} aria-describedby={teach ? 'gate-step' : undefined} title={title ?? undefined} className={`melee-card k-${kind}${def.strike ? ' is-strike' : ''}${def.exhaust ? ' is-exhaust' : ''}${used ? ' is-used' : ''}${selected ? ' is-selected' : ''}${basic ? ' is-basic' : ''}${danger ? ' is-danger' : ''}${def.plus ? ' is-plus' : ''}`}
      onFocus={onInspect}
      onPointerDown={(event) => { onInspect?.(); onPointerDown?.(event); }}
      onClick={onClick} aria-pressed={toggle || def.strike ? !!used : onPointerDown ? !!selected : undefined}
      aria-description={strikeOrder ? `베기 순서 ${strikeOrder}번째` : undefined} data-source={source}>
      <span className="melee-cost">{cost}</span>
      {used && (strikeOrder
        ? <span className="melee-card-on is-ordered" aria-hidden="true">{strikeOrder}</span>
        : <span className="melee-card-on" aria-label={toggle ? '예약' : '장착'}>✓</span>)}
      {token ? <span className="melee-carry">{token}</span> : loan && <span className="melee-card-loan">대여</span>}
      <strong>{def.name}</strong>
      {def.depth && (fixedStrike
        ? <span className="melee-card-role"><span className="role-tag"><Glyph name={ROLE_GLYPH.베기} /><span className="battle-caption">베기 </span>{def.strike[distance]}</span></span>
        : <RoleTags className="melee-card-role" roles={roles.slice(0, 2)} />)}
      {art && <img className="melee-card-art" data-painting={painting ? true : undefined} style={painting && cardLook(fighter, kind, mode)} src={art} alt="" draggable={false} />}
      {!art && def.role === 'followup' && <DoctrineCel fighter={fighter} kind={mode ? kind + '-' + mode : kind} mastery={!!mode} className="melee-card-cel" />}
      {kind === 'evade' && <span className="melee-evade-mark" aria-hidden="true" />}
      <CardShape shape={def.shape} extraZone={def.extraZone} />
      <small>{def.text}</small>
    </button>
  );
}

/**
 * The draw pile: how many cards are left, and the 지침 (화면 이름: 피로) cost when it runs out before the next draw
 * (가안 — the deck is reshuffled at a growing cost, so a long fight wears the run down).
 */
function DeckPile({ battle, analysis, hand, detailed = false }) {
  const left = battle.deck.length;
  const { damage, mayAvoid } = nextDrawPreview(battle, analysis);
  const caution = damage > 0 ? mayAvoid ? `준비 카드가 발동하지 않으면 덱을 다시 섞고 피로로 체력 −${damage}` : `다음 턴에 덱을 다시 섞고 피로로 체력 −${damage}` : '';
  const gone = battle.exhausted?.length ?? 0;
  if (detailed) return <p>덱 {left}장 남음{gone > 0 && ` · 소모 ${gone}장`}{caution && ' · ' + caution}</p>;
  return (
    <DeckReader battle={battle} hand={hand} caution={caution} className={`melee-pile${damage > 0 ? ' is-tired' : ''}`}
      label={`덱 ${left}장 남음${caution ? `, ${caution}` : ''} · 카드 보기`}>
      <BattleIcon name="deck" /><b>{left}</b>
      {caution && <em>섞기{mayAvoid && '?'} −{damage}</em>}
    </DeckReader>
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

function Result({ result, onDrill, accord, farewell, study, highlight, ego, advice, battle, events, worst, seed, onRestart, onExport, nextStop, onRoute, routeLabel, onReplay, onExit, exitLabel }) {
  const actions = useRef(null);
  useEffect(() => {
    actions.current?.querySelector('.melee-go')?.focus({ preventScroll: true });
  }, []);
  const s = battle.stats;
  const recap = useMemo(() => result === 'lost' ? describeDefeat(worst) : null, [result, worst]);
  return (
    <div className={`melee-result r-${result}`} role="dialog" aria-modal="true" aria-label={result === 'won' ? '승리' : '패배'}>
      <KeyFigure className="result-figure" fighter={battle.player.fighter} view={result === 'won' ? 'win' : 'lose'} />
      <h2>{result === 'won' ? (!s.hits ? '무피격 승리' : onRoute ? '전투 승리' : '관문 돌파') : '쓰러졌다'}</h2>
      {study && <strong>기억 속 연습 · 원정 기록은 그대로입니다</strong>}
      {accord && <strong className="accord-receipt">마지막 합일　“{accord.call}”　“{accord.reply}”</strong>}
      {farewell && <p className="return-reply"><img src={fighterPortrait(battle.player.fighter)} alt="" />
        <Speech who={battle.player.fighter}>{farewell}</Speech></p>}
      {result === 'won' && <WinningExchange events={events} />}
      <p className="melee-end-stats">{[s.turns + '턴', s.parries && '패링 ' + s.parries, s.guards && '막기 ' + s.guards,
        s.evades && '회피 ' + s.evades, s.hits && '피격 ' + s.hits, s.finishers && '일섬 ' + s.finishers,
        s.fatigue && `피로로 체력 −${s.fatigue}`, s.hpPaid && `카드 비용으로 체력 −${s.hpPaid}`].filter(Boolean).join(' · ')}</p>
      {advice && <section className="melee-defeat-recap" aria-label="지시 복기">
        <h3>놓친 말</h3>
        <p><strong>{advice.habit} · {advice.turns}턴</strong> {advice.does}</p>
        <p>다음에는 이런 공격이 오면 <strong>‘{advice.order}’</strong>{advice.rule && ` · 거절 조건: ${advice.rule}`}</p>
      </section>}
      {recap && <section className="melee-defeat-recap" aria-label="전투 복기">
        <h3>가장 아팠던 턴</h3>
        <p><strong>{recap.turn}턴 {recap.number}번째 · {recap.zone}</strong> {recap.label} · 체력 −{recap.lost}</p>
        <p>{ego ? (battle.player.fighter === 'liv' ? '리브가 고른 방어' : '검사가 고른 방어') : '놓은 방어'} · {recap.defence}</p>
        {ego ? <p>덱에 담아 두면 좋은 방어 · {recap.needed}</p>
          : <p>{recap.alternative ? <>그때의 다른 선택 · {recap.alternative}</> : <>다음에 필요한 커버 · {recap.needed}</>}</p>}
      </section>}
      {result === 'won' && nextStop && <strong className="melee-next-stop">다음 · {nextStop}</strong>}
      <div className="melee-end-actions" ref={actions}>
        {onRestart && (!onRoute || result === 'lost') && <button type="button" className="melee-go" onClick={onRestart}>다시</button>}
        {onRoute && <button type="button" className={result === 'won' || !onRestart ? 'melee-go' : undefined} onClick={() => onRoute(result === 'won', battle)}>{routeLabel ?? (result === 'won' ? '경로 계속' : onRestart ? '지도로 돌아가기' : '원정 결과 보기')}</button>}
        {!onRoute && onExit && <button type="button" className={!onRestart ? 'melee-go' : undefined} onClick={onExit}>{exitLabel}</button>}
        <HighlightButton highlight={highlight} />
        {recap && onDrill && <button type="button" onClick={onDrill}>이 턴 다시 막기</button>}
        {onReplay && <button type="button" onClick={onReplay}>다시 보기</button>}
        <button className="melee-log" type="button" title={`기록 저장 · 시드 ${seed}`} onClick={onExport}>
          <BattleIcon name="save" /><span className="battle-caption">기록 저장</span>
        </button>
      </div>
    </div>
  );
}
