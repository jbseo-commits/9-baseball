// @vitest-environment happy-dom
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { RULE_GLYPHS, RuleText, ruleParts, withoutShape } from '../../src/melee/ui/RuleText.jsx';
import { glyphPaths } from '../../src/melee/ui/glyphs.js';
import { offerCue, pairCue } from '../../src/melee/ui/bell-cues.js';
import { CONCEPT_CARDS, DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';

// 카드 설명 아이콘화 (2026-12-18 작가 요청): guard shapes, 기력, 정밀 and 뽑기 become icons; every setup card's
// short line says what it sets up, not only its trigger.

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;
const render = (node) => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(node));
  return host;
};

describe('card rule icons (RuleText)', () => {
  afterEach(() => { act(() => root?.unmount()); host?.remove(); });

  it('draws every icon it maps from a glyph that exists', () => {
    for (const name of Object.values(RULE_GLYPHS)) expect(glyphPaths(name).length, name).toBeGreaterThan(0);
  });

  it('turns the guard shape, 기력, 정밀 and 뽑기 into icons and keeps the whole rule as text', () => {
    const rule = CONCEPT_CARDS.redPursuit.text;
    const parts = ruleParts(rule);
    expect(parts[0]).toMatchObject({ type: 'shape', value: 'cross' });
    expect(parts.filter(({ type }) => type === 'icon').map(({ word }) => word)).toEqual(['기력', '뽑기 더미의 ', '정밀']);
    expect(parts.some(({ type, value }) => type === 'marker' && value === '돌파 기세')).toBe(true);
    const el = render(<p><RuleText text={rule} /></p>);
    expect(el.textContent).toBe(rule); // the words stay for screen readers and copy
    expect(el.querySelectorAll('.rule-shape, .rule-icon')).toHaveLength(4);
    expect(el.querySelectorAll('.rule-sr')).toHaveLength(4);
  });

  it('drops the leading shape word where the card already shows its shape mark', () => {
    expect(withoutShape('십자 · 돌파 기세가 있을 때')).toBe('돌파 기세가 있을 때');
    expect(withoutShape('가로 한 줄 · 이 줄에서')).toBe('이 줄에서');
    expect(withoutShape('정밀 패링이 성공한 부위')).toBe('정밀 패링이 성공한 부위');
    // "패링한 부위" is a word, not the one-zone guard shape
    expect(ruleParts('정밀 패링한 부위 기억').some(({ type }) => type === 'shape')).toBe(false);
    expect(ruleParts('다음 턴 첫 십자 가드').some(({ type }) => type === 'shape')).toBe(true);
    const el = render(<p><RuleText text={CONCEPT_CARDS.ribbedWall.text} dropShape /></p>);
    expect(el.textContent.startsWith('가로 한 줄')).toBe(false);
    expect(el.querySelector('.rule-shape')).toBeNull();
  });

  it('gives every concept setup card a line that names what it sets up, and pairs it with its payoff', () => {
    for (const [id, { lead, payoff, marker }] of Object.entries(DECK_CONCEPTS)) {
      const cue = offerCue(CONCEPT_CARDS[lead]);
      expect(cue, id).toContain('→');
      const after = cue.split('→').at(-1).trim();
      expect(after, id).not.toBe(marker);
      expect(after.length, id).toBeGreaterThan(marker.length);
      expect(pairCue(CONCEPT_CARDS[lead])).toMatchObject({ kind: payoff, name: CONCEPT_CARDS[payoff].name });
      expect(pairCue(CONCEPT_CARDS[payoff])).toMatchObject({ kind: lead, name: CONCEPT_CARDS[lead].name });
    }
    // 철침점 새기기 says what remembering the spot is for
    expect(offerCue(CONCEPT_CARDS.ironMark)).toMatch(/같은 곳.*\+12/);
    expect(pairCue({ kind: 'precise' })).toBeNull();
  });
});
