import { Speech } from './Speech.jsx';
// 에고 모드 말풍선: 그녀 머리 위, 왼쪽으로 펼친다(오른쪽 판정 안내와 겹치지 않게).
// 화면 좌표(position: fixed). 왼쪽 끝을 넘으면 화면 안으로 밀고 꼬리는 머리를 계속 가리킨다.
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const EDGE = 8;
const TAIL = 22; // CSS translate의 꼬리 위치와 같다.

export default function EgoBubble({ bubble, fighter }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 등장 애니메이션(scale) 영향 없는 offsetWidth로 최종 왼쪽 끝을 계산한다.
    const left = bubble.x - el.offsetWidth + TAIL;
    el.style.setProperty('--ego-bubble-push', `${Math.max(0, EDGE - left)}px`);
  }, [bubble]);
  if (!bubble || typeof document === 'undefined') return null;
  return createPortal(
    <p ref={ref} key={bubble.id} className="ego-bubble" data-fighter={fighter} data-tone={bubble.tone} role="status"
      style={{ left: `${bubble.x}px`, top: `${bubble.y}px`, '--ego-bubble-s': bubble.scale ?? 1 }}><Speech compact live={bubble.fast} who={bubble.tone === 'refuse' ? 'refuse' : fighter} delay={95}>{bubble.text}</Speech></p>,
    document.body,
  );
}
