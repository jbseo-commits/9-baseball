import React, { useId } from 'react';
import atlas from '../../../assets/melee/deck-choice/tiles.webp';
import sheet from '../../../assets/melee/deck-choice/manifest.json';
import { cardIllustration, paintedCard, showsFighter } from '../art/premiere.js';
import { offerMotion } from '../art/repertoire.js';
import { CARD_DEFS } from '../engine/content.js';
import DoctrineCel from './DoctrineCel.jsx';
import { HAND } from './EgoCursor.jsx';
import { RuleText } from './RuleText.jsx';

// Branch rewards use an illustrated effect: the actual card name and rules stay in the panel.
const branchArt = {
  redLine: 'redFlank', stepGuard: 'foldedRow', ironSet: 'ironMark', knifeBridge: 'crossCut',
  furnaceWeight: 'cinderHammer', furnaceBrace: 'ashCatch', haftCross: 'ashCatch', haftRow: 'haftWeave',
  ossuaryPlate: 'ribbedWall', ossuarySeal: 'whiteGate', marchRampart: 'marshalGuard', marchStep: 'marshalRush',
  veilStitch: 'threadBind', veilFang: 'threadPivot', shadowHem: 'shadowMark', shadowThread: 'shadowFury',
  reapRoot: 'rootCross', reapBack: 'lowReap', bindShaft: 'latchCenter', bindLatch: 'hingeRing',
};

function OfferActor({ motion }) {
  const { cell, columns, rows } = motion;
  const [ready, gather, drive, finish] = motion.poses.map(({x,y}) =>
    `${x / (cell * (columns - 1)) * 100}% ${y / (cell * (rows - 1)) * 100}%`);
  const [x,y] = motion.tip;
  return <span className="offer-actor" style={{
    '--offer-sheet': `url(${motion.url})`, '--offer-size': `${columns * 100}% ${rows * 100}%`,
    '--ready':ready, '--gather':gather, '--drive':drive, '--finish':finish,
    '--tip-x':x/cell*100+'%', '--tip-y':y/cell*100+'%',
  }} />;
}

export function ChoiceArt({ fighter, kind, ground, masteryMode, scene }) {
  const painting = paintedCard(fighter, kind, masteryMode);
  // Growth keeps its actor: there the painting is only a faint ground behind her.
  const twice = scene === 'reward' && showsFighter(fighter, kind, masteryMode);
  const motion = scene && painting && !twice && offerMotion(fighter, CARD_DEFS[kind], masteryMode);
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
  return <span className="deck-choice-art" aria-hidden="true" data-scene={motion ? scene : undefined} data-portrait={portrait}>
    {tile && <span className="deck-choice-tile" style={style} />}
    {portrait && <DoctrineCel fighter={fighter} kind={masteryMode ? `${kind}-${masteryMode}` : kind} mastery={Boolean(masteryMode)} />}
    {motion ? <span className="offer-study">
      <img src={painting} alt="" data-painting />
      <OfferActor motion={motion} />
    </span> : fallback && <img src={fallback} alt="" data-painting={painting ? true : undefined} />}
  </span>;
}

// Keep the engine's complete rule text, including the conditions and units. Results are emphasised and guard shapes,
// 기력, 정밀 and 뽑기 drawn as icons (RuleText), so the trigger and the result read apart without a row of labels.
const Effect = RuleText;

/**
 * A compact cue can stand in for the full rule when browsing rewards.
 * The accessible description always exposes the whole effect.
 */
/** 전사의 손: 전투에서 카드를 집던 그 손이 보상에도 먼저 간다. */
const WishHand = () => <svg className="wish-hand" viewBox="0 0 11 15" shapeRendering="crispEdges" aria-hidden="true"><path d={HAND} /></svg>;

export function ChoiceCard({ art, title, selected, onSelect, label, doctrineId, description, cue, tags, tone, wished, children }) {
  const id = useId();
  return <button className="deck-choice-card" type="button" data-doctrine={doctrineId} data-role={tone}
    data-wished={wished || undefined} aria-pressed={selected} aria-label={label && wished ? label + ' · 전사가 손을 뻗은 카드' : label} aria-describedby={label && description ? `${id}-text` : undefined} onClick={onSelect}>
    {art}
    {wished && <WishHand />}
    <span className="deck-choice-caption"><strong>{title}</strong>{children}
      {cue && <span className="deck-choice-text reward-cue" aria-hidden="true"><Effect text={cue} /></span>}
      {description && <span className={cue ? 'run-sr' : 'deck-choice-text'} id={`${id}-text`}><Effect text={description} /></span>}
      {tags?.length > 0 && <span className="deck-choice-tags">{tags.map((tag) => <i key={tag.text ?? tag} data-tone={tag.tone}>{tag.text ?? tag}</i>)}</span>}
    </span>
  </button>;
}
