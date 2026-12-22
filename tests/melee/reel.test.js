import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import reel from '../../assets/melee/reel/reel.json';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { cutScore } from '../../src/melee/stage/cut-motion.js';
import { reelPose, withReel } from '../../src/melee/art/reel.js';

const art = id => withReel(FIGHTER_ART[id].masteryMotion ? battleArt(FIGHTER_ART[id]) : FIGHTER_ART[id]);

it.each(['hero', 'liv'])('%s: 모든 동작 그림이 시트 안에 있고 기존 그림은 그대로다', id => {
  const base = FIGHTER_ART[id], drawn = art(id), { cell, cols, source, clips } = reel[id];
  const cells = drawn.frames.filter(f => f.sheet === 'reel');
  expect(cells).toHaveLength(source.length);
  for (const f of cells) expect(f.x + cell).toBeLessThanOrEqual(cols * cell);
  for (const { frames, ms } of Object.values(clips)) {
    expect(frames).toHaveLength(ms.length);
    expect(Math.max(...frames)).toBeLessThan(source.length);
  }
  expect(drawn.clip('hero-guard-mid').row).not.toBe('reel');
  expect(drawn.clip('hero-ready').row).not.toBe('reel');
  expect(drawn.socketsAt('reel', 0)).toHaveLength(9);
  expect(base.reelUrl).toBeUndefined();
});

it('공격 포즈만 이어 그린 동작으로 바꾸고, 없는 인물은 기존 그림을 쓴다', () => {
  const hero = art('hero');
  expect(reelPose(hero, { pose: 'hero-finisher-ready', reel: 'finisher' })).toBe('hero-reel-finisher-wind');
  expect(reelPose(hero, { pose: 'hero-counter', swing: 'fall' })).toBe('hero-reel-counter-fall');
  for (const pose of ['hero-dash', 'hero-ready', 'hero-guard-mid', 'hero-finisher-ready']) expect(reelPose(hero, { pose })).toBeNull();
  for (const id of ['karna', 'sera', 'ines']) expect(reelPose(art(id), { pose: 'hero-counter' })).toBeNull();
});

it.each(['hero', 'liv'])('%s: 그림의 길이가 접촉 시각에 맞는다', id => {
  const drawn = art(id), total = name => drawn.clip('hero-reel-' + name).total;
  expect(total('finisher-wind')).toBeGreaterThanOrEqual(.42); // 도약이 접촉까지 이어진다
});

it('시트 두 장은 200 KiB를 넘지 않는다', () => {
  for (const id of ['hero', 'liv']) expect(readFileSync(`assets/melee/reel/${id}.webp`).length).toBeLessThan(200 * 1024);
});

it.each(['hero', 'liv'])('%s: 일도양단만 회전 베기로 바꾸고 접촉 시각은 그대로다', id => {
  const drawn = art(id), clip = beat => drawn.clip('hero-reel-cleave-' + beat);
  for (const kinds of [['cleave'], ['quickCut', 'cleave'], ['quickCut', 'woundCut', 'cleave']]) {
    const cut = cutScore(id, { kinds, heavy: true, enemyDamage: 20 });
    const wind = cut.poses.filter(p => p.beat === 'wind'), contact = cut.poses.filter(p => p.beat === 'cut');
    expect(wind).toHaveLength(1);
    expect(contact).toHaveLength(1);
    expect(contact[0].at).toBeCloseTo(cut.hit, 6);
    expect(wind[0].at + wind[0].lead).toBeCloseTo(cut.hit, 6);
    expect(clip('wind').total).toBeGreaterThanOrEqual(wind[0].lead - .001); // 준비가 비지 않는다
    expect(clip('wind').total - wind[0].lead).toBeLessThan(.06);
    expect(reelPose(drawn, wind[0])).toBe('hero-reel-cleave-wind');
    expect(cut.poses.every(p => FIGHTER_ART[id].masteryMotion ? battleArt(FIGHTER_ART[id]).known(p.pose) : true)).toBe(true); // ?reel=0
  }
  for (const kinds of [['quickCut'], ['woundCut'], ['edgeBurst'], [id === 'hero' ? 'heroOath' : 'livHarvest']]) {
    expect(cutScore(id, { kinds, heavy: true, enemyDamage: 20 }).poses.some(p => p.reel)).toBe(false);
  }
  expect(cutScore(id, { kinds: ['cleave'], heavy: true, enemyDamage: 20 }, true).poses.some(p => p.reel)).toBe(false);
  const mark = drawn.posesByName['hero-reel-cleave-cut'];
  expect(mark.phase).toBe('strike');
  expect(mark.edges[0][0]).toBeGreaterThan(mark.sole[0] + 40); // 칼끝이 적 쪽으로 나가 있다
});
