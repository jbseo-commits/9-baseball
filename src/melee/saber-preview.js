import watch from '../../assets/melee/black-saber/saber-watch.json';
import sheetUrl from '../../assets/melee/black-saber/saber-watch.png';
import plateUrl from '../../assets/melee/black-saber/saber-defy-plate.webp';
import gateUrl from '../../assets/melee/bg-gate.webp';
import { drawRift, RIFT_MS } from './ui/refusal-rift.js';

const $ = selector => document.querySelector(selector);
const stage = $('.gate').getContext('2d');
const cut = $('.cut');
const rift = $('.cut canvas').getContext('2d');
const full = $('.cut img');
const speech = $('p');
const pause = $('#pause'), order = $('#order'), portrait = $('#portrait');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduce.matches;
let started = 0, elapsed = 0, last = -1, animation;
let refusalStart = null;

async function load(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

async function start() {
  const [gate, sheet, image] = await Promise.all([load(gateUrl), load(sheetUrl), load(plateUrl), full.decode()]);
  const refusal = { image, face: 'hero-saber', first: true, reason: 'scorn' };
  const [ax, ay] = watch.anchor;
  const [width, height] = watch.cell;
  const stance = time => {
    let ms = time % watch.durationMs;
    const frame = watch.frames.find(f => (ms -= f.durationMs) < 0);
    if (last === frame.index) return;
    last = frame.index;
    stage.drawImage(gate, 0, 0);
    stage.fillStyle = '#04051199';
    for (let y = -3; y <= 3; y++) {
      const w = Math.round(53 * Math.sqrt(1 - (y / 3.15) ** 2));
      stage.fillRect(147 - w, 222 + y, 2 * w, 1);
    }
    stage.drawImage(sheet, ...frame.rect, 147 - ax, 222 - ay, width, height);
  };
  function tick(now) {
    const age = refusalStart === null ? RIFT_MS : now - refusalStart;
    if (age < RIFT_MS) {
      const frame = reduce.matches ? 6 : Math.floor(age / 40);
      drawRift(rift, refusal, frame);
      const words = age >= 160 || reduce.matches ? '손 치워.' : '손';
      if (speech.textContent !== words) speech.textContent = words;
      animation = requestAnimationFrame(tick);
      return;
    }
    if (refusalStart !== null) {
      refusalStart = null;
      cut.hidden = true;
      speech.textContent = '';
      started = now;
    }
    stance(elapsed + (paused ? 0 : now - started));
    if (!paused) animation = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(animation);
    if (!paused && refusalStart === null && cut.hidden) elapsed += performance.now() - started;
    refusalStart = null;
    speech.textContent = '';
  }
  function show(art = false) {
    full.hidden = !art;
    rift.canvas.hidden = art;
    cut.hidden = !art && refusalStart === null;
    portrait.textContent = art ? '전신 보기' : '컷인 보기';
    portrait.setAttribute('aria-pressed', String(art));
    pause.disabled = art;
    pause.textContent = paused ? '재생' : '일시정지';
    started = performance.now();
    if (!art) tick(started);
  }
  order.onclick = () => {
    stop();
    refusalStart = performance.now();
    show();
  };
  portrait.onclick = () => {
    stop();
    show(full.hidden);
  };
  pause.onclick = () => {
    stop();
    paused = !paused;
    show();
  };
  order.disabled = portrait.disabled = false;
  speech.textContent = '';
  show();
}

start().catch(() => {
  speech.textContent = '그림을 불러오지 못했습니다.';
  pause.disabled = false;
  pause.textContent = '다시 열기';
  pause.onclick = () => location.reload();
});
