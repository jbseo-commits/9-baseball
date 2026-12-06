import { ARCHER_ART, ART_SCALE, bgGateUrl } from '../../src/melee/art/assets.js';
import sluggerUrl from '../../assets/melee/playable-v1/slugger.png';
import sprayUrl from '../../assets/melee/playable-v1/spray.png';
import slugger from '../../assets/melee/playable-v1/slugger.json';
import spray from '../../assets/melee/playable-v1/spray.json';

const $ = (id) => document.getElementById(id);
const actorSelect = $('actor');
const rowSelect = $('row');
const playButton = $('play');
const slider = $('frame');
const count = $('count');
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
context.imageSmoothingEnabled = false;

const actors = {
  slugger: { data: slugger, url: sluggerUrl },
  spray: { data: spray, url: sprayUrl },
  archer: { data: ARCHER_ART.data, url: ARCHER_ART.url },
};
const labels = {
  idle: '대기', ready: '준비', advance: '전진', stop: '제동', retreat: '후퇴',
  guard_high: '상단 가드', guard_mid: '중단 가드', guard_low: '하단 가드',
  parry_high: '상단 패링', parry_mid: '중단 패링', parry_low: '하단 패링',
  hurt_high: '상단 피격', hurt_mid: '중단 피격', hurt_low: '하단 피격',
  heavy_counter: '중량검 집중 반격', cut_pull: '당겨 베기', cut_center: '중앙 세로 베기',
  cut_push: '밀어 베기', victory: '승리', defeat: '패배',
};
let scene, previous, elapsed = 0, playing = true;

function load(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

function cel(id, row, i, x, y, scale) {
  const { data, image } = actors[id];
  const [sx, sy] = data.rows[row].frames[i];
  const [px, py] = data.pivot;
  const side = Math.round(data.cell * scale);
  context.fillStyle = 'rgba(12,10,17,.37)';
  context.beginPath();
  context.ellipse(x, y + 2, Math.round(40 * scale), 5, 0, 0, Math.PI * 2);
  context.fill();
  context.drawImage(image, sx, sy, data.cell, data.cell,
    Math.round(x - px * scale), Math.round(y - py * scale), side, side);
}

function frameAt(row, time) {
  const duration = row.ms.reduce((a, b) => a + b, 0);
  let local = time % (duration + (row.loop ? 0 : 180));
  for (let i = 0; i < row.ms.length; i += 1) {
    if (local < row.ms[i]) return i;
    local -= row.ms[i];
  }
  return row.ms.length - 1;
}

function draw() {
  const who = actorSelect.value;
  const state = rowSelect.value;
  context.drawImage(scene, 0, 0, 480, 270);
  if (who === 'pair') {
    const slugRow = state === 'idle' ? 'idle' : 'heavy_counter';
    const sprayRow = state === 'idle' ? 'idle' : state;
    cel('slugger', slugRow, frameAt(slugger.rows[slugRow], elapsed), 150, 236, ART_SCALE);
    cel('spray', sprayRow, frameAt(spray.rows[sprayRow], elapsed), 322, 236, ART_SCALE);
  } else {
    const row = actors[who].data.rows[state];
    const i = playing ? frameAt(row, elapsed) : Number(slider.value);
    cel(who, state, i, 140, 236, ART_SCALE);
    cel('archer', 'idle', frameAt(actors.archer.data.rows.idle, elapsed), 316, 224, ART_SCALE * .87);
    slider.value = i;
    count.value = `${i + 1} / ${row.frames.length}`;
    canvas.dataset.frame = i;
  }
  canvas.dataset.actor = who;
  canvas.dataset.row = state;
}

function reset() {
  elapsed = 0;
  const pair = actorSelect.value === 'pair';
  slider.disabled = pair;
  slider.max = pair ? 0 : actors[actorSelect.value].data.rows[rowSelect.value].frames.length - 1;
  slider.value = 0;
  count.value = '';
  draw();
}

function choices() {
  const who = actorSelect.value;
  const rows = who === 'pair' ? ['idle', 'cut_pull', 'cut_center', 'cut_push'] : Object.keys(actors[who].data.rows);
  rowSelect.replaceChildren(...rows.map((row) => new Option(labels[row], row)));
  reset();
}

function tick(now) {
  if (previous != null && playing) {
    elapsed += Math.min(100, now - previous);
    draw();
  }
  previous = now;
  requestAnimationFrame(tick);
}

async function init() {
  [scene] = await Promise.all([
    load(bgGateUrl),
    ...Object.values(actors).map(async (actor) => { actor.image = await load(actor.url); }),
  ]);
  actorSelect.addEventListener('change', choices);
  rowSelect.addEventListener('change', reset);
  playButton.addEventListener('click', () => {
    playing = !playing;
    playButton.textContent = playing ? '정지' : '재생';
  });
  slider.addEventListener('input', () => {
    playing = false;
    playButton.textContent = '재생';
    draw();
  });
  choices();
  canvas.dataset.ready = 'true';
  requestAnimationFrame(tick);
}

init().catch((error) => {
  const message = $('error');
  message.hidden = false;
  message.textContent = error.message;
});
