import { describe, expect, it } from 'vitest';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import art from '../../assets/melee/ines-exchange/ines.json';
import wards from '../../assets/melee/fighters-wards-v1/ines.json';

const { ines, sera } = FIGHTER_ART;
const cover = { center: 4, cells: [1, 3, 4, 5, 7], shape: 'cross', trained: true, precise: false };
const volley = { type: 'volley', distance: 'close', defense: { cards: [cover], links: [] } };
const shot = (index, zone, kind, extra = {}) => ({
  type: 'shot', index, zone, kind, profile: 'rush', playerHp: 100, enemyHp: [104, 88, 88][index],
  enemyDamage: kind === 'parry' ? 16 : 0, ...extra,
});
const exchange = [volley, shot(0, 4, 'parry'), shot(1, 7, 'parry'), shot(2, 5, 'guard'), { type: 'turn' }];
const authored = (events = exchange, options = {}) => compileTurn(events, { exchangeMoves: ines.exchangeMoves, ...options });
const cues = (script, type) => script.cues.filter((c) => c.type === type);
const redrawn = (script) => cues(script, 'pose').filter(({ pose }) => pose.startsWith('hero-exchange-'));

describe('Ines native exchange art', () => {
  it('registers every distinct authored cel with its footprint, body sockets and paired short blades', () => {
    expect(art.pivot).toEqual(wards.pivot);
    expect(ines.wards).toEqual(wards.blades);
    expect(sera.exchangeMoves).toBeUndefined();
    expect(art.row.frames).toHaveLength(41);
    expect(new Set(art.row.frames.map(String)).size).toBe(41);
    for (const [move, poses] of Object.entries(ines.exchangeMoves)) {
      for (const [i, pose] of poses.entries()) {
        expect(ines.known(pose)).toBe(true);
        const { frames, row } = ines.clip(pose);
        const [{ i: index, x, y }] = frames;
        expect(index).toBe(art.clips[move][i]);
        expect(x >= 480 || y >= 960).toBe(true);
        expect(y).toBeLessThan(1920);
        expect(ines.socketsAt(row, index)).toHaveLength(9);
        expect(art.bbox[index][3]).toBe(145);
        const handPositions = art.blades[index].map(({ grip, tip }) => {
          const length = Math.hypot(tip[0] - grip[0], tip[1] - grip[1]);
          expect(length).toBeGreaterThan(24);
          expect(length).toBeLessThan(27);
          expect(tip.every((point) => point >= 0 && point < 160)).toBe(true);
          return grip.join(',');
        });
        expect(new Set(handPositions).size).toBe(2);
      }
    }
  });

  it('keeps both blades turning through an arc without a single-frame flip', () => {
    for (const frames of Object.values(art.clips)) {
      for (const [before, after] of frames.slice(1).map((frame, i) => [frames[i], frame])) {
        for (const [hand, first] of art.blades[before].entries()) {
          const second = art.blades[after][hand];
          const angle = ({ grip, tip }) => Math.atan2(tip[1] - grip[1], tip[0] - grip[0]);
          const turn = angle(second) - angle(first);
          expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(Math.PI * 0.39);
        }
      }
    }
  });

  it('adds individually drawn movements across the real 4 → 7 → 5 fight and keeps contact and HP timing identical', () => {
    const compared = compileTurn(exchange);
    const script = authored();
    expect(redrawn(script)).toHaveLength(16);
    expect(script.duration).toBe(compared.duration);
    for (const type of ['contact', 'arrow', 'hp', 'phase']) expect(cues(script, type)).toEqual(cues(compared, type));
    expect(script.freezes).toEqual(compared.freezes);
    for (const [i, contact] of cues(script, 'contact').entries()) {
      expect(cues(script, 'pose').findLast((c) => c.actor === 'hero' && c.t <= contact.t)?.pose).toBe(`hero-ward-${contact.zone}`);
      if (i > 0) expect(redrawn(script).some((c) => c.t > cues(script, 'contact')[i - 1].t && c.t < contact.t)).toBe(true);
    }
    for (const [i, cut] of cues(script, 'exchangeCut').entries()) {
      expect(cues(script, 'pose').find((c) => c.actor === 'hero' && c.t === cut.t)?.pose)
        .toBe(ines.exchangeMoves[`counter-${i ? 7 : 4}`][2]);
    }
    expect(cues(script, 'pose').at(-1).pose).toBe('archer-idle');
  });

  it('keeps the heavy cut on its original strike and keeps end poses compatible with skip', () => {
    const events = [volley, shot(0, 7, 'parry', { heavy: true }), shot(1, 5, 'guard'), { type: 'turn' }];
    const script = authored(events);
    const [lunge] = cues(script, 'lunge');
    const [cut] = cues(script, 'exchangeCut');
    expect(cut.t - lunge.t).toBeCloseTo(0.15, 3);
    expect(cues(script, 'pose').find((c) => c.actor === 'hero' && c.t === cut.t)?.pose).toBe(ines.exchangeMoves['counter-7'][2]);
    expect(cues(script, 'pose').findLast((c) => c.actor === 'hero')?.pose).toBe('hero-idle-a');
  });

  it('uses the original animation for short groups, lone parries, and reduced motion', () => {
    const fastPattern = { index: 0, tellSeconds: 0.4, flightMs: 200, releases: [{ at: 0 }, { at: 0.042 }],
      release: 'peel', recovery: 'settle', releaseSeconds: 0.17, recoverSeconds: 0.16 };
    const events = [{ ...volley, distance: 'far' },
      shot(0, 4, 'guard', { visual: { pattern: fastPattern, socket: fastPattern.releases[0], first: true } }),
      shot(1, 7, 'guard', { visual: { pattern: fastPattern, socket: fastPattern.releases[1] } }),
      { type: 'turn' }];
    expect(authored(events)).toEqual(compileTurn(events));
    expect(redrawn(authored([volley, exchange[1], { type: 'turn' }]))).toHaveLength(0);
    expect(authored(exchange, { reducedMotion: true })).toEqual(compileTurn(exchange, { reducedMotion: true }));
  });
});
