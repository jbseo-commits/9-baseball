// Borrow the clock only to read a settled scene. Camera moves, story
// cues, projectiles and battles must continue on their own tickers.
export function readAtGate(stage, media, covered = false) {
  const app = stage?.app;
  if (!app?.ticker?.started || stage.script || stage.storyClock?.active || stage.destroyed) return;
  const { ticker, canvas, renderer } = app;
  const { maxFPS } = ticker;
  const before = stage.paintPeriod;
  let still = false, closed = false, frame;
  const live = () => !stage.destroyed && stage.app === app;
  // A full-size memory has its own camera. Even on rotation there is no
  // visible battle to paint. Reapply the current preference on returning.
  if (covered) {
    app.stop();
    return () => { if (live()) app.start(); };
  }
  const refresh = () => {
    if (!still || closed || frame != null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (!still || closed || !live() || stage.script || stage.storyClock?.active) return;
      // Apply new camera bounds and clear old targeting marks without
      // advancing an actor, a projectile, or the turn clock.
      stage.tick(0);
      // A frozen frame has no next tick for a foreground column or chain
      // to fade away from the faces. Settle only the occlusion interpolator.
      if (stage.hero && stage.archer) {
        const bounds = [stage.hero.sprite.getBounds(), stage.archer.sprite.getBounds()];
        stage.depth?.occlude(bounds, Infinity);
        stage.parallax?.occlude(bounds, Infinity);
      }
      app.render();
    });
  };
  const apply = () => {
    if (closed || !live() || stage.script) return;
    const paused = still;
    still = media?.matches ?? stage.reducedMotion;
    if (still) {
      if (!paused) app.stop();
      refresh();
    } else {
      ticker.maxFPS = Math.min(maxFPS || 24, 24);
      if (paused) app.start();
    }
  };
  renderer.on('resize', refresh);
  canvas.addEventListener('webglcontextrestored', refresh);
  media?.addEventListener?.('change', apply);
  apply();
  return () => {
    closed = true;
    if (frame != null) cancelAnimationFrame(frame);
    media?.removeEventListener?.('change', apply);
    canvas.removeEventListener('webglcontextrestored', refresh);
    if (!live()) return;
    renderer.off('resize', refresh);
    ticker.maxFPS = maxFPS;
    // The lower idle rate is not evidence that strikes render slowly.
    stage.paintPeriod = before;
    if (still) app.start();
  };
}
