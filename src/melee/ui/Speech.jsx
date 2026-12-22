import React, { useLayoutEffect, useRef } from 'react';
import { replyGap, speechScore } from './speech-score.js';
import './speech.css';

// Paint over the original, intact Korean text. No live-region rewrites,
// duplicated copy, per-letter elements or changes to line breaking.
const playing = new WeakMap();
const scopeOf = el => el.closest('[data-recital], details') ?? el;
const linesIn = scope => scope.matches('[data-speech]') ? [scope] : scope.querySelectorAll('[data-speech]');

export function finishSpeech(target) {
  const line = target?.closest('[data-speech], [data-recital]');
  if (!line) return false;
  let handled = false;
  const scope = scopeOf(line);
  for (const node of linesIn(scope)) {
    if (scopeOf(node) !== scope) continue;
    const cue = playing.get(node);
    if (!cue) continue;
    cue.stop(true);
    handled = true;
  }
  return handled;
}

// One registry entry per treatment, shared by simultaneous speakers.
// A line owns only its own ranges and cannot clear another modal's text.
function mark(name, range) {
  const registry = CSS.highlights;
  const key = 'melee-' + name;
  let ink = registry.get(key);
  if (!ink) { ink = new Highlight(); registry.set(key, ink); }
  ink.add(range);
  return () => {
    ink.delete(range);
    if (!ink.size && registry.get(key) === ink) registry.delete(key);
  };
}

function rangesFor(root) {
  const parts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.length) parts.push({ node, offset });
    offset += node.length;
  }
  return (start, end) => {
    const a = parts.findLast(p => p.offset <= start);
    const b = parts.findLast(p => p.offset < end);
    return new StaticRange({
      startContainer:a.node, startOffset:start-a.offset, endContainer:b.node, endOffset:end-b.offset,
    });
  };
}

function startLine(el, text, who, delay, live, compact) {
  const caption = who === 'stage';
  if (!text || !globalThis.matchMedia || !Array.prototype.findLast) return;
  if (!caption && (!globalThis.CSS?.highlights || typeof Highlight !== 'function' ||
      typeof StaticRange !== 'function')) return;
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), print');
  if (still.matches) return;
  // A stage direction arrives as a single silent caption, in the same
  // queue as speech. A tap reveals it too, without playing a second clock.
  const beats = caption ? [{ at:0, start:0, end:text.length }] : speechScore(text, who, live || compact);
  if (!beats.length) return;

  const now = performance.now();
  let start = now + delay;
  const scope = scopeOf(el);
  for (const line of linesIn(scope)) {
    if (scopeOf(line) !== scope) continue;
    if (line === el) break;
    const prev = playing.get(line);
    if (prev) start = Math.max(start, prev.replyAt);
  }
  const voice = el.closest('.story-voice');
  if (voice) voice.style.setProperty('--voice-delay', Math.round(start-now) + 'ms');
  const range = rangesFor(el);
  const marks = [];
  let frame, last = -2;
  function clear() { while (marks.length) marks.pop()(); }
  function stop(revealed = false) {
    cancelAnimationFrame(frame);
    still.removeEventListener('change', stop);
    clear();
    playing.delete(el);
    delete el.dataset.voicing;
    delete el.dataset.waiting;
    if (revealed === true) {
      // End only entrance fades on this line. Keep scenery and gameplay moving.
      const ink = el.closest('.gate-thought, .world-cut-line, .gate-voice') ?? voice ?? el;
      for (const a of ink.getAnimations({ subtree:true })) {
        if (['speak-ink','catch-light','gate-speak','gate-caption-in','world-cut-line'].includes(a.animationName)) a.finish();
      }
    }
    voice?.style.removeProperty('--voice-delay');
  }
  function tick(t) {
    const elapsed = t - start;
    if (elapsed >= beats.at(-1).at + (live ? 85 : 175) || !el.isConnected) { stop(); return; }
    const index = beats.findLastIndex(b => b.at <= elapsed);
    const beat = beats[index];
    const lit = !caption && beat && elapsed-beat.at < (beat.knock ? 202 : live ? 85 : 148);
    const state = (index + 1) * 2 + Number(!!lit);
    if (last !== state) {
      clear();
      if (beat && el.hasAttribute('data-waiting')) delete el.dataset.waiting;
      const end = beat?.end ?? 0;
      if (!caption && !live && end < text.length) marks.push(mark('unsaid',range(end,text.length)));
      if (lit && (live || beat.strong || who === 'whisper' || who === 'inner')) {
        if (index && beat.strong && !beat.knock) marks.push(mark('echo',range(beats[index-1].start,beat.start)));
        marks.push(mark(beat.strong ? 'stress' : 'syllable',range(beat.start,beat.end)));
      }
      last = state;
    }
    frame = requestAnimationFrame(tick);
  }
  playing.set(el,{ replyAt:start + beats.at(-1).at + replyGap(text), stop });
  if (!live && start > now) el.dataset.waiting = '';
  el.dataset.voicing = live ? 'live' : 'voice';
  still.addEventListener('change', stop);
  tick(now);
  return stop;
}

// A folded letter is silent. Replay it on each deliberate opening.
function attach(el, text, who, delay, live, compact) {
  const play = () => startLine(el, text, who, delay, live, compact);
  const fold = el.closest('details');
  if (!fold) return play();
  let stop;
  function toggle() {
    if (fold.open) stop ??= play();
    else { stop?.(); stop = null; }
  }
  toggle();
  fold.addEventListener('toggle', toggle);
  return () => { fold.removeEventListener('toggle', toggle); stop?.(); };
}

export function Speech({ as: Tag = 'span', who, live = false, compact = false, delay = 0, children, ...props }) {
  const ref = useRef(null);
  const current = useRef(null);
  // An unrelated portrait resize, mute toggle or hover must not replay a line.
  useLayoutEffect(() => {
    const el = ref.current;
    const text = el.textContent;
    const old = current.current;
    if (old && old.el === el && old.text === text && old.who === who && old.delay === delay && old.live === live && old.compact === compact) return;
    old?.stop?.();
    current.current = { el, text, who, delay, live, compact, stop:attach(el, text, who, delay, live, compact) };
  });
  useLayoutEffect(() => () => {
    current.current?.stop?.();
    current.current = null;
  }, []);
  return <Tag {...props} ref={ref} data-speech={who ?? 'unseen'} onClick={live ? undefined : e => {
    if (finishSpeech(e.currentTarget)) e.stopPropagation();
  }}>{children}</Tag>;
}
