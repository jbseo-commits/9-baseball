import { Assets, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { HERO, PIVOT } from '../../../src/melee/art/assets.js';
import { MeleeStage } from '../../../src/melee/stage/stage.js';
import { contactPose } from '../../../src/melee/stage/timeline.js';
import { spawnRecipe } from '../../../src/melee/stage/fx.js';
import roster from './roster.json';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
document.body.classList.toggle('capture', capture);
const control = Object.fromEntries(['enemy', 'distance', 'response', 'play', 'time', 'stage', 'status']
  .map(id => [id, document.getElementById(id)]));
const entries = roster.enemies.filter(entry => entry.batch === 1);
for (const { id, name } of entries) control.enemy.add(new Option(name, id));
const manifests = import.meta.glob('./batch-01/*/manifest.json', { eager: true, import: 'default' });
const stage = await new MeleeStage(control.stage, { reducedMotion: true }).init();
stage.app.stop();
stage.archer.sprite.visible = false;
stage.archer.white.visible = false;
const actor = new Sprite();
actor.anchor.set(PIVOT[0] / 160, PIVOT[1] / 160);
actor.tint = stage.archer.sprite.tint;
stage.archer.view.addChild(actor);
const trace = new Graphics();
stage.world.addChildAt(trace, stage.world.getChildIndex(stage.overlay));
const floor = new Graphics();
stage.world.addChildAt(floor, stage.world.getChildIndex(stage.archer.view));
const cache = new Map();
const n = Math.round;
const cap = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
let current;
let play = !capture;
let time = 0;
let frameTime = 0;
let lastContact = '';
let requested = 0;

function plan(manifest) {
  const clips = [];
  let end = 0;
  const add = (state, pattern, extra = 0) => {
    const frames = manifest.animations[state];
    const entry = { state, pattern, start: end, end: end + frames.reduce((ms, frame) => ms + frame.ms, extra), frames };
    clips.push(entry);
    end = entry.end;
    return entry;
  };
  add('idle', null, 250);
  manifest.patterns.forEach((pattern, i) => {
    if (i > 0 && manifest.animations.transition) add('transition');
    if (i > 0 && manifest.animations.phase2Idle) add('phase2Idle', null, 180);
    const tell = add(pattern.tell, pattern);
    const released = add(pattern.release, pattern);
    const event = released.frames.find(frame => frame.release);
    released.releaseAt = released.start + released.frames.slice(0, released.frames.indexOf(event))
      .reduce((ms, frame) => ms + frame.ms, 0);
    const recover = add(pattern.recovery, pattern);
    pattern = { ...pattern, origin: event.release, tellStart: tell.start, launch: released.releaseAt, finish: recover.end,
      contact: released.releaseAt + pattern.flightMs };
    for (const clip of clips.slice(-3)) clip.pattern = pattern;
  });
  const finalPattern = clips.at(-1).pattern;
  if (['ring', 'stamp'].includes(finalPattern.travel)) add(finalPattern.recovery, null, 340);
  add('hurt');
  add('defeat', null, 550);
  for (const entry of clips.filter(c => c.state.startsWith('release'))) {
    entry.pattern.receiver = clips.find(c => c.start === entry.pattern.finish).frames[0].contact;
  }
  return { clips, end };
}

async function select(id) {
  const sequence = ++requested;
  if (!cache.has(id)) {
    const path = './batch-01/' + id + '/manifest.json';
    const manifest = manifests[path];
    const texture = await Assets.load(new URL(path.replace('manifest.json', 'atlas.png'), import.meta.url).href);
    texture.source.scaleMode = 'nearest';
    const textures = new Map(Object.values(manifest.animations).flatMap(frames => frames.map(frame => [
      frame.index, new Texture({ source: texture.source, frame: new Rectangle(...frame.rect) }),
    ])));
    cache.set(id, { manifest, textures, ...plan(manifest) });
  }
  if (sequence !== requested) return;
  const entry = entries.find(enemy => enemy.id === id);
  current = cache.get(id);
  control.enemy.value = id;
  control.time.max = current.end - 1;
  control.status.textContent = entry.name + ' · ' + entry.tell + ' · ' + entry.counterplay;
  time = 0;
  lastContact = '';
  stage.fx.stopAll();
  render(0);
}

function keyframe(clip, elapsed) {
  let local = elapsed - clip.start;
  for (const frame of clip.frames) {
    if (local < frame.ms) return frame;
    local -= frame.ms;
  }
  return clip.frames.at(-1);
}

function setPose(name, local = 0) {
  stage.hero.setPose(name, 0);
  stage.hero.apply(Math.max(0, local) / 1000);
}

function pathAt(source, target, u, travel) {
  const v = cap(u);
  const x = source.x + (target.x - source.x) * v;
  let y = source.y + (target.y - source.y) * v;
  if (travel === 'bead') {
    y -= (1 - v) * 16 * Math.abs(Math.sin(v * Math.PI * 3));
  } else if (travel === 'kite') y -= 32 * Math.sin(Math.PI * v);
  return { x: n(x), y: n(y) };
}

function drawShot(at, behind, medium) {
  const angle = Math.atan2(behind.y - at.y, behind.x - at.x);
  const length = medium === 'glass' ? 8 : 6;
  const tail = { x: n(at.x + Math.cos(angle) * length), y: n(at.y + Math.sin(angle) * length) };
  const side = { x: -Math.sin(angle) * 2, y: Math.cos(angle) * 2 };
  const ink = { bell: 0xffcc9d, glass: 0xe2efe2, bead: 0xd3bfa3, kite: 0xd7e6c8, reel: 0xf4dbb3 }[medium];
  if (medium === 'bead') {
    trace.circle(at.x, at.y, 2.7).fill(0x261e19);
    trace.circle(at.x, at.y - 1, 1.8).fill(ink);
  } else if (medium === 'reel') {
    trace.moveTo(tail.x + side.x, tail.y + side.y).lineTo(at.x, at.y)
      .lineTo(at.x - side.x, at.y - side.y).lineTo(tail.x - side.x, tail.y - side.y)
      .stroke({ color: ink, width: 2 });
  } else {
    trace.poly([at.x, at.y, tail.x + side.x, tail.y + side.y,
      tail.x, tail.y, tail.x - side.x, tail.y - side.y]).fill(ink).stroke({ color: 0x252122, width: .9 });
  }
}

function drawChain(a, b, u) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const x = n(a.x + (b.x - a.x) * f);
    const y = n(a.y + (b.y - a.y) * f + 10 * Math.sin(Math.PI * f) * Math.sin(Math.PI * u));
    trace.rect(x, y, i % 2 ? 4 : 2, 2).fill(i % 2 ? 0x92765f : 0xc6ad86);
  }
}

function floorMark(pattern, target, elapsed) {
  const x = target.x, y = stage.hero.y + 1;
  const width = pattern.travel === 'ring' ? 26 : 15;
  const burst = cap((elapsed - pattern.launch) / 300);
  const color = burst > 0 ? 0xffbd7e : 0xe6c4a0;
  if (pattern.travel === 'ring') {
    for (const radius of [width - 8, width + burst * 7]) {
      floor.ellipse(x, y, radius, radius * .31).stroke({ color, width: 2, alpha: 0.85 - burst * .48 });
    }
  } else {
    floor.poly([x - width, y + 4, x - width + 5, y - 8, x + width, y - 8, x + width - 5, y + 4])
      .stroke({ color, width: 2, alpha: 1 - burst * .52 });
    floor.moveTo(x - 8, y + 2).lineTo(x - 3, y - 6).moveTo(x + 2, y + 2).lineTo(x + 7, y - 6)
      .stroke({ color, width: 1.5, alpha: 0.75 });
  }
  if (burst > 0 && burst < 1) {
    const rise = Math.sin(burst * Math.PI) * 19;
    for (const dx of [-9, 0, 9]) trace.poly([x + dx - 2, y, x + dx, y - rise + Math.abs(dx) / 2, x + dx + 3, y])
      .fill({ color, alpha: .9 - burst * .5 });
  }
}

function render(requestedTime, delta = 0) {
  if (!current) return null;
  time = cap(requestedTime, 0, current.end - 1);
  const clip = current.clips.find(c => time < c.end);
  const frame = keyframe(clip, time);
  const distance = control.distance.value;
  const choice = control.response.value;
  stage.placeActors(distance, true);
  stage.camera.mode = 'battle';
  stage.camera.cur = stage.cameraTarget('battle');
  const pattern = clip.pattern;
  const isGround = pattern && ['ring', 'stamp'].includes(pattern.travel);
  const outcome = isGround && choice !== 'hit' ? 'avoid' : choice;
  const zone = pattern?.zones[0];
  const targetPose = pattern && outcome !== 'avoid' ? contactPose(outcome, zone) : 'hero-ready';
  const body = stage.hero;
  const enemy = stage.archer;
  // The wagon's overhang needs more presentation clearance at the tested close layout.
  if (distance === 'close' && current.manifest.id === 'BELL-B01') enemy.x += 12;
  stage.actorT = time / 1000;
  const sock = pattern ? HERO.socketsStart(targetPose)[zone] : null;
  const target = pattern ? body.world(sock.x, sock.y, stage.actorT) : null;
  const secondSock = pattern?.travel === 'reel' ? HERO.socketsStart(targetPose)[pattern.zones[1]] : null;
  const secondTarget = secondSock ? body.world(secondSock.x, secondSock.y, stage.actorT) : null;
  const dt = pattern ? time - pattern.contact : 0;
  const lastPattern = current.clips.filter(c => c.pattern).at(-1).pattern;
  const retreat = pattern?.travel === 'kite' ? cap((time - pattern.tellStart) / 410) * 15 *
    (1 - cap((time - pattern.contact - 100) / 380)) : 0;
  enemy.x += retreat;
  if (isGround && outcome === 'avoid') {
    const step = cap((dt + 340) / 260);
    body.x -= 34 * step;
    if (dt > -340 && dt < 20) setPose('hero-step-back', dt + 340);
    else setPose('hero-ready');
  } else if (pattern && dt >= 0 && dt < 330) {
    const secondDt = pattern.secondContactMs ? time - pattern.launch - pattern.secondContactMs : -1;
    setPose(targetPose, secondDt >= 0 ? secondDt : dt);
  } else if (pattern && outcome === 'guard' && dt > -130 && dt < 0) {
    const height = zone < 3 ? 'high' : zone < 6 ? 'mid' : 'low';
    setPose('hero-guard-' + height, dt + 130);
  } else if (!pattern && lastPattern && ['ring', 'stamp'].includes(lastPattern.travel)
             && clip.start >= lastPattern.finish && clip.state !== 'defeat') {
    // Separate studio counter beat. Move into visual sword reach before showing contact.
    const advance = Math.max(0, enemy.x - body.x - (current.manifest.id === 'BELL-B01' ? 112 : 84));
    const hurtStart = current.clips.find(c => c.state === 'hurt').start;
    const progress = cap((time - lastPattern.finish) / (hurtStart - lastPattern.finish));
    body.x += advance * progress;
    setPose(time < hurtStart - 100 ? 'hero-dash' : 'hero-counter',
      time < hurtStart - 100 ? (time - lastPattern.finish) : time - hurtStart + 100);
  } else setPose('hero-ready', time);

  stage.archer.apply(stage.actorT);
  actor.texture = current.textures.get(frame.index);
  actor.scale.set(stage.archer.k);
  floor.clear();
  trace.clear();
  if (pattern) {
    const src = enemy.world(...pattern.origin, stage.actorT);
    if (pattern.travel === 'kite') {
      src.x += 15 - retreat;
    }
    if (isGround) {
      if (time > pattern.tellStart + 100) floorMark(pattern, target, time);
      if (pattern.travel === 'ring' && time >= pattern.launch) {
        const other = HERO.socketsStart('hero-ready')[pattern.zones[1]];
        const point = { x: target.x + (other.x - sock.x) * body.k, y: target.y };
        floorMark(pattern, point, time - 60);
      }
      if (time >= pattern.launch && time < pattern.launch + 260) {
        floor.ellipse(src.x + 2, src.y, 7, 2.5).stroke({ color: 0xe9b780, width: 1, alpha: .8 });
      }
    } else if (time >= pattern.launch) {
      const u = (time - pattern.launch) / pattern.flightMs;
      if (pattern.travel === 'reel') {
        const tether = enemy.world(...frame.tether, stage.actorT);
        if (u <= 1) {
          const p = pathAt(src, target, u, 'reel');
          drawChain(tether, p, u);
          drawShot(p, pathAt(src, target, u - .06, 'reel'), 'reel');
        } else {
          const elapsed = time - pattern.launch;
          const turn = cap((elapsed - pattern.flightMs) / (pattern.secondContactMs - pattern.flightMs));
          const retract = cap((elapsed - pattern.secondContactMs) / (pattern.reattachMs - pattern.secondContactMs));
          const arc = { x: n(target.x + (secondTarget.x - target.x) * turn + 19 * Math.sin(turn * Math.PI)),
            y: n(target.y + (secondTarget.y - target.y) * turn - 8 * Math.sin(turn * Math.PI)) };
          const tip = pathAt(arc, tether, retract, 'reel');
          if (elapsed < pattern.reattachMs) {
            drawChain(tether, tip, 0.5 * (1 - retract));
            drawShot(tip, tether, 'reel');
          }
        }
      } else if (u <= 1) {
        const p = pathAt(src, target, u, pattern.travel);
        const rear = pathAt(src, target, u - .05, pattern.travel);
        drawShot(p, u === 0 ? { x: p.x + 1, y: p.y } : rear, pattern.travel);
      } else if (outcome === 'parry' && time < pattern.finish) {
        const receiver = enemy.world(...pattern.receiver, stage.actorT);
        drawShot(pathAt(target, receiver, dt / (pattern.finish - pattern.contact), 'return'), target, pattern.travel);
      } else if (outcome === 'guard' && dt < 110) {
        const floor = { x: target.x + 12, y: target.y + 18 };
        drawShot(pathAt(target, floor, dt / 110, 'return'), target, pattern.travel);
      }
    }
    const hitKey = pattern.launch + ':' + outcome;
    const secondDt = pattern.secondContactMs ? time - pattern.launch - pattern.secondContactMs : -1;
    const second = secondDt >= 0;
    const moment = second ? secondDt : dt;
    const activeKey = hitKey + (second ? ':return' : ':outbound');
    if (moment >= 0 && moment < 100 && delta > 0 && lastContact !== activeKey && outcome !== 'avoid') {
      const at = second ? secondTarget : target;
      const effect = outcome === 'parry' ? 'parry' : outcome === 'guard' ? 'guard' : 'heroHit';
      spawnRecipe(stage.fx, effect, at, { seed: zone + 130, scale: 0.87 });
      lastContact = activeKey;
    }
  }
  stage.drawShadows();
  stage.fx.update(delta / 1000);
  stage.updateCamera(0);
  stage.app.renderer.render(stage.app.stage);
  control.time.value = time;
  return { frame: frame.index, state: clip.state, foot: frame.foot, distance, outcome,
    release: frame.release, target, heroX: body.x, enemyX: enemy.x, duration: current.end };
}

control.enemy.onchange = () => select(control.enemy.value).catch(report);
control.distance.onchange = () => render(time);
control.response.onchange = () => render(time);
control.time.oninput = () => { play = false; control.play.textContent = '재생'; render(Number(control.time.value)); };
control.play.onclick = () => {
  play = !play;
  control.play.textContent = play ? '일시정지' : '재생';
};
function report(error) { control.status.textContent = error.message; console.error(error); }
function animate(now) {
  const dt = frameTime ? Math.min(80, now - frameTime) : 0;
  frameTime = now;
  if (play) {
    if (time + dt >= current.end) { time = 0; lastContact = ''; }
    render(time + dt, dt);
  }
  requestAnimationFrame(animate);
}

await select(entries[0].id);
if (capture) {
  window.enemyReview = {
    select: async (id, distance = 'mid', outcome = 'parry') => {
      control.distance.value = distance; control.response.value = outcome; await select(id);
    },
    render: (ms, dt) => {
      stage.app.resize();
      return render(ms, dt);
    },
    duration: () => current.end,
    clips: () => current.clips.map(({ state, start, end, pattern }) => ({ state, start, end, pattern })),
    frame: () => stage.app.canvas.toDataURL(),
  };
} else requestAnimationFrame(animate);
