// Presentation contracts only; combat outcomes still come from the battle engine.
const event = (at, type, value) => ({ at, type, value });
const cam = (at, x, y, z, detail) => event(at, 'camera', { x, y, z, detail });
const hero = (at, pose) => event(at, 'hero', pose);
const sound = (at, id) => event(at, 'sound', id);
const npc = (at, pose) => event(at, 'npc', pose);
export const WARNING = { loose: 2.30, close: 2.415, hit: 2.58, end: 3.5 };
export const GATE_POINTS = { hero: [121, 194], door: [59, 214], arrows: [161, 249], marks: [52, 172], bottle: [102, 216], rope: [271, 133], archer: [382, 168] };

// Include the full authored silhouettes (including rear weapons), even on tall portrait phones.
export function dialogueZoom(zoom, width, fitScale) {
  return Math.min(zoom, width / fitScale / 226);
}

// A view wide enough for both actors gets a shared shot. In portrait,
// keep the bow and the boot in a single, deliberate close-up.
export function gateSubject(shot, camera, w, scale) {
  if (shot !== 'ankle' || camera.detail) return camera;
  return w / scale >= 306 ? { ...camera, x: 221 } : camera;
}

export function gateZoom(shot, camera, w, h, scale) {
  if (['reunion-water', 'reunion-knock', 'map'].includes(shot)) {
    return Math.min(dialogueZoom(camera.z, w, scale), h / scale / 156);
  }
  if (camera.detail === 'threshold') {
    return Math.min(camera.z, w / scale / 183, h / scale / 169);
  }
  // Close-ups show just the named detail. Fit the whole archer again
  // only at the next wide keyframe, never midway across a y threshold.
  if (camera.detail) return camera.z;
  const [u, v] = ({
    wake: [139, 121], rise: [161, 166], courtyard: [225, 160], arrows: [88, 47],
    marks: [94, 83], door: [211, 169], water: [211, 172], knock: [211, 169],
    face: [124, 138], ankle: [w / scale >= 306 ? 306 : 189, 151], secured: [138, 130], cooperate: [138, 101],
  })[shot] ?? [140, 146];
  return Math.min(camera.z, w / scale / u, h / scale / v);
}

// 연이 말하는 동안 전사는 문에서 한 걸음 비켜 연 쪽을 본다(heroAside). 그래야 작은 창의 얼굴이 머리카락과 목도리에 가리지 않는다.
export function gateShot(id) {
  const shots = {
    wake: { duration: 2.4, camera: { x: 125, y: 183, z: 1.7 }, events: [
      hero(0, 'hero-down'), event(0, 'heroX', 121), event(0, 'eyes', .8),
      sound(.18, 'firstPulse'), sound(.34, 'firstEcho'), sound(.48, 'firstInhale'),
      sound(1.24, 'firstPulse'), sound(1.28, 'firstExhale'), sound(1.40, 'firstEcho'),
    ] },
    rise: { duration: 1.6, events: [cam(0, 125, 159, 1.4), hero(0, 'hero-rise'), event(0, 'eyes', 0), sound(.1, 'breath'), sound(.95, 'cloth')] },
    courtyard: { duration: 1.5, events: [cam(0, 142, 161, 1.16), event(0, 'heroAside', true), event(.3, 'knock', true), sound(.3, 'doorKnock')] },
    arrows: { duration: 1, events: [cam(0, 160, 237, 2.4), sound(.25, 'cloth')] },
    marks: { duration: 1, events: [cam(0, 65, 170, 2.1)] },
    door: { duration: 1.6, events: [cam(0, 129, 157, 1.34), event(0, 'hand', true), npc(0, 'receive'), event(.3, 'knock', true), sound(.3, 'doorKnock')] },
    water: { duration: 2.5, events: [cam(0, 132, 166, 1.31), event(0, 'water', true), sound(.6, 'glass'), event(1.2, 'hand', false), sound(1.25, 'water'), npc(1.4, 'stand'), event(1.3, 'heroAside', true)] },
    knock: { duration: 2.5, events: [cam(0, 127, 156, 1.32), event(0, 'knock', true), sound(0, 'doorKnock'), event(1, 'knock', true), sound(1, 'doorKnock'), event(1.25, 'heroAside', true), npc(1.4, 'stand')] },
    warning: { duration: WARNING.end, events: [
      event(0, 'ropeRevealed', true), npc(0, 'stand'), cam(0, 86, 175, 1.8),
      cam(.65, 278, 60, 2.85, 'bell'), sound(.7, 'rope'),
      cam(1.45, 365, 180, 1.25), event(1.45, 'heroFace', 1), hero(1.45, 'hero-ready'),
      event(1.5, 'archer', 'archer-draw-high'),
      event(WARNING.loose, 'archer', 'archer-loose'), sound(WARNING.loose, 'loose'),
      event(WARNING.loose, 'warningArrow', true), cam(WARNING.loose, 137, 157, 1.19, 'threshold'),
      event(WARNING.hit, 'arrowLanded', true), sound(WARNING.hit, 'woodHit'), event(WARNING.hit, 'hand', false),
    ] },
    face: { duration: 1.2, events: [event(0, 'heroBattleMark', true), cam(0, 379, 166, 1.4), event(0, 'archer', 'archer-draw-high')] },
    'signal-water': { duration: 3, events: [cam(0, 99, 171, 1.45), event(0, 'heroAside', true), npc(0, 'brace'), event(0, 'braced', true), sound(.25, 'wood')] },
    'signal-knock': { duration: 3, events: [cam(0, 99, 171, 1.45), event(0, 'heroAside', true), npc(0, 'brace'), event(0, 'braced', true), event(.2, 'knock', true), sound(.2, 'doorKnock')] },
    ankle: { duration: 2.6, events: [cam(0, 292, 197, 2.4, 'ankle'), event(0, 'tension', true), sound(.15, 'rope'), cam(1.04, 278, 64, 2.6, 'bell'), cam(1.8, 283, 165, 1.1), event(1.8, 'archer', 'archer-draw-heavy'), npc(1.8, 'brace'), event(1.8, 'braced', true)] },
    cooperate: { duration: 1.4, events: [cam(0, 219, 205, 1.6), hero(0, 'hero-guard-mid'), npc(0, 'brace'), event(0, 'braced', true), event(0, 'archer', 'archer-draw-low'), sound(.2, 'rope')] },
    secured: { duration: 2.4, events: [cam(0, 216, 214, 1.7), event(.15, 'cooperate', true), event(1.2, 'secured', true), sound(1.2, 'wood'), event(1.45, 'tension', false), cam(1.7, 208, 190, 1.2), event(1.7, 'archer', 'archer-draw-low')] },
    'reunion-water': { duration: 5.5, events: [cam(0, 165, 173, 1), event(0, 'heroReturn', true), event(0, 'cut', true), npc(0, 'release'), event(.6, 'open', true), sound(.6, 'doorOpen'), event(1.75, 'npcExit', true), sound(2.2, 'cloth'), sound(3.1, 'cloth'), npc(3.9, 'return'), event(4.5, 'returnWater', true), sound(4.5, 'glass')] },
    'reunion-knock': { duration: 5.2, events: [cam(0, 165, 173, 1), event(0, 'heroReturn', true), event(0, 'cut', true), event(0, 'knock', true), sound(0, 'doorKnock'), npc(.3, 'release'), event(.85, 'open', true), sound(.85, 'doorOpen'), event(1.95, 'npcExit', true), sound(2.3, 'cloth'), sound(3.2, 'cloth')] },
    map: { duration: 1.6, events: [cam(0, 165, 173, 1), npc(0, 'handoff'), sound(.5, 'cloth')] },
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
  const victory = art.clip('hero-victory');
  const rest = { ...victory, name: 'hero-rest', frames: [{ ...victory.frames.at(-1), d: 1 }], total: 1, loop: false, next: null };
  return { ...art, clip: (id) => id === 'hero-rise' ? rise : id === 'hero-rest' ? rest : art.clip(id) };
}

/** 전투의 새 그림(art/reel.js)이 있으면 깨어나고 쉬는 자세도 그 그림으로 맞춘다. 없는 인물은 그대로 둔다. */
export function wakingReel(art) {
  if (!art.reelUrl) return art;
  const brace = art.clip('hero-brace-hit-low'), ready = art.clip('hero-ready');
  const [, kneel, ...up] = brace.frames;
  const still = (clip, name, frame) => ({ ...clip, name, frames: [{ ...frame, d: 1 }], total: 1, loop: false, next: null });
  const rise = [{ ...kneel, d: .55 }, ...up.map(f => ({ ...f, d: .8 / up.length }))];
  const poses = {
    'hero-down': still(brace, 'hero-down', kneel),
    'hero-rise': { ...brace, name: 'hero-rise', frames: rise, total: 1.35, loop: false, next: 'hero-ready' },
    'hero-rest': still(ready, 'hero-rest', ready.frames[0]),
  };
  const body = { 'hero-down': art.socketsAt(brace.row, kneel.i), 'hero-rest': art.socketsStart('hero-ready') };
  return {
    ...art, clip: name => poses[name] ?? art.clip(name), known: name => name in poses || art.known(name),
    socketsStart: name => body[name] ?? art.socketsStart(name), socketsFor: name => body[name] ?? art.socketsFor(name),
  };
}

// Teaching the hook does not require reducing the archer to zero HP.
// One real step of slack, then a hand on the paving. Ordinary encounters
// still use the entire six-cel fall or their own recoil.
export function releasedArcher(art) {
  const back = art.clip('archer-backstep');
  const fall = art.clip('archer-down');
  const knees = fall.frames.slice(0, 4);
  const poses = {
    'gate-slack': { ...back, name: 'gate-slack', loop: false, next: 'gate-rest' },
    'gate-rest': {
      ...fall, name: 'gate-rest', frames: knees, loop: false, next: null,
      total: knees.reduce((sum, f) => sum + f.d, 0),
    },
  };
  return { ...art, clip: name => poses[name] ?? art.clip(name), known: name => name in poses || art.known(name) };
}

export function releasesCord(resolution, cue) {
  if (!resolution?.passed || !resolution.last) return false;
  return (cue.type === 'hp' && cue.enemy <= 0) ||
    (cue.type === 'fx' && cue.kind === 'hookReap' && cue.at === 'technique');
}
