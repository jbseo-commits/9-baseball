// The entry screen. Behind the title a demo bout plays itself on the real stage (the bot plans, the stage plays the
// turn, no HUD, no sound), and every few turns the scene cuts to another battlefield: the ruined gate first, then the
// expedition's new escarpment, foundry and salt road with one of their own enemies. The menu leads to the
// expedition map (or continues it), the gate duel, or a fresh start.

import React, { useEffect, useRef, useState } from 'react';
import { commitTurn, createBattle } from '../engine/index.js';
import { STRATEGIES } from '../engine/bots.js';
import { compileTurn } from '../stage/timeline.js';
import { ENEMIES, REGIONS } from '../campaign/route.js';
import { getSound, newSeed } from './App.jsx';

const BACKDROP_NAME = { gate: '폐허 관문', high: '바람깎이 벼랑', kiln: '가라앉은 주물터', grave: '염풍 갯벌' };
const TURNS_PER_BOUT = 4;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** The bouts the title cycles through: the gate archer, then one enemy (not a boss) from each new battlefield. */
function showcase() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const bouts = [{ backdrop: 'gate', enemy: null, place: BACKDROP_NAME.gate, foe: '관문의 사수' }];
  for (const backdrop of ['high', 'kiln', 'grave']) {
    const regions = REGIONS.filter((r) => r.backdrop === backdrop);
    const region = pick(regions);
    const id = pick(region.rows.slice(0, 3).flat());
    bouts.push({ backdrop, enemy: id, place: region.zone, foe: ENEMIES[id].name });
  }
  return bouts;
}

export default function Title({ route, regions, onExpedition, onDuel, onReset }) {
  const rootRef = useRef(null);
  const hostRef = useRef(null);
  const logoRef = useRef(null);
  const [curtain, setCurtain] = useState(true); // black until the first bout is on screen
  const [caption, setCaption] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const cleared = Math.min(route.region, regions);
  const started = cleared > 0 || Object.keys(route.victories).length > 0;

  // the same 1440x810 board fit as the battle screen
  useEffect(() => {
    // a tall screen leaves dark space around the board: the logo moves up into it, larger, and on a portrait phone the
    // scene drops to sit between the logo and the menu with equal gaps (the stage box starts under the logo)
    const fit = () => {
      const el = hostRef.current;
      const root = rootRef.current;
      if (!el || !root) return;
      const portrait = matchMedia('(orientation: portrait)').matches;
      // layout boxes, not getBoundingClientRect: an entry animation may be scaling the stage at mount
      const bottom = el.offsetTop + el.clientHeight; // where the stage box ends (the menu below it)
      const s = Math.min(el.clientWidth / 1440, bottom / 810);
      const spare = bottom - 810 * s;
      const margin = 16;
      const logoH = logoRef.current?.offsetHeight || 300;
      // fits the spare height and the screen width (the widest line, the second title line, is ~860 board units)
      const k = Math.min(1.6, (spare - 3 * margin) / (logoH * s), (0.94 * el.clientWidth) / s / 860);
      const out = k >= 0.95;
      let lift = 0;
      let boardTop = spare / 2;
      if (out) {
        const logo = logoH * k * s;
        if (portrait) {
          lift = margin + logo;
          boardTop = lift + (spare - margin - logo) / 2;
        }
        root.style.setProperty('--logo-k', k.toFixed(3));
        root.style.setProperty('--logo-y', `${((margin - boardTop) / s).toFixed(1)}px`);
      }
      root.dataset.logo = out ? 'out' : 'in';
      root.style.setProperty('--title-top', `${lift.toFixed(1)}px`);
      root.style.setProperty('--s', String(s));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // the attract loop
  useEffect(() => {
    let alive = true;
    let stage = null;
    const reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    (async () => {
      const [{ MeleeStage }, { loadEncounter }] = await Promise.all([import('../stage/stage.js'), import('../art/encounter-assets.js')]);
      const bouts = showcase();
      let failures = 0;
      for (let n = 0; alive; n++) {
        const bout = bouts[n % bouts.length];
        let next = null;
        try {
          const assets = bout.enemy ? await loadEncounter(bout.enemy, bout.backdrop) : null;
          if (!alive) return;
          next = new MeleeStage(hostRef.current, { sound: null, reducedMotion, encounterAssets: assets, haptics: false });
          await next.init();
          if (!alive) { next.destroy(); return; }
          stage?.destroy();
          stage = next;
          next = null;
          let state = createBattle(newSeed(), { encounter: assets?.encounter });
          stage.showState(state);
          stage.camera.cur = stage.cameraTarget('action');
          stage.camera.mode = 'action';
          setCaption(bout);
          setCurtain(false);
          for (let turn = 0; turn < TURNS_PER_BOUT && alive && state.phase === 'plan'; turn++) {
            await wait(turn === 0 ? 900 : 450);
            if (!alive) return;
            const { state: after, events } = commitTurn(state, STRATEGIES.greedy(state));
            const script = compileTurn(events, { reducedMotion, retreatLabel: '' });
            // the title keeps the two-shot: no push-in on the hero between turns, no planning beats
            script.cues = script.cues.filter((c) => !(c.type === 'camera' && c.mode === 'plan') && c.type !== 'label');
            await stage.play(script);
            state = after;
          }
          await wait(state.phase === 'plan' ? 500 : 1600);
          if (!alive) return;
          setCurtain(true);
          await wait(520);
          failures = 0;
        } catch (err) {
          // a stage that failed to start gives its canvas and GL context back; after a few failures in a row
          // (offline, art missing) the title stays on its dark backdrop instead of retrying forever
          if (next && next !== stage) { try { next.destroy(); } catch { /* half-built: nothing more to free */ } }
          console.error(err);
          if (++failures >= 3) return;
          await wait(1000 * failures);
        }
      }
    })();
    return () => { alive = false; stage?.destroy(); };
  }, []);

  const go = (fn) => () => { const s = getSound(); s.unlock(); s.play('confirm'); fn(); };
  const reset = () => {
    const s = getSound();
    s.unlock();
    if (!confirmReset) { s.play('ui'); setConfirmReset(true); return; }
    s.play('confirm');
    setConfirmReset(false);
    onReset();
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) go(onExpedition)(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={rootRef} className="melee-root melee-title">
      <div className="melee-stage" ref={hostRef} />
      <div className={`title-curtain${curtain ? ' is-on' : ''}`} aria-hidden="true" />
      <div className="melee-frame-wrap">
        <div className="melee-frame title-frame">
          <div className="title-shade" aria-hidden="true" />
          <header className="title-logo" ref={logoRef}>
            <p className="title-kicker">근접 전투 미리보기</p>
            <h1>
              <span className="title-l1">원딜밖에 없는 세계에</span>
              <span className="title-l2">근딜로 환생했다</span>
            </h1>
            <i className="title-slash" aria-hidden="true" />
            <p className="title-tag">날아오는 것을 읽고, 막고, 벤다.</p>
          </header>
          {caption && (
            <p className="title-place" key={caption.place + caption.foe}>
              <span>전장</span>{caption.place}<em>·</em>{caption.foe}
            </p>
          )}
          <p className="title-foot">미리보기 · 가안 수치 · 적 80종 · 전장 4곳</p>
        </div>
      </div>
      <div className="title-menu-wrap">
        <nav className="title-menu" aria-label="시작 메뉴">
          <button type="button" className="title-btn is-primary" onClick={go(onExpedition)} autoFocus>
            <b>{started ? '원정 이어하기' : '원정 시작'}</b>
            <small>잿빛 국경 · 봉쇄 돌파 {cleared} / {regions}</small>
          </button>
          <button type="button" className="title-btn" onClick={go(onDuel)}>
            <b>관문 결투</b>
            <small>관문의 사수 · 연습</small>
          </button>
          {started && (
            <button type="button" className={`title-btn is-quiet${confirmReset ? ' is-warn' : ''}`} onClick={reset} onBlur={() => setConfirmReset(false)}>
              <b>{confirmReset ? '한 번 더 누르면 지움' : '처음부터'}</b>
              <small>{confirmReset ? '원정 기록이 사라집니다' : '원정 기록 지우기'}</small>
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}
