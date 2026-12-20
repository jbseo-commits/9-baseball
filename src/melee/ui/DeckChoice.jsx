import React, { useId } from 'react';
import atlas from '../../../assets/melee/deck-choice/tiles.webp';
import sheet from '../../../assets/melee/deck-choice/manifest.json';
import { cardIllustration, paintedCard } from '../art/premiere.js';
import { CARD_DEFS } from '../engine/content.js';
import DoctrineCel from './DoctrineCel.jsx';
import { RuleText } from './RuleText.jsx';

// Branch rewards use an illustrated effect: the actual card name and rules stay in the panel.
const branchArt = {
  redLine: 'redFlank', stepGuard: 'foldedRow', ironSet: 'ironMark', knifeBridge: 'crossCut',
  furnaceWeight: 'cinderHammer', furnaceBrace: 'ashCatch', haftCross: 'ashCatch', haftRow: 'haftWeave',
  ossuaryPlate: 'ribbedWall', ossuarySeal: 'whiteGate', marchRampart: 'marshalGuard', marchStep: 'marshalRush',
  veilStitch: 'threadBind', veilFang: 'threadPivot', shadowHem: 'shadowMark', shadowThread: 'shadowFury',
  reapRoot: 'rootCross', reapBack: 'lowReap', bindShaft: 'latchCenter', bindLatch: 'hingeRing',
};

export function ChoiceArt({ fighter, kind, ground, masteryMode }) {
  const painting = paintedCard(fighter, kind, masteryMode);
  const portrait = !painting && CARD_DEFS[kind]?.role === 'followup';
  // In the launch pair's deck, use the same artwork as the hand, including the selected technique.
  const inHand = fighter === 'hero' || fighter === 'liv';
  const tile = !inHand && sheet.cards[ground ?? branchArt[kind] ?? kind];
  const fallback = painting ?? (!tile && !portrait ? cardIllustration(fighter, kind) : null);
  const style = tile && {
    backgroundImage: `url(${atlas})`,
    backgroundSize: `${sheet.columns * 100}% ${sheet.rows * 100}%`,
    backgroundPosition: `${tile[0] * 100 / (sheet.columns - 1)}% ${tile[1] * 100 / (sheet.rows - 1)}%`,
  };
  return <span className="deck-choice-art" aria-hidden="true" data-portrait={portrait}>
    {tile && <span className="deck-choice-tile" style={style} />}
    {portrait && <DoctrineCel fighter={fighter} kind={masteryMode ? `${kind}-${masteryMode}` : kind} mastery={Boolean(masteryMode)} />}
    {fallback && <img src={fallback} alt="" data-painting={painting ? true : undefined} />}
  </span>;
}

// Keep the engine's complete rule text, including the conditions and units. Results are emphasised and guard shapes,
// 기력, 정밀 and 뽑기 drawn as icons (RuleText), so the trigger and the result read apart without a row of labels.
const Effect = RuleText;

/**
 * A compact cue can stand in for the full rule when browsing rewards.
 * The accessible description always exposes the whole effect.
 */
export function ChoiceCard({ art, title, selected, onSelect, label, doctrineId, description, cue, tags, tone, children }) {
  const id = useId();
  return <button className="deck-choice-card" type="button" data-doctrine={doctrineId} data-role={tone}
    aria-pressed={selected} aria-label={label} aria-describedby={label && description ? `${id}-text` : undefined} onClick={onSelect}>
    {art}
    <span className="deck-choice-caption"><strong>{title}</strong>{children}
      {cue && <span className="deck-choice-text reward-cue" aria-hidden="true"><Effect text={cue} /></span>}
      {description && <span className={cue ? 'run-sr' : 'deck-choice-text'} id={`${id}-text`}><Effect text={description} /></span>}
      {tags?.length > 0 && <span className="deck-choice-tags">{tags.map((tag) => <i key={tag.text ?? tag} data-tone={tag.tone}>{tag.text ?? tag}</i>)}</span>}
    </span>
  </button>;
}
