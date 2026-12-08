import React, { useEffect, useRef } from 'react';

// one canvas pixel = this many CSS pixels, so the weather matches the opening's chunky pixels
const PIXEL = 3;
const RAIN_COLORS = ['#7f9fb466', '#a9c4d48c'];
const EMBER_COLORS = ['#ffd27a', '#ff9a3c', '#c8572a'];

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Title weather drawn over the opening: two parallax rain layers, embers rising from the torch line and a
 * lightning flicker now and then. Decorative only (aria-hidden, no pointer events); it never runs under
 * reduced motion and sleeps while the page is hidden.
 */
export default function TitleAtmosphere() {
  const canvas = useRef(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext?.('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!ctx || reduced.matches) return undefined;

    const random = seeded(9);
    let width = 0;
    let height = 0;
    let drops = [];
    let embers = [];
    let flash = 0;
    let nextFlash = 3.5;
    let raf = 0;
    let last = 0;
    let clock = 0;

    function resize() {
      width = Math.max(1, Math.round(el.clientWidth / PIXEL));
      height = Math.max(1, Math.round(el.clientHeight / PIXEL));
      el.width = width;
      el.height = height;
      const count = Math.round((width * height) / 900);
      drops = Array.from({ length: count }, (_, i) => {
        const near = i % 3 === 0;
        return { x: random() * width, y: random() * height, near, speed: near ? 150 + random() * 40 : 95 + random() * 25, len: near ? 4 : 2 };
      });
      embers = Array.from({ length: Math.max(6, Math.round(width / 28)) }, () => spawnEmber(true));
    }

    function spawnEmber(anywhere) {
      return {
        x: random() * width,
        y: anywhere ? height * (0.35 + random() * 0.65) : height * (0.82 + random() * 0.18),
        rise: 8 + random() * 12,
        sway: random() * Math.PI * 2,
        life: 2.5 + random() * 3,
        age: anywhere ? random() * 2 : 0,
        color: EMBER_COLORS[Math.floor(random() * EMBER_COLORS.length)],
      };
    }

    function draw(dt) {
      clock += dt;
      ctx.clearRect(0, 0, width, height);

      // rain slants a little with the wind, far layer first
      for (const drop of drops) {
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * 0.18 * dt;
        if (drop.y > height) { drop.y -= height + drop.len; drop.x = random() * (width + 20); }
        if (drop.x < -2) drop.x += width + 4;
        ctx.fillStyle = RAIN_COLORS[drop.near ? 1 : 0];
        const x = Math.round(drop.x);
        const y = Math.round(drop.y);
        ctx.fillRect(x, y, 1, drop.len);
        if (drop.near) ctx.fillRect(x - 1, y + drop.len, 1, 1);
      }

      for (let i = 0; i < embers.length; i += 1) {
        const ember = embers[i];
        ember.age += dt;
        if (ember.age > ember.life) { embers[i] = spawnEmber(false); continue; }
        ember.y -= ember.rise * dt;
        const x = Math.round(ember.x + Math.sin(ember.sway + ember.age * 2.1) * 3);
        const fade = 1 - ember.age / ember.life;
        ctx.globalAlpha = Math.min(1, fade * 1.6) * (0.7 + 0.3 * Math.sin(clock * 12 + i));
        ctx.fillStyle = ember.color;
        ctx.fillRect(x, Math.round(ember.y), 1, 1);
        ctx.globalAlpha = 1;
      }

      // lightning: a double flicker, then a long dark wait
      nextFlash -= dt;
      if (nextFlash <= 0) { flash = 1; nextFlash = 7 + random() * 6; }
      if (flash > 0) {
        const t = 1 - flash;
        const level = t < 0.12 ? 0.32 : t < 0.2 ? 0.06 : t < 0.32 ? 0.22 : 0.22 * (1 - (t - 0.32) / 0.68);
        ctx.fillStyle = `rgba(196, 220, 255, ${Math.max(0, level)})`;
        ctx.fillRect(0, 0, width, height);
        flash -= dt / 0.9;
      }
    }

    function frame(now) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function visibility() { if (document.hidden) stop(); else start(); }
    function motion() { if (reduced.matches) { stop(); ctx.clearRect(0, 0, width, height); } else start(); }

    resize();
    start();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    observer?.observe(el);
    document.addEventListener('visibilitychange', visibility);
    reduced.addEventListener?.('change', motion);
    return () => {
      stop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      reduced.removeEventListener?.('change', motion);
    };
  }, []);

  return <canvas ref={canvas} className="premiere-atmosphere" aria-hidden="true" />;
}
