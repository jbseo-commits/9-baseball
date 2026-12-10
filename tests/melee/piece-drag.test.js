import { describe, expect, it } from 'vitest';
import { dragAnchor, footprintSpokes, pieceAt, placeAt } from '../../src/melee/ui/piece-drag.js';

describe('moving a placed card on the body', () => {
  it('picks up the top card from any defended cell, including a trained extra zone', () => {
    const trained = { source: 'a', zone: 4 };
    const point = { source: 'b', zone: 5 };
    const definitionOf = (source) => source === 'a' ? { shape: 'cross', extraZone: 8 } : { shape: 'point' };
    const covers = [trained, point];
    expect(pieceAt(covers, definitionOf, 1)).toBe(trained);
    expect(pieceAt(covers, definitionOf, 8)).toBe(trained);
    expect(pieceAt(covers, definitionOf, 5)).toBe(point);
    expect(pieceAt(covers, definitionOf, 0)).toBeNull();
  });

  it('keeps the grabbed cell under the finger, so a cross dragged by its arm does not jump', () => {
    expect(dragAnchor(4, 4, 4)).toBe(4);
    expect(dragAnchor(4, 1, 1)).toBe(4); // pressed the top arm, not moved yet
    expect(dragAnchor(4, 1, 2)).toBe(5); // top arm slid right: the centre goes right too
    expect(dragAnchor(4, 1, 0)).toBe(3);
    expect(dragAnchor(4, 7, 8)).toBe(5); // bottom arm slid right
  });

  it('stops the centre at the body edge instead of wrapping round', () => {
    expect(dragAnchor(4, 4, 0)).toBe(0);
    expect(dragAnchor(3, 5, 5)).toBe(3); // grabbed the right arm and held still
    expect(dragAnchor(5, 3, 5)).toBe(5); // grabbed the left arm and pushed to the right edge: the centre cannot pass col 2
  });

  it('moves a placed card in its place in the order, so a move or a cancelled drag never changes which cards CONNECT', () => {
    const covers = [{ source: 'p', zone: 1 }, { source: 'a', zone: 4 }, { source: 'b', zone: 7 }];
    expect(placeAt(covers, 'a', 5)).toEqual([{ source: 'p', zone: 1 }, { source: 'a', zone: 5 }, { source: 'b', zone: 7 }]);
    expect(placeAt(placeAt(covers, 'a', 5), 'a', 4)).toEqual(covers); // dragged away and back: the same plan
    expect(placeAt(covers, 'a', 4)).toBe(covers);
    expect(placeAt(covers, 'c', 0)).toEqual([...covers, { source: 'c', zone: 0 }]); // a new card goes last
    expect(placeAt(covers, 'a', null)).toEqual([{ source: 'p', zone: 1 }, { source: 'b', zone: 7 }]);
    expect(placeAt(covers, 'c', null)).toBe(covers);
  });

  it('joins a footprint into one piece: a cross by its four spokes, a row end to end, a point not at all', () => {
    expect(footprintSpokes('cross', 4)).toEqual([[1, 4], [3, 4], [4, 5], [4, 7]]);
    expect(footprintSpokes('cross', 0)).toEqual([[0, 1], [0, 3]]);
    expect(footprintSpokes('row', 7)).toEqual([[6, 7], [7, 8]]);
    expect(footprintSpokes('point', 2)).toEqual([]);
  });
});
