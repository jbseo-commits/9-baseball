import { useEffect, useRef } from 'react';

// Short, non-blocking establishing shots. The first fully decoded actor
// opens the curtain. A late backdrop fills in without restarting the shot.
export function usePaintedCut({ source, plate, foreground, end, poster, sounds, paint, onSound, onPaint, followVoice = false, rate = 24 }) {
  const surface = useRef(null);
  const handlers = useRef(null);
  handlers.current = { paint, onPaint, onSound, sounds };
  useEffect(() => {
    const canvas = surface.current;
    const g = canvas?.getContext('2d');
    if (!g || !source) return undefined;
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mounted = performance.now();
    let frame, start, previous = -1, ground, detail, stopped = false;
    const image = new Image();
    const layers = [];
    const render = time => {
      canvas.dataset.phase = handlers.current.paint(g, image, ground, time, detail);
    };
    const still = () => {
      if (!motion?.matches || start == null) return;
      cancelAnimationFrame(frame);
      stopped = true;
      render(poster);
    };
    const animate = now => {
      const time = Math.min(end, Math.max(0, now-start));
      if (previous < 0 || time-previous >= 1000/rate || time >= end) {
        render(time);
        for (const [at, cue] of handlers.current.sounds) {
          if (previous < at && at <= time && time-at < 180 && !document.hidden) handlers.current.onSound?.(cue);
        }
        previous = time;
      }
      if (time < end) frame = requestAnimationFrame(animate);
    };
    const attach = (url, assign) => {
      if (!url) return;
      const layer = new Image();
      layers.push(layer);
      layer.onload = () => {
        assign(layer);
        if (start != null) render(stopped ? poster : previous);
      };
      layer.src = url;
    };
    attach(plate, layer => { ground = layer; });
    attach(foreground, layer => { detail = layer; });
    image.onload = () => {
      const ready = performance.now();
      start = followVoice ? mounted : ready;
      if (motion?.matches) still();
      else animate(ready);
      handlers.current.onPaint?.();
      motion?.addEventListener?.('change', still);
    };
    image.src = source;
    return () => {
      image.onload = null;
      for (const layer of layers) layer.onload = null;
      cancelAnimationFrame(frame);
      motion?.removeEventListener?.('change', still);
    };
  }, [source, plate, foreground, end, poster, followVoice, rate]);
  return surface;
}
