import React, { useEffect, useRef } from 'react';

// Tile a sparse sheet vertically. A step animation moves it, with no game RNG
// and no frame callback even while the reader waits at the gate.
export default function GateRain() {
  const canvas = useRef(null);
  useEffect(() => {
    const g = canvas.current.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 480, 540);
    for (let i = 0; i < 146; i++) {
      const x = (i * 179 + (i % 7) * 97) % 480;
      const y = (i * i * 13 + i * 113) % 270;
      g.fillStyle = i % 4 ? '#accddd4f' : '#c8eaff7c';
      for (let j = 0; j < 5 + i % 9; j++) {
        const at = (y + j) % 270;
        g.fillRect(x, at, 1, 1);
        g.fillRect(x, at + 270, 1, 1);
      }
    }
  }, []);
  return <div className="gate-rain" aria-hidden="true"><canvas width={480} height={540} ref={canvas} /></div>;
}
