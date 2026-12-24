// Which frame of which clip an actor shows, on the actor clock (scene time minus hit-stop). Pure: the stage
// swaps textures from what `set`/`tick` return, so ×1, ×2 and skip can be checked without a renderer.

export class ClipClock {
  constructor(art) {
    this.art = art;
    this.pose = null;
    this.clip = null;
    this.t0 = 0;
    this.cur = null; // { row, i } of the drawn frame
  }

  /**
   * Start a pose's clip at actor time t. A looping clip on the same row keeps its phase (ready ↔ idle never
   * hiccups); `keep` leaves any running pose alone (a settled scene re-shown must not replay its last clip).
   * Returns the frame key ('row:i') when the drawn frame changes, else null.
   */
  set(name, t, { keep = false } = {}) {
    if (keep && name === this.pose) return null;
    const clip = this.art.clip(name);
    const samePhase = this.clip && clip.loop && this.clip.loop && clip.row === this.clip.row;
    this.pose = name;
    this.clip = clip;
    if (!samePhase) this.t0 = t;
    return this.tick(t);
  }

  /** Advance to actor time t; a finished one-shot with a follow-up hands over to it. Returns a key or null. */
  tick(t) {
    const c = this.clip;
    if (!c) return null;
    if (c.next && !c.loop && t - this.t0 >= c.total) return this.set(c.next, this.t0 + c.total);
    const f = this.art.frameAt(c, t - this.t0);
    const row = f.row ?? c.row;
    if (this.cur && this.cur.row === row && this.cur.i === f.i) return null;
    this.cur = { row, i: f.i };
    return `${row}:${f.i}`;
  }

  /** The actor clock jumped by dt (a new script restarts at 0; leaving one drops the hit-stop): keep the phase. */
  rebase(dt) { this.t0 += dt; }

  /** Skip: put the clip at its end (one-shots on their last frame, follow-ups taken). */
  settle(t) {
    this.t0 = t - 10;
    return this.tick(t);
  }
}
