// @vitest-environment happy-dom
import { loadEncounter as plainEncounter } from './plain-encounter.js';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '../../src/melee/art/fighters.js';
import { loadEncounter } from '../../src/melee/art/encounter-assets.js';
import App from '../../src/melee/ui/App.jsx';
import { prepareRefusal } from '../../src/melee/ui/EgoRefusal.jsx';
import { needsGateSignal } from '../../src/melee/ui/combat-settings.js';
import { GATE_START } from '../../src/melee/campaign/trust-gate.js';
import { playGateFight } from './gate-fight.js';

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

// 1장의 네 싸움 중 어느 자리에서든 시작할 수 있게: 앞 싸움은 권한 지시를 따라간 실제 결과다
function arrive(fighter, index) {
  let carry = GATE_START;
  while (carry.index < index) carry = playGateFight(fighter, carry).carry;
  return carry;
}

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

it('one 몸부터 지켜 on BELL-B01 triggers the two refusals with real card picks and no confirmation', async () => {
  const root = await preview('hero', 2, { encounterAssets: await plainEncounter('BELL-B01') }); // 첫 턴을 안 맞고 넘기는 고정 공격
  cue.mockClear();
  expect(stageOptions).toHaveBeenLastCalledWith(expect.objectContaining({ sunset: false }));
  const guard = screen.getByRole('button', { name: '몸부터 지켜' });
  expect(root.querySelector('.ego-stir').textContent).toMatch(/막을 수 있다|맞는다/);
  expect(root.querySelector('.melee-planner-frame[inert] .melee-hand')).toBeTruthy();
  expect(root.querySelector('.ego-forecast, .ego-send, .ego-repeat')).toBeNull();
  fireEvent.click(guard);
  const bubble = () => document.querySelector('.ego-bubble')?.textContent;
  for (const [turn, line] of ['손 치워.', '한 장이면 충분하다.'].entries()) {
    // 누른 턴은 바로 싸우고, 다음 턴은 공격을 읽을 틈을 그대로 둔다
    for (let i = 0; i < 40 && bubble() !== line; i++) await tick(100);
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
    ['몸부터 지켜', 'hero-scorn', '손 치워.'],
    ['몸부터 지켜', 'hero-pride', '맞고 물러서는 법은, 이 손이 모른다.'],
    ['몸부터 지켜', 'hero-pride-echo', ''],
  ].entries()) {
    fireEvent.click(screen.getByRole('button', { name: order }));
    await tick(900);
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
  const press = screen.getByRole('button', { name: '괜찮아, 쳐' });
  fireEvent.click(press);
  await tick(900);
  const cut = root.querySelector('.ego-rupture');
  expect(cut.dataset.reason).toBe('fear');
  expect(cut.textContent).toBe('잠깐만!');
  expect(cut.dataset.face).toBe('liv-fear');
  expect(cue).toHaveBeenCalledWith('defiance', { fighter: 'liv', reason: 'fear' });
  fireEvent.click(screen.getByRole('button', { name: '네가 정해' }));
  expect(stopCombat).toHaveBeenCalledOnce();
  await tick(10);
  expect(root.querySelector('.ego-rupture, [data-ego-slapped]')).toBeNull();
  expect(document.querySelector('.ego-tether')).toBeTruthy();
  fireEvent.click(press);
  await tick(900);
  expect(root.querySelector('[data-ego-slapped]')).toBe(press);
  expect(root.querySelector('.ego-rupture')).toBeNull();
  expect(cue.mock.calls.filter(([id]) => id.startsWith('defiance'))).toHaveLength(1);
  expect(played).not.toHaveBeenCalled();
});

it.each(['hero', 'liv'])('uses a distinct wounded pride portrait when %s refuses 몸부터 지켜', async fighter => {
  const root = await preview(fighter, 2, { playerHp: 70, startDistance: 'close',
    prepareBattle: state => ({ ...state, log: [{ shots: ['1:hit'] }] }) });
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  await tick(900);
  const cut = root.querySelector('.ego-rupture');
  expect(cut.dataset.reason).toBe('pride');
  expect(cut.dataset.face).toBe(fighter + '-pride');
  expect(cut.textContent).toBe(fighter === 'liv' ? '빨리 끝내고 돌아가야 해.' : '손 치워.');
  expect(cue).toHaveBeenCalledWith('defiance', { fighter, reason: 'pride' });
});

it('keeps the orders off the scaled battle, explains the current motive and remembers the response to the locked order', async () => {
  const root = await preview('hero', 9);
  expect(root.querySelector('.melee-frame .ego-bar')).toBeNull();
  expect(root.querySelectorAll('.ego-orders button .order-pose')).toHaveLength(3);
  expect(root.querySelector('.ego-stir').textContent).toContain('한 장으로 버틴다');
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  await tick(900);
  expect(root.querySelector('.ego-note').textContent).toContain('거부');
  await tick(1550);
  expect(root.querySelector('.ego-note').textContent).toContain('오만');
  for (let i = 0; i < 18 && !played.mock.calls.length; i++) await tick(500);
  await tick(20);
  fireEvent.click(screen.getByRole('button', { name: '네가 정해' }));
  fireEvent.click(root.querySelector('.melee-menu'));
  const previous = root.querySelector('.tactic-ego .ego-previous');
  expect(previous.textContent).toContain('1턴 · 몸부터 지켜');
  expect(previous.textContent).toContain('거부 · 오만');
  expect(previous.querySelector('q').textContent).toMatch(/한 장이면 될 줄 알았다|내가 본 게 맞았군/);
  expect(previous.textContent).toMatch(/맞는 말은 ‘(몸부터 지켜|네가 정해|맞더라도 쳐|괜찮아, 쳐)’/); // 끝난 턴의 정답은 반드시 풀어 준다
  expect(previous.querySelector('em').textContent).toMatch(/신뢰 .*· /);
});

it('a worn-down swordswoman obeys 몸부터 지켜: she answers only when her hand moves, and says how much she heard', async () => {
  const root = await preview('hero', 9, { playerHp: 45 });
  cue.mockClear();
  expect(root.querySelector('.ego-stir').textContent).toMatch(/막을 수 있다|맞는다/);
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  await tick(700);
  expect(screen.getByText('…좋다. 네 말대로 하지.')).toBeTruthy();
  expect(root.querySelector('.ego-stir').textContent).toMatch(/따름 · 몸부터 지켜화살/);
  expect(root.querySelector('.ego-rupture')).toBeNull();
  expect(cue.mock.calls.filter(([id]) => id.startsWith('defiance'))).toHaveLength(0);
});

it('에고도 1배속으로 시작하고, 고른 속도를 기억한다', async () => {
  const root = await preview('hero', 9);
  fireEvent.click(root.querySelector('.melee-menu'));
  const speed = () => screen.getByTitle('전투 속도 전환');
  expect(speed().textContent).toContain('×1');
  fireEvent.click(speed());
  expect(speed().textContent).toContain('×2');
  cleanup(); vi.useRealTimers();
  const again = await preview('hero', 9);
  fireEvent.click(again.querySelector('.melee-menu'));
  expect(speed().textContent).toContain('×2');
});

it('waits the same time every turn to be read, and goes at once when any order is tapped, even the current one', async () => {
  const root = await preview('hero', 9);
  await tick(2300);
  expect(root.querySelector('.melee-hand [data-ego-look]')).toBeNull();
  expect(root.querySelector('.ego-stir').textContent).toMatch(/막을 수 있다|맞는다/);
  fireEvent.click(screen.getByRole('button', { name: '네가 정해' }));
  await tick(900);
  expect(root.querySelector('.ego-stir').textContent).toMatch(/스스로|버릇/);
});

it('changes the order mid-pick, cancels the old decision, and suspends play in the menu or a hidden tab', async () => {
  const root = await preview('hero', 2, { prepareBattle: s => ({ ...s, turn: 41 }) });
  cue.mockClear();
  await tick(2050);
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  await tick(900);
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
  expect(screen.getByRole('button', { name: '괜찮아, 쳐' })).toBeTruthy();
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
  ['hero', '몸부터 지켜', '굳혀', '거부 · 오만'],
  ['liv', '괜찮아, 쳐', '굳혀', '따름'],
])('uses one %s order for both practice exchanges and stops before turn three', async (fighter, order, absent, verdict) => {
  const orderLesson = { start: GATE_START, onAgain: vi.fn(), onContinue: vi.fn() };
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
  expect(prompt().textContent).toContain(fighter === 'liv' ? '넌 화살을 봐 줄래' : '앞으로 간다');
  expect(prompt().textContent).toContain('머릿속');
  choose('나를 믿어도 되겠어?');
  expect(sight()).not.toBe('draw');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '먼저' : '내가 정하지');
  expect(played).not.toHaveBeenCalled();
  choose(order);
  expect(prompt()).toBeNull();
  await tick(900);
  expect(!!root.querySelector('.ego-rupture')).toBe(fighter === 'hero');
  await tick(15000);
  expect(played).toHaveBeenCalledTimes(1);
  expect(prompt()).toBeNull();
  expect(screen.getByRole('button', { name: order }).getAttribute('aria-pressed')).toBe('true');
  await tick(15000);
  await tick(15000);
  expect(played).toHaveBeenCalledTimes(2);
  // 싸움이 끝나면 두 맥박과, 신뢰가 왜 움직였는지가 합마다 한 줄로 나온다
  const rows = prompt().querySelectorAll('.order-report');
  expect(rows).toHaveLength(2);
  for (const row of rows) expect(row.textContent).toMatch(/맞는 말은 ‘/);
  expect(rows[0].textContent).toContain(verdict);
  expect(prompt().querySelector('.twin-pulse')).not.toBeNull();
  // 전사가 방금 일에 제 목소리로 대답한다
  expect(prompt().querySelector('.order-reply').textContent).toContain(fighter === 'liv' ? '네 말대로 갔다가 맞았어' : '고집부리다 한 발 맞았군');
  expect(root.querySelector('.melee-turn, .melee-hand, .ego-stir, .ego-orders')).toBeNull();
  expect(prompt().textContent).not.toMatch(/다시 연습|귀환록|직접 배치|원정 덱 선택/);
  choose('몸을 살핀다');
  const result = orderLesson.onContinue.mock.calls[0][0];
  const real = playGateFight(fighter, GATE_START, 'keep');
  expect(result).toMatchObject({ hp: real.carry.hp, enemyHp: real.carry.enemyHp, order: real.carry.order });
  expect(result.trust).toBeCloseTo(real.carry.trust);
});

it.each(['hero', 'liv'])('%s borrows one united exchange in the last fight, then both pulses part again', async fighter => {
  const start = arrive(fighter, 3), orderLesson = { start, response: 'knock', onAgain: vi.fn(), onContinue: vi.fn() };
  const root = await preview(fighter, 2, { encounterAssets: undefined, orderLesson, trust: start.trust });
  const prompt = () => root.querySelector('dialog.order-lesson[open]');
  const choose = label => fireEvent.click(within(prompt()).getByRole('button', { name: label }));
  expect(prompt().dataset.scene).toBe('choose');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '‘괜찮아, 쳐’' : '지켜봐');
  expect(prompt().querySelector('.order-volley').textContent).toContain('다 막을 수 있다');
  choose(fighter === 'liv' ? '괜찮아, 쳐' : '네가 정해');
  const meter = () => root.querySelector('.ego-sync');
  expect(Number(meter().getAttribute('aria-valuenow'))).toBe(Math.round(start.trust * 100));
  for (let i = 0; i < 30 && played.mock.calls.length < 1; i++) await tick(1000);
  await tick(20);
  expect(root.querySelector('.ego-sync .twin-pulse').dataset.one).toBe('true');
  for (let i = 0; i < 30 && !prompt(); i++) await tick(1000);
  expect(played).toHaveBeenCalledTimes(2);
  const real = playGateFight(fighter, start);
  const left = Math.round(real.carry.trust * 100) + '%';
  expect(prompt().querySelector('.order-parted').textContent).toContain('잠깐 같이 뛰었다');
  expect(prompt().querySelector('.order-parted').textContent).toContain(left);
  expect(prompt().querySelector('.order-parted .twin-pulse').dataset.one).toBeUndefined();
  cue.mockClear();
  choose(fighter === 'liv' ? '나루가 누구야?' : '그 박자, 어떻게 알았어?');
  expect(prompt().textContent).toContain(fighter === 'liv' ? '노를' : '대답');
  expect(prompt().querySelector('.order-recall .order-sight')).not.toBeNull();
  fireEvent.error(prompt().querySelector('.order-recall img'));
  expect(cue).toHaveBeenLastCalledWith(fighter === 'liv' ? 'water' : 'doorKnock');
  choose('대화로 돌아가기');
  choose('네 싸움 돌아보기');
  expect(prompt().querySelectorAll('.order-report')).toHaveLength(8);
  expect(prompt().textContent).toContain('한 박자에 두 맥박이 겹쳤다');
  choose('대화로 돌아가기');
  choose('다시 연습');
  expect(orderLesson.onAgain).toHaveBeenCalledWith(expect.objectContaining({ sync: Math.round(real.carry.trust * 100) }));
  choose('줄을 끊으러 간다');
  expect(orderLesson.onContinue).toHaveBeenCalledWith(expect.objectContaining({ hp: real.carry.hp }));
});

it('the second fight opens with the same warrior answering, and three orders read as making up', async () => {
  const start = arrive('hero', 1);
  const root = await preview('hero', 2, { encounterAssets: undefined, orderLesson: { start }, trust: start.trust });
  const prompt = root.querySelector('dialog.order-lesson[open]');
  expect(prompt.textContent).toContain('다시 말해 봐');
  expect(prompt.textContent).toMatch(/다시 말한다.*말을 바꾼다.*기다려 준다/);
  expect(prompt.querySelector('[data-primary]').getAttribute('aria-label')).toBe('몸부터 지켜');
  expect(prompt.querySelector('.order-volley').textContent).toMatch(/나만 보이는 화살.*크게 맞는다.*다 막아도 −16/);
  expect(root.querySelector('.s-hero .melee-hp-bar span').textContent).toContain(String(start.hp));
});

it('can change the second order without overwriting the first response', async () => {
  const root = await preview('hero', 2, { encounterAssets: undefined, orderLesson: { start: GATE_START } });
  fireEvent.click(screen.getByRole('button', { name: '바로 싸우기' }));
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  await tick(15000);
  expect(root.querySelector('dialog.order-lesson[open]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '네가 정해' }));
  for (let i = 0; i < 20 && !root.querySelector('.order-report'); i++) await tick(1000);
  const rows = root.querySelectorAll('.order-report');
  expect(rows[0].textContent).toMatch(/몸부터 지켜.*거부.*크게 맞는다 · 맞는 말은 ‘몸부터 지켜’ · 네 말이 맞았다.*[+]5%p/);
  expect(rows[1].textContent).toMatch(/네가 정해.*스스로.*혼자 두었다가 다쳤다/);
  expect(played).toHaveBeenCalledTimes(2);
});

it.each(['hero', 'liv'])('keeps going even with no trust change when %s is left alone', async fighter => {
  const root = await preview(fighter, 2, { encounterAssets: undefined, orderLesson: { start: GATE_START } });
  fireEvent.click(screen.getByRole('button', { name: '바로 싸우기' }));
  fireEvent.click(screen.getByRole('button', { name: '네가 정해' }));
  for (let i = 0; i < 50 && !root.querySelector('.order-report'); i++) await tick(1000);
  expect(played).toHaveBeenCalledTimes(2);
  expect(root.querySelectorAll('.order-report')).toHaveLength(2);
  expect(root.querySelector('.ego-sync').getAttribute('aria-valuenow')).toBe('0');
  expect(root.querySelector('#order-step').textContent).toContain('신뢰 0%');
});

it('compares a retry with the previous run of the chapter', async () => {
  const root = await preview('hero', 2, { encounterAssets: undefined,
    orderLesson: { start: GATE_START, previous: { orders: ['free', 'free'], sync: 0 } } });
  expect(root.querySelector('dialog.order-lesson[open]').textContent).toContain('앞선 연습　네가 정해 0%');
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
  fireEvent.click(screen.getByRole('button', { name: '몸부터 지켜' }));
  for (let i = 0; i < 40 && !root.querySelector('.melee-hand [data-ego-look]'); i++) await tick(50);
  const glance = root.querySelector('.melee-hand [data-ego-look]').dataset.source;
  expect(picks()).toBeNull();
  for (let i=0; i<18 && !release; i++) await tick(400);
  expect(picks()?.textContent).toContain('몸부터 지켜');
  // Bravado limits guard cards. An evade, buff or sprint is a separate choice.
  expect(picks().querySelectorAll('.ego-pick-grid')).toHaveLength(1);
  const card = picks().querySelector('li');
  expect(card.dataset.source).toBe('c10');
  expect(picks().querySelector('[data-source="' + glance + '"]')).toBeNull();
  expect(card.dataset.source).not.toBe(glance);
  expect(picks().querySelector('button')).toBeNull();
  expect(picks().querySelector('[data-impact]')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name:'맞더라도 쳐' }));
  expect(picks().textContent).toContain('몸부터 지켜');
  expect(picks().textContent).toContain('다음 턴 · 맞더라도 쳐');
  expect(picks().querySelector('li')).toBe(card);
  expect(root.querySelector('.ego-duration').textContent).toBe('다음 턴 · 맞더라도 쳐');
  await act(async () => release());
  expect(picks()).toBeNull();
  expect(screen.getByRole('button', { name:'맞더라도 쳐' }).getAttribute('aria-pressed')).toBe('true');
});

it('gives Liv room for one opening order and commits it without extra taps', async () => {
  localStorage.setItem('melee:hearth:v1:liv', JSON.stringify({ returns: 2, kept: [] }));
  const root = await preview('liv', 18, { firstSignal: true, encounterAssets: undefined });
  const press = screen.getByRole('button', { name: '괜찮아, 쳐' });
  expect(press.dataset.cue).toBe('true');
  expect(root.querySelector('.ego-stir').textContent).toMatch(/막을 수 있다|맞는다/);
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
  expect(screen.getByRole('button', { name: '네가 정해' }).getAttribute('aria-pressed')).toBe('true');
});
