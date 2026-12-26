// 이 적만의 기믹과 지금 상태 한 줄. 첫 턴에는 규칙을 한 번 다 읽어 준다.
// 가로는 공격 순서 바로 밑(place=top), 세로는 두 사람 발밑의 빈 띠(place=floor)에 둔다. 화면에는 둘 중 하나만 보인다.
import React from 'react';
import './enemy-rule.css';

export function EnemyRule({ intent, turn, playing, place }) {
  const rule = intent?.gimmick;
  if (!rule) return null;
  const { name, note, text, tone, gauge } = rule, first = turn === 1 && !playing;
  return <div className="enemy-rule" data-place={place} data-tone={tone} data-first={first || undefined}
    role={place === 'top' ? 'note' : undefined} aria-hidden={place === 'floor' || undefined} aria-label={place === 'top' ? `${name}. ${text} 지금: ${note}` : undefined}>
    <span className="enemy-rule-line" aria-hidden="true">
      <b>{name}</b>
      {gauge && <i className="enemy-rule-pips">{Array.from({ length: gauge[1] }, (_, i) => <i key={i} data-on={i < gauge[0] || undefined} />)}</i>}
      <em key={turn + note}>{note}</em>
    </span>
    {first && <span className="enemy-rule-text" aria-hidden="true"><b>{name}</b>{text}</span>}
  </div>;
}
