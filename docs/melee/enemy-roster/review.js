import { Assets, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { HERO, PIVOT } from '../../../src/melee/art/assets.js';
import { MeleeStage } from '../../../src/melee/stage/stage.js';
import { drawChain, drawReflectionGuide, drawShot, pathAt } from '../../../src/melee/stage/projectile-art.js';
import { contactPose } from '../../../src/melee/stage/timeline.js';
import { spawnRecipe } from '../../../src/melee/stage/fx.js';
import roster from './roster.json';
import projectileArt from './production/projectiles.json';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
document.body.classList.toggle('capture', capture);
const control = Object.fromEntries(['enemy', 'distance', 'response', 'play', 'time', 'stage', 'status']
  .map(id => [id, document.getElementById(id)]));
const manifests = import.meta.glob('./batch-*/*/manifest.json', { import: 'default' });
const manifestFiles = new Map(Object.keys(manifests).map(path => [path.split('/')[2], path]));
const redrawn = import.meta.glob('./production/*/manifest.json', { import: 'default' });
if (params.get('style') === 'production') {
  Object.assign(manifests, redrawn);
  for (const path of Object.keys(redrawn)) manifestFiles.set(path.split('/')[2], path);
}
const styleStudy = import.meta.glob('./style-study/manifest.json', { import: 'default' });
if (params.get('style') === 'seal') {
  const study = './style-study/manifest.json';
  manifests[study] = styleStudy[study];
  manifestFiles.set('SCRIPT-N02', study);
}
const entries = roster.enemies.filter(entry => manifestFiles.has(entry.id));
for (const family of roster.families) {
  const group = document.createElement('optgroup');
  group.label = family.name;
  for (const { id, name } of entries.filter(entry => entry.family === family.id)) {
    group.append(new Option(name, id));
  }
  if (group.childElementCount) control.enemy.append(group);
}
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
const groundModes = new Set(['ring', 'stamp', 'ridge', 'cross']);
const cap = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
let current;
let play = !capture;
let time = 0;
let frameTime = 0;
let lastContact = '';
let requested = 0;

function plan(manifest, displayShots) {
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
  let phase = 1;
  manifest.patterns.forEach((pattern, i) => {
    const next = pattern.phase ?? (i > 0 && manifest.animations.transition ? 2 : 1);
    if (next !== phase) {
      add('transition');
      add('phase2Idle', null, 180);
      phase = next;
    }
    const tell = add(pattern.tell, pattern);
    const released = add(pattern.release, pattern);
    let at = released.start;
    const shots = [];
    for (const frame of released.frames) {
      if (frame.release) shots.push({ origin: frame.release, launch: at, contact: at + pattern.flightMs });
      at += frame.ms;
    }
    const recover = add(pattern.recovery, pattern);
    pattern = { ...pattern, ...shots[0], shots, tellStart: tell.start, finish: recover.end,
      displayShot: displayShots?.[pattern.release] };
    for (const clip of clips.slice(-3)) clip.pattern = pattern;
  });
  const finalPattern = clips.at(-1).pattern;
  if (groundModes.has(finalPattern.travel)) add(finalPattern.recovery, null, 340);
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
    const path = manifestFiles.get(id);
    const manifest = await manifests[path]();
    const texture = await Assets.load(new URL(path.replace('manifest.json', 'atlas.png'), import.meta.url).href);
    texture.source.scaleMode = 'nearest';
    const textures = new Map(Object.values(manifest.animations).flatMap(frames => frames.map(frame => [
      frame.index, new Texture({ source: texture.source, frame: new Rectangle(...frame.rect) }),
    ])));
    const displayShots = path.startsWith('./production/') ? projectileArt[id] : undefined;
    cache.set(id, { manifest, textures, ...plan(manifest, displayShots) });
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

function floorMark(pattern, target, elapsed) {
  const x = target.x, y = stage.hero.y + 1;
  const width = pattern.travel === 'ring' ? 26 : 15;
  const burstStart = pattern.displayShot?.floorCarrier ? pattern.contact : pattern.launch;
  const burst = cap((elapsed - burstStart) / 300);
  const paint = pattern.displayShot?.ink ?? pattern.ink;
  const color = paint ? Number.parseInt(paint.slice(1), 16) : burst > 0 ? 0xffbd7e : 0xe6c4a0;
  if (pattern.travel === 'cross') {
    floor.moveTo(x-21,y-9).lineTo(x+23,y+8).moveTo(x-23,y+8).lineTo(x+22,y-9)
      .stroke({ color, width: 2, alpha: .92 - burst*.5 });
  } else if (pattern.travel === 'ridge') {
    floor.moveTo(x-24,y).lineTo(x-13,y-6).lineTo(x-4,y-2).lineTo(x+8,y-8).lineTo(x+23,y-3)
      .stroke({ color, width: 2, alpha: .95 - burst*.45 });
    floor.moveTo(x-24,y+7).lineTo(x-13,y+1).lineTo(x-4,y+5).lineTo(x+8,y-1).lineTo(x+23,y+4)
      .stroke({ color, width: 1.5, alpha: .82 - burst*.40 });
  } else if (pattern.travel === 'ring') {
    for (const radius of [width - 8, width + burst * 7]) {
      floor.ellipse(x, y, radius, radius * .31).stroke({ color, width: 2, alpha: 0.85 - burst * .48 });
    }
  } else if (pattern.displayShot?.mark === 'fan') {
    floor.poly([x,y+5,x-20,y-2,x-11,y-9,x+1,y-11,x+13,y-8,x+20,y-2])
      .stroke({ color, width: 2, alpha: 1 - burst*.48 });
    for (const end of [-11, 1, 13]) {
      floor.moveTo(x,y+5).lineTo(x+end,y-8).stroke({ color, width: 1, alpha: .72 });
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
  if (requestedTime < time || requestedTime - time > delta + 90) {
    stage.fx.stopAll();
    lastContact = '';
  }
  time = cap(requestedTime, 0, current.end - 1);
  const clip = current.clips.find(c => time < c.end);
  const frame = keyframe(clip, time);
  const distance = control.distance.value;
  const choice = control.response.value;
  stage.placeActors(distance, true);
  stage.camera.mode = 'battle';
  stage.camera.cur = stage.cameraTarget('battle');
  const pattern = clip.pattern;
  const isGround = pattern && groundModes.has(pattern.travel);
  const outcome = isGround && choice !== 'hit' ? 'avoid' : choice;
  const zone = pattern?.zones[0];
  const targetPose = pattern && outcome !== 'avoid' ? contactPose(outcome, zone) : 'hero-ready';
  const body = stage.hero;
  const enemy = stage.archer;
  // The wagon's overhang needs more presentation clearance at the tested close layout.
  if (distance === 'close') enemy.x += current.manifest.combat?.closeClearance ??
    (current.manifest.id === 'BELL-B01' ? 12 : 0);
  stage.actorT = time / 1000;
  const sock = pattern ? HERO.socketsStart(targetPose)[zone] : null;
  const target = pattern ? body.world(sock.x, sock.y, stage.actorT) : null;
  const secondZone = pattern?.secondContactMs ? pattern.zones[1] : undefined;
  const secondPose = secondZone == null ? null : contactPose(outcome, secondZone);
  const secondSock = secondPose ? HERO.socketsStart(secondPose)[secondZone] : null;
  const secondTarget = secondSock ? body.world(secondSock.x, secondSock.y, stage.actorT) : null;
  const contact = pattern?.shots.findLast(shot => time >= shot.contact) ?? pattern?.shots[0];
  const dt = contact ? time - contact.contact : 0;
  const lastPattern = current.clips.filter(c => c.pattern).at(-1).pattern;
  const setback = pattern?.travel === 'kite' ? 15 : current.manifest.combat?.setback ?? 0;
  const retreat = pattern ? cap((time - pattern.tellStart) / 410) * setback *
    (1 - cap((time - pattern.contact - 100) / 380)) : 0;
  const baseX = enemy.x;
  enemy.x += retreat;
  if (isGround && outcome === 'avoid') {
    const step = cap((dt + 340) / 260);
    body.x -= 34 * step;
    if (dt > -340 && dt < 20) setPose('hero-step-back', dt + 340);
    else setPose('hero-ready');
  } else if (pattern && dt >= 0 && dt < 330) {
    const secondDt = pattern.secondContactMs ? time - pattern.launch - pattern.secondContactMs : -1;
    setPose(secondDt >= 0 ? secondPose : targetPose, secondDt >= 0 ? secondDt : dt);
  } else if (pattern && outcome === 'guard' && dt > -130 && dt < 0) {
    const height = zone < 3 ? 'high' : zone < 6 ? 'mid' : 'low';
    setPose('hero-guard-' + height, dt + 130);
  } else if (!pattern && lastPattern && groundModes.has(lastPattern.travel)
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
  if (lastPattern.displayShot?.fixture === 'igniter') {
    const at = enemy.world(...lastPattern.origin, stage.actorT);
    const pressed = time >= lastPattern.launch && time < lastPattern.launch + 190;
    floor.poly([at.x-7,at.y+2,at.x-5,at.y-2,at.x+5,at.y-2,at.x+7,at.y+2])
      .fill(0x302628).stroke({ color: 0x1e171b, width: 1 });
    floor.rect(at.x-4,at.y-2,8,2).fill(pressed ? 0xefb56e : 0x876b56);
    if (!pressed) floor.rect(at.x-2,at.y-4,4,2).fill(0xbda68b);
  }
  if (pattern) {
    const src = enemy.world(...pattern.origin, stage.actorT);
    src.x += baseX + setback - enemy.x;
    if (pattern.displayShot?.guide === 'reflection' && time >= pattern.launch - 240 && time < pattern.launch) {
      drawReflectionGuide(trace, src, target, pattern.displayShot.ink ?? pattern.ink);
    }
    if (isGround) {
      if (time > pattern.tellStart + 100) floorMark(pattern, target, time);
      if (pattern.zones.length > 1 && time > pattern.tellStart + 160) {
        const other = HERO.socketsStart('hero-ready')[pattern.zones[1]];
        const point = { x: target.x + (other.x - sock.x) * body.k, y: target.y };
        floorMark(pattern, point, time - 60);
      }
      if (time >= pattern.launch && time < pattern.launch + 260) {
        floor.ellipse(src.x + 2, src.y, 7, 2.5).stroke({ color: 0xe9b780, width: 1, alpha: .8 });
      }
      if (pattern.displayShot?.floorCarrier && time >= pattern.launch && time < pattern.contact) {
        const landing = { x: target.x, y: stage.hero.y + 1 };
        const progress = (time - pattern.launch) / pattern.flightMs;
        drawShot(trace, pathAt(src, landing, progress, 'slide'), src, pattern);
      }
    } else if (time >= pattern.launch) {
      const u = (time - pattern.launch) / pattern.flightMs;
      if (pattern.travel === 'reel' || pattern.travel === 'return') {
        const tether = enemy.world(...frame.tether, stage.actorT);
        if (u <= 1) {
          const p = pathAt(src, target, u, 'reel');
          drawChain(trace, tether, p, u);
          drawShot(trace, p, pathAt(src, target, u - .06, 'reel'), pattern);
        } else {
          const elapsed = time - pattern.launch;
          const pivot = pattern.secondContactMs ?? pattern.flightMs;
          const turn = secondTarget ? cap((elapsed - pattern.flightMs) / (pivot - pattern.flightMs)) : 0;
          const retract = cap((elapsed - pivot) / (pattern.reattachMs - pivot));
          const arc = secondTarget ? { x: n(target.x + (secondTarget.x - target.x) * turn + 19 * Math.sin(turn * Math.PI)),
            y: n(target.y + (secondTarget.y - target.y) * turn - 8 * Math.sin(turn * Math.PI)) } : target;
          const tip = pathAt(arc, tether, retract, 'reel');
          if (elapsed < pattern.reattachMs) {
            drawChain(trace, tether, tip, 0.5 * (1 - retract));
            drawShot(trace, tip, tether, pattern);
          }
        }
      } else {
        for (const shot of pattern.shots) {
          if (time < shot.launch) continue;
          const progress = (time - shot.launch) / pattern.flightMs;
          const origin = enemy.world(...shot.origin, stage.actorT);
          origin.x += baseX + setback - enemy.x;
          if (progress <= 1) {
            const p = pathAt(origin, target, progress, pattern.travel);
            const rear = pathAt(origin, target, progress - .05, pattern.travel);
            drawShot(trace, p, progress === 0 ? { x: p.x + 1, y: p.y } : rear, pattern);
          } else {
            const since = time - shot.contact;
            const returnMs = Math.min(320, pattern.finish - shot.contact);
            if (outcome === 'parry' && since < returnMs) {
              const receiver = enemy.world(...pattern.receiver, stage.actorT);
              drawShot(trace, pathAt(target, receiver, since / returnMs, 'return'), target, pattern);
            } else if (outcome === 'guard' && since < 110) {
              const ground = { x: target.x + 12, y: target.y + 18 };
              drawShot(trace, pathAt(target, ground, since / 110, 'return'), target, pattern);
            }
          }
        }
      }
    }
    const hitKey = contact.launch + ':' + outcome;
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
  const onReturn = secondZone != null && time >= pattern.launch + pattern.secondContactMs;
  return { frame: frame.index, state: clip.state, foot: frame.foot, distance, outcome,
    release: frame.release, target: onReturn ? secondTarget : target, targetZone: onReturn ? secondZone : zone,
    heroX: body.x, enemyX: enemy.x, duration: current.end };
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

await select(manifestFiles.has(params.get('id')) ? params.get('id') : entries[0].id);
if (capture) {
  window.enemyReview = {
    select: async (id, distance = 'mid', outcome = 'parry') => {
      control.distance.value = distance; control.response.value = outcome; await select(id);
    },
    render: (ms, dt) => {
      if (stage.app.screen.width !== control.stage.clientWidth ||
          stage.app.screen.height !== control.stage.clientHeight) stage.app.resize();
      return render(ms, dt);
    },
    duration: () => current.end,
    clips: () => current.clips.map(({ state, start, end, pattern, frames }) => ({ state, start, end, pattern, frames })),
    frame: () => stage.app.canvas.toDataURL(),
  };
} else requestAnimationFrame(animate);
