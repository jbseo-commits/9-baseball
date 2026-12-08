import React, { useState } from 'react';
import wide from '../../../assets/melee/premiere/bell-gate-wide.webp';
import tall from '../../../assets/melee/premiere/bell-gate-tall.webp';
import fallback from '../../../assets/melee/bg-gate.webp';

export default function TitleOpening() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  return <picture className="premiere-opening" data-ready={ready}>
    {!failed && <source media="(orientation: portrait)" srcSet={tall} />}
    <img className="premiere-cover" src={failed ? fallback : wide} fetchPriority="high"
      alt={failed ? '잿빛 국경의 폐허 관문' : '계단 아래 검은 검사와 높은 관문의 종줄 옆에서 활을 겨누는 사수'}
      onLoad={() => setReady(true)} onError={() => { setReady(false); setFailed(true); }} />
  </picture>;
}
