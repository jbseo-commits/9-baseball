// Roster enemies (GPT's enemy-roster packs) wired into the melee engine, the 3-act preview run and the art adapter.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ARCHER, PRECISE_SOURCE, ROSTER_BY_ID, ROSTER_FAMILIES, RUN_TUNING, TUNING,
  analysePlan, commitTurn, createBattle, createRun, currentBattle, defOf, emptyPlan, enemyDef, jumpTo, patternsFor,
  recommendZone, recordBattle, shotTags, zoneThreat,
} from '../../src/melee/engine/index.js';
import { ROSTER_ENEMIES } from '../../src/melee/engine/roster-data.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { makeEnemyArt } from '../../src/melee/art/enemy-art.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';

const ROSTER_DIR = new URL('../../assets/melee/roster/', import.meta.url);
const artData = (id) => JSON.parse(readFileSync(new URL(`${id}.json`, ROSTER_DIR), 'utf8'));
const actOf = (e) => ROSTER_FAMILIES.findIndex((f) => f.id === e.family);

function play(seed, enemy, act, strategy = STRATEGIES.greedy, maxTurns = 60) {
  let s = createBattle(seed, { enemy, act });
  const events = [];
  for (let i = 0; i < maxTurns && s.phase === 'plan'; i++) {
    const r = commitTurn(s, strategy(s));
    events.push(...r.events);
    s = r.state;
  }
  return { state: s, events };
}

describe('roster enemy data', () => {
  it('ingested every enemy with its art and a family per act', () => {
    expect(ROSTER_ENEMIES.length).toBe(24);
    expect(ROSTER_FAMILIES.map((f) => f.id)).toEqual(['BELL', 'KITE', 'REEL']);
    const files = new Set(readdirSync(ROSTER_DIR));
    for (const e of ROSTER_ENEMIES) {
      expect(files.has(`${e.id}.json`), e.id).toBe(true);
      // the atlas is GPT's production WebP, shared with the expedition (not a copy)
      expect(existsSync(new URL(`../../docs/melee/enemy-roster/production/${e.id}/atlas.webp`, import.meta.url)), e.id).toBe(true);
    }
  });

  it('every boss has phase-1 and phase-2 attack styles', () => {
    for (const e of ROSTER_ENEMIES.filter((x) => x.tier === 'boss')) {
      expect(e.styles.some((s) => s.phase === 1), e.id).toBe(true);
      expect(e.styles.some((s) => s.phase === 2), e.id).toBe(true);
      expect(enemyDef(e.id).phase2, e.id).toBeTruthy();
    }
  });

  it('every volley is a valid weighted aim that leans on the drawn target zone', () => {
    for (const e of ROSTER_ENEMIES) {
      for (let act = 0; act < 3; act++) {
        const def = enemyDef(e.id, act);
        for (const phase of [1, 2]) {
          const { patterns, retreat } = patternsFor(def, phase);
          const all = [...Object.values(patterns).flat(), ...retreat];
          for (const p of all) {
            expect(p.shots.length, p.id).toBeGreaterThan(0);
            for (const s of p.shots) {
              const sum = Object.values(s.weights).reduce((a, b) => a + b, 0);
              expect(sum, p.id).toBeCloseTo(1, 6);
              for (const z of Object.keys(s.weights)) expect(Number(z) >= 0 && Number(z) <= 8, p.id).toBe(true);
              expect(s.weights[s.aim], `${p.id} aim`).toBeGreaterThanOrEqual(0.5);
              expect(def.styles[s.style], `${p.id} style`).toBeTruthy();
            }
          }
        }
      }
    }
  });

  it('the archer is untouched: same battle with or without naming it, tutorial opener first', () => {
    const a = createBattle(42);
    const b = createBattle(42, { enemy: ARCHER.id });
    expect(b).toEqual(a);
    expect(a.intent.patternId).toBe(defOf(a).patterns.far.find((p) => p.tutorial).id);
    expect(defOf(a).tutorialOpener).toBe(true);
    expect(a.enemy.hp).toBe(ARCHER.hp);
    expect(a.intent.shots.every((s) => s.style === undefined)).toBe(true);
  });

  it('carries the run hit points into a battle', () => {
    expect(createBattle(1, { enemy: 'BELL-N01', playerHp: 37 }).player.hp).toBe(37);
    expect(createBattle(1, { enemy: 'BELL-N01', playerHp: 0 }).player.hp).toBe(1);
  });
});

describe('roster enemy fights', () => {
  it('the greedy bot can beat every enemy in its own act', () => {
    for (const e of ROSTER_ENEMIES) {
      const wins = [1, 2, 3, 4, 5, 6].filter((seed) => play(`${e.id}:${seed}`, e.id, actOf(e)).state.phase === 'won').length;
      expect(wins, e.id).toBeGreaterThan(0);
    }
  });

  it('a red shot flies at a signature zone of the style that fires it (never a mirrored or dropped aim)', () => {
    let checked = 0;
    for (const e of ROSTER_ENEMIES.filter((x) => x.tier !== 'normal')) {
      for (const seed of [1, 2, 3, 4]) {
        let s = createBattle(`${e.id}:red:${seed}`, { enemy: e.id, act: actOf(e) });
        for (let i = 0; i < 15 && s.phase === 'plan'; i++) {
          const j = s.intent.shots.findIndex((x) => x.red != null);
          if (j >= 0) {
            const shot = s.intent.shots[j];
            expect(defOf(s).styles[shot.style].zones, `${e.id} ${s.intent.patternId}`).toContain(shot.red);
            checked++;
          }
          s = commitTurn(s, STRATEGIES.turtle(s)).state;
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('a boss turns to phase 2 at its threshold and then attacks with its phase-2 styles', () => {
    for (const e of ROSTER_ENEMIES.filter((x) => x.tier === 'boss')) {
      let seen = false;
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        let s = createBattle(`${e.id}:${seed}`, { enemy: e.id, act: actOf(e) });
        const def = defOf(s);
        for (let i = 0; i < 60 && s.phase === 'plan'; i++) {
          const r = commitTurn(s, STRATEGIES.greedy(s));
          const turned = r.events.find((x) => x.type === 'enemyPhase');
          s = r.state;
          if (turned && s.phase === 'plan') {
            expect(s.enemy.phase).toBe(2);
            expect(s.enemy.hp).toBeLessThanOrEqual(def.hp * def.phaseAt);
            const p2 = new Set(def.styles.filter((x) => x.phase === 2).map((x) => x.index));
            expect(s.intent.shots.every((x) => p2.has(x.style)), e.id).toBe(true);
            seen = true;
            break;
          }
        }
        if (seen) break;
      }
      expect(seen, e.id).toBe(true);
    }
  });
});

describe('preview run (가안)', () => {
  it('builds three acts in roster order, the archer first, a boss last', () => {
    const run = createRun(5);
    expect(run.acts.map((a) => a.family)).toEqual(['BELL', 'KITE', 'REEL']);
    expect(run.acts[0].battles[0]).toBe(ARCHER.id);
    for (const a of run.acts) {
      const ids = a.battles.filter((id) => id !== ARCHER.id);
      expect(ids.map((id) => ROSTER_BY_ID[id].tier)).toEqual(['normal', 'elite', 'boss']);
      expect(ids.every((id) => ROSTER_BY_ID[id].family === a.family)).toBe(true);
    }
    expect(createRun(5)).toEqual(run);
  });

  it('heals between fights, fully after an act, and ends after the third act', () => {
    let run = createRun(9);
    const cb = currentBattle(run);
    expect(cb.playerHp).toBe(TUNING.playerHp);
    let r = recordBattle(run, 'won', 40);
    expect(r.healed).toBe(RUN_TUNING.healAfterWin);
    expect(r.run.playerHp).toBe(40 + RUN_TUNING.healAfterWin);
    expect(r.run.battle).toBe(1);
    run = jumpTo(run, 0, 3);
    r = recordBattle(run, 'won', 12);
    expect(r.actCleared).toBe(true);
    expect(r.run.act).toBe(1);
    expect(r.run.playerHp).toBe(TUNING.playerHp);
    run = jumpTo(run, 2, 9);
    expect(run.battle).toBe(run.acts[2].battles.length - 1);
    r = recordBattle(run, 'won', 5);
    expect(r.runCleared).toBe(true);
    expect(r.run.phase).toBe('won');
    expect(recordBattle(run, 'lost', 0).run.phase).toBe('lost');
  });

  it('gives every fight its own seed', () => {
    const run = createRun(3);
    const seeds = new Set();
    for (let a = 0; a < 3; a++) for (let b = 0; b < run.acts[a].battles.length; b++) seeds.add(currentBattle(jumpTo(run, a, b)).seed);
    expect(seeds.size).toBe(run.acts.reduce((n, a) => n + a.battles.length, 0));
  });
});

describe('roster art adapter', () => {
  const POSES = ['archer-idle', 'archer-nock', 'archer-draw-high', 'archer-draw-mid', 'archer-draw-low', 'archer-draw-heavy',
    'archer-draw-retreat', 'archer-loose', 'archer-loose-heavy', 'archer-loose-retreat', 'archer-backstep', 'archer-hit',
    'archer-stagger', 'archer-knockback', 'archer-down', 'archer-transition'];

  it('answers every enemy pose with drawn frames, in every style and phase', () => {
    for (const e of ROSTER_ENEMIES) {
      const art = makeEnemyArt(artData(e.id), 'x.png');
      for (const phase of [1, 2]) {
        art.phase = phase;
        for (let k = 0; k < art.styles.length; k++) {
          art.style = k;
          for (const pose of POSES) {
            const c = art.clip(pose);
            expect(c.frames.length, `${e.id} ${pose} ${k}`).toBeGreaterThan(0);
            expect(c.total, `${e.id} ${pose} ${k}`).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('lets each shot go on the frame the artist marked as the release', () => {
    for (const e of ROSTER_ENEMIES) {
      const art = makeEnemyArt(artData(e.id), 'x.png');
      art.styles.forEach((s, k) => {
        art.style = k;
        const loose = art.clip('archer-loose');
        const first = art.rows[loose.row].frames[loose.frames[0].i];
        expect(first.release, `${e.id} style ${k}`).toBeTruthy();
        expect(art.pointsAt(loose.row, loose.frames[0].i).bow).toEqual({ x: first.release[0], y: first.release[1] });
      });
    }
  });

  it('shows the tell peak (the frame right before the release) inside the draw window', () => {
    for (const e of ROSTER_ENEMIES) {
      const art = makeEnemyArt(artData(e.id), 'x.png');
      art.styles.forEach((st, k) => {
        art.style = k;
        const row = art.rows[`tell${k}`];
        for (const [pose, window] of [['archer-draw-mid', 0.62 * 0.22], ['archer-draw-heavy', 0.62], ['archer-draw-retreat', 0.62 * 0.22]]) {
          const c = art.clip(pose);
          expect(c.total, `${e.id} ${k} ${pose}`).toBeLessThanOrEqual(window + 1e-9);
          expect(c.frames.at(-1).i, `${e.id} ${k} ${pose}`).toBe(row.frames.length - 1);
        }
      });
    }
  });

  it('bosses idle and transition on their own phase-2 rows', () => {
    for (const e of ROSTER_ENEMIES.filter((x) => x.tier === 'boss')) {
      const art = makeEnemyArt(artData(e.id), 'x.png');
      expect(art.clip('archer-transition').row, e.id).toBe('transition');
      art.phase = 2;
      expect(art.clip('archer-idle').row, e.id).toBe('idle2');
    }
  });
});

describe('roster timeline', () => {
  it('a roster shot carries its style on the enemy pose and shot cues; the archer\'s does not', () => {
    const shot = { type: 'shot', index: 0, zone: 4, red: false, profile: 'rush', kind: 'guard', chance: 0, precise: false, finisher: false, covered: true, playerDamage: 0, enemyDamage: 0, playerHp: 100, enemyHp: 50 };
    const volley = { type: 'volley', turn: 1, distance: 'far', shots: 1, retreat: false };
    const roster = compileTurn([volley, { ...shot, style: 2 }]);
    const enemyCues = roster.cues.filter((c) => (c.type === 'pose' && c.actor === 'archer') || c.type === 'arrow');
    expect(enemyCues.length).toBeGreaterThan(2);
    expect(enemyCues.every((c) => c.style === 2)).toBe(true);
    const archer = compileTurn([volley, shot]);
    expect(archer.cues.some((c) => 'style' in c)).toBe(false);
  });

  it('a boss phase change plays its transition and switches the art to phase 2', () => {
    const s = compileTurn([{ type: 'volley', turn: 3, distance: 'mid', shots: 1, retreat: false }, { type: 'enemyPhase', phase: 2, index: 0 }]);
    const pose = s.cues.find((c) => c.type === 'pose' && c.pose === 'archer-transition');
    expect(pose.phase).toBe(2);
    expect(s.cues.some((c) => c.type === 'label' && c.text === '패턴 변화!')).toBe(true);
  });

  it('names a roster enemy\'s backstep, not the archer\'s', () => {
    const ev = [{ type: 'volley', turn: 2, distance: 'close', shots: 0, retreat: true }, { type: 'move', from: 'close', to: 'mid', reason: 'retreat' }];
    expect(compileTurn(ev).cues.find((c) => c.type === 'label').text).toBe('사수 후퇴');
    expect(compileTurn(ev, { retreatLabel: '쌍종의 관문지기 후퇴' }).cues.find((c) => c.type === 'label').text).toBe('쌍종의 관문지기 후퇴');
  });
});

describe('tap-to-place suggestion', () => {
  const states = () => {
    const out = [];
    for (const enemy of [null, 'BELL-E01', 'KITE-B01', 'REEL-E02']) {
      for (let seed = 1; seed <= 6; seed++) {
        let s = createBattle(seed, { enemy, act: 1 });
        for (let t = 0; t < 6 && s.phase === 'plan'; t++) { out.push(s); s = commitTurn(s, STRATEGIES.greedy(s)).state; }
      }
    }
    return out;
  };

  it('always suggests a threatened zone, and the precise catch on a red shot\'s target', () => {
    for (const s of states()) {
      const z = recommendZone(s, emptyPlan(), PRECISE_SOURCE);
      expect(zoneThreat(s)[z]).toBeGreaterThan(0);
      const red = s.intent.shots.find((x) => x.red != null)?.red;
      if (red != null) expect(z).toBe(red);
    }
  });

  it('a suggested card makes a legal plan that answers at least one shot when energy allows', () => {
    for (const s of states()) {
      const card = s.hand.find((u) => s.cards[u].kind === 'wide' || s.cards[u].kind === 'cut');
      if (!card) continue;
      const plan = { ...emptyPlan(), covers: [{ source: card, zone: recommendZone(s, emptyPlan(), card) }] };
      const a = analysePlan(s, plan);
      expect(a.valid).toBe(true);
      expect(a.shots.some((o) => o.guard > 0)).toBe(true);
    }
  });

  it('numbers every shot once on the body', () => {
    for (const s of states()) {
      const tags = shotTags(s);
      expect(tags.flatMap((t) => t.shots).sort()).toEqual(s.intent.shots.map((_, i) => i));
      for (const t of tags) expect(t.zone >= 0 && t.zone <= 8).toBe(true);
    }
  });
});
