import React, { useEffect, useRef, useState } from 'react';
import { recordAlpha } from '../alpha.js';
import { ZONES } from '../engine/zones.js';
import { createPortal } from 'react-dom';
import { captureExchange, highlightMoment } from './highlight.js';
import { highlightSlot } from './highlight-store.js';
import './highlights.css';

const listeners = new Set();
const empty = () => ({ rank: 0, best: null, active: null });

export function useHighlights({ fighter, enabled }) {
  const session = useRef(empty());
  const [highlight, setHighlight] = useState(null);
  function clear() {
    session.current.active?.cancel();
    session.current = empty();
  }
  function reset() { clear(); setHighlight(null); }
  useEffect(() => {
    setHighlight(null);
    return clear;
  }, [fighter, enabled]);

  function begin(st, exchange) {
    if (!enabled || session.current.active || (fighter !== 'hero' && fighter !== 'liv')) return;
    const round = session.current;
    let capture, moment;
    try {
      moment = highlightMoment(exchange);
      if (moment?.fighter === fighter && moment.rank > round.rank) {
        capture = captureExchange(st, moment);
        round.active = capture;
      }
    } catch { /* Media failures must never block a turn. */ }

    let ended = false;
    // truth: 손으로 패링한 턴의 실제 결과. 모두 맞춘 턴으로 준비해 두고, 끝난 뒤 실제 결과로 다시 매긴다
    return (truth) => {
      if (ended || round !== session.current) return;
      ended = true;
      if (capture) {
        if (truth) moment = highlightMoment(truth);
        capture.finish(!!truth && !(moment?.rank > round.rank), truth && moment);
        round.active = null;
        const real = truth && moment;
        round.best = Promise.all([round.best, capture.done]).then(([old, shot]) => {
          // 녹화가 먼저 끝났더라도 이름과 등급은 실제 결과를 따른다
          const candidate = shot && truth ? real && { ...shot, ...real } : shot;
          if (!candidate || old?.rank >= candidate.rank) return old;
          round.rank = candidate.rank;
          return candidate;
        });
      }
      // An earned set piece can be viewed in the next planning pause. For
      // ordinary exchanges wait for the result. Never replace a better turn.
      const endedFight = ['won', 'lost'].includes((truth?.state ?? exchange.state).phase);
      if (!round.best || !(endedFight || (capture && moment?.keepsake))) return;
      const time = Date.now();
      round.best.then(async best => {
        if (!best || (!endedFight && best.turn !== moment?.turn)) return;
        const clip = { ...best, time, ego:!!exchange.order };
        recordAlpha(clip.ego, clip.movie ? 'movie' : 'still', fighter);
        if (session.current === round) setHighlight(clip);
        const saved = await highlightSlot(fighter, clip);
        if (saved) listeners.forEach(receive => receive(saved));
        else if (session.current === round) setHighlight({ ...clip, transient: true });
      });
    };
  }

  return { begin, reset, highlight };
}

function useURL(blob) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!blob || !URL.createObjectURL) return;
    const url = URL.createObjectURL(blob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return src;
}

function fileFor(blob, fighter) {
  if (!blob) return null;
  try {
    const ext = { 'video/webm': 'webm', 'video/mp4': 'mp4', 'image/png': 'png' }[blob.type];
    if (ext) return new File([blob], 'melee-' + fighter + '.' + ext, { type: blob.type });
  } catch { /* The download link still works. */ }
  return null;
}

function shareable(clip, still) {
  if (!navigator.share || !navigator.canShare) return null;
  for (const blob of [!still && clip.movie, clip.image]) {
    const file = fileFor(blob, clip.fighter);
    try { if (file && navigator.canShare({ files: [file] })) return file; }
    catch { /* Some share targets accept an image only. */ }
  }
  return null;
}

// The nine stamps in a full-size portrait shrink to 8px on a phone.
function ParryOrder({ marks, zones }) {
  if (!zones || zones.length < 6 || marks?.length !== zones.length ||
      !zones.every((zone, i) => ZONES[zone] && marks[i] === '패링')) return null;
  return <ol className="highlight-order" aria-label="패링 순서">
    {zones.map((zone, i) => <li key={i}><span>{i + 1}</span>{ZONES[zone].short}</li>)}
  </ol>;
}

function HighlightCard({ clip, onClose }) {
  const dialog = useRef(null);
  const movie = useURL(clip.movie);
  const image = useURL(clip.image);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(false);
  const still = photo || failed || !clip.movie;
  const sharing = shareable(clip, still);
  const download = fileFor(still ? clip.image : clip.movie, clip.fighter);
  const source = still ? image : movie;

  useEffect(() => {
    const node = dialog.current;
    if (node.showModal) node.showModal();
    else node.open = true;
    return () => node.close?.();
  }, []);

  async function share() {
    setMessage('');
    if (!sharing || busy) return;
    setBusy(true);
    recordAlpha(clip.ego, 'share');
    try {
      await navigator.share({ files: [sharing], title: clip.name + ' · ' + clip.title });
      recordAlpha(clip.ego, 'shared');
      setMessage('기기의 공유 기능에 전달했어요.');
    } catch (error) {
      const cancelled = error?.name === 'AbortError';
      recordAlpha(clip.ego, cancelled ? 'cancel' : 'error');
      setMessage(cancelled ? '공유를 취소했어요.' : '공유할 수 없어요. 파일로 저장해 주세요.');
    } finally { setBusy(false); }
  }

  return createPortal(
    <dialog ref={dialog} className="highlight-card" data-fighter={clip.fighter} aria-label={clip.name + '의 명장면'}
      onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => event.stopPropagation()}>
      <div className="highlight-layout">
        <figure data-photo={still || undefined}>
          {!still && movie
            ? <video playsInline muted controls autoPlay={!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
              src={movie} poster={image ?? undefined} aria-label={clip.title} onError={() => setFailed(true)} />
            : image && <img src={image} alt={clip.title} />}
        </figure>
        <section>
          <small>{clip.name}　·　{clip.turn}턴</small>
          <h2>{clip.title}</h2>
          <p>{clip.enemy}{clip.detail && ' · ' + clip.detail}</p>
          <ParryOrder marks={clip.marks} zones={clip.zones} />
          <div className="highlight-actions">
            {source && <a href={source} onClick={() => recordAlpha(clip.ego, 'download')} download={download?.name ?? 'melee'}>{still ? '사진 저장' : '영상 저장'}</a>}
            {!failed && movie && image && <button type="button" disabled={busy}
              onClick={() => { setPhoto(!photo); setMessage(''); }}>{photo ? '영상 보기' : '사진 보기'}</button>}
            {sharing && <button type="button" disabled={busy} onClick={share}>{sharing.type === 'image/png' ? '사진 공유' : '영상 공유'}</button>}
            <button type="button" onClick={onClose}>닫기</button>
          </div>
          <p role="status">{message || (clip.transient ? '이 화면에서만 볼 수 있어요.' : '이 기기에 인물별로 최근 한 편만 남아요.')}</p>
        </section>
      </div>
    </dialog>, document.body,
  );
}

export function HighlightButton({ highlight, past = false }) {
  const [opened, setOpened] = useState(false);
  if (!highlight) return null;
  return <>
    <button type="button" className={past ? 'highlight-shelf' : 'highlight-open'} aria-haspopup="dialog"
      onClick={() => setOpened(true)}>{past ? '지난 명장면' : '명장면'}</button>
    {opened && <HighlightCard key={highlight.time} clip={highlight} onClose={() => setOpened(false)} />}
  </>;
}

export function HighlightShelf({ fighter }) {
  const [highlight, setHighlight] = useState(null);
  useEffect(() => {
    if (fighter !== 'hero' && fighter !== 'liv') return;
    let current = true;
    const receive = clip => {
      if (current && clip?.fighter === fighter) {
        setHighlight(prev => prev?.fighter === fighter && prev.time > clip.time ? prev : clip);
      }
    };
    listeners.add(receive);
    highlightSlot(fighter).then(receive);
    return () => { current = false; listeners.delete(receive); };
  }, [fighter]);
  return highlight && highlight.fighter === fighter ? <HighlightButton key={fighter} highlight={highlight} past /> : null;
}
