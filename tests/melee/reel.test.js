import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import reel from '../../assets/melee/reel/reel.json';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { cutScore, REEL_CUTS } from '../../src/melee/stage/cut-motion.js';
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

it('시트 두 장은 240 KiB를 넘지 않는다', () => {
  for (const id of ['hero', 'liv']) expect(readFileSync(`assets/melee/reel/${id}.webp`).length).toBeLessThan(240 * 1024);
});

it.each(['hero', 'liv'])('%s: 정한 베기 카드만 이어 그린 동작을 쓰고 접촉 시각은 그대로다', id => {
  const drawn = art(id);
  const hands = REEL_CUTS[id].flatMap(card => [[card], [card, card], ['quickCut', card], [card, 'quickCut', 'quickCut']]);
  hands.push(['quickCut', 'woundCut', 'cleave']);
  for (const kinds of hands) for (const heavy of [true, false]) {
    const cut = cutScore(id, { kinds, heavy, enemyDamage: 20 });
    const clip = beat => drawn.clip(`hero-reel-${cut.travel.move}-${beat}`);
    expect(REEL_CUTS[id]).toContain(cut.travel.move);
    const wind = cut.poses.filter(p => p.beat === 'wind'), contact = cut.poses.filter(p => p.beat === 'cut');
    expect(wind).toHaveLength(1);
    expect(contact).toHaveLength(1);
    expect(contact[0].at).toBeCloseTo(cut.hit, 6);
    expect(wind[0].at + wind[0].lead).toBeCloseTo(cut.hit, 6);
    expect(clip('wind').total).toBeGreaterThanOrEqual(wind[0].lead - .001); // 준비가 비지 않는다
    expect(clip('cut').frames[0].i).not.toBe(clip('wind').frames.at(-1).i); // 접촉에서 그림이 바뀐다
    expect(reelPose(drawn, wind[0])).toBe(`hero-reel-${cut.travel.move}-wind`);
    expect(cut.poses.every(p => FIGHTER_ART[id].masteryMotion ? battleArt(FIGHTER_ART[id]).known(p.pose) : true)).toBe(true); // ?reel=0
  }
  for (const kinds of [['woundCut'], [id === 'hero' ? 'heroRelease' : 'livReap'], [id === 'hero' ? 'heroOath' : 'livHarvest']]) {
    expect(cutScore(id, { kinds, heavy: true, enemyDamage: 20 }).poses.some(p => p.reel)).toBe(false);
  }
  expect(cutScore(id, { kinds: ['cleave'], heavy: true, enemyDamage: 20 }, true).poses.some(p => p.reel)).toBe(false);
  const contacts = new Set();
  for (const card of REEL_CUTS[id]) {
    const mark = drawn.posesByName[`hero-reel-${card}-cut`];
    expect(mark.phase).toBe('strike');
    expect(mark.edges[0][0]).toBeGreaterThan(mark.sole[0] + 40); // 칼끝이 적 쪽으로 나가 있다
    contacts.add(drawn.clip(`hero-reel-${card}-cut`).frames[0].i);
  }
  expect(contacts.size).toBe(REEL_CUTS[id].length); // 카드마다 접촉 자세가 다르다
});

it.each(['hero', 'liv'])('%s: 받아치기는 세 갈래이고 접촉 자세가 모두 다르다', id => {
  const drawn = art(id);
  const names = [undefined, 'rise', 'fall'].map(swing => reelPose(drawn, { pose: 'hero-counter', swing }));
  expect(names).toEqual(['hero-reel-counter', 'hero-reel-counter-rise', 'hero-reel-counter-fall']);
  const at90 = names.map(name => drawn.frameAt(drawn.clip(name), .08).i); // 90ms에 닿기 한 박자 전
  expect(new Set(at90).size).toBe(3);
  for (const name of [...names, 'hero-reel-heavy-counter']) {
    const clip = drawn.clip(name), hit = name.includes('heavy') ? .15 : .09;
    const at = t => drawn.frameAt(clip, t).i;
    expect(at(hit - .01)).toBe(at(hit + .001)); // 멈추는 순간 준비 자세가 아니라 접촉 그림이 보인다
    expect(at(hit)).not.toBe(clip.frames[0].i);
  }
});
