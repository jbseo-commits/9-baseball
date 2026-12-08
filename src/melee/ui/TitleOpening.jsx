import React, { useEffect, useRef, useState } from 'react';
import wide from '../../../assets/melee/premiere/bell-gate-wide.webp';
import tall from '../../../assets/melee/premiere/bell-gate-tall.webp';
import fallback from '../../../assets/melee/bg-gate.webp';

const PORTRAIT = '(orientation: portrait)';
// where the bell hangs in each composition (fraction of the artwork) and the cover focus premiere.css uses
const BELL = { wide: { x: 0.817, y: 0.196, focus: 0.85 }, tall: { x: 0.70, y: 0.156, focus: 0.55 } };
// the bell is struck once the camera has nearly finished pulling back
export const STRIKE_MS = 1000;

/** Screen position of the bell on an `object-fit: cover` image, in CSS pixels relative to the image box. */
export function bellPoint(image, portrait) {
  const { naturalWidth: nw, naturalHeight: nh, clientWidth: w, clientHeight: h } = image;
  if (!nw || !nh || !w || !h) return null;
  const bell = portrait ? BELL.tall : BELL.wide;
  const scale = Math.max(w / nw, h / nh);
  const left = (w - nw * scale) * bell.focus;
  const top = (h - nh * scale) * 0.5;
  return { x: Math.round(left + bell.x * nw * scale), y: Math.round(top + bell.y * nh * scale) };
}

/**
 * The bell-gate key art behind the title. `held` keeps the camera still (the cold open is on screen); once
 * released the camera pulls back and the bell is struck: `onBeat('contact', point)` with the bell's screen
 * position. `onBeat('rest')` comes instead when there is nothing to strike (reduced motion, art failed).
 */
export default function TitleOpening({ held = false, interrupted = false, onBeat }) {
  const image = useRef(null);
  const beat = useRef(onBeat);
  beat.current = onBeat;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shaking, setShaking] = useState(false);
  const struck = useRef(false);

  useEffect(() => {
    if (failed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) beat.current?.('rest');
  }, [failed]);

  useEffect(() => {
    if (!ready || held || interrupted || struck.current) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let shakeTimer = 0;
    const timer = setTimeout(() => {
      struck.current = true;
      setShaking(true);
      shakeTimer = setTimeout(() => setShaking(false), 320);
      const portrait = window.matchMedia(PORTRAIT).matches;
      beat.current?.('contact', image.current && bellPoint(image.current, portrait));
    }, STRIKE_MS);
    return () => { clearTimeout(timer); clearTimeout(shakeTimer); setShaking(false); };
  }, [ready, held, interrupted]);

  return <picture className="premiere-opening" data-ready={ready && !held} data-shaking={shaking}>
    {!failed && <source media={PORTRAIT} srcSet={tall} />}
    <img ref={image} className="premiere-cover" src={failed ? fallback : wide} fetchPriority="high"
      alt={failed ? '잿빛 국경의 폐허 관문' : '계단 아래 검은 검사와 높은 관문의 종줄 옆에서 활을 겨누는 사수'}
      onLoad={() => setReady(true)} onError={() => { if (!failed) { setReady(false); setFailed(true); } }} />
  </picture>;
}
