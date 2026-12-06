import { ARCHER_ART, ART_SCALE, HERO, bgGateUrl } from '../../src/melee/art/assets.js';
import { handImage } from '../../src/melee/art/hand.js';
import crossbow from '../../assets/melee/art-review/crossbow.json';
import crossbowUrl from '../../assets/melee/art-review/crossbow.png';
import mage from '../../assets/melee/art-review/mage.json';
import mageUrl from '../../assets/melee/art-review/mage.png';
import karna from '../../assets/melee/fighters-v1/karna.json';
import karnaUrl from '../../assets/melee/fighters-v1/karna.png';
import sera from '../../assets/melee/fighters-v1/sera.json';
import seraUrl from '../../assets/melee/fighters-v1/sera.png';
import ines from '../../assets/melee/fighters-v1/ines.json';
import inesUrl from '../../assets/melee/fighters-v1/ines.png';
import liv from '../../assets/melee/fighters-v1/liv.json';
import livUrl from '../../assets/melee/fighters-v1/liv.png';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const actors = {
  hero: { data: HERO.data, url: HERO.url, x: 140, y: 236, scale: ART_SCALE },
  archer: { data: ARCHER_ART.data, url: ARCHER_ART.url, x: 316, y: 224, scale: ART_SCALE * 0.87 },
  crossbow: { data: crossbow, url: crossbowUrl, x: 316, y: 224, scale: ART_SCALE * 0.87 },
  mage: { data: mage, url: mageUrl, x: 316, y: 224, scale: ART_SCALE * 0.87 },
  karna: { data: karna, url: karnaUrl, x: 140, y: 236, scale: ART_SCALE, meleeCandidate: true },
  sera: { data: sera, url: seraUrl, x: 140, y: 236, scale: ART_SCALE, meleeCandidate: true },
  ines: { data: ines, url: inesUrl, x: 140, y: 236, scale: ART_SCALE, meleeCandidate: true },
  liv: { data: liv, url: livUrl, x: 140, y: 236, scale: ART_SCALE, meleeCandidate: true },
};
const zone = { high: 1, mid: 4, low: 7 };
const labels = {
  idle: '대기', advance: '전진', stop: '정지', retreat: '후퇴',
  guard_high: '상단 가드', guard_mid: '중단 가드', guard_low: '하단 가드',
  parry_high: '상단 패링', parry_mid: '중단 패링', parry_low: '하단 패링',
  hurt_high: '상단 피격', hurt_mid: '중단 피격', hurt_low: '하단 피격',
  counter: '반격', heavy_counter: '강반격', finisher: '일섬', victory: '승리', defeat: '쓰러짐',
  wards: '9존 가드 포즈',
  aim: '조준', attack: '기본 공격', heavy: '강공격', retreat_attack: '후퇴 공격', hurt: '피격',
};
const prep = {
  crossbow: { name: '장전', art: 'load', start: [[52, 79], [62, 78], [41, 75]], release: [33, 70] },
  mage: { name: '시전 준비', art: 'cast', start: [[58, 80], [53, 73], [66, 78]], release: [39, 74] },
};
const hand = { high: [[42, 59], [42, 55]], mid: [[42, 70], [42, 74]], low: [[43, 83], [46, 89]] };

let time = 0;
let running = true;
let previous;
let steps = [];
let duration = 0;
let background;

function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

function cel(actor, row, i, recoil = 0) {
  const [sx, sy] = actor.data.rows[row].frames[i];
  const [px, py] = actor.data.pivot;
  const size = actor.data.cell;
  const left = Math.round(actor.x - px * actor.scale);
  const top = Math.round(actor.y - py * actor.scale);
  const side = Math.round(size * actor.scale);
  ctx.save();
  if (recoil) {
    // The printed footing stays in place while the shoulder gives under recoil.
    ctx.translate(0, actor.y);
    ctx.transform(1, 0, -recoil, 1, 0, 0);
    ctx.translate(0, -actor.y);
  }
  ctx.drawImage(actor.image, sx, sy, size, size, left, top, side, side);
  ctx.restore();
}

function point(actor, x, y) {
  const [px, py] = actor.data.pivot;
  return { x: Math.round(actor.x + (x - px) * actor.scale), y: Math.round(actor.y + (y - py) * actor.scale) };
}

function pixels(x, y, mask, shades) {
  mask.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c === '.') return;
    ctx.fillStyle = shades[c];
    ctx.fillRect(x + dx, y + dy, 1, 1);
  }));
}

function focus(p, charge, tint) {
  const ring = 3 + Math.floor(6 * charge);
  ctx.fillStyle = tint;
  for (const [dx, dy] of [[-ring, 0], [ring, 0], [0, ring], [0, -ring]]) {
    ctx.fillRect(p.x + dx, p.y + dy, 2, 2);
  }
  pixels(p.x - 3, p.y - 3, ['...a...', '..aba..', '.abbba.', 'abbcbba', '.abbba.', '..aba..', '...a...'],
    { a: '#43686f', b: tint, c: '#fff0d5' });
}

function bolt(x, y, tilt) {
  for (let i = 0; i < 13; i += 1) {
    ctx.fillStyle = i < 3 ? '#fff0d5' : i < 9 ? '#b17b52' : '#e6ab60';
    ctx.fillRect(x + i, y + Math.round(i * tilt), 1, i < 3 ? 2 : 1);
  }
}

function describe(step, actorId) {
  const img = $('cue').querySelector('img');
  const value = $('cue').querySelector('output');
  value.value = step.label;
  const icon = step.art ?? (actorId === 'archer' && step.row === 'aim' ? 'aim' : null);
  img.hidden = !icon;
  if (icon) img.src = handImage('intent', icon);
}

function sequence() {
  const key = $('actor').value;
  const selected = $('row').value;
  const height = $('height').value;
  const { data } = actors[key];
  const add = (row, i, extra = {}) => {
    const contact = actors[key].meleeCandidate && row === 'attack' && i === data.events.attack.contactFrame;
    return { row, i, ms: data.rows[row].ms[i], label: contact ? '공격 접점' : labels[row], ...extra };
  };
  $('height').disabled = selected !== 'aim' && selected !== 'sequence';
  if (selected === 'sequence') {
    const a = prep[key];
    const event = data.events.attack.proposed_impact_frame;
    const aim = data.aliases[`aim_${height}`].indices;
    steps = [
      ...data.rows.attack.frames.slice(0, event).map((_, i) =>
        add('attack', i, { stage: 'prep', label: a.name, art: a.art })),
      ...aim.map((i, k) => add('aim', i, { ms: k ? 460 : 220, stage: 'aim', aim: k, label: key === 'mage' ? '마력 집중' : '견착 조준', art: a.art })),
      add('attack', event, { ms: 260, stage: 'release', label: key === 'mage' ? '방출' : '발사 반동' }),
      add('attack', event + 1, { ms: 210, stage: 'impact', label: '접점' }),
      add('attack', event + 2, { ms: 300, label: '회복' }),
      add('idle', 0, { ms: 420 }),
    ];
  } else {
    const ids = selected === 'aim' ? data.aliases[`aim_${height}`].indices : data.rows[selected].frames.map((_, i) => i);
    steps = ids.map((i) => add(selected, i));
  }
  duration = steps.reduce((sum, item) => sum + item.ms, 0);
  $('scrub').max = duration - 1;
  time = 0;
}

function draw() {
  const key = $('actor').value;
  const actor = actors[key];
  const height = $('height').value;
  const demo = $('row').value === 'sequence';
  let elapsed = time;
  let step = steps[0];
  for (const bit of steps) {
    step = bit;
    if (elapsed < bit.ms) break;
    elapsed -= bit.ms;
  }
  ctx.drawImage(background, 0, 0, 480, 270);
  const hero = actors.hero;
  const targetRow = `hurt_${height}`;
  const impact = step.stage === 'impact';
  if (actor.meleeCandidate) cel(actors.archer, 'idle', 0);
  else if (key !== 'hero') cel(hero, impact ? targetRow : 'idle', impact ? +(elapsed >= 100) : 0);
  const recoiling = demo && key === 'crossbow' && step.stage === 'release';
  const recoil = recoiling ? 0.14 * Math.max(0, 1 - elapsed / 125) : 0;
  cel(actor, step.row, step.i, recoil);

  if (demo) {
    const data = prep[key];
    const [hx, hy] = hero.data.sockets[targetRow][0][zone[height]];
    const target = point(hero, hx, hy);
    if (step.stage === 'prep' && key === 'crossbow') {
      const socket = point(actor, ...data.start[step.i]);
      bolt(socket.x - 11, socket.y - step.i, 0);
    }
    if (step.stage === 'prep' && key === 'mage' && step.i) {
      focus(point(actor, ...data.start[step.i]), step.i / 3, '#82c9c3');
    }
    if (step.stage === 'aim' && key === 'mage') {
      focus(point(actor, ...hand[height][step.aim]), 0.5 + elapsed / step.ms / 2, '#82c9c3');
    }
    if (step.stage === 'release') {
      const origin = point(actor, ...data.release);
      const progress = elapsed / step.ms;
      const x = Math.round(origin.x + (target.x - origin.x) * progress);
      const y = Math.round(origin.y + (target.y - origin.y) * progress);
      if (key === 'mage') focus({ x, y }, 0.9, '#a5efe6');
      else {
        bolt(x, y, (origin.y - target.y) / (origin.x - target.x));
        if (elapsed < 85) {
          const flash = Math.max(1, 7 - Math.floor(elapsed / 14));
          ctx.fillStyle = '#e6ab60';
          ctx.fillRect(origin.x - flash, origin.y - 4, flash, 1);
          ctx.fillRect(origin.x - flash - 2, origin.y + 3, flash, 1);
        }
      }
    }
    if (impact && elapsed < 105) focus(target, elapsed / 105, key === 'mage' ? '#a5efe6' : '#e6ab60');
  }
  describe(step, key);
  $('scrub').value = Math.floor(time);
}

function choices() {
  const key = $('actor').value;
  const select = $('row');
  select.replaceChildren();
  if (prep[key]) select.add(new Option('준비 → 조준 → 발사 → 회복', 'sequence'));
  for (const row of Object.keys(actors[key].data.rows)) select.add(new Option(labels[row], row));
  if (actors[key].meleeCandidate) select.value = 'attack';
  sequence();
  draw();
}

function tick(now) {
  if (previous != null && running) {
    time = (time + Math.min(50, now - previous)) % duration;
    draw();
  }
  previous = now;
  requestAnimationFrame(tick);
}

async function init() {
  background = await loadImage(bgGateUrl);
  await Promise.all(Object.values(actors).map(async (actor) => { actor.image = await loadImage(actor.url); }));
  $('actor').addEventListener('change', choices);
  for (const id of ['row', 'height']) $(id).addEventListener('change', () => { sequence(); draw(); });
  $('play').addEventListener('click', () => {
    running = !running;
    $('play').textContent = running ? '정지' : '재생';
  });
  $('scrub').addEventListener('input', () => {
    running = false;
    $('play').textContent = '재생';
    time = Number($('scrub').value);
    draw();
  });
  const initialActor = new URLSearchParams(location.search).get('actor');
  if (Object.hasOwn(actors, initialActor)) $('actor').value = initialActor;
  choices();
  requestAnimationFrame(tick);
}

init().catch((error) => { $('status').textContent = error.message; });
