import React from 'react';
import { encounterAtlasUrl } from '../art/encounter-assets.js';
import { RELIC_GRADES, relicOptions } from '../campaign/deck-run.js';
import { KILN_ENTRANCE, kilnRoadStops } from '../campaign/expedition.js';
import { ENEMIES } from '../campaign/route.js';
import { deckEntryDef } from '../engine/content.js';
import { ELITE_GIMMICKS } from '../engine/elite-gimmicks.js';
import { ENCOUNTER_MOVES } from '../engine/encounter-moves.js';
import { coverCells, ZONE_IDS, ZONES } from '../engine/zones.js';
import { SPECIAL_RESPONSE } from './zone-forecast.js';
import './kiln-crossing.css';

// Compare the authored targets only. The extra shot's target is announced in battle.
function guardExample(cards, beats) {
  const targets = beats.flatMap((beat) => beat.zones);
  const answers = [];
  for (const card of cards) {
    if (card.role !== 'cover') continue;
    const center = ZONE_IDS.find((zone) => {
      const cells = coverCells(card, zone);
      return targets.every((target) => cells.includes(target));
    });
    if (center !== undefined) answers.push({ card, center });
  }
  if (!answers.length) return '내 덱 · 두 칸을 함께 덮는 카드 없음';
  const { card, center } = answers.reduce((best, answer) => answer.card.cost < best.card.cost ? answer : best);
  return `두 칸 방어 ${answers.length}장 · ${card.name} → ${ZONES[center].short}`;
}

function Pattern({ name, beats, elite }) {
  return <div className="kiln-pattern">
    <span className="kiln-pattern-grid" aria-hidden="true">
      {ZONE_IDS.map((zone) => {
        const index = beats.findIndex((beat) => beat.zones.includes(zone));
        return <i key={zone} className={beats[index]?.kind} data-shot={index < 0 ? undefined : index + 1}>{index < 0 ? '' : index + 1}</i>;
      })}
    </span>
    <div><strong>{elite ? '대표기' : '패턴 예시'} · {name}</strong>
      <p>{beats.map((beat) => `${beat.kind === 'ground' ? '장판 ' : beat.kind === 'pierce' ? '관통 ' : ''}${beat.zones.map((z) => ZONES[z].short).join('·')}`).join(' → ')} → {elite ? '끝 관통탄' : '추가탄'}</p>
    </div>
  </div>;
}

export default function KilnCrossing({ run, schedule, onChoose }) {
  const cards = run.deck.map(deckEntryDef);
  return <section className="kiln-crossing" aria-label="2막 첫 갈림길">
    <div className="kiln-crossing-roads">
      {kilnRoadStops(schedule).map(({ id, stop }) => {
        const enemy = ENEMIES[stop.enemy];
        const elite = enemy.tier === 'elite';
        const moves = ENCOUNTER_MOVES[enemy.id];
        const [signatureIndex, rule] = ELITE_GIMMICKS[enemy.id] ?? [];
        const [name, ...beats] = elite ? moves[signatureIndex] : moves.find(([, ...sequence]) =>
          sequence.length > 1 && sequence.every((beat) => beat.zones && beat.kind !== 'pierce'));
        const relics = relicOptions({ ...run, index: KILN_ENTRANCE, relicPending: true, relicGrade: enemy.tier });
        return <article key={id} className={elite ? 'kiln-elite' : ''}>
          <header>
            <span className="kiln-enemy" aria-hidden="true" style={{ backgroundImage: `url(${encounterAtlasUrl(enemy.id)})` }} />
            <div><small>{elite ? '정예 · 장판과 사격' : '일반 · 연속 사격'}</small><h2>{enemy.name}</h2></div>
          </header>
          <Pattern name={name} beats={beats} elite={elite} />
          <p className="kiln-deck-read">{elite ? SPECIAL_RESPONSE[rule] : guardExample(cards, beats)}</p>
          <button type="button" onClick={() => onChoose(id)} aria-label={`${enemy.name} 길 선택`}>이 길로 간다</button>
          <details><summary>승리 보상 · {relics.length ? RELIC_GRADES[enemy.tier] : '전투 보상'}</summary>
            <p>{relics.length ? `${relics.map((relic) => relic.name).join(' · ')} 중 하나를 얻습니다.` : '이 등급의 유물을 모두 보유했습니다.'} 이후 카드 또는 정비 보상을 선택합니다.</p>
          </details>
        </article>;
      })}
    </div>
    <p>마지막 탄의 위치는 전투에서 드러납니다. 길을 고르면 선택이 저장됩니다.</p>
  </section>;
}
