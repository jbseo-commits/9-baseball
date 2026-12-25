// 일섬으로 적을 끝낼 때 나오는 전체 화면 컷신 (작가 확정 2026-12-25). 작가가 준 영상을 그대로 튼다.
// 보통 적은 덱과 어울리는 가시, 보스는 달과 사슬. 처음 한 번은 전체, 다음부터는 3초 편집판이다 (scripts/melee-cinema-encode.py).
import { storagePrefix } from '../storage-scope.js';

const films = import.meta.glob('../../../assets/melee/cinema/*.mp4', { eager: true, import: 'default', query: '?url' });
const SEEN = storagePrefix + 'melee:cinema-seen:v1';

// back: 영상 가장자리의 색. 소리는 [초, 이름]으로 게임의 소리를 얹는다: 전체판, 편집판
const FILMS = {
  'hero-thorn': { back: '#1b2136', full: [[.4, 'finisherCharge'], [3.1, 'slash'], [4.15, 'finisher']], short: [[0, 'finisherCharge'], [1.05, 'slash'], [1.96, 'finisher']] },
  'hero-moon': { back: '#12131f', full: [[2.3, 'finisherCharge'], [4.2, 'slash'], [5.85, 'heavyCounter'], [6.75, 'finisher']], short: [[0, 'finisherCharge'], [.75, 'slash'], [1.5, 'heavyCounter'], [2.4, 'finisher']] },
  'liv-thorn': { back: '#0b1228', full: [[1.6, 'finisherCharge'], [3.2, 'parryPrecise'], [4.3, 'finisher']], short: [[0, 'finisherCharge'], [.95, 'parryPrecise'], [1.75, 'finisher']] },
  'liv-chain': { back: '#0f1429', full: [[1.5, 'heavyCounter'], [2.7, 'finisherCharge'], [4.55, 'finisher']], short: [[.15, 'heavyCounter'], [.5, 'finisherCharge'], [1.85, 'finisher']] },
};

export const isBoss = id => /-B\d+$/.test(id ?? '');

function seen() {
  try { return JSON.parse(localStorage.getItem(SEEN)) ?? []; } catch { return []; }
}

/** 이 인물과 적에게 틀 컷신. 없는 인물이면 null */
export function filmFor(fighter, enemy, again = seen()) {
  const id = `${fighter}-${isBoss(enemy) ? fighter === 'liv' ? 'chain' : 'moon' : 'thorn'}`, film = FILMS[id];
  if (!film) return null;
  const short = Array.isArray(again) && again.includes(id);
  return { id, short, back: film.back, sounds: short ? film.short : film.full, url: films[`../../../assets/melee/cinema/${id}${short ? '-short' : ''}.mp4`] };
}

export const watchedFilm = id => { const list = seen(); return Array.isArray(list) && list.includes(id); };

export function rememberFilm(id) {
  try { const list = seen(); if (Array.isArray(list) && !list.includes(id)) localStorage.setItem(SEEN, JSON.stringify([...list, id])); } catch { /* 저장이 막혀도 다음에 전체판을 볼 뿐이다 */ }
}
