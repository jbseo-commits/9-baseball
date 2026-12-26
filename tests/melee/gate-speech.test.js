import { describe, expect, it } from 'vitest';
import { gateTurns, placeSpeech } from '../../src/melee/ui/gate-speech.js';
import { egoExchange, egoOpening } from '../../src/melee/campaign/ego-gate.js';
import { STORY_START } from '../../src/melee/campaign/gate-story.js';
import { gateShot, StoryClock } from '../../src/melee/stage/prologue/direction.js';

describe('the voices at the gate', () => {
  it('gives the other breath to the player, not the swordswoman', () => {
    const turns = gateTurns(egoOpening(STORY_START, 'hero').lines);
    expect(turns).toHaveLength(1);
    expect(turns[0]).toMatchObject({ who: 'fighter', thought: { who: 'inner' } });
    expect(turns[0].text).toContain('내 검은?');
  });

  it('keeps the two sides of Liv’s farewell in script order, with a quiet closing thought', () => {
    const turns = gateTurns(egoExchange('map', STORY_START, 'liv', 'heard').lines);
    expect(turns.map(t => t.who)).toEqual(['fighter', 'yeon', 'yeon', 'fighter']);
    expect(turns.at(-1).thought).toMatchObject({ who: 'narrator', after: true });
    expect(turns[1].text).toContain('쌍종');
  });

  it('never puts a long speech and a reply into the same bubble', () => {
    const turns = gateTurns(egoExchange('map', STORY_START, 'hero', 'held').lines);
    expect(turns.map(t => t.who)).toEqual(['yeon', 'yeon']);
    expect(turns[1].thought.text).toContain('숨소리');
  });

  const shot = { width: 568, height: 217, w: 208, h: 76,
    avoid: [{ x: 12, y: 35, w: 170, h: 139, weight: 8 }, { x: 417, y: 45, w: 56, h: 65, weight: 12 }] };

  it('points back to Yeon when the camera has turned to the archer', () => {
    const pos = placeSpeech({ ...shot, mouth: { x: -154, y: 131, radius: 17 } });
    expect(pos.off).toBe(true);
    expect(pos.side).toBe('left');
    expect(pos.x).toBeGreaterThan(182);
    expect(pos.x + shot.w).toBeLessThan(417);
  });

  it('points left for a visible speaker in shadow beside the short-screen caption', () => {
    const avoid = [{ x: 9, y: 68, w: 169, h: 66, weight: 8 },
      { x: 438, y: 38, w: 38, h: 38, weight: 12 }];
    for (const mouth of [{ x: 36, y: 84, radius: 13 }, { x: 90, y: 46, radius: 19 }]) {
      const pos = placeSpeech({ ...shot, w: 216, h: 92, mouth, avoid });
      expect(pos).toMatchObject({ side: 'left', off: false });
      expect(pos.x).toBeGreaterThan(178);
      expect(pos.x + 216).toBeLessThan(438);
      expect(pos.y + pos.pin).toBe(mouth.y);
    }
  });

  it('keeps a portrait line above the visible speaker and outside the title', () => {
    const pos = placeSpeech({ width: 390, height: 595, w: 236, h: 76, mouth: { x: 285, y: 297, radius: 34 },
      avoid: [{ x: 18, y: 15, w: 351, h: 133, weight: 8 }] });
    expect(pos.side).toBe('bottom');
    expect(pos.x + pos.pin).toBe(285);
    expect(pos.y).toBeGreaterThan(148);
    expect(pos.y + 76).toBeLessThan(263);
  });

  it('never delivers the second heartbeat over the next shot after skipping', async () => {
    const played = [];
    const clock = new StoryClock(cue => { if (cue.type === 'sound') played.push(cue.value); });
    const first = clock.start(gateShot('wake'));
    clock.advance(.55);
    clock.skip();
    await first;
    clock.advance(4);
    expect(played).toEqual(['firstPulse','firstEcho','firstInhale']);
  });
});
