import React, { useEffect, useRef, useState } from 'react';
import { APPROVED_NINE_FRAME_COUNT, APPROVED_NINE_FRAME_SECONDS } from '../stage/approved-nine-cinematic.js';
import approvedAtlas from '../../../assets/melee/final-nine/approved-nine-atlas.webp';
import { ZONES } from '../engine/zones.js';
import './approved-nine-cinematic.css';

// Open the earned sequence from the next plan, after the live combat and its mastery finish.
export function NineDefenseReplay({ zones, reducedMotion, onReturn }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!open || reducedMotion) return;
    const start = performance.now();
    let request;
    const advance = () => {
      const i = Math.min(APPROVED_NINE_FRAME_COUNT - 1, Math.floor((performance.now() - start) / (1000 * APPROVED_NINE_FRAME_SECONDS)));
      setFrame(i);
      if (i < APPROVED_NINE_FRAME_COUNT - 1) request = requestAnimationFrame(advance);
    };
    request = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(request);
  }, [open, reducedMotion]);
  const cue = { frame, order: Math.max(0, Math.min(9, frame - 1)), zone: zones[frame - 2] };
  return <>
    <button type="button" onClick={() => { setFrame(0); dialog.current.showModal(); setOpen(true); }}>9존 검무 원화 보기</button>
    <dialog ref={dialog} aria-label="검은 검사 9존 검무 원화" className="melee-nine-replay"
      onClose={() => setOpen(false)} onKeyDown={(e) => e.stopPropagation()}>
      {open && <ApprovedNineCinematic cue={cue} />}
      <div className="melee-nine-controls">
        {reducedMotion && <button type="button" onClick={() => setFrame((i) => (i + 1) % APPROVED_NINE_FRAME_COUNT)}>다음 그림</button>}
        <button type="button" onClick={() => { dialog.current.close(); onReturn?.(); }}>전투로 돌아가기</button>
      </div>
    </dialog>
  </>;
}

// The author's approved full-scene storyboard is an earned cinematic cut.
// It is deliberately not mislabeled as a transparent animation atlas or a
// physics-simulated weapon sprite. All nine actual engine contacts must occur.
function ApprovedNineCinematic({ cue }) {
  if (!cue || !Number.isInteger(cue.frame) || cue.frame < 0 || cue.frame > 15) return null;
  const frame = cue.frame;
  const x = (frame % 4) * 100 / 3;
  const y = Math.floor(frame / 4) * 100 / 3;
  const count = Math.max(0, Math.min(9, cue.order ?? 0));
  const zoneName = Number.isInteger(cue.zone) ? ZONES[cue.zone]?.name : null;
  return <div className="melee-approved-nine" data-testid="melee-approved-nine-cinematic"
    data-frame={frame} data-contact-count={count}
    style={{ backgroundImage: `url("${approvedAtlas}")`,
      backgroundPosition: `${x}% ${y}%` }} aria-label="검은 검사의 승인 검무 원화">
    <div className="melee-approved-nine-meter" aria-hidden="true">
      <span>9ZONE · {count}/9 {zoneName ? `· ${zoneName}` : ''}</span>
      <div className="melee-approved-nine-pips">
        {Array.from({ length: 9 }, (_, index) =>
          <i key={index} className={index < count ? 'caught' : ''}/>)}
      </div>
    </div>
  </div>;
}
