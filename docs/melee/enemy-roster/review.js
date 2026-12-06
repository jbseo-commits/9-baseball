import { Assets, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { HERO, PIVOT } from '../../../src/melee/art/assets.js';
import { MeleeStage } from '../../../src/melee/stage/stage.js';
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
const shotAliases = { bell: 'shard', glass: 'shard', bead: 'ball', kite: 'dart', reel: 'hook' };
const shotPalette = { shard: 0xffcc9d, dart: 0xd7e6c8, ember: 0xeeac72, ball: 0xd3bfa3,
  hook: 0xf4dbb3, disc: 0xdac9aa, barb: 0xb7c791, spike: 0xffdfbc, spark: 0xffdeb7,
  ribbon: 0xebc9a9, water: 0xbce4db, ink: 0xcbbbd5 };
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

function pathAt(source, target, u, travel) {
  const v = cap(u);
  const x = source.x + (target.x - source.x) * v;
  let y = source.y + (target.y - source.y) * v;
  if (travel === 'bead') {
    y -= (1 - v) * 16 * Math.abs(Math.sin(v * Math.PI * 3));
  } else if (travel === 'kite' || travel === 'arc') {
    y -= (travel === 'kite' ? 32 : 25) * Math.sin(Math.PI * v);
  } else if (travel === 'skip' || travel === 'slide') {
    y += 14 * Math.sin(Math.PI * v) - (travel === 'skip' ? 12 * Math.abs(Math.sin(Math.PI * 3 * v)) : 0);
  } else if (travel === 'beam') {
    y -= (v < .55 ? v/.55 : (1-v)/.45) * 23;
  }
  return { x: n(x), y: n(y) };
}

function drawShot(at, behind, pattern) {
  const kind = pattern.displayShot?.kind ?? pattern.shot ?? shotAliases[pattern.travel];
  const color = pattern.displayShot?.ink ?? pattern.ink;
  const ink = color ? Number.parseInt(color.slice(1), 16) : shotPalette[kind];
  const angle = Math.atan2(behind.y - at.y, behind.x - at.x);
  const length = ['seedPod', 'ashRibbon', 'shellSpine'].includes(kind) ? 15 : ['dart', 'spike', 'barb'].includes(kind) ? 12 : 7;
  const tail = { x: n(at.x + Math.cos(angle) * length), y: n(at.y + Math.sin(angle) * length) };
  const side = { x: -Math.sin(angle) * 2, y: Math.cos(angle) * 2 };
  if (kind === 'ballast') {
    trace.poly([at.x-5,at.y-2,at.x-3,at.y-5,at.x+3,at.y-5,at.x+6,at.y-1,
      at.x+4,at.y+5,at.x-3,at.y+6,at.x-6,at.y+2]).fill(0x342d2d).stroke({ color: 0x19191c, width: 1 });
    trace.rect(at.x-3,at.y-3,4,2).fill(ink);
    trace.rect(at.x-4,at.y,1,2).fill(ink);
    trace.rect(at.x+1,at.y-6,3,2).fill(0xa78560);
  } else if (kind === 'woodenBall') {
    trace.poly([at.x-6,at.y-2,at.x-3,at.y-6,at.x+3,at.y-6,at.x+6,at.y-3,
      at.x+6,at.y+3,at.x+2,at.y+6,at.x-3,at.y+6,at.x-6,at.y+3])
      .fill(0x835137).stroke({ color: 0x2c2220, width: 1 });
    trace.ellipse(at.x-1,at.y-1,4,4).fill(ink);
    trace.ellipse(at.x-2,at.y-1,2.8,3.5).stroke({ color: 0xb67f58, width: 1 });
    trace.rect(at.x-3,at.y-4,3,1).fill(0xecd2a0);
  } else if (kind === 'emberCage') {
    trace.poly([at.x-8,at.y,at.x-5,at.y-6,at.x+1,at.y-7,at.x+7,at.y-4,
      at.x+8,at.y+2,at.x+3,at.y+7,at.x-4,at.y+6]).fill(0x55352e)
      .stroke({ color: 0x251c1d, width: 2 });
    trace.circle(at.x,at.y,4).fill(ink);
    trace.rect(at.x-2,at.y-2,3,2).fill(0xffd08e);
    trace.moveTo(at.x-4,at.y-5).lineTo(at.x-2,at.y+6).moveTo(at.x+4,at.y-5).lineTo(at.x+3,at.y+6)
      .stroke({ color: 0x936744, width: 1.5 });
  } else if (kind === 'ashPan') {
    trace.poly([at.x-11,at.y-4,at.x-6,at.y-1,at.x+4,at.y,at.x+10,at.y-4,
      at.x+7,at.y+3,at.x+1,at.y+5,at.x-6,at.y+3]).fill(0x57454a)
      .stroke({ color: 0x282228, width: 1 });
    trace.moveTo(at.x-10,at.y-3).lineTo(at.x-5,at.y).lineTo(at.x+4,at.y+1).lineTo(at.x+9,at.y-3)
      .stroke({ color: ink, width: 1.5 });
  } else if (kind === 'brineBubble') {
    trace.circle(at.x,at.y,6).fill({ color: 0x6b9fab, alpha: .48 })
      .stroke({ color: 0x283f4a, width: 2 });
    trace.circle(at.x,at.y,5).stroke({ color: ink, width: 1.25 });
    trace.rect(at.x-3,at.y-4,3,2).fill(0xe0f3ed);
    trace.rect(at.x+2,at.y+2,2,1).fill(0xaecbd0);
  } else if (kind === 'saltCrystal') {
    trace.poly([at.x-6,at.y,at.x-3,at.y-5,at.x+2,at.y-6,at.x+6,at.y-2,
      at.x+5,at.y+3,at.x,at.y+5,at.x-4,at.y+3])
      .fill(ink).stroke({ color: 0x455054, width: 1 });
    trace.poly([at.x-3,at.y-3,at.x+2,at.y-4,at.x+1,at.y,at.x-4,at.y+1]).fill(0xe2e2cb);
  } else if (kind === 'shellSpine') {
    trace.poly([at.x,at.y,tail.x+side.x*2,tail.y+side.y*2,tail.x-side.x*2,tail.y-side.y*2])
      .fill(ink).stroke({ color: 0x3d3536, width: 1 });
    trace.moveTo(tail.x+side.x,tail.y+side.y).lineTo(at.x+n((tail.x-at.x)*.48),at.y-2)
      .stroke({ color: 0xeaddc0, width: 1 });
  } else if (kind === 'magnet' || kind === 'clod') {
    const sideInk = kind === 'clod' ? 0x734b39 : 0x3c3937;
    trace.poly([at.x-4,at.y-4,at.x+3,at.y-5,at.x+5,at.y-2,at.x+4,at.y+4,
      at.x-3,at.y+5,at.x-5,at.y+2]).fill(sideInk).stroke({ color: 0x201d1e, width: 1 });
    trace.poly([at.x-3,at.y-3,at.x+2,at.y-4,at.x+3,at.y,at.x-3,at.y+1]).fill(ink);
    trace.rect(at.x-3,at.y-2,1,2).fill(0xe3d8c4);
  } else if (kind === 'hollowRing') {
    const outline = [at.x-5,at.y-2,at.x-2,at.y-5,at.x+2,at.y-5,at.x+5,at.y-2,
      at.x+5,at.y+2,at.x+2,at.y+5,at.x-2,at.y+5,at.x-5,at.y+2];
    trace.poly(outline).stroke({ color: 0x211b1e, width: 4 });
    trace.poly(outline).stroke({ color: ink, width: 2 });
    trace.moveTo(at.x-4,at.y-2).lineTo(at.x-2,at.y-4).lineTo(at.x+1,at.y-4)
      .stroke({ color: 0xefddbc, width: 1 });
  } else if (kind === 'spool') {
    trace.ellipse(at.x+3,at.y+1,5,4).fill(0x493728).stroke({ color: 0x231d1b, width: 1 });
    trace.ellipse(at.x,at.y,5,4).fill(ink).stroke({ color: 0x271f1d, width: 1 });
    trace.ellipse(at.x,at.y,2,1.6).fill(0x2b2324);
    trace.rect(at.x-3,at.y-2,3,1).fill(0xd7b88d);
  } else if (kind === 'seedPod') {
    const x = n((at.x + tail.x) / 2), y = n((at.y + tail.y) / 2);
    trace.poly([at.x,at.y,x+side.x*2,y+side.y*2,tail.x,tail.y,
      x-side.x*2,y-side.y*2]).fill(ink).stroke({ color: 0x362820, width: 1 });
    trace.rect(x-2,y-2,4,1).fill(0xffe8be);
  } else if (kind === 'tetherHook') {
    const points = [[6,1],[0,1],[-3,0],[-4,-2],[-2,-4],[1,-4]];
    const outline = points.flatMap(([along, across]) => [
      n(at.x + along*Math.cos(angle) - across*Math.sin(angle)),
      n(at.y + along*Math.sin(angle) + across*Math.cos(angle)),
    ]);
    trace.poly(outline, false).stroke({ color: 0x211a1d, width: 4 });
    trace.poly(outline, false).stroke({ color: ink, width: 2 });
  } else if (kind === 'inkCloud') {
    trace.poly([at.x-7,at.y,at.x-6,at.y-3,at.x-2,at.y-5,at.x+2,at.y-4,
      at.x+3,at.y-2,at.x+6,at.y-2,at.x+7,at.y+1,at.x+4,at.y+4,at.x-3,at.y+4])
      .fill(0x352638).stroke({ color: 0x211d29, width: 1 });
    trace.rect(at.x-4,at.y-3,4,2).fill(ink);
    trace.rect(at.x+1,at.y+1,3,1).fill(ink);
    trace.rect(tail.x+1,tail.y+1,2,2).fill(ink);
  } else if (kind === 'ashRibbon') {
    const x = n((at.x + tail.x) / 2), y = n((at.y + tail.y) / 2);
    trace.poly([at.x,at.y,x+side.x,y+side.y,tail.x+side.x*2,tail.y+side.y*2,
      tail.x,tail.y,x-side.x*2,y-side.y*2]).fill(ink).stroke({ color: 0x322831, width: 1 });
    trace.moveTo(at.x,at.y).lineTo(x,y).stroke({ color: 0xe0d5c5, width: 1 });
  } else if (kind === 'wax') {
    trace.poly([at.x-4,at.y,at.x-2,at.y-4,at.x+2,at.y-3,at.x+5,at.y-1,
      at.x+3,at.y+3,at.x-1,at.y+4]).fill(ink).stroke({ color: 0x302123, width: 1 });
    trace.moveTo(at.x-3, at.y).lineTo(at.x-2, at.y-3).lineTo(at.x+1, at.y-3)
      .stroke({ color: 0xffe0ad, width: 1 });
  } else if (kind === 'ball' || kind === 'ember' || kind === 'water') {
    trace.circle(at.x, at.y, kind === 'ball' ? 3 : 4).fill(0x282024);
    trace.circle(at.x, at.y - 1, 2.4).fill(ink);
    trace.rect(at.x - 1, at.y - 2, 2, 1).fill(0xffeed5);
    if (kind === 'ember') trace.rect(tail.x, tail.y, 3, 2).fill({ color: ink, alpha: .65 });
  } else if (kind === 'hook') {
    trace.moveTo(tail.x + side.x, tail.y + side.y).lineTo(at.x, at.y)
      .lineTo(at.x - side.x, at.y - side.y).lineTo(tail.x - side.x, tail.y - side.y)
      .stroke({ color: ink, width: 2 });
  } else if (kind === 'disc') {
    trace.ellipse(at.x, at.y, 5, 2.3).stroke({ color: ink, width: 2 });
    trace.rect(at.x - 2, at.y, 3, 1).fill(0x1f1921);
  } else if (kind === 'scrapPlate') {
    trace.ellipse(at.x,at.y+1,8,3).fill(0x423942).stroke({ color: 0x231c21, width: 1 });
    trace.ellipse(at.x,at.y-1,7.5,2.5).fill(ink);
    trace.rect(at.x-4,at.y-2,5,1).fill(0xe1d1b9);
  } else if (kind === 'spark' || kind === 'ribbon' || kind === 'ink') {
    trace.poly([at.x-3,at.y,at.x,at.y-3,tail.x+side.x*2,tail.y+side.y*2,
      tail.x,tail.y,tail.x-side.x*2,tail.y-side.y*2]).fill({ color: ink, alpha: .86 });
    trace.rect(at.x - 1, at.y, 3, 2).fill(0xffead2);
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

function drawReflectionGuide(source, target, color) {
  const bend = pathAt(source, target, .55, 'beam');
  const ink = Number.parseInt(color.slice(1), 16);
  for (const [start, end] of [[source, bend], [bend, target]]) {
    const count = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 9));
    for (let index = 1; index < count; index++) {
      const x = n(start.x + (end.x - start.x) * index / count);
      const y = n(start.y + (end.y - start.y) * index / count);
      trace.rect(x, y, 2, 1).fill({ color: ink, alpha: .74 });
    }
  }
  trace.poly([bend.x-3,bend.y,bend.x,bend.y-3,bend.x+3,bend.y,bend.x,bend.y+3])
    .stroke({ color: ink, width: 1, alpha: .85 });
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
      drawReflectionGuide(src, target, pattern.displayShot.ink ?? pattern.ink);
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
        drawShot(pathAt(src, landing, progress, 'slide'), src, pattern);
      }
    } else if (time >= pattern.launch) {
      const u = (time - pattern.launch) / pattern.flightMs;
      if (pattern.travel === 'reel' || pattern.travel === 'return') {
        const tether = enemy.world(...frame.tether, stage.actorT);
        if (u <= 1) {
          const p = pathAt(src, target, u, 'reel');
          drawChain(tether, p, u);
          drawShot(p, pathAt(src, target, u - .06, 'reel'), pattern);
        } else {
          const elapsed = time - pattern.launch;
          const pivot = pattern.secondContactMs ?? pattern.flightMs;
          const turn = secondTarget ? cap((elapsed - pattern.flightMs) / (pivot - pattern.flightMs)) : 0;
          const retract = cap((elapsed - pivot) / (pattern.reattachMs - pivot));
          const arc = secondTarget ? { x: n(target.x + (secondTarget.x - target.x) * turn + 19 * Math.sin(turn * Math.PI)),
            y: n(target.y + (secondTarget.y - target.y) * turn - 8 * Math.sin(turn * Math.PI)) } : target;
          const tip = pathAt(arc, tether, retract, 'reel');
          if (elapsed < pattern.reattachMs) {
            drawChain(tether, tip, 0.5 * (1 - retract));
            drawShot(tip, tether, pattern);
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
            drawShot(p, progress === 0 ? { x: p.x + 1, y: p.y } : rear, pattern);
          } else {
            const since = time - shot.contact;
            const returnMs = Math.min(320, pattern.finish - shot.contact);
            if (outcome === 'parry' && since < returnMs) {
              const receiver = enemy.world(...pattern.receiver, stage.actorT);
              drawShot(pathAt(target, receiver, since / returnMs, 'return'), target, pattern);
            } else if (outcome === 'guard' && since < 110) {
              const ground = { x: target.x + 12, y: target.y + 18 };
              drawShot(pathAt(target, ground, since / 110, 'return'), target, pattern);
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
