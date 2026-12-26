// @vitest-environment happy-dom
import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { followupOption } from '../../src/melee/engine/followups.js';
import { createBattle } from '../../src/melee/engine/battle.js';
import { CARD_DEFS } from '../../src/melee/engine/content.js';
import EgoOrders, { lastOrderReport, PreviousOrder } from '../../src/melee/ui/EgoOrders.jsx';
import EgoPicks, { lockedPicks } from '../../src/melee/ui/EgoPicks.jsx';

afterEach(cleanup);
function lock(analysis, plan = {}) {
  return lockedPicks({
    order: 'hold', before: { turn: 7, player: { fighter: 'hero' } },
    decision: { plan },
  }, { covers: [], mods: [], ...analysis });
}

function selected(kind, source, cells) {
  return { kind, source, def: CARD_DEFS[kind], cells };
}
it('lights only the cover under the resolved contact, never a hit, preview or passive ground dodge', () => {
  const chosen = lock({ covers: [selected('precise','c1',[1]), selected('wide','c2',[0,1,2])], evade: true });
  const line = (contact) => <EgoPicks picks={chosen} contact={contact} />;
  const view = render(line());
  const hit = () => [...view.container.querySelectorAll('li[data-impact]')].map(n => [n.dataset.source, n.dataset.impact]);
  expect(hit()).toEqual([]);
  expect(view.container.querySelectorAll('li')).toHaveLength(2);
  expect(view.container.querySelectorAll('[data-covers]')).toHaveLength(4);
  view.rerender(line({ shot:0, kind:'parry', zone:1, precise:true }));
  expect(hit()).toEqual([['c1','parry']]);
  expect(view.container.querySelector('i[data-landed]')?.dataset.cell).toBe('1');
  view.rerender(line({ shot:1, kind:'hit', zone:2, pierceGuard:true }));
  expect(hit()).toEqual([['c2','pierce']]);
  view.rerender(line({ shot:2, kind:'hit', ground:true, zone:2 }));
  expect(hit()).toEqual([]);
  view.rerender(line({ shot:3, kind:'guard', zone:0 }));
  expect(hit()).toEqual([['c2','guard']]);
  view.rerender(line({ shot:4, kind:'evade', ground:true, zone:1 }));
  expect(hit()).toEqual([]);
});
it('distinguishes a chosen evade, a chase, and a reserved mastery from a guaranteed result', () => {
  const explicit = lock({ evade: true }, { evade: true });
  const view = render(<EgoPicks picks={explicit} contact={{ shot:0, kind:'evade', ground:true }} />);
  expect(view.container.querySelector('[data-impact="evade"]').textContent).toContain('장판 회피');
  const chase = lock({ move: 'chase', mods: [selected('heavy','c7')] });
  view.rerender(<EgoPicks picks={chase} />);
  expect([...view.container.querySelectorAll('li')].map(n => n.textContent)).toEqual(['강반격','추격']);
  const mastery = lock({ followup: { ...selected('scarfBreak','c8'), mastery: { name:'붉은 쐐기', mode:'breach' } } });
  view.rerender(<EgoPicks picks={mastery} />);
  expect(view.container.querySelectorAll('li')).toHaveLength(1);
  expect(view.container.textContent).toContain('붉은 쐐기');
  expect(view.container.querySelector('li img').getAttribute('src')).toContain('/hand-painted/hero-scarfBreak-breach.png');
  expect(view.container.textContent).not.toContain('발동');
  expect(view.container.querySelector('[data-impact]')).toBeNull();
});
it('keeps an empty choice distinct from a cut scene or a pre-commit hover', () => {
  const view = render(<EgoPicks />);
  expect(view.container.textContent).toBe('');
  view.rerender(<EgoPicks picks={lock({})} />);
  expect(view.container.textContent).toContain('카드를 내지 않았다');
  expect(view.container.querySelector('li')).toBeNull();
});

it('credits the last real order when unity is reached and stops reporting it on the next choice', () => {
  const before = { ...createBattle(4, { fighter: 'liv' }), turn: 4 };
  const analysis = { covers: [selected('wide', 'c1', [0, 1, 2])], mods: [] };
  const pending = { before, decision: { plan: {}, held: [], active: [], refused: null, right: 'press', order: 'press', sight: 1, total: 2 }, order: 'press', united: false };
  function line(p, sync) {
    const report = lastOrderReport(p, sync, { sync: 1, united: true }, before, []);
    return <><EgoPicks picks={lockedPicks(p, analysis)} /><PreviousOrder report={report} /></>;
  }
  const view = render(line(pending, .95));
  expect(view.getAllByText('4턴 · 괜찮아, 쳐')).toHaveLength(2);
  view.rerender(line({ ...pending, united: true, before: { ...before, turn: 5 } }, 1));
  expect(view.getAllByText('5턴 · 합일')).toHaveLength(2);
  expect(view.container.textContent).not.toMatch(/괜찮아, 쳐|지시와 맞는 조짐/);
});

it('shows only the public reading while planning and never the answer, then names the queued order during play', () => {
  const line = (more) => <EgoOrders fighter="hero" enemy="BELL-B01" order="free" orders={['free','hold','press']} right="hold"
    volley={{ kind: 'heavy', head: '크게 맞는다', sub: '다 막아도 −18' }} stir={['berserk']} sync={.2} {...more} />;
  const v = render(line());
  const stir = () => v.container.querySelector('.ego-stir').textContent;
  expect(stir()).toBe('크게 맞는다다 막아도 −18 · 맞자마자 달려든다');
  expect(v.container.querySelector('[data-cue]')).toBeNull(); // 정답 단추를 짚어 주는 건 첫 전투의 첫 턴뿐이다
  v.rerender(line({ opening: true }));
  expect(v.container.querySelector('[data-cue]').getAttribute('aria-label')).toBe('몸부터 지켜');
  v.rerender(line({ playing: true, order: 'press', picks: { ...lock({}), order: 'free' } }));
  expect(stir()).not.toContain('크게 맞는다');
  expect(v.container.querySelector('.ego-duration').textContent).toBe('다음 턴 · 맞더라도 쳐');
});
it('explains the retreat turn even when the reserved advance is in range', () => {
  const battle = { pilot: {}, player: { fighter: 'hero' }, distance: 'mid', intent: { retreat: true } };
  expect(followupOption(battle, 'scarfBreak')).toMatch(/물러|후퇴/);
  battle.intent.retreat = false;
  expect(followupOption(battle, 'scarfBreak')).toBeNull();
  expect(followupOption({ ...battle, distance: 'close' }, 'scarfBreak')).toContain('원거리');
  expect(followupOption(battle, 'ironPoint')).toContain('밀착');
});
