import React from 'react';
import { shapeCells } from '../engine/index.js';
import { DECK_CONCEPTS } from '../engine/deck-concepts.js';
import { Glyph } from './Glyph.jsx';
import { ROLE_GLYPH } from './glyphs.js';
import './rule-text.css';

// 카드 설명 아이콘화 (2026-12-18 작가 요청 "십자 이런것보다는 아이콘으로"): guard shapes, 기력, 정밀 and 뽑기 are
// drawn as the marks the hand already uses, so a rule reads as condition → result at a glance. Each icon carries its
// word for screen readers; the engine's rule text itself is unchanged.

export const SHAPE_WORDS = Object.freeze({ '가로 한 줄': 'row', '한 부위': 'point', 십자: 'cross' });
const SHAPE_NAME = Object.freeze({ point: '한 부위', row: '가로 한 줄', cross: '십자' });
const SHAPE_PREFIX = /^(가로 한 줄|한 부위|십자) · /;

/** The rule without its leading guard-shape word, for places that already show the card's shape mark. */
export const withoutShape = (text) => (typeof text === 'string' ? text.replace(SHAPE_PREFIX, '') : text);

/** The words a rule's icons stand in for, each with the glyph drawn in its place. */
export const RULE_GLYPHS = Object.freeze({ 기력: ROLE_GLYPH.기력, 정밀: ROLE_GLYPH.정밀, 뽑기: ROLE_GLYPH.뽑기 });

const MARKERS = [...new Set(Object.values(DECK_CONCEPTS).map(({ marker }) => marker))];
const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TOKEN = new RegExp([
  // a shape word only on its own: "패링한 부위" is not the one-zone guard
  '(?<![가-힣])(?:가로 한 줄|한 부위|십자)',
  '기력', '정밀(?= ?(?:받기|반격|패링|가드|\\d))', '뽑기 더미의 ',
  ...MARKERS.map(escape),
  '[+−-]\\d+(?:%p?)?', '\\d+%p?', '→',
].join('|'), 'g');

export function ShapeMark({ shape, word = SHAPE_NAME[shape] }) {
  const cells = shapeCells(shape, 4);
  // the word stays in the text (hidden visually), so copy, search and screen readers read the whole rule
  return <span className={`rule-shape sh-${shape}`}>
    <span className="rule-grid" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} className={cells.includes(i) ? 'on' : undefined} />)}</span>
    <span className="rule-sr">{word}</span>
  </span>;
}

function IconWord({ glyph, word }) {
  return <span className="rule-icon"><Glyph name={glyph} /><span className="rule-sr">{word}</span></span>;
}

/** Splits a rule into plain words, icons and emphasised results. */
export function ruleParts(text) {
  if (typeof text !== 'string') return [];
  const parts = [];
  let at = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > at) parts.push({ type: 'text', value: text.slice(at, match.index) });
    const word = match[0];
    if (SHAPE_WORDS[word]) parts.push({ type: 'shape', value: SHAPE_WORDS[word], word });
    else if (word === '기력') parts.push({ type: 'icon', value: RULE_GLYPHS.기력, word });
    else if (word === '정밀') parts.push({ type: 'icon', value: RULE_GLYPHS.정밀, word });
    else if (word === '뽑기 더미의 ') parts.push({ type: 'icon', value: RULE_GLYPHS.뽑기, word });
    else if (MARKERS.includes(word)) parts.push({ type: 'marker', value: word, word });
    else parts.push({ type: 'emphasis', value: word, word });
    at = match.index + word.length;
  }
  if (at < text.length) parts.push({ type: 'text', value: text.slice(at) });
  return parts;
}

export function RuleText({ text, dropShape = false, words = false }) {
  if (typeof text !== 'string') return text ?? null;
  const parts = ruleParts(dropShape ? withoutShape(text) : text);
  const item = (part, i) => {
    // At inspection size keep whole terms legible, especially the names
    // of cards. The hand and the three compact cues retain their stamps.
    if (words && (part.type === 'icon' || part.type === 'shape')) return part.word;
    switch (part.type) {
      case 'shape': return <ShapeMark key={i} shape={part.value} word={part.word} />;
      case 'icon': return <IconWord key={i} glyph={part.value} word={part.word} />;
      case 'marker': return <b key={i} className="rule-marker">{part.value}</b>;
      case 'emphasis': return <em key={i}>{part.value}</em>;
      default: return part.value;
    }
  };
  const output = [];
  for (let i = 0; i < parts.length; i++) {
    // Keep a cost and its sign together on a narrow card or in a sentence.
    if (parts[i].word === '기력' && parts[i+1]?.value === ' ' && /^[+−-]\d/.test(parts[i+2]?.value)) {
      output.push(<span className="rule-unit" key={i}>{item(parts[i],i)} {item(parts[i+2],i+2)}</span>);
      i += 2;
    } else output.push(item(parts[i],i));
  }
  return output;
}
