import React from 'react';
import { encounterAtlasUrl } from '../art/encounter-assets.js';
import { RELIC_GRADES, relicOptions } from '../campaign/deck-run.js';
import { KILN_ENTRANCE, kilnRoadStops } from '../campaign/expedition.js';
import { ENEMIES } from '../campaign/route.js';
import { deckEntryDef } from '../engine/content.js';
import { ENCOUNTER_MOVES } from '../engine/encounter-moves.js';
import { ZONES } from '../engine/zones.js';
import './kiln-crossing.css';

function tellExample(enemy, ground) {
  const [name, ...beats] = ENCOUNTER_MOVES[enemy].find(([, ...sequence]) => ground
    ? sequence.some((beat) => beat.kind === 'ground')
    : sequence.length > 1 && sequence.every((beat) => beat.zones && beat.kind !== 'pierce'));
  return <><b>{name}</b> · {beats.map((beat) =>
    `${beat.kind === 'ground' ? '장판 ' : ''}${beat.zones.map((zone) => ZONES[zone].short).join('·')}`).join(' → ')}</>;
}

export default function KilnCrossing({ run, schedule, onChoose }) {
  const cards = run.deck.map(deckEntryDef);
  const broad = cards.filter((card) => card.role === 'cover' && (card.shape !== 'point' || Number.isInteger(card.extraZone))).length;
  const afterEvade = cards.some((card) => card.kind === 'shadowStep');
  return <section className="kiln-crossing" aria-label="2막 첫 갈림길">
    <p>잿가마 길에서 상대할 적 하나를 고릅니다. 선택한 길은 즉시 저장됩니다.</p>
    <div className="kiln-crossing-roads">
      {kilnRoadStops(schedule).map(({ id, stop }) => {
        const enemy = ENEMIES[stop.enemy];
        const ground = id === 'ground';
        const relics = relicOptions({ ...run, index: KILN_ENTRANCE, relicPending: true, relicGrade: enemy.tier });
        return <article key={id} className={ground ? 'kiln-elite' : ''}>
          <header>
            <span className="kiln-enemy" aria-hidden="true" style={{ backgroundImage: `url(${encounterAtlasUrl(enemy.id)})` }} />
            <div><small>{ground ? '정예 · 장판과 사격' : '일반 · 연속 사격'}</small><h2>{enemy.name}</h2></div>
          </header>
          <p>{tellExample(enemy.id, ground)}</p>
          <p className="kiln-deck-read">{ground
            ? afterEvade ? '내 덱 · 잔영 회피 보유' : '장판 표식에 장판 회피 사용 가능'
            : `내 덱 · 여러 부위를 막는 가드 ${broad}장`}</p>
          <button type="button" onClick={() => onChoose(id)} aria-label={`${enemy.name} 길 선택`}>이 길로 간다</button>
          <details><summary>승리 보상 · {relics.length ? RELIC_GRADES[enemy.tier] : '전투 보상'}</summary>
            <p>{relics.length ? `${relics.map((relic) => relic.name).join(' · ')} 중 하나를 얻습니다.` : '이 등급의 유물을 모두 보유했습니다.'} 이후 카드 또는 정비 보상을 선택합니다.</p>
          </details>
        </article>;
      })}
    </div>
  </section>;
}
