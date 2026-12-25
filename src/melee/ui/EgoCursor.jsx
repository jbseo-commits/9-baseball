// 그녀의 커서 (에고 모드, 가안): 몸에서 뻗은 줄 끝의 작은 손. 손패를 훑고, 카드를 집어 자기 몸에 꽂는다.
// 좌표는 화면 좌표(position: fixed). 화면 문구 없음, 장식은 줄·커서·집은 카드 이름표뿐.
import { createPortal } from 'react-dom';

export const HAND = 'M0 0h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-4v1h1v1h1v1h1v2h-2v-1h-1v-2h-1v-1h-1v1h-1v1h-1z';

export default function EgoCursor({ cursor, anchor, fighter, united, severed }) {
  if (!cursor || !anchor || typeof document === 'undefined') return null;
  const { x, y, mode, carry } = cursor;
  return createPortal(
    <div className="ego-cursor-layer" data-fighter={fighter} data-united={united || undefined} aria-hidden="true">
      {!severed && mode !== 'slap' && <svg className="ego-tether" width="100%" height="100%">
        <line x1={anchor.x} y1={anchor.y} x2={x} y2={y} />
        <rect x={anchor.x - 4} y={anchor.y - 4} width="8" height="8" />
      </svg>}
      <div className="ego-cursor" data-mode={mode} style={{ translate: `${x}px ${y}px` }}>
        <svg viewBox="0 0 11 15" width="22" height="30" shapeRendering="crispEdges"><path d={HAND} /></svg>
        {carry && <span className="ego-carry">{carry}</span>}
      </div>
    </div>,
    document.body,
  );
}
