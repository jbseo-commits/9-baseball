// Effect recipes: which pixelfx effects (patch-gg/pixelfx, MIT, vendored unmodified) make each beat, in which
// palette, and where. Recipes only spawn effects; timing comes from the timeline.

import * as parry from '../../vendor/pixelfx/fx/impacts/parry.js';
import * as hitSpark from '../../vendor/pixelfx/fx/impacts/hit-spark.js';
import * as ricochet from '../../vendor/pixelfx/fx/impacts/ricochet.js';
import * as critHit from '../../vendor/pixelfx/fx/impacts/crit-hit.js';
import * as bluntHit from '../../vendor/pixelfx/fx/impacts/blunt-hit.js';
import * as heavyLanding from '../../vendor/pixelfx/fx/impacts/heavy-landing.js';
import * as impactFrame from '../../vendor/pixelfx/fx/impacts/impact-frame.js';
import * as doubleSlash from '../../vendor/pixelfx/fx/melee/double-slash.js';
import * as heavyCleave from '../../vendor/pixelfx/fx/melee/heavy-cleave.js';
import * as thrust from '../../vendor/pixelfx/fx/melee/thrust.js';
import * as chargeUp from '../../vendor/pixelfx/fx/lightning/charge-up.js';
import * as spellCharge from '../../vendor/pixelfx/fx/arcane/spell-charge.js';
import * as damageNumber from '../../vendor/pixelfx/fx/ui/damage-number.js';
import * as critNumber from '../../vendor/pixelfx/fx/ui/crit-number.js';
import * as fog from '../../vendor/pixelfx/fx/weather/fog.js';
import { hex, lerp } from '../../vendor/pixelfx/core/index.js';

import { daggerEdge, shadowSkid, shieldFooting, shieldGuard } from './technique-fx.js';

export const MODULES = { parry, hitSpark, ricochet, critHit, bluntHit, heavyLanding, impactFrame, doubleSlash, heavyCleave, thrust, chargeUp, spellCharge, damageNumber, critNumber, fog };

// Palettes: steel = a guard (cold), gold = a parry, teal = the hero's own steel, red = the archer's threat.
export const PAL = Object.freeze({
  steel: ['#141c26', '#2c4052', '#55788e', '#8fbccb', '#cdeef4', '#f2fdff', '#ffffff'],
  gold: ['#2a1606', '#6a3a10', '#c07a1e', '#f2b63a', '#ffe28a', '#fff8dc', '#ffffff'],
  goldCrit: ['#2a1206', '#5e2a0a', '#a85a14', '#e8962a', '#ffc23d', '#ffe68a', '#fff8dc', '#ffffff'],
  teal: ['#06161a', '#0f3a42', '#1f7a80', '#4fc6c0', '#a5efe6', '#e9fffb', '#ffffff'],
  tealCrit: ['#061418', '#0c3038', '#16606a', '#2ea4a4', '#62d8cc', '#a5efe6', '#e9fffb', '#ffffff'],
  red: ['#1a0608', '#4a0e12', '#8e1c1e', '#d0402e', '#ff7a4a', '#ffd2a0', '#ffffff'],
  redCrit: ['#1a0406', '#4a0a0c', '#8e1416', '#cc2a22', '#f2502e', '#ff8a5a', '#ffd2a0', '#ffffff'],
  hurt: ['#1a0508', '#4a0b12', '#8c1420', '#d42a2e', '#ff5a4a', '#ff9a86', '#ffd8cc', '#ffffff'],
  deal: ['#061418', '#0c3038', '#16606a', '#2ea4a4', '#62d8cc', '#a5efe6', '#e9fffb', '#ffffff'],
  dust: ['#18161c', '#3a3438', '#5e5650', '#8a8074', '#b4a898', '#d8ccb8', '#f2ead8'],
  fog: ['#0a1418', '#12242a', '#1c363e', '#2a4a52', '#3c6068', '#56787e', '#7a989c', '#a8c0c0'],
  arrowFletch: [0, '#20191d', '#506341', '#89999e', '#bccf9c', '#f5efd0', '#bf8959'].map(hex),
  arrowRed: [0, '#24131c', '#803642', '#d47859', '#ffaa76', '#ffe9b6', '#bf654a'].map(hex),
  arrowTeal: [0, '#121e28', '#26505c', '#61a6a5', '#a5efe6', '#efffea', '#43848b'].map(hex),
  arrowGold: [0, '#231822', '#895831', '#cb9554', '#ffdf89', '#fff7ce', '#b9763f'].map(hex),
});

const violet = ['#241a37', '#453765', '#715289', '#aa80bd', '#dfbbed', '#fff1ff', '#ffffff'];

const ribbonColors = ['#3d899e', '#91d7dc', '#e6ffff'].map(hex);

export const wardRibbon = {
  meta: { duration: 0.36 },
  draw(p, t, { from, to, dur, palette, beat, twin }) {
    const a = Math.atan2(from.tip.y - from.grip.y, from.tip.x - from.grip.x);
    const b = Math.atan2(to.tip.y - to.grip.y, to.tip.x - to.grip.x);
    const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const length = (blade) => Math.hypot(blade.tip.x - blade.grip.x, blade.tip.y - blade.grip.y);
    const startLength = length(from), endLength = length(to);
    const head = Math.min(1, t / dur);
    const fade = 1 - Math.max(0, Math.min(1, (t - dur) / 0.1));
    const tail = Math.max(0, head - (beat ? 0.32 + 0.09 * beat.intensity : 0.34));
    if (head <= tail || fade <= 0) return;
    const [outer, edge, glint] = palette?.map(hex) ?? ribbonColors;
    for (let i = 0; i <= 10; i++) {
      const u = lerp(tail, head, i / 10);
      const dir = a + turn * u;
      const x = lerp(from.grip.x, to.grip.x, u);
      const y = lerp(from.grip.y, to.grip.y, u);
      const r = lerp(startLength, endLength, u);
      const dx = Math.cos(dir) * r, dy = Math.sin(dir) * r;
      const inner = beat?.shape === 'point' ? 0.79 : beat?.shape === 'cross' ? 0.64 : 0.54;
      const ink = fade * (0.18 + i * 0.043);
      p.line(x + dx * inner, y + dy * inner, x + dx, y + dy, i > 6 ? edge : outer, ink);
      if (twin && i > 4) p.line(x + dx * 0.58 - 5, y + dy * 0.58 + 4, x + dx * 0.85 - 5, y + dy * 0.85 + 4, edge, ink * 0.68);
      if (i > 7) {
        p.px(x + dx, y + dy, glint, 0.75 * fade);
        if (beat?.linked) p.px(x + dx * 0.94 + 2, y + dy * 0.94, glint, 0.55 * fade);
      }
    }
  },
};

/**
 * Spawn one recipe on `layer` (a PixelLayer in world space). `p` is the world point it is about
 * ({x, y} for a body point; feet for ground effects). Returns nothing; the layer owns the instances.
 */
export function spawnRecipe(layer, name, p, { seed = 1, flip = false, scale = 1, heavy = false, direction = 1, anchored = false } = {}) {
  const S = (n) => (seed * 97 + n * 31) % 9973;
  switch (name) {
    case 'shieldPlant':
    case 'shieldDrive': {
      layer.spawn(shieldGuard, { x: p.x, y: p.y, drive: name === 'shieldDrive' });
      layer.spawn(ricochet, { x: p.x, y: p.y + 4, flip: true, palette: PAL.steel, stone: '#2c4052', seed: S(31), light: 0.75 }, { speed: 1.35 });
      return;
    }
    case 'shieldFooting': {
      layer.spawn(shieldFooting, { x: p.x, y: p.y });
      return;
    }
    case 'daggerLead':
    case 'crossRiposte': {
      const strong = name === 'crossRiposte';
      layer.spawn(daggerEdge, { x: p.x + (strong || anchored ? 0 : -10), y: p.y, direction, strong, anchored });
      if (strong) layer.spawn(hitSpark, { x: p.x, y: p.y + 12, height: 13, aim: -0.35, palette: violet, seed: S(32), light: 0.93 }, { delay: 0.04 });
      return;
    }
    case 'shadowSkid': {
      layer.spawn(shadowSkid, { x: p.x, y: p.y });
      return;
    }
    case 'shadowOpening': {
      layer.spawn(heavyLanding, { x: p.x, y: p.y, palette: violet, stone: '#453765', seed: S(33), light: 0.35 }, { speed: 1.55 });
      return;
    }
    case 'guard': {
      layer.spawn(hitSpark, { x: p.x - 2, y: p.y + 14, height: 14, aim: -0.4, flip: true, palette: PAL.steel, seed: S(1), light: 0.9 });
      layer.spawn(ricochet, { x: p.x - 4, y: p.y + 8, flip: true, palette: PAL.steel, stone: '#2c4052', seed: S(2), light: 0.6 }, { speed: 1.3 });
      return;
    }
    case 'guardHeavy': {
      // a red arrow stopped dead: the steel spray plus a hard white-blue burst
      layer.spawn(critHit, { x: p.x - 2, y: p.y + 18, height: 18, aim: -0.35, flip: true, palette: PAL.steel, seed: S(22), light: 1.1 }, { speed: 1.2 });
      layer.spawn(ricochet, { x: p.x - 4, y: p.y + 8, flip: true, palette: PAL.steel, stone: '#2c4052', seed: S(23), light: 0.7 }, { speed: 1.2 });
      return;
    }
    case 'guardSkid': {
      // the boots skid back on the wet stone: low dust sprays behind both feet
      const n = heavy ? 3 : 2;
      for (let i = 0; i < n; i++) {
        layer.spawn(hitSpark, { x: p.x - 10 + i * 16, y: p.y, height: heavy ? 3 : 2, aim: -0.12, flip: true, palette: PAL.dust, seed: S(24 + i), light: 0.15 }, { speed: heavy ? 1 : 1.3, delay: i * 0.02 });
      }
      return;
    }
    case 'parry': {
      layer.spawn(parry, { x: p.x, y: p.y + 22, height: 22, palette: PAL.gold, seed: S(3), light: 1.1 }, { speed: 1.2 });
      layer.spawn(hitSpark, { x: p.x, y: p.y + 16, height: 16, aim: -0.7, flip: true, palette: PAL.gold, seed: S(4) });
      return;
    }
    case 'parryPrecise': {
      layer.spawn(parry, { x: p.x, y: p.y + 24, height: 24, palette: PAL.gold, seed: S(5), light: 1.4 }, { speed: 1.1 });
      layer.spawn(critHit, { x: p.x, y: p.y + 20, height: 20, aim: -0.5, flip: true, palette: PAL.goldCrit, seed: S(6), light: 1.2 }, { speed: 1.2 });
      return;
    }
    case 'heroHit': {
      layer.spawn(bluntHit, { x: p.x, y: p.y + 14, height: 14, palette: PAL.red, warm: '#ff9a6a', dust: '#8a5a58', clod: '#5a2a2a', seed: S(7), light: 0.7 }, { speed: 1.4 });
      layer.spawn(hitSpark, { x: p.x, y: p.y + 12, height: 12, aim: 0.3, flip: true, palette: PAL.red, seed: S(8) });
      return;
    }
    case 'heroHitBig': {
      layer.spawn(critHit, { x: p.x, y: p.y + 18, height: 18, aim: 0.25, flip: true, palette: PAL.redCrit, seed: S(9), light: 1.2 }, { speed: 1.15 });
      layer.spawn(bluntHit, { x: p.x, y: p.y + 14, height: 14, palette: PAL.red, warm: '#ff9a6a', dust: '#8a5a58', clod: '#5a2a2a', seed: S(10) }, { speed: 1.3 });
      return;
    }
    case 'counterHit': {
      layer.spawn(hitSpark, { x: p.x, y: p.y + 14, height: 14, aim: -0.2, palette: PAL.teal, seed: S(11), light: 1 });
      layer.spawn(hitSpark, { x: p.x, y: p.y + 10, height: 10, aim: 0.4, palette: PAL.teal, seed: S(12) }, { delay: 0.03 });
      return;
    }
    case 'counterCrit': {
      layer.spawn(critHit, { x: p.x, y: p.y + 20, height: 20, aim: -0.15, palette: PAL.tealCrit, seed: S(13), light: 1.3 }, { speed: 1.1 });
      return;
    }
    case 'counterSlash': {
      // double-slash is drawn in front of an actor's feet facing right: put its origin a body-length before the target
      layer.spawn(doubleSlash, { x: p.x - 46 * scale, y: p.feetY ?? p.y + 50, palette: PAL.teal, sparks: ['#ffffff', '#e9fffb', '#a5efe6', '#4fc6c0'], seed: S(14), light: 1.1 }, { speed: 1.35 });
      return;
    }
    case 'heavyCounterSlash': {
      // 강반격: a two-handed cleave (smaller than 일섬's) with gold sparks off the edge
      const feet = p.feetY ?? p.y + 50;
      layer.spawn(heavyCleave, { x: p.x - 52 * scale, y: feet, palette: PAL.teal, stone: '#2c4052', seed: S(25), light: 1.2 }, { speed: 1.7 });
      layer.spawn(hitSpark, { x: p.x - 4, y: p.y + 16, height: 16, aim: -0.35, palette: PAL.gold, seed: S(26), light: 1 }, { delay: 0.02 });
      return;
    }
    case 'finisherCut': {
      layer.spawn(heavyCleave, { x: p.x - 60 * scale, y: p.feetY ?? p.y + 50, palette: PAL.tealCrit, stone: '#2c4052', seed: S(15), light: 1.4 }, { speed: 1.5 });
      layer.spawn(thrust, { x: p.x - 70 * scale, y: (p.feetY ?? p.y + 50) - 4, palette: PAL.teal, sparks: ['#ffffff', '#e9fffb', '#a5efe6', '#4fc6c0'], reach: 1.4, seed: S(16), light: 1.2 }, { speed: 1.2 });
      return;
    }
    case 'finisherBurst': {
      layer.spawn(critHit, { x: p.x, y: p.y + 24, height: 24, aim: -0.3, palette: PAL.tealCrit, seed: S(17), light: 1.6 });
      layer.spawn(critHit, { x: p.x + 4, y: p.y + 20, height: 20, aim: 0.5, palette: PAL.goldCrit, seed: S(18), light: 1.2 }, { delay: 0.05 });
      return;
    }
    case 'dashDust':
    case 'landDust': {
      layer.spawn(heavyLanding, { x: p.x, y: p.y, palette: PAL.dust, stone: '#3a3438', seed: S(19), light: 0.3 }, { speed: name === 'dashDust' ? 1.8 : 1.4 });
      return;
    }
    case 'defeat': {
      layer.spawn(critHit, { x: p.x, y: p.y + 26, height: 26, palette: PAL.goldCrit, seed: S(20), light: 1.4 });
      layer.spawn(heavyLanding, { x: p.x, y: p.feetY ?? p.y + 50, palette: PAL.dust, stone: '#3a3438', seed: S(21) }, { delay: 0.25 });
      return;
    }
    default:
      return;
  }
}

const damageReadout = {
  meta: { duration: 0.59 },
  draw(p, t, { value, ink }) {
    p.text(String(value), 0, -Math.round(9 * Math.min(1, t / 0.31)), ink, {
      font: 'big', align: 'center', outline: hex('#231c23'), a: Math.min(1, (0.59 - t) / 0.15),
    });
  },
};

export function spawnNumber(layer, p, value, tone, seed = 1) {
  if (!value) return;
  if (tone === 'finisher') {
    layer.spawn(critNumber, { ...p, text: value + '!', label: 'ZERO', palette: PAL.tealCrit, seed });
    return;
  }
  const ink = tone === 'crit' ? '#ffe28a' : tone === 'hurt' ? '#ff9a86' : '#a5efe6';
  layer.spawn(damageReadout, { ...p, value: tone === 'crit' ? value + '!' : '-' + value, ink: hex(ink) });
}
