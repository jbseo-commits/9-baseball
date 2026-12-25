import React, { useEffect, useRef } from 'react';
import './twin-pulse.css';

// 신뢰를 두 줄의 맥박으로 보인다: 위는 나, 아래는 전사다. 신뢰가 오를수록 박자와 높이가 가까워지고, 100%에서 한 줄이 된다.
export const PULSE = { width: 96, height: 18, period: 32 };
const MINE = ['#9ff0df', '#2f6f69'], HERS = { hero: ['#ff7f78', '#7a2b38'], liv: ['#ffd67a', '#7d5a26'] }, ONE = ['#fff2c4', '#d99b3f'];
const BEAT = { 0: 0, 1: -1, 2: 0, 3: 2, 4: -6, 5: 4, 6: 0, 7: -2, 8: -1 }; // 한 번 뛰는 모양. 음수가 위쪽이다
const beat = x => BEAT[((x % PULSE.period) + PULSE.period) % PULSE.period] ?? 0;

/** 두 줄이 놓이는 자리. 어긋난 박자(lag)와 벌어진 높이(gap)는 신뢰 하나로 정해진다. */
export function pulseShape(trust, united = false) {
  const t = united ? 1 : Math.max(0, Math.min(1, trust));
  return { one: t >= 1, lag: Math.round((1 - t) * PULSE.period / 2), gap: Math.round((1 - t) * 4) };
}

export function paintPulse(g, { trust, united, fighter, at = 0, jolt = 0 }) {
  const { width, height } = PULSE, mid = height / 2, { one, lag, gap } = pulseShape(trust, united);
  g.clearRect(0, 0, width, height);
  const line = (colours, shift, y, swell) => {
    let last = null;
    for (let x = 0; x < width; x++) {
      const v = Math.max(0, Math.min(height - 2, Math.round(y + beat(x - at + shift) * swell)));
      const [top, bottom] = last == null ? [v, v] : [Math.min(v, last), Math.max(v, last)];
      g.fillStyle = colours[1]; g.fillRect(x, top + 1, 1, bottom - top + 1);
      g.fillStyle = colours[0]; g.fillRect(x, top, 1, Math.max(1, bottom - top));
      last = v;
    }
  };
  if (one) { line(ONE, 0, mid + 1, 1.3); return; }
  line(HERS[fighter] ?? HERS.hero, lag, mid + gap, 1 + jolt);
  line(MINE, 0, mid - gap, 1);
}

export default function TwinPulse({ trust, united = false, fighter, swing }) {
  const canvas = useRef(null);
  useEffect(() => {
    const g = canvas.current?.getContext?.('2d');
    if (!g) return undefined;
    const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    let timer, at = 0, jolt = swing === 'down' ? .8 : 0;
    const step = () => {
      paintPulse(g, { trust, united, fighter, at, jolt });
      if (still?.matches || document.hidden) return;
      at = (at + 1) % PULSE.period; jolt = Math.max(0, jolt - .02);
    };
    step();
    // 도트 한 칸씩 흐른다. 화면이 가려지면 멈춘다
    if (!still?.matches) timer = setInterval(step, 55);
    return () => clearInterval(timer);
  }, [trust, united, fighter, swing]);
  return <canvas ref={canvas} className="twin-pulse" width={PULSE.width} height={PULSE.height} aria-hidden="true" data-one={pulseShape(trust, united).one || undefined} />;
}
