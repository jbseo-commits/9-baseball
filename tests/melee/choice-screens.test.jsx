// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRun, rewardOptions, saveDeckRun, readDeckRun, saveDeckMeta, RELICS, tacticTrade } from '../../src/melee/campaign/deck-run.js';
import { conceptDeck } from '../../src/melee/campaign/expedition-draft.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import { doctrinesFor } from '../../src/melee/campaign/deck-doctrines.js';
import { runTreeOffers } from '../../src/melee/campaign/tech-trees.js';
import { offerCue } from '../../src/melee/ui/bell-cues.js';
import { DECK_CONCEPTS } from '../../src/melee/engine/deck-concepts.js';
import { CARD_DEFS, deckEntryDef } from '../../src/melee/engine/index.js';
import '../../src/melee/art/fighters.js';
import Expedition, { rewardTags } from '../../src/melee/ui/Expedition.jsx';

vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    async init() {}
    showState() {}
    setPlan() {}
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    destroy() {}
    play() { return Promise.resolve(); }
    skip() {}
  },
}));

vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play() {}, unlock() {}, setMuted() {}, close() {} }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// Short cues at rest, complete effects before committing or when comparing.

it('previews each card in one line and reveals every rule before committing', () => {
  saveDeckRun({ ...createRun('hero', 11, null, 'red-oath'), pending: true, tree: ['right-fork'] });
  const run = readDeckRun('hero');
  const offers = rewardOptions(run, expeditionBattles(run.seed, run)[run.index]);
  const { container } = render(<Expedition fighter="hero" seed={11} />);
  const group = within(screen.getByRole('group', { name: '보상 후보' }));
  const buttons = group.getAllByRole('button');
  expect(buttons).toHaveLength(offers.length);
  offers.forEach((offer, index) => {
    const card = deckEntryDef(offer.entry ?? offer.kind);
    expect(buttons[index].querySelector('.reward-cue').textContent).toBe(offerCue(card));
    // the effect stays reachable for a screen reader even though the button is named by card and cost
    const described = document.getElementById(buttons[index].getAttribute('aria-describedby'));
    expect(described?.textContent).toBe(card.text);
    expect(buttons[index].querySelector('.deck-choice-tags')?.textContent.length).toBeGreaterThan(0);
  });
  expect(container.querySelector('.deck-card-inspect')).toBeNull();
  const compare = screen.getByRole('button', { name: '카드 효과 비교' });
  fireEvent.click(compare);
  expect(compare.getAttribute('aria-pressed')).toBe('true');
  offers.forEach(({ kind, entry }, at) => {
    expect(buttons[at].querySelector('.reward-cue')).toBeNull();
    expect(buttons[at].querySelector('.deck-choice-text').textContent).toBe(deckEntryDef(entry ?? kind).text);
  });
  fireEvent.click(buttons[0]);
  fireEvent.click(compare);
  expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelector('.reward-rule').textContent).toContain(CARD_DEFS[offers[0].kind].text);
  expect(screen.getByRole('status').textContent).toContain(`덱 ${run.deck.length} → ${run.deck.length + 1}장`);
  expect(readDeckRun('hero')).toEqual(run);
});

it.each([['hero', 'red-oath'], ['liv', 'hinge-hook']])('previews and confirms one spare for a new %s tactic', (fighter, doctrine) => {
  saveDeckRun({ ...createRun(fighter, 11, null, doctrine), pending: true, tree: ['left-fork'] });
  const run = readDeckRun(fighter);
  const offers = rewardOptions(run, expeditionBattles(run.seed, run)[0]);
  const trade = tacticTrade(run, offers);
  render(<Expedition fighter={fighter} seed={11} />);
  const cards = () => within(screen.getByRole('group', { name: '보상 후보' })).getAllByRole('button');
  const select = name => fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(cards()[2]);
  select('다른 전술');
  expect(cards()).toHaveLength(3);
  expect(cards()[2].textContent).toContain(CARD_DEFS[trade.kind].name);
  expect(screen.getByRole('status').textContent).toContain(
    `${deckEntryDef(run.deck[trade.replace]).name} → ${CARD_DEFS[trade.kind].name}`);
  expect(screen.queryByRole('button', { name: '덱에 추가' })).toBeNull();
  select('원래 후보');
  expect(cards()[2].textContent).toContain(CARD_DEFS[offers[2].kind].name);
  expect(readDeckRun(fighter)).toEqual(run);
  select('다른 전술');
  select('맞교환 확정');
  const deck = [...run.deck];
  deck[trade.replace] = trade.kind;
  expect(readDeckRun(fighter)).toMatchObject({ deck, pending: false, index: 1, hp: run.hp });
});

it('tags an offer with why it is offered, the copies owned and the deck it belongs to', () => {
  const run = createRun('hero', 11, null, 'red-oath');
  const concept = DECK_CONCEPTS['red-oath'];
  const other = doctrinesFor('hero').find(({ id }) => id !== 'red-oath');
  const texts = (offer) => rewardTags(run, offer, CARD_DEFS[offer.kind]).map((tag) => tag.text ?? tag);
  // Draft 4 adds the rarity (고급·전설 only); a deck concept's payoff is 전설.
  expect(texts({ kind: concept.payoff, lane: 'build' })).toEqual(['덱 방향', '전설', '새 카드', '붉은 서약 핵심']);
  expect(rewardTags({ ...run, draft: 3 }, { kind: concept.payoff, lane: 'build' }, CARD_DEFS[concept.payoff]).map((tag) => tag.text ?? tag))
    .toEqual(['덱 방향', '새 카드', '붉은 서약 핵심']);
  const owned = run.deck.find((kind) => CARD_DEFS[kind] && !CARD_DEFS[kind].basic) ?? run.deck[0];
  const count = run.deck.filter((kind) => kind === owned).length;
  expect(texts({ kind: owned, lane: 'adapt' })).toContain(`보유 ${count}장`);
  expect(texts({ kind: DECK_CONCEPTS[other.id].payoff, lane: 'pivot' })).toEqual(['다른 덱', '전설', '새 카드', `${other.name} 핵심`]);
});

it('shows each growth branch\'s effect and capstone on the option before it is chosen', () => {
  saveDeckRun({ ...createRun('hero', 11, null, 'red-oath'), pending: true });
  const run = readDeckRun('hero');
  const offers = runTreeOffers(run);
  render(<Expedition fighter="hero" seed={11} />);
  const options = within(screen.getByRole('group', { name: '성장 선택지' })).getAllByRole('button');
  expect(options).toHaveLength(offers.length);
  offers.forEach((node, index) => {
    expect(options[index].textContent).toContain(node.draftDetail ?? node.detail);
    expect(options[index].textContent).toContain('완성기');
  });
  expect(readDeckRun('hero').tree).toEqual([]);
});

it('keeps the real card list and possible rewards behind separate controls', () => {
  render(<Expedition fighter="hero" seed={11} chooseDeck />);
  const open = () => {
    fireEvent.click(screen.getByRole('button', { name: '첫 보상' }));
    return within(screen.getByRole('list', { name: '시작 카드와 첫 보상 후보' })).getAllByRole('listitem');
  };
  const doctrine = doctrinesFor('hero')[0];
  const concept = DECK_CONCEPTS[doctrine.id];
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(open().map(item => item.querySelector('b').firstChild.textContent))
    .toEqual([concept.lead, concept.payoff, doctrine.technique].map(kind => CARD_DEFS[kind].name));
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  const deck = conceptDeck(doctrine);
  fireEvent.click(screen.getByRole('button', { name: `시작 ${deck.length}장` }));
  const starters = screen.getByRole('dialog', { name: '덱 살펴보기' });
  expect(starters.textContent).toContain(`시작 덱 · ${deck.length}장`);
  for (const kind of new Set(deck)) expect(starters.textContent).toContain(CARD_DEFS[kind].name);
  fireEvent.click(within(starters).getByRole('button', { name: '닫기' }));
  const second = doctrinesFor('hero')[1];
  fireEvent.click(screen.getByRole('button', { name: second.name + ' 선택' }));
  expect(open()[0].textContent).toContain(CARD_DEFS[DECK_CONCEPTS[second.id].lead].name);
});

it.each(['hero','liv'])('shows the actual trained deck, starting relic and the two possible rewards for %s', fighter => {
  const meta = { fighter, acts: 2, clears: 0 };
  expect(saveDeckMeta(meta)).toBe('saved');
  const { container } = render(<Expedition fighter={fighter} seed={93} chooseDeck />);
  const lead = card => CARD_DEFS[card].name;
  for (const doctrine of doctrinesFor(fighter)) {
    fireEvent.click(screen.getByRole('button', { name: doctrine.name + ' 선택' }));
    const expected = createRun(fighter, 93, meta, doctrine.id);
    const detail = within(screen.getByRole('region', { name: doctrine.name + ' 상세' }));
    expect(detail.getByText(RELICS[expected.relics[0]].name)).toBeTruthy();
    fireEvent.click(detail.getByRole('button', { name: '시작 10장' }));
    const training = screen.getByRole('dialog', { name: '덱 살펴보기' });
    expect(training.textContent).toContain(deckEntryDef(expected.deck.find(k => k.endsWith('+'))).name);
    const idea = DECK_CONCEPTS[doctrine.id];
    expect(training.textContent).toContain(lead(idea.lead));
    fireEvent.click(within(training).getByRole('button', { name: '닫기' }));
    fireEvent.click(detail.getByRole('button', { name: '첫 보상' }));
    const sample = { ...expected, pending: true, tree: ['left-fork'] };
    const options = rewardOptions(sample, expeditionBattles(93, sample)[0]);
    const rewards = options.map(o => o.kind);
    expect(rewards).toHaveLength(3);
    expect(rewards).toEqual(expect.arrayContaining([idea.payoff,doctrine.technique]));
    expect(detail.getByText(/첫 승리.*세 장 중 한 장/)).toBeTruthy();
    const owned = container.querySelectorAll('.starter-options [data-from="start"]');
    const future = container.querySelectorAll('.starter-options [data-from="reward"]');
    expect(owned).toHaveLength(1);
    expect([...future].map(n => n.dataset.card)).toEqual([idea.payoff, doctrine.technique]);
    for (const el of future) expect(expected.deck).not.toContain(el.dataset.card);
    fireEvent.click(detail.getByRole('button', { name: '닫기' }));
    expect(readDeckRun(fighter)).toBeNull();
  }
  const second = doctrinesFor(fighter)[1];
  fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
  const actual = readDeckRun(fighter);
  const expected = createRun(fighter,93,meta,second.id);
  expect(actual.deck).toEqual(expected.deck);
  expect(actual.relics).toEqual(expected.relics);
});

it('recovers a pending unlock before the first deck is accepted, without tapping a different doctrine', () => {
  const meta = { fighter: 'hero', acts: 2, clears: 0 };
  const recovery = 'melee:deck-meta-recovery:v1:hero';
  sessionStorage.setItem(recovery, JSON.stringify(meta));
  const { container } = render(<Expedition fighter="hero" seed={13} chooseDeck />);
  expect(sessionStorage.getItem(recovery)).toBeNull();
  const expected = createRun('hero',13,meta,'red-oath');
  expect(container.querySelector('.starter-companion')?.dataset.relic).toBe(expected.relics[0]);
  fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
  expect(readDeckRun('hero')).toMatchObject({ deck: expected.deck, relics: expected.relics });
});

it('refreshes the same selected doctrine when a clear in the other mode grants a new unlock', () => {
  const meta = { fighter: 'liv', acts: 2, clears: 0 };
  const { container } = render(<Expedition fighter="liv" seed={93} chooseDeck ego />);
  fireEvent.click(screen.getByRole('button', { name: '갈고리의 축 선택' }));
  expect(container.querySelector('.starter-companion')).toBeNull();
  saveDeckMeta(meta);
  fireEvent(window, new Event('storage'));
  const expected = createRun('liv',93,meta,'hinge-hook');
  expect(container.querySelector('.starter-companion')?.dataset.relic).toBe(expected.relics[0]);
  fireEvent.click(screen.getByRole('button', { name: '이 덱으로 새 원정 시작' }));
  expect(readDeckRun('liv', { ego: true })).toMatchObject({ deck: expected.deck, relics: expected.relics });
});

it('uses the trained version’s costs and damage when a reward is condensed', () => {
  for (const kind of ['quickCut', 'quickCut+', 'livReap+', 'heroOath', 'cleave']) {
    const card = deckEntryDef(kind);
    expect(offerCue(card)).toBe(`원 ${card.strike.far}  ·  중 ${card.strike.mid}  ·  밀착 ${card.strike.close}`);
  }
  for (const kind of ['bloodPrice+', 'tideTurn', 'heroScar+', 'livBleed']) {
    expect(offerCue(deckEntryDef(kind))).toContain('체력 −' + deckEntryDef(kind).hpCost);
  }
  for (const card of Object.values(CARD_DEFS)) {
    if (card.text) expect(offerCue(card)).not.toContain('undefined');
  }
});

it('lets a new reader follow the order of a pair without deciphering two adjacent icons', () => {
  saveDeckRun({ ...createRun('hero',11,null,'red-oath'), pending:true, tree:['left-fork'] });
  const {container} = render(<Expedition fighter="hero" seed={11} />);
  const choice = screen.getByRole('button',{name:/핏길 추격 · 기력/});
  fireEvent.click(choice);
  const rule = container.querySelector('.reward-rule');
  expect(rule.textContent).toContain('뽑기 더미의 정밀 받기');
  expect(rule.querySelector('.rule-icon')).toBeNull();
  expect(rule.querySelector('.rule-grid')).toBeTruthy();
  expect(choice.querySelector('.reward-cue .rule-icon')).toBeTruthy();
  expect(container.querySelector('.reward-pair').textContent).toContain('사선 비켜받기 → 핏길 추격');
  fireEvent.click(screen.getByRole('button',{name:'카드 효과 비교'}));
  expect(container.querySelector('.reward-pair').textContent).toContain('돌파 기세');
  expect(choice.getAttribute('aria-pressed')).toBe('true');
  expect(readDeckRun('hero').pending).toBe(true);
});
