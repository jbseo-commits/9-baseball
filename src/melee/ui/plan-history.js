import { emptyPlan } from '../engine/plan.js';

export function newTurnHistory() {
  return { past: [], current: emptyPlan(), preview: null, future: [] };
}

// Only covers change during a gesture. A drag that comes back to its origin
// must preserve both the original order (CONNECT) and any redo steps.
function samePlacement(a, b) {
  return a.covers.length === b.covers.length && a.covers.every(({ source, zone }, i) =>
    source === b.covers[i].source && zone === b.covers[i].zone);
}

export function editTurn(state, action) {
  const { current, preview, past, future } = state;
  switch (action.type) {
    case 'reset': return newTurnHistory();
    case 'preview': return { ...state, preview: action.change(preview ?? current) };
    case 'cancel': return preview ? { ...state, preview: null } : state;
    case 'finish':
      if (!preview) return state;
      if (samePlacement(current, preview)) return { ...state, preview: null };
      return record(state, preview);
    case 'undo':
      return preview || !past.length ? state
        : { ...state, current: past.at(-1), past: past.slice(0, -1), future: [...future, current] };
    case 'redo':
      return preview || !future.length ? state
        : { ...state, current: future.at(-1), past: [...past, current], future: future.slice(0, -1) };
    case 'edit': {
      if (preview) return state;
      const next = typeof action.change === 'function' ? action.change(current) : action.change;
      return next === current ? state : record(state, next);
    }
    default: return state;
  }
}

function record({ past, current }, next) {
  return { past: [...past.slice(-63), current], current: next, preview: null, future: [] };
}
