import { useEffect, useRef } from 'react';

// Short, non-blocking establishing shots. The first fully decoded actor
// opens the curtain. A late backdrop fills in without restarting the shot.
export function usePaintedCut({ source, plate, end, poster, sounds, paint, onSound, onPaint }) {
  const surface = useRef(null);
  const handlers = useRef(null);
  handlers.current = { paint, onPaint, onSound, sounds };
  useEffect(() => {
    const canvas = surface.current;
    const g = canvas?.getContext('2d');
    if (!g || !source) return undefined;
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame, start, previous = -1, ground, stopped = false;
    const image = new Image();
    const stone = plate && new Image();
    const render = time => {
      canvas.dataset.phase = handlers.current.paint(g, image, ground, time);
    };
    const still = () => {
      if (!motion?.matches || start == null) return;
      cancelAnimationFrame(frame);
      stopped = true;
      render(poster);
    };
    const animate = now => {
      const time = Math.min(end, Math.max(0, now-start));
      if (previous < 0 || time-previous >= 1000/24 || time >= end) {
        render(time);
        for (const [at, cue] of handlers.current.sounds) {
          if (previous < at && at <= time && time-at < 180 && !document.hidden) handlers.current.onSound?.(cue);
        }
        previous = time;
      }
      if (time < end) frame = requestAnimationFrame(animate);
    };
    if (stone) {
      stone.onload = () => {
        ground = stone;
        if (start != null) render(stopped ? poster : previous);
      };
      stone.src = plate;
    }
    image.onload = () => {
      start = performance.now();
      if (motion?.matches) still();
      else animate(start);
      handlers.current.onPaint?.();
      motion?.addEventListener?.('change', still);
    };
    image.src = source;
    return () => {
      image.onload = null;
      if (stone) stone.onload = null;
      cancelAnimationFrame(frame);
      motion?.removeEventListener?.('change', still);
    };
  }, [source, plate, end, poster]);
  return surface;
}
