import { ZONES } from '../engine/zones.js';
import { orderLabel, REFUSAL_LABEL } from './ego-mode.js';

// Public, settled exchanges only. Interrupted shots, attempted finishers and
// nominal overkill are not accomplishments. A better turn can win even in a loss.
export function highlightMoment({ before, events, state, refusal, order, line, accord, script }) {
  const { fighter } = before.player;
  if (fighter !== 'hero' && fighter !== 'liv') return null;
  const shots = events.filter(e => e.type === 'shot');
  let streak = 0, chain = 0, held = 0, exchanges = 0;
  for (const shot of shots) {
    if (shot.pierceGuard || shot.playerDamage > 0) {
      streak = held = 0;
      continue;
    }
    held = ['guard','parry'].includes(shot.kind) ? held + 1 : 0;
    exchanges = Math.max(exchanges, held);
    streak = shot.kind === 'parry' ? streak + 1 : 0;
    chain = Math.max(chain, streak);
  }
  const win = state.phase === 'won';
  const near = state.player.hp > 0 && state.player.hp <= before.player.maxHp * .15;
  // A reduced-motion strike can have the same damage but no airborne cut.
  // Use the actual animation cue, never the number of cards in the hand.
  const slam = win && events.some(e => e.type === 'strike' && e.enemyHp === 0 && e.enemyDamage > 0)
    && script?.cues.some(c => c.type === 'fx' && c.fx === 'chainHit' && c.slam);
  const finish = shots.some(e => e.finisher && e.enemyDamage > 0);
  const mastery = events.find(e => e.type === 'followup' && e.mastery)?.mastery.name;
  const dealt = Math.max(0, before.enemy.hp - state.enemy.hp);
  const defied = refusal && REFUSAL_LABEL[refusal] && orderLabel(order, fighter);
  const feats = [
    [state.player.hp === 1 && win, 125, fighter === 'liv' ? '한 숨으로 건넌 강' : '마지막 한 호흡'],
    [chain >= 9, 119, chain + '연속 패링'],
    [win && accord, 115, fighter === 'liv' ? '같은 숨, 같은 걸음' : '둘이서 휘두른 칼'],
    [state.player.hp === 1 && exchanges >= 6, 110, '한 줄기 숨 · ' + exchanges + '합'],
    [near && win, 100, fighter === 'liv' ? '살아서 돌아갈 길' : '마지막 숨결'],
    [mastery, 90, mastery],
    [finish, 85, '일섬'],
    [chain >= 2, 62 + Math.min(chain, 6) * 5, chain + '연속 패링'],
    [exchanges >= 6, 81, exchanges + '합 연속 방어'],
    [defied, win ? 94 : 67, fighter === 'liv' ? '내가 정한 길' : '내 검은 내 뜻대로'],
    [slam, 70, '도약 내려찍기'],
    [win, 58, '승부를 가른 한 합'],
    [near, 45, '벼랑 끝에서'],
    [chain, 31, '되받은 일격'],
    [state.phase === 'lost', 25, '마지막 저항'],
    [shots.length, 10, '맞서는 순간'],
  ];
  const best = feats.filter(([condition]) => condition).sort((a, b) => b[1] - a[1])[0];
  if (!best) return null;
  const holds = shots.filter(s => ZONES[s.zone] && (s.pierceGuard || s.kind === 'parry' || s.kind === 'guard'));
  const mark = s => ZONES[s.zone].short + (s.pierceGuard ? ' 관통 완화' : s.kind === 'parry' ? ' 패링' : ' 방어');
  const turn = holds.find(s => s.pierceGuard);
  const pair = turn ? holds.filter(s => s === turn || s === holds.find(h => !h.pierceGuard)) : holds.slice(-2);
  const defence = (turn || mastery || exchanges >= 2) && pair.map(mark).join(' → ');
  const detail = [
    exchanges >= 6 && !best[2].includes('합') && exchanges !== chain && exchanges + '합 방어',
    defied && '“' + defied + '” 거부',
    near && '남은 체력 ' + state.player.hp,
    chain >= 2 && !best[2].includes('패링') && chain + '연속 패링',
    defence && exchanges < 6 && defence,
    !defence && dealt && '준 피해 ' + dealt,
    win && '승리',
  ].filter(Boolean);
  return {
    zones: shots.map(s => !s.ground && s.kind !== 'evade' && ZONES[s.zone] ? s.zone : null),
    marks: shots.map(s => s.pierceGuard ? '완화' : s.playerDamage ? '피격' :
      ({ guard:'방어', parry:'패링', evade:'회피', hit:s.playerDamage === 0 ? '흡수' : '피격' })[s.kind] ?? '빗나감'),
    keepsake: Boolean((win && (accord || near)) || mastery || defied || finish || exchanges >= 6),
    line: win && accord ? accord.call + '  ' + accord.reply : line,
    fighter, name: fighter === 'liv' ? '리브' : '검은 검사', enemy: before.enemy.name,
    turn: before.turn, title: best[2], detail: (win && detail.length > 3 ? [...detail.slice(0, 2), '승리'] : detail.slice(0, 3)).join(' · '),
    rank: best[1] + (win ? 6 : 0) + (defied ? 3 : 0) + Math.min(100, dealt) / 101,
  };
}

const WIDTH = 640, HEIGHT = 360, FOOT = 80;
const LIMIT = 12_000;
const FRAME_MS = 1000 / 24;
const MAX_BYTES = 5 * 1024 * 1024;

// Crop out the portrait hand inset. Use the live root and physical canvas,
// not the DOM box (the stage can extend off either side of a phone).
export function cameraCrop(st) {
  const { canvas, screen } = st.app;
  const scale = st.fitScale * canvas.width / screen.width;
  const w = Math.min(canvas.width, 480 * scale, canvas.height * 16 / 9);
  const h = w * 9 / 16;
  const y = Math.max(0, Math.min(canvas.height - h, st.root.y * canvas.height / screen.height));
  return [(canvas.width - w) / 2, y, w, h];
}

function imprint(ctx, moment) {
  const accent = moment.fighter === 'liv' ? '#add59b' : '#ff967a';
  ctx.fillStyle = '#0c1019';
  ctx.fillRect(0, HEIGHT, WIDTH, FOOT);
  ctx.fillStyle = accent;
  ctx.fillRect(0, HEIGHT, WIDTH, 2);
  ctx.font = '700 18px "Noto Sans KR", sans-serif';
  ctx.fillText(moment.name + '  ·  ' + moment.enemy + '  ·  ' + moment.turn + '턴', 16, HEIGHT + 29, moment.line ? 286 : WIDTH - 32);
  if (moment.line) {
    ctx.textAlign = 'right';
    ctx.fillText('“' + moment.line + '”', WIDTH - 16, HEIGHT + 29, WIDTH - 330);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 26px "Noto Sans KR", sans-serif';
  ctx.fillText(moment.title, 16, HEIGHT + 63, 258);
  ctx.textAlign = 'right';
  ctx.font = '600 18px "Noto Sans KR", sans-serif';
  ctx.fillText(moment.detail, WIDTH - 16, HEIGHT + 61, WIDTH - 306);
}

// Two real frames, in order. If the device missed the lead-in, retain a
// single still instead of fabricating an earlier pose from the impact.
function doublePrint(lead, frame, moment) {
  const page = document.createElement('canvas');
  page.width = WIDTH;
  page.height = 800;
  const ctx = page.getContext('2d', { alpha:false });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(lead, 0, 0);
  ctx.drawImage(frame, 0, HEIGHT);
  const { marks, zones } = moment;
  const allParries = marks.length > 1 && marks.every(note => note === '패링') &&
    (moment.title + moment.detail).includes('패링');
  const width = Math.min(110, Math.floor((WIDTH - 24) / marks.length));
  ctx.fillStyle = '#080c13';
  ctx.fillRect(0, HEIGHT - 20, WIDTH, 40);
  ctx.textAlign = 'center';
  ctx.font = '700 ' + (width < 76 ? 16 : 19) + 'px "Noto Sans KR", sans-serif';
  marks.forEach((mark, i) => {
    const x = Math.floor(WIDTH / 2 + (i - (marks.length - 1) / 2) * width);
    const zone = zones[i];
    const label = allParries && zone != null ? ZONES[zone].short : mark;
    const text = width < 90 ? label.replace('오른','우').replace('왼','좌') : label;
    // Each seal is the actual contact, including a hit through a guard.
    // A ground action must not light up a fictional body cell.
    const grid = zone != null && width >= 63;
    if (grid) {
      const start = x - Math.min(39, Math.floor(width / 2) - 3);
      for (let z = 0; z < 9; z++) {
        ctx.fillStyle = z === zone ? noteColor(mark) : '#404754';
        ctx.fillRect(start + z % 3 * 6, HEIGHT - 9 + Math.floor(z / 3) * 6, 5, 5);
      }
    }
    ctx.fillStyle = noteColor(mark);
    ctx.fillText(text, x + (grid ? 10 : 0), HEIGHT + 6, width - (grid ? 27 : 5));
  });
  return page;
}

function noteColor(label) {
  if (label === '패링') return '#ffe397';
  if (label === '피격' || label === '완화') return '#ff9986';
  return '#9bd8cf';
}

function progress(ctx, moment, count) {
  ctx.fillStyle = '#0c1019';
  ctx.fillRect(0, HEIGHT, WIDTH, FOOT);
  ctx.textAlign = 'left';
  ctx.font = '700 19px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#ffe4bb';
  ctx.fillText(moment.name + '  ·  ' + moment.enemy + '  ·  ' + moment.turn + '턴', 16, HEIGHT + 30, WIDTH - 32);
  const width = Math.floor((WIDTH - 26) / Math.max(1, moment.marks.length));
  moment.marks.forEach((note,i) => {
    ctx.fillStyle = i < count ? noteColor(note) : '#36414b';
    ctx.fillRect(16 + i * width, HEIGHT + 42, width - 6, 3);
    if (i < count) ctx.fillText(note, 16 + i * width, HEIGHT + 69, width - 6);
  });
}

function stopTracks(stream) {
  try { stream?.getTracks().forEach(track => track.stop()); } catch { /* detached stream */ }
}

// No display, camera or audio permissions. Browser support for recording
// and sharing varies independently, so always keep the impact still.
function record(canvas) {
  if (!canvas.captureStream || typeof MediaRecorder !== 'function') return null;
  let stream;
  try {
    const mimeType = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm']
      .find(type => MediaRecorder.isTypeSupported?.(type));
    if (!mimeType) return null;
    stream = canvas.captureStream(24);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_600_000 });
    const chunks = [];
    let settle, timeout;
    const result = new Promise(resolve => { settle = resolve; });
    const release = () => {
      const active = stream;
      stream = null;
      stopTracks(active);
    };
    const close = blob => {
      clearTimeout(timeout);
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      release();
      settle(blob);
    };
    recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    recorder.onerror = () => close(null);
    recorder.onstop = () => {
      try {
        const movie = new Blob(chunks, { type: mimeType.split(';')[0] });
        close(movie.size && movie.size <= MAX_BYTES ? movie : null);
      } catch { close(null); }
    };
    // 컷신 동안 멈춘 무대는 녹화하지 않는다
    canvas.addEventListener('melee-hold', e => {
      try { if (recorder.state !== 'inactive') e.detail ? recorder.pause() : recorder.resume(); } catch { /* 이미 끝난 녹화 */ }
    });
    recorder.start();
    return keep => {
      try {
        if (recorder.state !== 'inactive') {
          timeout = setTimeout(() => close(null), 1200);
          recorder.stop();
        } else close(null);
      } catch { close(null); }
      release();
      if (!keep) { close(null); return; }
      return result;
    };
  } catch { stopTracks(stream); return null; }
}

function snapshot(canvas) {
  return new Promise(resolve => {
    const timeout = setTimeout(() => resolve(null), 4000);
    try { canvas.toBlob(blob => { clearTimeout(timeout); resolve(blob); }, 'image/png'); }
    catch { clearTimeout(timeout); resolve(null); }
  });
}

// Pixi renders at -25. Copy in the same tick after it renders, before WebGL
// discards the drawing buffer. No extra render, playback, or simulation step.
export function captureExchange(st, moment) {
  const ticker = st?.app?.ticker;
  if (!ticker || document.hidden) return null;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT + FOOT;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  let lead, leadAt, contacts, shown = -1;
  let firstFrame, lastFrame;
  let finishRecording, cover, limit, target, next = 0, frames = 0, closed = false;
  let resolve;
  const done = new Promise(r => { resolve = r; });
  const hide = () => { if (document.hidden) cancel(); };
  /** now: 손으로 패링한 턴은 끝나야 이름과 등급이 정해진다. 찍은 그림은 그대로 두고 설명만 바꾼다 */
  function finish(discard = false, now = null) {
    if (now) moment = now;
    if (closed) return;
    closed = true;
    clearTimeout(limit);
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', cancel);
    try { ticker.remove(copy); } catch { /* stage already destroyed */ }
    // A recorder can report 24 fps on a device that delivered only one
    // draw a second. Require a sustained 12 draws/s before offering a film.
    const smooth = frames >= 5 && (lastFrame - firstFrame) * 12 <= (frames - 1) * 1000;
    const video = finishRecording?.(!discard && !!cover && smooth);
    if (discard || !cover) { resolve(null); return; }
    Promise.all([cover, video]).then(([image, movie]) => {
      resolve(image || movie ? { ...moment, image, movie } : null);
    }, () => resolve(null));
  }
  function cancel() { finish(true); }
  function copy() {
    try {
      if (closed) return;
      if (st.destroyed || document.hidden) { cancel(); return; }
      if (st.paused && finishRecording) {
        finishRecording(false);
        finishRecording = null;
      }
      if (!st.script || st.paused) return;
      const now = performance.now();
      if (finishRecording && now - lastFrame > 420) {
        finishRecording(false);
        finishRecording = null;
        if (cover) { finish(); return; }
      }
      if (target == null) {
        const cues = st.script.cues;
        contacts = cues.filter(c => c.type === 'contact');
        const cue = cues.findLast(c => c.type === 'number' && c.lethal)
          ?? cues.findLast(c => (c.type === 'hp' && !c.fatigue) || c.type === 'contact');
        if (!cue) return;
        target = cue.t + .055;
        const first = contacts[0];
        if (first?.shot != null) leadAt = Math.max(0, first.t - .17);
      }
      const impact = !cover && st.sceneT >= target;
      const opening = !lead && st.sceneT >= leadAt && st.sceneT < target - .12;
      if (!opening && !impact && (now < next || (frames && !finishRecording))) return;
      firstFrame ??= now;
      lastFrame = now;
      next = now + FRAME_MS;
      ctx.drawImage(st.app.canvas, ...cameraCrop(st), 0, 0, WIDTH, HEIGHT);
      if (opening) {
        lead = document.createElement('canvas');
        lead.width = WIDTH;
        lead.height = HEIGHT;
        lead.getContext('2d', { alpha:false }).drawImage(canvas, 0, 0);
      }
      if (impact) imprint(ctx, moment);
      else if (!cover) {
        const count = contacts.filter(c => c.t <= st.sceneT).length;
        if (shown !== count) progress(ctx, moment, count);
        shown = count;
      }
      if (frames === 0) finishRecording = record(canvas);
      frames++;
      if (impact) {
        cover = snapshot(lead && moment.marks.length ? doublePrint(lead, canvas, moment) : canvas);
        lead = null;
        leadAt = undefined;
        if (!finishRecording) finish();
      }
    } catch { cancel(); }
  }
  try {
    ticker.add(copy, undefined, -40);
    // The cap applies to video. Still-only devices copy at most three
    // frames and must be able to reach a late impact on a slow GPU.
    limit = setTimeout(() => {
      if (!frames || (finishRecording && frames < 2)) { cancel(); return; }
      if (!finishRecording) return;
      if (cover) { finish(); return; }
      // A truncated opening must not pass for the final strike. Release
      // the encoder now and wait for the actual hit to make a still.
      finishRecording(false);
      finishRecording = null;
    }, LIMIT);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', cancel);
  } catch { cancel(); }
  return { done, finish, cancel };
}
