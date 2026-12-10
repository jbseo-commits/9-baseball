import { cohort, currentStudyVersion, download, order, readResponse } from './records.js';

const el = (id) => document.getElementById(id);
const clips = { a: new URL('./a.mp4', import.meta.url).href, b: new URL('./b.mp4', import.meta.url).href };
const player = el('clip');
for (let n = 1; n <= 10; n++) el('slot').add(new Option(`${n}번 · ${cohort(n)}`, n));
for (const id of ['riskHelp', 'motionHelp', 'nextHelp']) {
  el(id).add(new Option('도움 여부 선택', ''));
  el(id).add(new Option('혼자 답했다', 'no'));
  el(id).add(new Option('도움을 받았다', 'yes'));
}
let slot = null, position = 0, exported;
let gateOpened = false;
el('gate').addEventListener('click', () => { gateOpened = true; });
const seen = [false, false];
function showClip() {
  player.pause();
  player.src = clips[order(slot)[position]];
  el('clip-title').textContent = position === 0 ? '첫째 장면' : '둘째 장면';
  el('switch').textContent = position === 0 ? '둘째 장면 보기' : '첫째 장면 다시 보기';
  el('switch').disabled = position === 0 && !seen[0];
  el('playback').textContent = '';
  el('play').textContent = '재생';
}
el('setup').addEventListener('submit', (e) => {
  e.preventDefault();
  slot = Number(el('slot').value);
  el('participant').textContent = `${slot}번 · ${cohort(slot)}`;
  el('setup').hidden = true;
  el('study').hidden = false;
  el('study').querySelector('a').focus();
  showClip();
});
el('play').addEventListener('click', async () => {
  if (!player.paused) { player.pause(); return; }
  if (player.ended) player.currentTime = 0;
  player.muted = true;
  player.playbackRate = 1;
  try { await player.play(); } catch { el('playback').textContent = '영상을 열지 못했습니다. 재생을 다시 누르세요.'; }
});
player.addEventListener('play', () => { el('play').textContent = '일시 정지'; el('playback').textContent = ''; });
player.addEventListener('pause', () => { el('play').textContent = '재생'; });
player.addEventListener('ended', () => {
  seen[position] = true;
  el('play').textContent = '다시 재생';
  el('switch').disabled = false;
  el('playback').textContent = position === 0 ? '첫째 장면을 봤습니다.' : '둘째 장면을 봤습니다.';
});
el('switch').addEventListener('click', () => { position = 1 - position; showClip(); el('play').focus(); });
function formRecord() {
  const value = (id) => el(id).value;
  return readResponse({ version: currentStudyVersion, slot, device: value('device'), gateResult: value('gateResult'), answers: { risk: value('risk'), motion: new FormData(el('study')).get('motion'), cue: value('cue'), next: value('next') },
    help: { risk: value('riskHelp') === 'yes', motion: value('motionHelp') === 'yes', next: value('nextHelp') === 'yes' } });
}
el('study').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!gateOpened) { el('message').textContent = '먼저 첫 관문을 직접 열고 첫 턴의 배치를 확인해 주세요.'; el('gate').focus(); return; }
  if (!seen.every(Boolean)) { el('message').textContent = '두 장면을 끝까지 재생한 뒤 응답을 받을 수 있습니다.'; el('play').focus(); return; }
  try {
    exported ??= formRecord();
    download(`melee-playtest-${String(slot).padStart(2, '0')}.json`, exported);
    for (const field of el('study').querySelectorAll('textarea, input, select')) field.disabled = true;
    el('study').querySelector('[type=submit]').textContent = '같은 응답 파일 다시 받기';
    el('message').textContent = '파일을 내려받았습니다. 진행자에게 이 참가 번호의 파일을 전달해 주세요.';
    el('after').hidden = false;
  } catch (error) { el('message').textContent = error.message; }
});
