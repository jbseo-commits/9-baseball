// 원화를 보여 주는 자리: 다가오는 인물, 날리는 꽃잎, 전투에 반응하는 얼굴. 모두 보기만 하는 그림이라 터치를 받지 않는다.
import React from 'react';
import { MOODS, MOOD_NAME, deckVisual, keyFigure, moodSheet } from '../art/key-art.js';
import './key-art.css';

const PETALS = Array.from({ length: 12 }, (_, i) => ({ '--x': (i * 37 + 11) % 100 + '%', '--d': 7 + i * 5 % 6 + 's', '--w': -(i * 29 % 11) + 's', '--s': 5 + i * 3 % 5 + 'px', '--r': i * 73 % 360 + 'deg' }));

export function Petals() {
  return <span className="key-petals" aria-hidden="true">{PETALS.map((style, i) => <i key={i} style={style} />)}</span>;
}

/** 선 모습. leaving이면 뒤돌아보며 떠난다. 원화가 없는 전사는 fallback을 보인다 */
export function KeyFigure({ fighter, view = 'stand', alt = '', className = '', children }) {
  const src = keyFigure(fighter, view);
  if (!src) return children ?? null;
  return <span className={'key-figure ' + className} data-fighter={fighter} data-view={view}>
    <img key={view} src={src} alt={alt} draggable={false} />
    <Petals />
  </span>;
}

/** 결말의 노을 장면. 물결과 빛은 그림에 있으니 아주 천천히 다가가기만 한다 */
export function DuskScene({ fighter }) {
  const src = keyFigure(fighter, 'dusk');
  return src && <span className="key-dusk" data-fighter={fighter} aria-hidden="true"><img src={src} alt="" draggable={false} /></span>;
}

/** 고른 덱의 대표 그림. 없으면 fallback */
export function DeckVisual({ fighter, doctrine, children }) {
  const src = deckVisual(doctrine);
  if (!src) return children;
  return <span className="key-deck" data-fighter={fighter} data-art={doctrine} aria-hidden="true"><img key={doctrine} src={src} alt="" draggable={false} /><Petals /></span>;
}

/** 체력 옆의 얼굴 */
export function MoodFace({ fighter, mood = 'calm', children }) {
  const sheet = moodSheet(fighter);
  if (!sheet) return children;
  return <span className="melee-hp-face mood-face" data-mood={mood} role="img" aria-label={MOOD_NAME[mood]}
    style={{ backgroundImage: `url(${sheet})`, backgroundPositionX: MOODS.indexOf(mood) * 20 + '%' }} />;
}
