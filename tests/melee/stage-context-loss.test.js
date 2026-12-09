import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeleeStage, CONTEXT_RESTORE_GRACE_MS } from '../../src/melee/stage/stage.js';

// Phones drop the GL context when the browser is backgrounded and restore it moments later.
function stage() {
  const s = Object.create(MeleeStage.prototype);
  s.onCue = vi.fn();
  s.destroyed = false;
  return s;
}

describe('stage GL context loss', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('reports nothing when the context comes back within the grace period', () => {
    vi.useFakeTimers();
    const s = stage();
    s.armContextLoss();
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS - 1);
    clearTimeout(s.contextLossTimer); // what the webglcontextrestored listener does
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS * 2);
    expect(s.onCue).not.toHaveBeenCalled();
  });

  it('reports a failure when the context stays lost on a visible page', () => {
    vi.useFakeTimers();
    vi.stubGlobal('document', { hidden: false });
    const s = stage();
    s.armContextLoss();
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS);
    expect(s.onCue).toHaveBeenCalledWith({ type: 'contextLost' });
  });

  it('waits while the page is hidden and only judges once it is visible', () => {
    vi.useFakeTimers();
    const doc = { hidden: true };
    vi.stubGlobal('document', doc);
    const s = stage();
    s.armContextLoss();
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS * 5);
    expect(s.onCue).not.toHaveBeenCalled();
    doc.hidden = false;
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS);
    expect(s.onCue).toHaveBeenCalledOnce();
  });

  it('stays silent after the stage is destroyed', () => {
    vi.useFakeTimers();
    const s = stage();
    s.armContextLoss();
    s.destroyed = true;
    vi.advanceTimersByTime(CONTEXT_RESTORE_GRACE_MS * 2);
    expect(s.onCue).not.toHaveBeenCalled();
  });
});
