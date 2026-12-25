import React from 'react';
import { CARD_DEFS } from '../engine/content.js';
import { RESERVES } from '../engine/focus.js';
import { ZONES } from '../engine/zones.js';
import { cardIllustration, cardLook, paintedCard } from '../art/premiere.js';
import { orderLabel } from './ego-mode.js';
import DoctrineCel from './DoctrineCel.jsx';

// Freeze her choice at commit. A glance is not a choice. An equipped
// technique is a reservation and a passive dodge isn't a card she played.
export function lockedPicks({ order, before, decision, united = false }, analysis) {
  const cards = [...analysis.covers, ...analysis.mods];
  if (analysis.followup) cards.push(analysis.followup);
  for (const [kind, picked] of [['advance', analysis.move], ['finisher', analysis.finisher], ['evade', decision.plan.evade]]) {
    if (!picked) continue;
    const def = CARD_DEFS[kind];
    cards.push({ kind, source: kind, def: picked === 'chase' ? { ...def, name: def.chaseName } : def });
  }
  return {
    turn: before.turn, fighter: before.player.fighter, order, united, refused: !!decision.refused,
    reserve: RESERVES[analysis.focus?.id]?.name, cards,
  };
}

// Use only the stage cue that has just played. No plan odds or future shots.
function impactAt(pick, cue) {
  if (!cue) return null;
  if (cue.kind === 'evade') return pick.kind === 'evade' || pick.kind === 'shadowStep' ? 'evade' : null;
  if (cue.ground || !pick.cells?.includes(cue.zone) || (cue.precise && !pick.def.precise)) return null;
  if (cue.pierceGuard) return 'pierce';
  return cue.kind === 'guard' || cue.kind === 'parry' ? cue.kind : null;
}

function Pick({ fighter, pick, contact }) {
  const { source, def, kind, cells, mastery } = pick;
  const name = mastery?.name ?? def.name;
  const impact = impactAt(pick, contact);
  const painting = paintedCard(fighter, kind, mastery?.mode);
  const places = cells?.map(z => ZONES[z].short).join(', ');
  return <li data-source={source} data-impact={impact ?? undefined}
    aria-label={places ? name + ' · ' + places : name}>
    <div className="ego-pick-art">
      {!painting && def.role === 'followup'
        ? <DoctrineCel fighter={fighter} kind={mastery ? kind + '-' + mastery.mode : kind} mastery={!!mastery} />
        : <img src={painting ?? cardIllustration(fighter, kind)} data-painting={painting ? true : undefined} style={painting && cardLook(fighter, kind, mastery?.mode)} alt="" />}
      {cells && <span className="ego-pick-grid" aria-hidden="true">
        {ZONES.map(({ id }) => <i key={id} data-cell={id} data-covers={cells.includes(id) || undefined}
          data-landed={impact && contact.zone === id || undefined} />)}
      </span>}
      {impact && <i className="ego-pick-glint" key={contact.shot} aria-hidden="true" />}
    </div>
    <b>{name}</b>
  </li>;
}

export default function EgoPicks({ picks, contact, next }) {
  if (!picks) return null;
  const { turn, fighter, cards, order, refused, reserve } = picks;
  return <section className="ego-picks" aria-label="이번 턴에 고른 카드" data-crowded={cards.length > 4 || undefined}>
    <header>
      <strong>{turn}턴 · {picks.united ? '합일' : orderLabel(order, fighter)}{refused && ' 거부'}</strong>
      <span>{reserve && reserve + ' · '}{fighter === 'liv' ? '리브' : '검사'}의 선택</span>
      {next && <em>{next}</em>}
    </header>
    {cards.length ? <ul style={{ '--take': cards.length }}>
      {cards.map(card => <Pick key={card.source} fighter={fighter} pick={card} contact={contact} />)}
    </ul> : <p>카드를 내지 않았다.</p>}
  </section>;
}
