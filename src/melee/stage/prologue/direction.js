// Presentation contracts only; combat outcomes still come from the battle engine.
const event = (at, type, value) => ({ at, type, value });
const cam = (at, x, y, z) => event(at, 'camera', { x, y, z });
const hero = (at, pose) => event(at, 'hero', pose);
const sound = (at, id) => event(at, 'sound', id);
const npc = (at, pose) => event(at, 'npc', pose);
export const GATE_POINTS = { hero: [121, 194], door: [79, 177], arrows: [161, 249], marks: [52, 172], bottle: [102, 216], rope: [271, 133], archer: [382, 168] };

export function gateShot(id) {
  const shots = {
    wake: { duration: 0.8, camera: { x: 125, y: 217, z: 2.2 }, events: [hero(0, 'hero-down'), event(0, 'heroX', 121), event(0, 'eyes', .8)] },
    rise: { duration: 1.6, events: [cam(0, 125, 192, 1.8), hero(0, 'hero-rise'), event(0, 'eyes', 0), sound(.1, 'breath'), sound(.95, 'cloth')] },
    courtyard: { duration: 1.5, events: [cam(0, 154, 165, 1.1), hero(0, 'hero-ready'), event(.3, 'knock', true), sound(.3, 'doorKnock')] },
    arrows: { duration: 1, events: [cam(0, 160, 237, 2.4), sound(.25, 'cloth')] },
    marks: { duration: 1, events: [cam(0, 65, 170, 2.1)] },
    door: { duration: 1.6, events: [cam(0, 87, 172, 1.9), event(0, 'hand', true), npc(0, 'reach'), event(.3, 'knock', true), sound(.3, 'doorKnock')] },
    water: { duration: 2, events: [cam(0, 91, 199, 2.4), event(0, 'water', true), sound(.6, 'glass'), event(1.2, 'hand', false), sound(1.25, 'water'), npc(1.4, 'stand')] },
    knock: { duration: 2, events: [cam(0, 83, 175, 2), event(0, 'knock', true), sound(0, 'doorKnock'), event(1, 'knock', true), sound(1, 'doorKnock')] },
    warning: { duration: 3.5, events: [event(0, 'ropeRevealed', true), cam(0, 86, 175, 1.8), cam(.7, 278, 72, 1.7), sound(.7, 'rope'), cam(1.45, 365, 180, 1.25), event(1.5, 'archer', 'archer-draw-high'), event(2.3, 'archer', 'archer-loose'), sound(2.3, 'loose'), event(2.3, 'warningArrow', true), sound(2.57, 'woodHit'), event(2.57, 'hand', false), cam(2.6, 178, 168, 1.12)] },
    face: { duration: 1, events: [cam(0, 379, 166, 1.4), event(0, 'archer', 'archer-draw-high'), hero(0, 'hero-guard-high')] },
    'signal-water': { duration: 1.4, events: [cam(0, 90, 174, 1.7), npc(0, 'brace'), event(0, 'braced', true), sound(.25, 'wood')] },
    'signal-knock': { duration: 1.7, events: [cam(0, 90, 174, 1.7), npc(0, 'brace'), event(0, 'braced', true), event(.2, 'knock', true), sound(.2, 'doorKnock')] },
    ankle: { duration: 2.6, events: [cam(0, 313, 211, 2), event(0, 'tension', true), sound(.15, 'rope'), cam(1.1, 270, 92, 1.5), cam(1.8, 285, 170, 1.1), event(1.8, 'archer', 'archer-draw-heavy'), npc(1.8, 'brace'), event(1.8, 'braced', true)] },
    cooperate: { duration: 1.4, events: [cam(0, 219, 180, 1.6), hero(0, 'hero-guard-mid'), npc(0, 'brace'), event(0, 'braced', true), event(0, 'archer', 'archer-draw-low'), sound(.2, 'rope')] },
    secured: { duration: 2.4, events: [cam(0, 211, 170, 1.7), event(.15, 'cooperate', true), event(1.2, 'secured', true), sound(1.2, 'wood'), event(1.45, 'tension', false), cam(1.7, 208, 169, 1.2), event(1.7, 'archer', 'archer-draw-low')] },
    'reunion-water': { duration: 3, events: [cam(0, 120, 172, 1.6), event(0, 'cut', true), event(0, 'open', true), sound(.3, 'doorOpen'), npc(.9, 'reach'), event(.9, 'returnWater', true), sound(1.5, 'glass'), event(1.7, 'heroReturn', true)] },
    'reunion-knock': { duration: 3, events: [cam(0, 120, 172, 1.6), event(0, 'cut', true), event(0, 'knock', true), sound(0, 'doorKnock'), event(1, 'open', true), sound(1, 'doorOpen'), npc(1.4, 'reach'), event(1.7, 'heroReturn', true)] },
    map: { duration: 1.6, events: [cam(0, 120, 171, 1.5), npc(.2, 'map'), sound(.2, 'cloth')] },
  };
  if (!shots[id]) throw new Error(`Unknown gate shot: ${id}`);
  const shot = shots[id];
  return { id, ...shot, events: [...shot.events].sort((a, b) => a.at - b.at) };
}

/** A cancellable presentation clock. Skipping applies every state cue, never delayed audio. */
export class StoryClock {
  constructor(apply) { this.apply = apply; this.active = null; }
  start(shot) {
    this.cancel();
    return new Promise((resolve) => {
      this.active = { shot, resolve, t: 0, index: 0 };
      this.advance(0);
    });
  }
  advance(dt, silent = false) {
    const a = this.active;
    if (!a) return;
    a.t = Math.min(a.shot.duration, a.t + Math.max(0, dt));
    while (a.index < a.shot.events.length && a.shot.events[a.index].at <= a.t) {
      const cue = a.shot.events[a.index++];
      if (!(silent && cue.type === 'sound')) this.apply(cue, silent);
    }
    if (a.t >= a.shot.duration) { this.active = null; a.resolve(true); }
  }
  skip() { if (this.active) this.advance(this.active.shot.duration, true); }
  cancel() { const a = this.active; this.active = null; a?.resolve(false); }
}

export function wakingArt(art) {
  const down = art.clip('hero-down');
  const frames = [...down.frames].reverse().map((f) => ({ ...f, d: 1.35 / down.frames.length }));
  const rise = { ...down, name: 'hero-rise', frames, total: 1.35, loop: false, next: 'hero-ready' };
  return { ...art, clip: (id) => id === 'hero-rise' ? rise : art.clip(id) };
}
