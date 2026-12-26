// 작가가 준 원화 (2026-12-26). 만드는 법은 scripts/melee-key-art.py
const files = import.meta.glob('../../../assets/melee/key-art/*.webp', { eager: true, import: 'default', query: '?url' });
const file = name => files[`../../../assets/melee/key-art/${name}.webp`] ?? null;

/** view: stand 고를 때 선 모습, back 떠나며 뒤돌아보는 모습, win 이겼을 때, lose 쓰러졌을 때, dusk 결말의 노을. 원화가 없는 전사는 null */
export const keyFigure = (fighter, view) => file(`${fighter}-${view}`);
/** 덱의 대표 그림 */
export const deckVisual = doctrine => file(doctrine);
export const moodSheet = fighter => file(`${fighter}-moods`);

export const MOODS = ['calm', 'smile', 'anger', 'surprise', 'pain', 'shy']; // 부끄러움은 전투에 쓰지 않는다
export const MOOD_NAME = { calm: '평온', smile: '미소', anger: '분노', surprise: '놀람', pain: '고통', shy: '부끄러움' };
export const LOW = .3; // 전투 화면이 체력을 빨갛게 보이는 기준과 같다

/** 전투 신호 하나에 짓는 표정. 바뀌지 않으면 null */
export function moodOf(cue) {
  if (cue.type === 'blackout' || cue.type === 'cinema' || cue.type === 'cutin' || cue.type === 'label' && cue.cut) return 'anger';
  if (cue.type !== 'contact') return null;
  if (cue.finisher) return 'anger';
  if (cue.kind === 'hit') return 'surprise';
  return cue.kind === 'parry' || cue.kind === 'evade' ? 'smile' : 'calm';
}

/** 아무 일도 없을 때의 표정 */
export const restingMood = (hp, max, result) => result === 'won' ? 'smile' : result === 'lost' || hp / max <= LOW ? 'pain' : 'calm';
