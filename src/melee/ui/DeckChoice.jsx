import React from 'react';
import atlas from '../../../assets/melee/deck-choice/tiles.webp';
import sheet from '../../../assets/melee/deck-choice/manifest.json';
import { cardIllustration } from '../art/premiere.js';
import { CARD_DEFS } from '../engine/content.js';
import DoctrineCel from './DoctrineCel.jsx';

// Branch rewards use an illustrated effect: the actual card name and rules stay in the panel.
const branchArt = {
  redLine: 'redFlank', stepGuard: 'foldedRow', ironSet: 'ironMark', knifeBridge: 'crossCut',
  furnaceWeight: 'cinderHammer', furnaceBrace: 'ashCatch', haftCross: 'ashCatch', haftRow: 'haftWeave',
  ossuaryPlate: 'ribbedWall', ossuarySeal: 'whiteGate', marchRampart: 'marshalGuard', marchStep: 'marshalRush',
  veilStitch: 'threadBind', veilFang: 'threadPivot', shadowHem: 'shadowMark', shadowThread: 'shadowFury',
  reapRoot: 'rootCross', reapBack: 'lowReap', bindShaft: 'latchCenter', bindLatch: 'hingeRing',
};

export function ChoiceArt({ fighter, kind, ground, masteryMode }) {
  const portrait = CARD_DEFS[kind]?.role === 'followup';
  const tile = sheet.cards[ground ?? branchArt[kind] ?? kind];
  const fallback = !tile && !portrait ? cardIllustration(fighter, kind) : null;
  const style = tile && {
    backgroundImage: `url(${atlas})`,
    backgroundSize: `${sheet.columns * 100}% ${sheet.rows * 100}%`,
    backgroundPosition: `${tile[0] * 100 / (sheet.columns - 1)}% ${tile[1] * 100 / (sheet.rows - 1)}%`,
  };
  return <span className="deck-choice-art" aria-hidden="true" data-portrait={portrait}>
    {tile && <span className="deck-choice-tile" style={style} />}
    {portrait && <DoctrineCel fighter={fighter} kind={masteryMode ? `${kind}-${masteryMode}` : kind} mastery={Boolean(masteryMode)} />}
    {fallback && <img src={fallback} alt="" />}
  </span>;
}

export function ChoiceCard({ art, title, selected, onSelect, label, doctrineId, children }) {
  return <button className="deck-choice-card" type="button" data-doctrine={doctrineId}
    aria-pressed={selected} aria-label={label} onClick={onSelect}>
    {art}
    <span className="deck-choice-caption"><strong>{title}</strong>{children}</span>
  </button>;
}
