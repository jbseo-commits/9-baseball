// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { cameraCrop, captureExchange, highlightMoment } from '../../src/melee/ui/highlight.js';
import { HighlightButton, useHighlights } from '../../src/melee/ui/Highlights.jsx';
import { highlightSlot } from '../../src/melee/ui/highlight-store.js';

const exchange = (kinds, phase = 'plan', hp = 60) => ({
  before: { turn: 4, player: { fighter: 'hero', hp: 80, maxHp: 100 }, enemy: { name: '관문의 사수', hp: 35 } },
  events: kinds.map(kind => ({ type: 'shot', kind })),
  state: { phase, player: { hp }, enemy: { hp: phase === 'won' ? 0 : 22 } },
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps an earlier chain over a plain win, breaking chains on a guard, without counting cancelled shots', () => {
  const turn = exchange(['parry', 'parry', 'guard', 'parry']);
  turn.events.push({ type: 'cancel', finisher: true });
  const chain = highlightMoment(turn);
  expect(chain.title).toBe('2연속 패링');
  expect(chain.rank).toBeGreaterThan(highlightMoment(exchange(['hit'], 'won')).rank);
  expect(highlightMoment(exchange(['parry'], 'won', 1)).rank).toBeGreaterThan(chain.rank);
  expect(highlightMoment(exchange(['parry'], 'lost', 0)).detail).not.toContain('남은 체력');
});

it('identifies techniques, actual finishers, refused orders and HP lost instead of nominal overkill', () => {
  const turn = exchange(['parry'], 'won');
  turn.events[0].enemyDamage = 122;
  turn.events[0].finisher = true;
  expect(highlightMoment(turn)).toMatchObject({ title: '일섬', detail: '준 피해 35 · 승리' });
  turn.events = [{ type: 'followup', mastery: { name: '붉은 쐐기' } }];
  expect(highlightMoment(turn).title).toBe('붉은 쐐기');
  turn.before.player.fighter = 'liv';
  turn.events = [{ type: 'shot', kind: 'guard' }];
  expect(highlightMoment({ ...turn, refusal: 'fear', order: 'press' }))
    .toMatchObject({ name: '리브', title: '내가 정한 길', detail: expect.stringContaining('“괜찮아, 쳐” 거부') });
});

it('credits only a rendered lethal slam and preserves the rarest highlights', () => {
  const turn = exchange(['parry'],'won');
  const cut = { type:'strike', enemyDamage:19, enemyHp:0, kinds:['quickCut'] };
  turn.events.push(cut);
  expect(highlightMoment(turn).title).not.toBe('도약 내려찍기');
  turn.script = { cues:[{ type:'fx', fx:'chainHit', slam:true }] };
  expect(highlightMoment(turn).title).toBe('도약 내려찍기');
  cut.enemyHp = 2;
  expect(highlightMoment(turn).title).not.toBe('도약 내려찍기');
  cut.enemyHp = 0;
  turn.events.unshift(...exchange(Array(8).fill('parry')).events);
  expect(highlightMoment(turn).title).toBe('9연속 패링');
  turn.state.player.hp = 1;
  expect(highlightMoment(turn).title).toBe('마지막 한 호흡');
});

function setupStage() {
  const ctx = { fillRect: vi.fn(), fillText: vi.fn(), drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob(['image'], { type: 'image/png' })));
  const ticker = { add: vi.fn(), remove: vi.fn() };
  const app = { canvas: { width: 768, height: 1440 }, screen: { width: 384, height: 720 }, ticker };
  const st = { app, fitScale: .8, root: { y: 100 }, script: { cues: [{ type: 'contact', t: .5 }] }, sceneT: .58 };
  return { st, ctx, ticker, draw: () => ticker.add.mock.calls.at(-1)[0]() };
}

function recorder() {
  const stop = vi.fn();
  const capture = vi.fn(() => ({ getTracks: () => [{ stop }] }));
  vi.stubGlobal('MediaRecorder', class {
    static isTypeSupported(type) { return type === 'video/webm'; }
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob(['video']) });
        this.onstop?.();
      });
    }
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { configurable: true, value: capture });
  return { stop, capture };
}
afterEach(() => { delete HTMLCanvasElement.prototype.captureStream; });

it('reads the stage only after render, at its actual resolution, and releases its own 24fps stream', async () => {
  vi.useFakeTimers();
  const { st, ctx, ticker, draw } = setupStage();
  const { stop, capture } = recorder();
  expect(cameraCrop(st)).toEqual([0, 200, 768, 432]);
  const take = captureExchange(st, highlightMoment(exchange(['guard'])));
  expect(ticker.add).toHaveBeenCalledWith(expect.any(Function), undefined, -40);
  expect(ctx.drawImage).not.toHaveBeenCalled();
  for (let i = 0; i < 6; i++) { draw(); vi.advanceTimersByTime(50); }
  expect(ctx.drawImage).toHaveBeenCalledWith(st.app.canvas, 0, 200, 768, 432, 0, 0, 640, 360);
  expect(capture).toHaveBeenCalledWith(24);
  expect(capture.mock.instances[0]).not.toBe(st.app.canvas);
  take.finish();
  take.finish();
  expect(ticker.remove).toHaveBeenCalledTimes(1);
  expect(stop).toHaveBeenCalled();
  const clip = await take.done;
  expect(clip.image.type).toBe('image/png');
  expect(clip.movie.type).toBe('video/webm');
  expect(vi.getTimerCount()).toBe(0);
});

it('cancels a stalled stage and frees tracks without awaiting the fight', async () => {
  vi.useFakeTimers();
  const { st, draw, ticker } = setupStage();
  const { stop } = recorder();
  const take = captureExchange(st, highlightMoment(exchange(['guard'])));
  draw();
  vi.advanceTimersByTime(12_100);
  expect(await take.done).toBeNull();
  expect(ticker.remove).toHaveBeenCalledOnce();
  expect(stop).toHaveBeenCalled();
});

it('keeps one best still until the result, even if video and IndexedDB are unavailable, and clears on restart', async () => {
  vi.stubGlobal('MediaRecorder', undefined);
  vi.stubGlobal('indexedDB', undefined);
  const { st, draw, ticker } = setupStage();
  const { result, unmount } = renderHook(() => useHighlights({ fighter: 'hero', enabled: true }));
  await act(async () => {
    const end = result.current.begin(st, exchange(['parry', 'parry']));
    draw();
    end();
  });
  expect(result.current.highlight).toBeNull();
  await act(async () => result.current.begin(st, exchange(['guard'], 'won'))());
  expect(ticker.add).toHaveBeenCalledOnce();
  expect(result.current.highlight).toMatchObject({ title: '2연속 패링', transient: true, image: expect.any(Blob) });
  act(() => result.current.reset());
  expect(result.current.highlight).toBeNull();
  result.current.begin(st, exchange(['parry']));
  unmount();
  expect(ticker.remove).toHaveBeenCalledTimes(2);
});

it('confines save and native share to an explicit interaction and releases the blob URL on close', () => {
  const share = vi.fn();
  vi.stubGlobal('navigator', { share, canShare: () => true });
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:frame');
  const highlight = { ...highlightMoment(exchange(['parry'])), image: new Blob(['image'], { type: 'image/png' }) };
  render(<HighlightButton highlight={highlight} />);
  fireEvent.click(screen.getByRole('button', { name: '명장면' }));
  expect(screen.getByRole('link', { name: '사진 저장' }).getAttribute('href')).toBe('blob:frame');
  expect(share).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '사진 공유' }));
  expect(share).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: '닫기' }));
  expect(revoke).toHaveBeenCalledWith('blob:frame');
});

it('degrades safely when storage is denied and never needs a campaign save', async () => {
  vi.stubGlobal('indexedDB', { open: () => { throw new Error('denied'); } });
  expect(await highlightSlot('liv')).toBeNull();
});

it('leaves excluded modes and fighters alone and isolates a failed readback from the fight', async () => {
  const { st, ctx, ticker, draw } = setupStage();
  const turn = exchange(['parry'], 'won');
  const { result, rerender } = renderHook(props => useHighlights(props),
    { initialProps: { fighter: 'hero', enabled: false } });
  expect(result.current.begin(st, turn)).toBeUndefined();
  rerender({ fighter: 'karna', enabled: true });
  expect(result.current.begin(st, turn)).toBeUndefined();
  expect(ticker.add).not.toHaveBeenCalled();
  rerender({ fighter: 'hero', enabled: true });
  ctx.drawImage.mockImplementation(() => { throw new Error('detached canvas'); });
  await act(async () => {
    const end = result.current.begin(st, turn);
    draw();
    end();
  });
  expect(ticker.remove).toHaveBeenCalledOnce();
  expect(result.current.highlight).toBeNull();
});

it('saves only the most recent completed fight per fighter, even when the old encoder finishes last', async () => {
  const data = new Map();
  const db = {
    close() {},
    transaction() {
      const tx = {
        objectStore: () => ({
          get(key) {
            const result = { result: data.get(key) };
            queueMicrotask(() => { result.onsuccess(); tx.oncomplete(); });
            return result;
          },
          put(value, key) { data.set(key, value); },
        }),
      };
      return tx;
    },
  };
  vi.stubGlobal('indexedDB', { open: () => {
    const req = { result: db };
    queueMicrotask(() => req.onsuccess());
    return req;
  } });
  const base = { image: new Blob(['png'], { type: 'image/png' }), fighter: 'hero' };
  await highlightSlot('hero', { ...base, time: 8 });
  await highlightSlot('hero', { ...base, time: 5 });
  await highlightSlot('liv', { ...base, fighter: 'liv', time: 7 });
  expect((await highlightSlot('hero')).time).toBe(8);
  expect((await highlightSlot('liv')).time).toBe(7);
  expect(data.size).toBe(2);
});

it('distinguishes a near-death six-catch stand from consecutive parries, and breaks on a piercing wound', () => {
  const volley = exchange(['parry','guard','guard','parry','guard','parry'],'plan',1);
  const moment = highlightMoment(volley);
  expect(moment).toMatchObject({ keepsake:true, title:'한 줄기 숨 · 6합' });
  expect(highlightMoment({ ...volley, line:"손 치워." }).line).toBe("손 치워.");
  expect(moment.detail).not.toContain('연속 패링');
  volley.events[2].pierceGuard = true;
  expect(highlightMoment(volley).keepsake).toBe(false);
});

it('makes a completed mastery accessible in the next pause without spending another turn', async () => {
  vi.stubGlobal('MediaRecorder', undefined);
  vi.stubGlobal('indexedDB', undefined);
  const { st, draw } = setupStage();
  const { result, unmount } = renderHook(() => useHighlights({ fighter:'hero', enabled:true }));
  const turn = exchange(['parry']);
  turn.events.push({ type:'followup', mastery:{ name:'철야 봉쇄' } });
  await act(async () => {
    const end = result.current.begin(st,turn);
    draw();
    end();
  });
  expect(result.current.highlight).toMatchObject({ title:'철야 봉쇄', turn:4, transient:true });
  unmount();
});

it('waits for the impact still on a slow phone without recording video', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('MediaRecorder', undefined);
  const { st, ctx, draw, ticker } = setupStage();
  const take = captureExchange(st, highlightMoment(exchange(['guard'])));
  st.sceneT = .1;
  draw();
  vi.advanceTimersByTime(12_100);
  expect(ticker.remove).not.toHaveBeenCalled();
  st.sceneT = .6;
  draw();
  take.finish();
  expect((await take.done).image.type).toBe('image/png');
  expect(ctx.drawImage).toHaveBeenCalledTimes(2);
  expect(ticker.remove).toHaveBeenCalledOnce();
});

it('releases a long recording at the cap and saves the actual climax instead of an unfinished clip', async () => {
  vi.useFakeTimers();
  const { st, draw } = setupStage();
  const { stop } = recorder();
  const take = captureExchange(st, highlightMoment(exchange(['parry'])));
  st.sceneT = .1;
  for (let i = 0; i < 10; i++) { draw(); vi.advanceTimersByTime(50); }
  vi.advanceTimersByTime(12_000);
  expect(stop).toHaveBeenCalled();
  st.sceneT = .61;
  draw();
  take.finish();
  expect(await take.done).toMatchObject({ movie:undefined, image:expect.any(Blob) });
});

it('shows the last HP, all nine contacts and a win without a premature victory caption', async () => {
  vi.useFakeTimers();
  const { st, draw, ctx } = setupStage();
  const moment = highlightMoment(exchange(Array(9).fill('parry'), 'won', 1));
  expect(moment.detail).toContain('남은 체력 1');
  expect(moment.detail).toContain('9연속 패링');
  expect(moment.detail).toContain('승리');
  const take = captureExchange(st,moment);
  st.sceneT = .1;
  draw();
  expect(ctx.fillText.mock.calls.some(([line]) => line.includes('승리'))).toBe(false);
  take.finish();
  expect(await take.done).toBeNull();
});

it('prints the wind-up and the actual blow as a portrait and ignores later fatigue as a strike', async () => {
  vi.useFakeTimers();
  const { st, draw } = setupStage();
  st.script.cues = [{type:'contact', t:.5, shot:0}, {type:'number', lethal:true, t:1}, {type:'hp',fatigue:2,t:2}];
  const moment = highlightMoment({ ...exchange(['parry'],'won'), accord:{call:'어깨!',reply:'같이 간다.'} });
  expect(moment.line).toContain('같이 간다.');
  const take = captureExchange(st,moment);
  st.sceneT = .35;
  draw();
  st.sceneT = 1.08;
  draw();
  take.finish();
  expect((await take.done).image.type).toBe('image/png');
  expect(HTMLCanvasElement.prototype.toBlob.mock.instances.at(-1)).toMatchObject({width:640,height:800});
});

it('preserves a streak across a boss cue while a ward absorbs a later hit', () => {
  const battle = exchange(['parry','parry','hit']);
  battle.events.splice(1,0,{type:'gimmickSurge'});
  battle.events.at(-1).playerDamage = 0;
  expect(highlightMoment(battle)).toMatchObject({ title:'2연속 패링', marks:['패링','패링','흡수'] });
});

it.each([125, 700])('drops a film sampled every %i ms but keeps its true impact', async period => {
  vi.useFakeTimers();
  const { st, draw } = setupStage();
  const { stop } = recorder();
  const take = captureExchange(st,highlightMoment(exchange(['guard'])));
  for (let i = 0; i < 7; i++) {
    st.sceneT = i / 10;
    draw();
    vi.advanceTimersByTime(period);
  }
  take.finish();
  expect((await take.done)).toMatchObject({ image:expect.any(Blob), movie:undefined });
  expect(stop).toHaveBeenCalledOnce();
});

it('uses resolved body cells, excluding ground attacks, on the nine-contact strip', () => {
  const battle = exchange(Array(9).fill('parry'));
  const actual = [0,7,1,0,7,1,0,7,8];
  battle.events.forEach((event,i) => { event.zone = actual[i]; });
  expect(highlightMoment(battle)).toMatchObject({ title:'9연속 패링', zones:actual });
  battle.events.push({type:'shot',zone:4,kind:'evade',ground:true});
  expect(highlightMoment(battle).zones.at(-1)).toBeNull();
});

it('shows the readable parry order on a phone only for an unbroken long chain with identified cells', () => {
  const battle = exchange(Array(9).fill('parry'));
  battle.events.forEach((e,i) => { e.zone = [0,7,1,0,7,1,0,7,8][i]; });
  const card = () => <HighlightButton highlight={highlightMoment(battle)} />;
  const { rerender } = render(card());
  fireEvent.click(screen.getByRole('button', {name:'명장면'}));
  expect(screen.getByRole('list', {name:'패링 순서'}).textContent)
    .toBe('1왼어깨2복부3머리4왼어깨5복부6머리7왼어깨8복부9오른다리');
  battle.events[4].kind = 'guard';
  rerender(card());
  expect(screen.queryByRole('list')).toBeNull();
  battle.events[4].kind = 'parry';
  delete battle.events[4].zone;
  rerender(card());
  expect(screen.queryByRole('list')).toBeNull();
});
