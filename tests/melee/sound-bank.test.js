import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sections from '../../assets/melee/sfx/combat.json';
import { SOUND_ARENAS, SOUND_FAMILIES, SOUND_FIGHTERS, SOUND_TRACKS, soundScene } from '../../src/melee/sound-scene.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const size = (path) => statSync(new URL(path, root)).size;
const sha = (path) => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');

// Every cue id the game can ask for, read from the code that asks.
function cuedIds() {
  const ids = new Set(['thunder', 'ui', 'place', 'confirm', 'doorKnock', 'rope']);
  for (const line of read('src/melee/stage/timeline.js').split('\n')) {
    if (line.includes("'sfx'")) for (const [, id] of line.matchAll(/'([a-zA-Z]+)'/g)) if (id !== 'sfx') ids.add(id);
  }
  for (const [, id] of read('src/melee/stage/prologue/direction.js').matchAll(/sound\([^,]+,\s*'(\w+)'\)/g)) ids.add(id);
  return ids;
}

describe('melee sound bank', () => {
  it('covers each cue with one to three takes or a verified live first-breath sound', () => {
    const ids = cuedIds();
    expect(ids.size).toBeGreaterThan(30);
    // The two pulse components and both halves of the breath are generated
    // live. sound-scene-audio exercises all four without a sample bank.
    const live = ['firstEcho', 'firstExhale', 'firstInhale', 'firstPulse'];
    expect([...ids].filter(id => !sections.core[id]).sort()).toEqual(live);
    for (const id of ids) {
      if (live.includes(id)) continue;
      expect(sections.core, id).toHaveProperty([id]);
      expect(sections.core[id].length, id).toBeGreaterThanOrEqual(1);
      expect(sections.core[id].length, id).toBeLessThanOrEqual(3);
    }
  });

  it('keeps every take inside its bank, in order, without overlap', () => {
    const banks = { core: 'combat', ...Object.fromEntries(SOUND_FIGHTERS.map((f) => [f, `fighter-${f}`])) };
    expect(Object.keys(sections).sort()).toEqual(Object.keys(banks).sort());
    for (const [bank, file] of Object.entries(banks)) {
      const takes = Object.values(sections[bank]).flat().sort((a, b) => a[0] - b[0]);
      takes.forEach(([start, duration], i) => {
        expect(start).toBeGreaterThan(0);
        expect(duration).toBeGreaterThan(0.05);
        expect(duration).toBeLessThan(5);
        if (i) expect(start, bank).toBeGreaterThanOrEqual(takes[i - 1][0] + takes[i - 1][1]);
      });
      // 80 kbit/s mono: the bank's bytes must cover its last take.
      const [start, duration] = takes.at(-1);
      expect(size(`assets/melee/sfx/${file}.mp3`) * 8 / 80000, bank).toBeGreaterThan(start + duration);
    }
  });

  it("gives each fighter its own weapon takes and every one a core stand-in", () => {
    for (const fighter of SOUND_FIGHTERS) {
      const own = Object.keys(sections[fighter]);
      expect(own.length, fighter).toBeGreaterThanOrEqual(5);
      for (const id of ['slash', 'parry', 'counter', 'heavyCounter', 'finisher']) expect(own, fighter).toContain(id);
      for (const id of own) expect(sections.core, `${fighter}:${id}`).toHaveProperty([id]);
    }
  });

  it("gives every enemy family a shot and a struck material", () => {
    for (const family of SOUND_FAMILIES) {
      expect(sections.core).toHaveProperty([`shot.${family}`]);
      expect(sections.core).toHaveProperty([`struck.${family}`]);
    }
  });

  it('ships every bed and track under its size budget, with licence notes beside them', () => {
    for (const arena of SOUND_ARENAS) expect(size(`assets/melee/amb/${arena}.mp3`)).toBeLessThan(260_000);
    for (const track of SOUND_TRACKS) expect(size(`assets/melee/bgm/${track}.mp3`)).toBeLessThan(720_000);
    for (const fighter of SOUND_FIGHTERS) expect(size(`assets/melee/sfx/fighter-${fighter}.mp3`)).toBeLessThan(120_000);
    expect(size('assets/melee/sfx/combat.mp3')).toBeLessThan(720_000);
    for (const dir of ['sfx', 'bgm', 'amb']) expect(read(`assets/melee/${dir}/NOTICE.txt`)).toMatch(/CC0/);
  });

  it('ships only the scene tracks, each credited in the music notice with its shipped hash', () => {
    const shipped = readdirSync(new URL('assets/melee/bgm/', root)).filter((f) => f.endsWith('.mp3')).sort();
    expect(shipped).toEqual(SOUND_TRACKS.map((t) => `${t}.mp3`).sort());
    const notice = read('assets/melee/bgm/NOTICE.txt');
    for (const track of SOUND_TRACKS) {
      const entry = notice.split(`\n${track}.mp3 — `)[1]?.split('\n\n')[0];
      expect(entry, track).toBeTruthy();
      expect(entry).toContain(`배포본 SHA-256 ${sha(`assets/melee/bgm/${track}.mp3`)}`);
    }
  });

  it("lists the shipped effects banks' hashes in the effects notice", () => {
    const notice = read('assets/melee/sfx/NOTICE.txt');
    for (const file of ['combat.mp3', 'combat.json', ...SOUND_FIGHTERS.map((f) => `fighter-${f}.mp3`)]) {
      expect(notice, file).toContain(`${sha(`assets/melee/sfx/${file}`)}  ${file}`);
    }
  });
});

describe('melee sound scene', () => {
  it("chooses the arena's bed and track, the fighter's bank and the enemy family", () => {
    expect(soundScene({ fighter: 'karna', arena: 'high', enemy: 'KITE-E02' }))
      .toEqual({ fighter: 'karna', arena: 'high', family: 'KITE', track: 'arena' });
    expect(soundScene({ fighter: 'sera', arena: 'kiln', enemy: 'KILN-N01' }).track).toBe('deep');
    expect(soundScene({ fighter: 'liv', arena: 'camp', enemy: 'ROOT-N02' }).track).toBe('camp');
  });

  it('gives every region boss and the Act 3 courtyard the boss track', () => {
    expect(soundScene({ arena: 'gate', enemy: 'BELL-B01' }).track).toBe('boss');
    expect(soundScene({ arena: 'ash', enemy: 'ASH-B01' })).toMatchObject({ arena: 'ash', family: 'ASH', track: 'boss' });
  });

  it('falls back to the gate, the hero and no family for anything it does not know', () => {
    expect(soundScene()).toEqual({ fighter: 'hero', arena: 'gate', family: null, track: 'arena' });
    expect(soundScene({ fighter: 'nobody', arena: 'moon', enemy: 'practice' }))
      .toEqual({ fighter: 'hero', arena: 'gate', family: null, track: 'arena' });
  });
});
