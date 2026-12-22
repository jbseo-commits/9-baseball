import { ZONES } from '../engine/zones.js';
import { ORDER_LABEL, REFUSAL_LABEL } from './ego-mode.js';

// Public, settled exchanges only. Interrupted shots, attempted finishers and
// nominal overkill are not accomplishments. A better turn can win even in a loss.
export function highlightMoment({ before, events, state, refusal, order, line }) {
  const { fighter } = before.player;
  if (fighter !== 'hero' && fighter !== 'liv') return null;
  const shots = events.filter(e => e.type === 'shot');
  let streak = 0, chain = 0, held = 0, exchanges = 0;
  for (const shot of events) {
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
  const finish = shots.some(e => e.finisher && e.enemyDamage > 0);
  const mastery = events.find(e => e.type === 'followup' && e.mastery)?.mastery.name;
  const dealt = Math.max(0, before.enemy.hp - state.enemy.hp);
  const defied = refusal && REFUSAL_LABEL[refusal] && ORDER_LABEL[order];
  const feats = [
    [state.player.hp === 1 && exchanges >= 6, 110, '한 줄기 숨 · ' + exchanges + '합'],
    [near && win, 100, fighter === 'liv' ? '살아서 돌아갈 길' : '마지막 숨결'],
    [mastery, 90, mastery],
    [finish, 85, '일섬'],
    [chain >= 2, 62 + Math.min(chain, 6) * 5, chain + '연속 패링'],
    [exchanges >= 6, 81, exchanges + '합 연속 방어'],
    [defied, 67, fighter === 'liv' ? '내가 정한 길' : '내 검은 내 뜻대로'],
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
    keepsake: Boolean(mastery || defied || finish || exchanges >= 6),
    line,
    fighter, name: fighter === 'liv' ? '리브' : '검은 검사', enemy: before.enemy.name,
    turn: before.turn, title: best[2], detail: detail.slice(0, 3).join(' · '),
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
    const close = blob => {
      clearTimeout(timeout);
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      stopTracks(stream);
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
    recorder.start();
    return keep => {
      try {
        if (recorder.state !== 'inactive') {
          timeout = setTimeout(() => close(null), 1200);
          recorder.stop();
        } else close(null);
      } catch { close(null); }
      stopTracks(stream);
      if (!keep) close(null);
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
  imprint(ctx, moment);
  let finishRecording, cover, limit, target, next = 0, frames = 0, closed = false;
  let resolve;
  const done = new Promise(r => { resolve = r; });
  const hide = () => { if (document.hidden) cancel(); };
  function finish(discard = false) {
    if (closed) return;
    closed = true;
    clearTimeout(limit);
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', cancel);
    try { ticker.remove(copy); } catch { /* stage already destroyed */ }
    const video = finishRecording?.(!discard && frames >= 5);
    if (discard || !frames) { resolve(null); return; }
    Promise.all([cover ?? snapshot(canvas), video]).then(([image, movie]) => {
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
      if (now < next) return;
      next = Math.max(next + FRAME_MS, now + FRAME_MS / 2);
      if (target == null) {
        const cue = st.script.cues.findLast(c => c.type === 'contact' || c.type === 'hp');
        target = (cue?.t ?? .35) + .055;
      }
      const impact = !cover && st.sceneT >= target;
      if (frames && !finishRecording && !impact) return;
      ctx.drawImage(st.app.canvas, ...cameraCrop(st), 0, 0, WIDTH, HEIGHT);
      if (frames === 0) finishRecording = record(canvas);
      frames++;
      if (impact) {
        cover = snapshot(canvas);
        if (!finishRecording) finish();
      }
    } catch { cancel(); }
  }
  try {
    ticker.add(copy, undefined, -40);
    // The cap applies to video. Still-only devices copy at most two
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
