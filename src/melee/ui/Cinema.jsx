import React, { useCallback, useEffect, useRef, useState } from 'react';
import { filmFor, rememberFilm } from '../art/cinema.js';
import './cinema.css';

/** 컷신 하나를 미리 받아 둔다. 다 받지 못했으면 null이고, 그 전투는 지금까지의 일섬으로 끝난다. */
export function useFilm(fighter, enemy, enabled) {
  const [film, setFilm] = useState(null);
  const [turn, setTurn] = useState(0); // 한 번 본 뒤에는 편집판을 다시 받는다
  useEffect(() => {
    setFilm(null);
    const next = enabled && !globalThis.navigator?.connection?.saveData ? filmFor(fighter, enemy) : null;
    if (!next?.url || !document.createElement('video').canPlayType?.('video/mp4; codecs="avc1.64001f"')) return undefined;
    const stop = new AbortController();
    let local;
    const timer = setTimeout(() => { // 전투 그림이 먼저다
      fetch(next.url, { signal: stop.signal }).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status))).then(blob => {
        if (stop.signal.aborted) return;
        local = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
        setFilm({ ...next, src: local });
      }).catch(() => { /* 컷신이 없어도 전투는 이어진다 */ });
    }, 1500);
    return () => { clearTimeout(timer); stop.abort(); if (local) URL.revokeObjectURL(local); };
  }, [fighter, enemy, enabled, turn]);
  const watched = useCallback(id => { rememberFilm(id); }, []);
  return { film, watched, renew: useCallback(() => setTurn(n => n + 1), []) };
}

/** 화면 전체의 컷신. 누르거나 아무 글쇠나 누르면 넘어간다. 멈추거나 막혀도 반드시 끝난다. */
export function Cinema({ film, speed = 1, sound, fighter, onEnd }) {
  const video = useRef(null), glow = useRef(null), done = useRef(false);
  const [leaving, setLeaving] = useState(false), [ready, setReady] = useState(false);
  const finish = useRef(() => {});
  finish.current = () => {
    if (done.current) return;
    done.current = true;
    setLeaving(true);
    video.current?.pause();
    setTimeout(onEnd, 130);
  };
  useEffect(() => {
    const el = video.current, end = () => finish.current(), cues = [...film.sounds];
    let guard = setTimeout(end, 2500), frame;
    el.playbackRate = speed;
    const light = glow.current?.getContext?.('2d');
    const playing = () => {
      setReady(true); clearTimeout(guard); guard = setTimeout(end, (el.duration || 8) * 1000 / speed + 2500); };
    const tick = () => {
      // 영상의 양 끝만 아주 작게 옮겨 그려 화면 끝까지 늘린다: 빛과 속도선이 밖으로 이어진다
      if (light && el.readyState > 1) {
        const { videoWidth: w, videoHeight: h } = el, wide = innerWidth > innerHeight, strip = .09;
        for (const far of [0, 1]) {
          if (wide) light.drawImage(el, far * w * (1 - strip), 0, w * strip, h, far * 12, 0, 12, 24);
          else light.drawImage(el, 0, far * h * (1 - strip), w, h * strip, 0, far * 12, 24, 12);
        }
      }
      while (cues.length && el.currentTime >= cues[0][0]) sound?.play(cues.shift()[1], { fighter });
      frame = requestAnimationFrame(tick);
    };
    const wake = () => { if (!document.hidden && !done.current) el.play()?.catch(end); };
    el.addEventListener('playing', playing, { once: true });
    el.addEventListener('ended', end);
    el.addEventListener('error', end);
    window.addEventListener('keydown', end);
    document.addEventListener('visibilitychange', wake);
    try { el.play()?.catch(end); } catch { end(); }
    frame = requestAnimationFrame(tick);
    return () => {
      clearTimeout(guard); cancelAnimationFrame(frame);
      el.removeEventListener('ended', end); el.removeEventListener('error', end);
      window.removeEventListener('keydown', end); document.removeEventListener('visibilitychange', wake);
    };
  }, [film]);
  return (
    <div className="melee-cinema" data-leaving={leaving || undefined} data-ready={ready || undefined} data-film={film.id} style={{ '--film-back': film.back }}
      onPointerDown={e => { e.preventDefault(); e.stopPropagation(); finish.current(); }}>
      <canvas ref={glow} className="melee-cinema-glow" width={24} height={24} aria-hidden="true" />
      <div className="melee-cinema-frame"><video ref={video} src={film.src} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" /></div>
      <button type="button" className="melee-cinema-skip" onClick={() => finish.current()}>넘기기</button>
    </div>
  );
}
