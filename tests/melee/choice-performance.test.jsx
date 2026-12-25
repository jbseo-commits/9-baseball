// @vitest-environment happy-dom
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChoiceArt } from '../../src/melee/ui/DeckChoice.jsx';
import { offerMotion, skillPicture } from '../../src/melee/art/repertoire.js';
import { CARD_DEFS } from '../../src/melee/engine/content.js';
import { paintedCard } from '../../src/melee/art/premiere.js';
import { TechProgress } from '../../src/melee/ui/TechTree.jsx';
import { createRun } from '../../src/melee/campaign/deck-run.js';
import { runTreeOffers, techTreeFor } from '../../src/melee/campaign/tech-trees.js';

afterEach(cleanup);
const endings = [
  ['hero','scarfBreak','breach','tempo'], ['hero','ironPoint','rip','crush'],
  ['liv','hookReap','crush','rip'], ['liv','hookBind','guard','retreat'],
];
it('keeps each branch on the same strike drawing as its real mastery, on its own sheet', () => {
  for (const [fighter,kind,...modes] of endings) {
    const contacts = modes.map(mode => {
      const poster = skillPicture(fighter, kind + '-' + mode, true);
      const motion = offerMotion(fighter,CARD_DEFS[kind],mode);
      expect(motion.url).toBe(poster.url);
      expect(motion.poses.at(-1)).toMatchObject({x:poster.x,y:poster.y});
      expect(motion.poses).toHaveLength(4);
      expect(new Set(motion.poses.map(p => p.slot)).size).toBe(4);
      expect(motion.tip.every(n => n > 0 && n < 160)).toBe(true);
      return motion.poses.at(-1).slot;
    });
    expect(contacts[0]).not.toBe(contacts[1]);
  }
});

it('shows one study of the fighter beside the original, including shared cards, only on offers', () => {
  for (const [fighter,kind,scene,mode] of [
    ['hero','ironPoint','growth','rip'], ['hero','scarfBreak','reward'], ['liv','hingeRing','reward'],
    ['liv','livSweep','reward'], ['hero','cleave','reward'], ['liv','readyBreath','reward'],
  ]) {
    const art = props => <ChoiceArt fighter={fighter} kind={kind} masteryMode={mode} {...props} />;
    const {container,rerender,unmount} = render(art({scene}));
    expect(container.querySelector('img[data-painting]').getAttribute('src')).toBe(paintedCard(fighter,kind,mode));
    expect(container.querySelectorAll('[aria-hidden=true] .offer-actor').length).toBe(1);
    rerender(art({}));
    expect(container.querySelector('.offer-actor')).toBeNull();
    unmount();
  }
});

it('uses distinct readable contact poses for the three shapes and for attacks', () => {
  for (const fighter of ['hero','liv']) {
    const final = ['laneProbe','foldedRow','overlapBrace','cleave'].map(kind => {
      const p = offerMotion(fighter,CARD_DEFS[kind]);
      expect(p.poses.every(({slot}) => slot >= 0 && slot < p.columns * p.rows)).toBe(true);
      return p.poses.at(-1).slot;
    });
    expect(new Set(final).size).toBe(4);
  }
  expect(offerMotion('unknown',CARD_DEFS.ironPoint)).toBeNull();
  expect(offerMotion('liv',undefined)).toBeNull();
});

it.each([['hero','red-oath'],['hero','iron-point'],['liv','thorn-reap'],['liv','hinge-hook']])(
  '%s %s demonstrates the reserved technique and the actual learned guard at the third fork', (fighter, doctrine) => {
    const tree = techTreeFor(fighter,doctrine);
    for (const lane of ['left','right']) {
      const run = { ...createRun(fighter, 9, null, doctrine), index:3, pending:true, tree:[lane+'-fork',lane+'-form'] };
      const offers = runTreeOffers(run);
      const form = tree.nodes.find(n => n.id === run.tree[1]).effects.form;
      const guard = {point:'assist', row:'wide', cross:'cut'}[form];
      expect(guard).toBeTruthy();
      const {container,unmount} = render(<TechProgress run={run} tree={tree} offers={offers} />);
      const pictures = [...container.querySelectorAll('#growth-options .deck-choice-art img')];
      expect(pictures.map(el => el.getAttribute('src'))).toEqual([
        paintedCard(fighter,tree.technique), paintedCard(fighter,guard),
      ]);
      unmount();
    }
  });
