// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '../../src/melee/art/fighters.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import App from '../../src/melee/ui/App.jsx';
import { prepareRefusal } from '../../src/melee/ui/EgoRefusal.jsx';
import { needsGateSignal } from '../../src/melee/ui/combat-settings.js';

const played = vi.hoisted(() => vi.fn());
const cue = vi.hoisted(() => vi.fn());
const stopCombat = vi.hoisted(() => vi.fn());
const stageOptions = vi.hoisted(() => vi.fn());
vi.mock('../../src/melee/stage/stage.js', () => ({
  MeleeStage: class {
    constructor(_host, options) { stageOptions(options); }
    async init() {}
    showState() {}
    setPlan() {}
    zonePoint(z) { return { x: z * 10 + 200, y: 180 }; }
    toClient(p) { return p; }
    setMarksHidden() {}
    setSpeed() {}
    setMuted() {}
    play(script) { return played(script) ?? Promise.resolve(); }
    skip() {}
    destroy() {}
  },
}));
vi.mock('../../src/melee/audio.js', () => ({
  createSound: () => ({ play: cue, stopCombat, unlock() {}, setMuted() {}, close() {} }),
}));

afterEach(cleanup);

it('previews the same loss on HP, the attack menu and the decision, then restores it after undo', async () => {
  const { container } = render(<App fighter="hero" seedInput={53} expeditionDeck={['wide', 'wide', 'precise', 'cut']}
    runMods={{ openingCards: ['wide', 'wide', 'precise'] }} />);
  const go = await screen.findByRole('button', { name: '결정' });
  const loss = () => container.querySelector('.melee-pending-loss');
  const meter = container.querySelector('.s-hero .melee-hp-bar span');
  const original = meter.textContent;
  const amount = Number(go.querySelector('.volley-total i').dataset.new);
  expect(amount).toBeGreaterThan(0);
  expect(parseFloat(loss().style.width)).toBeCloseTo(amount / parseInt(original.split('/')[1]) * 100);
  fireEvent.click(container.querySelector('.melee-menu'));
  const dialog = screen.getByRole('dialog', { name: '전투 정보' });
  expect(within(dialog).getByText('공격 순서', { exact: false })).toBeTruthy();
  expect(dialog.querySelector('.tactic-order p').textContent).toContain('−' + amount);
  expect(dialog.querySelector('details').open).toBe(false);
  fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
  fireEvent.click(container.querySelector('.melee-hand .k-wide'));
  expect(go.dataset.risk).toBe('clear');
  expect(loss()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
  expect(go.dataset.risk).toBe('hit');
  expect(loss()).toBeTruthy();
  expect(meter.textContent).toBe(original);
});

it('keeps the exit from a practice fight on its result screen', async () => {
  const leave = vi.fn();
  render(<App fighter="hero" playerHp={1} seedInput={53} onExit={leave} exitLabel="훈련 설명" />);
  fireEvent.click(await screen.findByRole('button', { name: '결정' }));
  const dialog = await screen.findByRole('dialog', { name: '패배' });
  const actions = within(dialog);
  expect(actions.getByRole('button', { name: '다시' })).toBe(document.activeElement);
  fireEvent.click(actions.getByRole('button', { name: '훈련 설명' }));
  expect(leave).toHaveBeenCalledTimes(1);
});

it.each([['far', '원거리', 3], ['mid', '중거리', 8], ['close', '밀착', 12]])(
  'keeps the %s strike on the hand in sync with the plan', async (startDistance, label, amount) => {
    const { container } = render(<App fighter="hero" startDistance={startDistance} seedInput={53}
      expeditionDeck={['quickCut', 'wide', 'precise', 'cut']} runMods={{ openingCards: ['quickCut', 'wide', 'precise'] }} />);
    await screen.findByRole('button', { name: '결정' });
    expect(container.querySelector('.battle-range [aria-current="step"]').textContent.trim()).toBe(label);
    const card = container.querySelector('.melee-hand .k-quickCut');
    expect(card.querySelector('.melee-card-role').textContent).toBe('베기 ' + amount);
    // The fixed strike shares the 베기 mark of every other role tag (game-icons, not a line icon).
    expect(card.querySelector('.melee-card-role .ui-glyph')).toBeTruthy();
    expect(card.querySelector('.melee-card-role .battle-icon')).toBeNull();
    fireEvent.click(card);
    expect(container.querySelector('.melee-followup-state').textContent).toContain('베기 ' + amount);
    fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(card.classList.contains('is-used')).toBe(false);
  });

it('keeps costs visible and opens the full effect list from a busy plan', async () => {
  const { container } = render(<App fighter="hero" seedInput={53}
    expeditionDeck={['tideTurn', 'quickCut', 'wide', 'precise', 'cut']} runMods={{ openingCards: ['tideTurn', 'quickCut', 'wide'] }} />);
  await screen.findByRole('button', { name: '결정' });
  fireEvent.click(container.querySelector('.melee-hand .k-tideTurn'));
  const state = container.querySelector('.melee-followup-state');
  expect(state.querySelectorAll('span')).toHaveLength(2);
  expect(state.textContent).toContain('체력 −6');
  expect(state.textContent).toContain('소모 1장');
  fireEvent.click(screen.getByRole('button', { name: '이번 턴 효과 모두 보기' }));
  const dialog = screen.getByRole('dialog', { name: '전투 정보' });
  const list = dialog.querySelector('.battle-effects');
  expect(list.textContent).toContain('다음 턴 손패 +2 · 기력 +3');
  expect(list.textContent).toContain('이번 전투에서 사라짐');
});

async function preview(fighter = 'hero', seed = 2, overrides = {}) {
  const assets = await loadEncounter('BELL-B01');
  window.history.replaceState(null, '', '?ego=1&fight=BELL-B01&fighter=' + fighter);
  vi.useFakeTimers();
  played.mockClear();
  stopCombat.mockClear();
  let view;
  await act(async () => {
    view = render(<App allowEgo encounterAssets={assets} fighter={fighter} seedInput={seed} {...overrides} />);
  });
  return view.container;
}
const tick = ms => act(() => vi.advanceTimersByTimeAsync(ms));
afterEach(() => {
  localStorage.clear();
  played.mockReset();
  vi.restoreAllMocks();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
});

it('requires the original URL flag and leaves unflagged fights manual', async () => {
  const { container } = render(<App allowEgo seedInput={18} />);
  await screen.findByRole('button', { name: '결정' });
  expect(container.querySelector('.ego-orders')).toBeNull();
  expect(container.querySelector('.melee-tactics').textContent).toContain('카드 놓는 법');
  expect(stageOptions).toHaveBeenLastCalledWith(expect.objectContaining({ sunset: true }));
  expect(container.querySelector('.melee-planner-frame').hasAttribute('inert')).toBe(false);
});

it.each([['hero', 'scorn'], ['hero', 'pride'], ['liv', 'fear'], ['liv', 'pride']])(
  'loads both %s %s portraits, alternating without replaying the full cut', (fighter, reason) => {
    const [first, second, third] = [0, 1, 2].map(n => prepareRefusal(fighter, reason, n));
    expect(first.image.src).toContain(fighter + '-' + reason + '.webp');
    expect(second.image.src).toContain(fighter + '-' + reason + '-echo.webp');
    expect(third.image.src).toBe(first.image.src);
    expect(second.artMs).toBeLessThan(first.artMs);
    expect(third.artMs).toBe(second.artMs);
    expect(third.first).toBe(false);
  },
);

it('one 굳혀 on BELL-B01 triggers the two refusals with real card picks and no confirmation', async () => {
  const root = await preview();
  cue.mockClear();
  expect(stageOptions).toHaveBeenLastCalledWith(expect.objectContaining({ sunset: false }));
  const guard = screen.getByRole('button', { name: '굳혀' });
  expect(root.querySelector('.ego-stir').textContent).toContain('자만');
  expect(root.querySelector('.melee-planner-frame[inert] .melee-hand')).toBeTruthy();
  expect(root.querySelector('.ego-forecast, .ego-send, .ego-repeat')).toBeNull();
  fireEvent.click(guard);
  const bubble = () => document.querySelector('.ego-bubble')?.textContent;
  for (const [turn, line] of ['손 치워.', '한 장이면 충분하다.'].entries()) {
    await tick(1700);
    expect(bubble()).toBeFalsy();
    await tick(100);
    expect(guard.hasAttribute('data-ego-slapped')).toBe(true);
    expect(document.querySelector('.ego-cursor').dataset.mode).toBe('slap');
    expect(bubble()).toBe(line);
    expect(document.querySelector('.ego-tether')).toBeNull();
    const cut = root.querySelector('.ego-rupture');
    expect(cut.dataset.reason).toBe('scorn');
    expect(cut.dataset.face).toBe(turn ? 'hero-scorn-echo' : 'hero-scorn');
    expect(cut.hasAttribute('data-echo')).toBe(!!turn);
    expect(cue.mock.calls.filter(([id]) => id === 'defiance')).toEqual([['defiance', { fighter: 'hero', reason: 'scorn' }]]);
    expect(cue.mock.calls.filter(([id]) => id === 'defianceSnap')).toHaveLength(turn);
    expect(played).toHaveBeenCalledTimes(turn);
    await tick(750);
    expect(root.querySelector('.melee-hand [data-ego-look]')).toBeTruthy();
    for (let i = 0; i < 65 && played.mock.calls.length === turn; i++) await tick(100);
    expect(played).toHaveBeenCalledTimes(turn + 1);
    expect(stopCombat).not.toHaveBeenCalled();
  }
});

it('switches from scorn to wounded pride on a real hit, then answers silently with a different face', async () => {
  const root = await preview('hero', 7);
  for (const [i, [order, face, words]] of [
    ['굳혀', 'hero-scorn', '손 치워.'],
    ['버텨', 'hero-pride', '맞고 물러서는 법은, 이 손이 모른다.'],
    ['버텨', 'hero-pride-echo', ''],
  ].entries()) {
    fireEvent.click(screen.getByRole('button', { name: order }));
    await tick(1800);
    const cut = root.querySelector('.ego-rupture');
    expect(cut.dataset.face).toBe(face);
    expect(cut.textContent).toBe(words);
    expect(!!cut.querySelector('[role=status]')).toBe(!!words);
    if (i === 1) {
      await tick(1350);
      expect(cut.isConnected).toBe(true);
    }
    if (!words) {
      await tick(650);
      expect(cut.isConnected).toBe(false);
    }
    for (let j = 0; j < 60 && played.mock.calls.length === i; j++) await tick(150);
    expect(played).toHaveBeenCalledTimes(i + 1);
  }
});

it('severs the link on a wounded Liv’s refusal and clears it when the order changes', async () => {
  const root = await preview('liv', 2, { playerHp: 41 });
  cue.mockClear();
  const press = screen.getByRole('button', { name: '몰아쳐' });
  fireEvent.click(press);
  await tick(1800);
  const cut = root.querySelector('.ego-rupture');
  expect(cut.dataset.reason).toBe('fear');
  expect(cut.textContent).toBe('잠깐만!');
  expect(cut.dataset.face).toBe('liv-fear');
  expect(cue).toHaveBeenCalledWith('defiance', { fighter: 'liv', reason: 'fear' });
  fireEvent.click(screen.getByRole('button', { name: '맡긴다' }));
  expect(stopCombat).toHaveBeenCalledOnce();
  await tick(10);
  expect(root.querySelector('.ego-rupture, [data-ego-slapped]')).toBeNull();
  expect(document.querySelector('.ego-tether')).toBeTruthy();
  fireEvent.click(press);
  await tick(1800);
  expect(root.querySelector('[data-ego-slapped]')).toBe(press);
  expect(root.querySelector('.ego-rupture')).toBeNull();
  expect(cue.mock.calls.filter(([id]) => id.startsWith('defiance'))).toHaveLength(1);
  expect(played).not.toHaveBeenCalled();
});

it.each(['hero', 'liv'])('uses a distinct wounded pride portrait when %s refuses 버텨', async fighter => {
  const root = await preview(fighter, 2, { playerHp: 70, startDistance: 'close',
    prepareBattle: state => ({ ...state, log: [{ shots: ['1:hit'] }] }) });
  fireEvent.click(screen.getByRole('button', { name: '버텨' }));
  await tick(1800);
  const cut = root.querySelector('.ego-rupture');
  expect(cut.dataset.reason).toBe('pride');
  expect(cut.dataset.face).toBe(fighter + '-pride');
  expect(cut.textContent).toBe(fighter === 'liv' ? '빨리 끝내고 돌아가야 해.' : '손 치워.');
  expect(cue).toHaveBeenCalledWith('defiance', { fighter, reason: 'pride' });
});

it('keeps the orders off the scaled battle, explains the current motive and remembers the response to the locked order', async () => {
  const root = await preview('hero', 9);
  expect(root.querySelector('.melee-frame .ego-bar')).toBeNull();
  expect(root.querySelectorAll('.ego-orders button .order-stamp')).toHaveLength(3);
  expect(root.querySelector('.ego-stir').textContent).toContain('한 장으로 버틴다');
  fireEvent.click(screen.getByRole('button', { name: '굳혀' }));
  await tick(1800);
  expect(root.querySelector('.ego-note').textContent).toContain('거부');
  await tick(1550);
  expect(root.querySelector('.ego-note').textContent).toContain('오만');
  for (let i = 0; i < 18 && !played.mock.calls.length; i++) await tick(500);
  await tick(20);
  fireEvent.click(screen.getByRole('button', { name: '맡긴다' }));
  fireEvent.click(root.querySelector('.melee-menu'));
  const previous = root.querySelector('.tactic-ego .ego-previous');
  expect(previous.textContent).toContain('1턴 · 굳혀');
  expect(previous.textContent).toContain('거부 · 오만');
  expect(previous.querySelector('q').textContent).toContain('한 장이면 될 줄 알았다');
  expect(previous.textContent).toContain('일치율 그대로');
});

it('lets the same guard order through after the first volley wounds her', async () => {
  const root = await preview('hero', 9);
  cue.mockClear();
  const guard = screen.getByRole('button', { name: '굳혀' });
  fireEvent.click(guard);
  await tick(1800);
  expect(screen.getByText('손 치워.')).toBeTruthy();
  for (let i = 0; i < 16 && !played.mock.calls.length; i++) await tick(500);
  expect(played).toHaveBeenCalledTimes(1);
  await tick(50);
  expect(root.querySelector('.s-hero .melee-hp-bar span').textContent).toContain('90');
  expect(screen.getByText('…좋다. 네 말대로 하지.')).toBeTruthy();
  await tick(1800);
  expect(guard.hasAttribute('data-ego-slapped')).toBe(false);
  expect(root.querySelector('.ego-rupture')).toBeNull();
  expect(cue.mock.calls.filter(([id]) => id.startsWith('defiance'))).toHaveLength(1);
  expect(screen.queryByText('한 장이면 충분하다.')).toBeNull();
});

it('changes the order mid-pick, cancels the old decision, and suspends play in the menu or a hidden tab', async () => {
  const root = await preview('hero', 2, { prepareBattle: s => ({ ...s, turn: 41 }) });
  cue.mockClear();
  await tick(2050);
  fireEvent.click(screen.getByRole('button', { name: '굳혀' }));
  await tick(1800);
  expect(screen.getByText('손 치워.')).toBeTruthy();
  fireEvent.click(root.querySelector('.melee-menu'));
  expect(root.querySelector('.ego-rupture')).toBeNull();
  expect(stopCombat).toHaveBeenCalledOnce();
  expect(root.querySelector('.tactic-ego').textContent).toContain('지시는 바꿀 때까지 유지');
  expect(root.querySelector('.melee-tactics').textContent).not.toContain('카드 놓는 법');
  await tick(10000);
  expect(played).not.toHaveBeenCalled();
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  await tick(10000);
  expect(played).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  for (let i = 0; i < 12 && !played.mock.calls.length; i++) await tick(800);
  expect(played).toHaveBeenCalledTimes(1);
  expect(cue.mock.calls.filter(([id]) => id.startsWith('defiance'))).toHaveLength(1);
});

it('Liv has her own voice and orders, and deals without being told to start', async () => {
  const root = await preview('liv');
  await tick(10);
  expect(screen.getByText('기다리는 건 익숙해.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '굳혀' })).toBeNull();
  expect(screen.getByRole('button', { name: '몰아쳐' })).toBeTruthy();
  await tick(8500);
  expect(played).toHaveBeenCalledTimes(1);
  expect(root.querySelector('.ego-bar')).toBeTruthy();
});

it('leaves a training host manual even with the preview flag', async () => {
  const root = await preview('hero', 2, { allowEgo: false });
  expect(root.querySelector('.ego-bar')).toBeNull();
  expect(screen.getByRole('button', { name: '결정' })).toBeTruthy();
  await tick(10000);
  expect(played).not.toHaveBeenCalled();
});

it.each([
  ['hero', '굳혀', '몰아쳐', '거부 · 오만'],
  ['liv', '몰아쳐', '굳혀', '따름 · 머뭇거림 억제'],
])('uses one %s order for both practice exchanges and stops before turn three', async (fighter, order, absent, verdict) => {
  const orderLesson = { onAgain: vi.fn(), onContinue: vi.fn() };
  const root = await preview(fighter, 2, { encounterAssets: undefined, orderLesson });
  const prompt = () => root.querySelector('dialog.order-lesson[open]');
  const choose = label => fireEvent.click(within(prompt()).getByRole('button', { name: label }));
  await tick(15000);
  expect(played).not.toHaveBeenCalled();
  expect(prompt().textContent).not.toContain(absent);
  expect(prompt().querySelector('.order-report, .order-choices')).toBeNull();
  const sight = () => prompt().querySelector('[data-sight]')?.dataset.sight;
  expect(sight()).toBe('draw');
  expect(prompt().querySelector('[data-sight]').getAttribute('aria-hidden')).toBe('true');
  choose('왼 어깨, 조심해!');
  expect(sight()).toBe(fighter === 'liv' ? 'line' : 'door');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '종줄' : '쪽문');
  expect(prompt().textContent).toContain('머릿속');
  choose('나를 믿어도 되겠어?');
  expect(sight()).not.toBe('draw');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '먼저' : '판단');
  expect(played).not.toHaveBeenCalled();
  choose(order);
  expect(prompt()).toBeNull();
  await tick(1800);
  expect(!!root.querySelector('.ego-rupture')).toBe(fighter === 'hero');
  await tick(15000);
  expect(played).toHaveBeenCalledTimes(1);
  expect(prompt()).toBeNull();
  expect(screen.getByRole('button', { name: order }).getAttribute('aria-pressed')).toBe('true');
  await tick(15000);
  await tick(15000);
  expect(played).toHaveBeenCalledTimes(2);
  expect(prompt().querySelector('.order-report, .order-compare')).toBeNull();
  expect(prompt().textContent).not.toMatch(/피해|퍼센트|귀환록|억제/);
  expect(sight()).not.toBe('draw');
  cue.mockClear();
  choose(fighter === 'liv' ? '나루가 누구야?' : '그 박자, 어떻게 알았어?');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '노를' : '대답');
  expect(sight()).toBe(fighter === 'liv' ? 'skiff' : 'answer');
  expect(cue).not.toHaveBeenCalled();
  expect(prompt().querySelector('.order-recall .order-sight')).not.toBeNull();
  const picture = prompt().querySelector('.order-recall img');
  fireEvent.error(picture);
  expect(cue).toHaveBeenCalledTimes(1);
  expect(cue).toHaveBeenLastCalledWith(fighter === 'liv' ? 'water' : 'doorKnock');
  choose('대화로 돌아가기');
  choose('두 턴 돌아보기');
  expect(sight()).toBeUndefined();
  const rows = prompt().querySelectorAll('.order-report');
  expect(rows).toHaveLength(2);
  for (const row of rows) {
    expect(row.textContent).toContain(order);
    expect(row.textContent).toContain('받은 피해');
  }
  expect(rows[0].textContent).toContain(verdict);
  choose('대화로 돌아가기');
  expect(prompt().querySelector('.order-report')).toBeNull();
  expect(root.querySelector('.melee-turn, .melee-hand, .ego-stir, .ego-orders')).toBeNull();
  expect(prompt().textContent).not.toMatch(/직접 배치|원정 덱 선택/);
  choose('종줄을 따라간다');
  expect(orderLesson.onContinue).toHaveBeenCalledWith(fighter === 'liv' ? 'held' : 'refused');
});

it('can change the second order without overwriting the first response', async () => {
  const root = await preview('hero', 2, { encounterAssets: undefined, orderLesson: {} });
  fireEvent.click(screen.getByRole('button', { name: '바로 지시' }));
  expect(root.querySelector('[data-sight]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '굳혀' }));
  await tick(15000);
  expect(root.querySelector('dialog.order-lesson[open]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '맡긴다' }));
  await tick(15000);
  expect(root.querySelector('.order-speech').textContent).toContain('처음엔 네 말을 흘려들었지');
  fireEvent.click(screen.getByRole('button', { name: '두 턴 돌아보기' }));
  const rows = root.querySelectorAll('.order-report');
  expect(rows[0].textContent).toContain('굳혀');
  expect(rows[0].textContent).toContain('거부');
  expect(rows[1].textContent).toContain('맡긴다');
  expect(rows[1].textContent).toContain('스스로 판단');
  expect(root.querySelector('#order-explain').textContent).toContain('첫 턴은 거부했지만 다치지 않아');
  expect(played).toHaveBeenCalledTimes(2);
});

it.each(['hero', 'liv'])('keeps going even with no sync change when %s is left alone', async fighter => {
  const root = await preview(fighter, 2, { encounterAssets: undefined, orderLesson: {} });
  fireEvent.click(screen.getByRole('button', { name: '바로 지시' }));
  fireEvent.click(screen.getByRole('button', { name: '맡긴다' }));
  await tick(15000);
  await tick(15000);
  await tick(15000);
  expect(played).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: '두 턴 돌아보기' }));
  expect(root.querySelectorAll('.order-report')).toHaveLength(2);
  expect(root.querySelector('#order-explain').textContent).toContain('일치율이 오르지');
  expect(root.querySelector('.ego-sync').getAttribute('aria-valuenow')).toBe('0');
  expect(root.querySelector('#order-step').textContent).toContain('일치율 0%');
});

it.each([
  ['hero', '굳혀', '+5%', '거부했지만'],
  ['liv', '몰아쳐', '+20%', '무피격 패링'],
  ['hero', '버텨', '0%', '자만에는 ‘굳혀’'],
  ['liv', '버텨', '0%', '머뭇거림에는 ‘몰아쳐’'],
])('explains the actual outcome of %s %s and compares two real attempts', async (fighter, order, step, reason) => {
  const onAgain = vi.fn();
  const root = await preview(fighter, 2, { encounterAssets: undefined, orderLesson: { onAgain,
    previous: { orders: ['free', 'free'], sync: 0 } } });
  const lesson = () => root.querySelector('dialog.order-lesson[open]');
  expect(lesson().textContent).toContain('앞선 연습');
  fireEvent.click(within(lesson()).getByRole('button', { name: order }));
  for (let i = 0; i < 3; i++) await tick(15000);
  expect(lesson().querySelector('.order-report')).toBeNull();
  fireEvent.click(within(lesson()).getByRole('button', { name: '두 턴 돌아보기' }));
  expect(lesson().querySelector('.order-report').textContent).toContain(step);
  expect(lesson().querySelector('#order-explain').textContent).toContain(reason);
  expect(lesson().querySelector('.order-compare').textContent).toContain('맡긴다 0%');
  fireEvent.click(within(lesson()).getByRole('button', { name: '대화로 돌아가기' }));
  fireEvent.click(within(lesson()).getByRole('button', { name: '다시 연습' }));
  expect(onAgain).toHaveBeenCalledWith({ orders: [expect.any(String), expect.any(String)],
    sync: Number(root.querySelector('.ego-sync').getAttribute('aria-valuenow')) });
});

it('returns from help to the next real card after a practice tap and restores the hint on undo', async () => {
  const { container } = render(<App fighter="hero" practice={{ index: 0, onAdvance: vi.fn() }} />);
  const hand = await screen.findByRole('group', { name: '손패' });
  const wide = hand.querySelector('.k-wide');
  const help = container.querySelector('.gate-guide-details');
  const step = container.querySelector('#gate-step');
  expect(wide.getAttribute('aria-describedby')).toBe(step.id);
  help.open = true;
  fireEvent.click(wide, { detail: 0 });
  expect(help.open).toBe(false);
  expect(step.dataset.step).toBe('ready');
  expect(container.querySelector('.melee-go').getAttribute('aria-describedby')).toBe(step.id);
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }));
  expect(step.dataset.step).toBe('choose');
  expect(wide.getAttribute('aria-describedby')).toBe(step.id);
});

it('separates a passing glance from a locked pick and changes only the next order in flight', async () => {
  const root = await preview();
  let release;
  played.mockImplementationOnce(() => new Promise(done => { release = done; }));
  const picks = () => root.querySelector('.ego-picks');
  fireEvent.click(screen.getByRole('button', { name: '굳혀' }));
  await tick(2550);
  const glance = root.querySelector('.melee-hand [data-ego-look]').dataset.source;
  expect(picks()).toBeNull();
  for (let i=0; i<18 && !release; i++) await tick(400);
  expect(picks()?.textContent).toContain('굳혀');
  // Bravado limits guard cards. An evade, buff or sprint is a separate choice.
  expect(picks().querySelectorAll('.ego-pick-grid')).toHaveLength(1);
  const card = picks().querySelector('li');
  expect(card.dataset.source).toBe('c10');
  expect(picks().querySelector('[data-source="' + glance + '"]')).toBeNull();
  expect(card.dataset.source).not.toBe(glance);
  expect(picks().querySelector('button')).toBeNull();
  expect(picks().querySelector('[data-impact]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name:'버텨' }));
  expect(picks().textContent).toContain('굳혀');
  expect(picks().textContent).toContain('다음 턴 · 버텨');
  expect(picks().querySelector('li')).toBe(card);
  expect(root.querySelector('.ego-duration').textContent).toBe('다음 턴 · 버텨');
  await act(async () => release());
  expect(picks()).toBeNull();
  expect(screen.getByRole('button', { name:'버텨' }).getAttribute('aria-pressed')).toBe('true');
});

it('gives Liv room for one opening order and commits it without extra taps', async () => {
  localStorage.setItem('melee:hearth:v1:liv', JSON.stringify({ returns: 2, kept: [] }));
  const root = await preview('liv', 18, { firstSignal: true, encounterAssets: undefined });
  const press = screen.getByRole('button', { name: '몰아쳐' });
  expect(press.dataset.cue).toBe('true');
  expect(root.querySelector('.ego-stir').textContent).toContain('안 고르면 버릇대로');
  await tick(3000);
  expect(played).not.toHaveBeenCalled();
  fireEvent.click(press);
  expect(press.hasAttribute('data-cue')).toBe(false);
  expect(needsGateSignal('liv')).toBe(false);
  expect(needsGateSignal('hero')).toBe(true);
  for (let i = 0; i < 24 && !played.mock.calls.length; i++) await tick(500);
  expect(played).toHaveBeenCalledTimes(1);
  expect(press.getAttribute('aria-pressed')).toBe('true');
  expect(root.querySelector('[data-cue]')).toBeNull();
});

it('leaves the first command optional, pauses in the menu and resumes automatic combat', async () => {
  const root = await preview('hero', 18, { firstSignal: true, encounterAssets: undefined });
  fireEvent.click(root.querySelector('.melee-menu'));
  await tick(12000);
  expect(played).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog').textContent).toContain('다음 전투는');
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '닫기' }));
  await tick(10);
  await tick(4100);
  expect(needsGateSignal('hero')).toBe(false);
  expect(root.querySelector('[data-cue]')).toBeNull();
  for (let i = 0; i < 24 && !played.mock.calls.length; i++) await tick(500);
  expect(played).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: '맡긴다' }).getAttribute('aria-pressed')).toBe('true');
});
