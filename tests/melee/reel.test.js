import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import reel from '../../assets/melee/reel/reel.json';
import { battleArt } from '../../src/melee/art/repertoire.js';
import { FIGHTER_ART } from '../../src/melee/art/fighters.js';
import { cutScore, REEL_CUTS } from '../../src/melee/stage/cut-motion.js';
import { reelPose, withReel } from '../../src/melee/art/reel.js';
import { guardBeat } from '../../src/melee/art/reel-guard.js';
import { PIVOT } from '../../src/melee/art/assets.js';
import { interceptShot } from '../../src/melee/stage/interception.js';
import { arrowPathAt } from '../../src/melee/stage/projectile-art.js';
import { AmbientLight } from '../../src/melee/stage/ambient-light.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { commitTurn, createBattle } from '../../src/melee/engine/index.js';
import { STRATEGIES } from '../../src/melee/engine/bots.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';

const art = id => withReel(FIGHTER_ART[id].masteryMotion ? battleArt(FIGHTER_ART[id]) : FIGHTER_ART[id]);

it.each(['hero', 'liv'])('%s: 모든 동작 그림이 시트 안에 있고 기존 그림은 그대로다', id => {
  const base = FIGHTER_ART[id], drawn = art(id), { cell, cols, source, clips } = reel[id];
  const cells = drawn.frames.filter(f => f.sheet === 'reel');
  // 도는 그림은 딛는 자리를 옮긴 프레임이 더 있다. 그림 자체는 시트의 것을 다시 쓴다
  expect(new Set(cells.map(f => f.x + ':' + f.y)).size).toBe(source.length);
  for (const f of cells) expect(f.x + cell).toBeLessThanOrEqual(cols * cell);
  for (const { frames, ms } of Object.values(clips)) {
    expect(frames).toHaveLength(ms.length);
    expect(Math.max(...frames)).toBeLessThan(source.length);
  }
  // 서 있는 자세와 막기는 막기 시트의 그림을 쓴다
  for (const pose of ['hero-guard-mid', 'hero-ready', 'hero-idle-a']) expect(drawn.clip(pose).row).toBe('guard');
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

it('시트는 장마다 240 KiB를 넘지 않는다', () => {
  for (const id of ['hero', 'liv', 'hero-guard', 'liv-guard', 'hero-wide', 'liv-wide']) expect(readFileSync(`assets/melee/reel/${id}.webp`).length).toBeLessThan(240 * 1024);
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

it.each(['hero', 'liv'])('%s: 막기 그림이 시트 안에 있고 존마다 접촉 자세가 다르다', id => {
  const drawn = art(id), { cell, cols, source, clips } = reel[id + '-guard'];
  expect(drawn.frames.filter(f => f.sheet === 'guard')).toHaveLength(source.length);
  for (const f of drawn.frames.filter(f => f.sheet === 'guard')) expect(f.x + cell).toBeLessThanOrEqual(cols * cell);
  for (const { frames, ms } of Object.values(clips)) expect(frames).toHaveLength(ms.length);
  const cel = pose => drawn.clip(pose).frames[0].i;
  expect(new Set(drawn.liveDefense.map(m => cel(m.contact))).size).toBe(9);
  for (const { guard, contact, recover, handoff } of drawn.liveDefense) {
    for (const pose of [...handoff, contact, recover, guard.stance, guard.open, guard.turn, guard.load, guard.press, guard.exit]) {
      expect(drawn.known(pose)).toBe(true);
      expect(drawn.clip(pose).row).toBe('guard'); // 한 번 막는 동안 옛 그림이 섞이지 않는다
      expect(drawn.socketsStart(pose)).toHaveLength(9);
    }
    expect(cel(guard.load)).not.toBe(cel(contact)); // 접촉에서 그림이 바뀐다
    expect(cel(guard.press)).not.toBe(cel(contact)); // 받고 나서 멈춰 있지 않는다
  }
});

it.each(['hero', 'liv'])('%s: 거리와 탄도가 달라도 화살이 그려진 날에 닿는다', id => {
  const drawn = art(id), open = drawn.clip('hero-reel-guard-open');
  const sockets = drawn.socketsAt(open.row, open.frames[0].i);
  expect(sockets).toEqual(drawn.socketsStart('hero-reel-guard-open'));
  const lanes = [[118, 348.525, 147.4, 'far'], [140, 264.8875, 145.7, 'mid'], [158, 191.25, 144, 'close'], [158, 196.25, 141.5, 'close']];
  for (const [hx, x, y, distance] of lanes) for (const profile of distance === 'close' ? ['rush', 'sweep'] : ['rush', 'sweep', 'drop']) {
    drawn.liveDefense.forEach(({ contact }, zone) => {
      const hero = { art: drawn, k: 1.25, x: hx, y: 236, tweens: [],
        world(cx, cy) { return { x: this.x + (cx - PIVOT[0]) * this.k, y: this.y + (cy - PIVOT[1]) * this.k }; } };
      const shot = interceptShot({ heroArt: drawn, hero, distance, intercepts: new Map(), heroSockets: () => sockets },
        { kind: 'guard', zone, shot: 0, dur: .42, contactPose: contact }, { x, y }, 0, (a, b, u) => arrowPathAt(a, b, u, profile));
      expect(Math.sqrt(shot.gap), [distance, profile, zone].join('/')).toBeLessThan(3);
      expect(shot.point.x).toBeGreaterThan(shot.aim.x); // 몸 앞에서 막는다
    });
  }
});

it('다른 존의 막기로 받으면 자세 잡기와 회수도 그 막기의 그림이다', () => {
  const drawn = art('hero'), [low, mid] = [drawn.liveDefense[7], drawn.liveDefense[4]];
  const stage = Object.assign(Object.create(MeleeStage.prototype), {
    heroArt: drawn, hero: { setPose(pose) { this.pose = pose; } }, archer: {}, actorT: 0, realT: 0,
    intercepts: new Map([[0, { pose: mid }]]), received: new Map([[7, mid]]),
  });
  const seen = [low.guard.turn, low.guard.load, low.contact, low.guard.press, low.guard.exit].map(pose => {
    stage.runCue({ type: 'pose', t: 0, actor: 'hero', pose, ...(pose === low.contact && { catchShot: 0 }) }, false);
    return stage.hero.pose;
  });
  expect(seen).toEqual([mid.guard.turn, mid.guard.load, mid.contact, mid.guard.press, mid.guard.exit]);
  for (const pose of ['hero-ready', 'hero-guard-set-3', low.contact]) expect(guardBeat(pose, stage.received)).toBe(pose);
  expect(guardBeat(low.guard.load, new Map())).toBe(low.guard.load);
});

it('영상이 없는 인물과 ?reel=0은 예전 막기를 쓴다', () => {
  for (const id of ['karna', 'sera', 'ines']) expect(art(id).guardUrl).toBeUndefined();
  const old = battleArt(FIGHTER_ART.hero);
  expect(old.liveDefense[4].guard.open).toMatch(/^hero-guard-set-/);
});

it.each(['hero', 'liv'])('%s: 큰 막기는 중간·먼 거리에서만 쓰고 화살이 날에 닿는다', id => {
  const drawn = art(id), open = drawn.socketsStart('hero-reel-guard-open');
  const cel = pose => { const { i } = drawn.clip(pose).frames[0]; return drawn.frames.find(f => f.key === 'wide:' + i); };
  expect(new Set(drawn.wideDefense.map(m => cel(m.contact).x + ',' + cel(m.contact).y)).size).toBe(9);
  for (const { guard, contact, recover } of drawn.wideDefense) for (const pose of [contact, recover, guard.turn, guard.load, guard.press, guard.exit]) {
    expect(drawn.clip(pose).row).toBe('wide');
    expect(drawn.socketsAt('wide', drawn.clip(pose).frames[0].i)).toHaveLength(9);
  }
  const meet = (zone, [hx, x, y, distance], profile, reducedMotion = false) => {
    const hero = { art: drawn, k: 1.25, x: hx, y: 236, tweens: [],
      world(cx, cy) { return { x: this.x + (cx - PIVOT[0]) * this.k, y: this.y + (cy - PIVOT[1]) * this.k }; } };
    return interceptShot({ heroArt: drawn, hero, distance, reducedMotion, intercepts: new Map(), heroSockets: () => open },
      { kind: 'guard', zone, shot: 0, dur: .14, contactPose: drawn.liveDefense[zone].contact }, { x, y }, 0, (a, b, u) => arrowPathAt(a, b, u, profile));
  };
  const far = [118, 348.525, 147.4, 'far'], mid = [140, 264.8875, 145.7, 'mid'], close = [158, 191.25, 144, 'close'];
  let wide = 0;
  for (let zone = 0; zone < 9; zone++) {
    for (const lane of [far, mid]) for (const profile of ['rush', 'sweep', 'drop']) {
      const shot = meet(zone, lane, profile);
      wide += !!shot.pose.wide;
      expect(Math.sqrt(shot.gap), [lane[3], profile, zone].join('/')).toBeLessThan(3);
      expect(shot.point.x).toBeGreaterThan(shot.aim.x);
    }
    expect([far, mid].some(lane => meet(zone, lane, 'rush').pose.wide), 'zone ' + zone).toBe(true);
    expect(meet(zone, close, 'rush').pose.wide).toBeUndefined();
    expect(meet(zone, mid, 'rush', true).pose.wide).toBeUndefined();
  }
  expect(wide).toBeGreaterThanOrEqual(48); // 54가지 가운데
});

it('배경빛 테두리와 물 반사는 그림마다 다른 발 자리를 따라간다', () => {
  const point = (x, y) => ({ x, y, set(a, b) { this.x = a; this.y = b; }, copyFrom(p) { this.x = p.x; this.y = p.y; } });
  const layer = () => ({ anchor: point(.5, .9), scale: point(1, 1), skew: point(0, 0), position: point(0, 0), rotation: 0, alpha: 1 });
  const actor = { white: { texture: 'w' }, sprite: { ...layer(), anchor: point(.68, .9), texture: 't' },
    view: { x: 140, y: 236, visible: true, alpha: 1, scale: point(1, 1) } };
  const light = Object.assign(Object.create(AmbientLight.prototype), { lights: [], reducedMotion: true });
  for (const draw of [s => light.rim(actor, s, 0, 0), s => light.mirror(actor, s, 0)]) {
    const s = layer();
    draw(s);
    expect(s.anchor.x).toBe(.68);
  }
});

it.each(['hero', 'liv'])('%s: 화려한 막기는 턴마다 한 번 돌고, 막는 시각과 화살은 그대로다', id => {
  const drawn = art(id);
  const starts = [{ rally: true }, { startDistance: 'close' }, { startDistance: 'mid' }, { startDistance: 'far' }];
  let turned = 0, finished = 0;
  const used = new Set();
  for (const start of starts) for (let seed = 1; seed <= 25; seed++) {
    let s = createBattle(seed, { ...start, fighter: id });
    for (let i = 0; i < 4 && s.phase === 'plan'; i++) {
      const { state, events, analysis } = commitTurn(s, STRATEGIES.greedy(s));
      const play = extra => compileTurn(events, { liveDefense: drawn.liveDefense, cutFighter: id, doctrineArt: true, defensePlan: analysis, ...extra });
      const plain = play({}), fancy = play({ whirl: drawn.whirl });
      const beats = script => script.cues.filter(c => ['contact', 'arrow', 'number', 'hp', 'dash'].includes(c.type));
      expect(beats(fancy)).toEqual(beats(plain));
      expect(fancy.duration - plain.duration).toBeLessThan(.5);
      const whirls = fancy.cues.filter(c => c.pose?.includes('whirl'));
      const into = whirls.filter(c => !c.pose.includes('out'));
      expect(into.length).toBeLessThanOrEqual(1);
      expect(whirls.length - into.length).toBeLessThanOrEqual(1);
      for (const c of whirls) {
        // 도는 동안 맞거나 막지 않고, 다음 자세 전에 다 돈다
        const end = c.t + drawn.clip(c.pose).total;
        expect(fancy.cues.some(o => o !== c && o.t > c.t && o.t < end - .002 && (o.type === 'contact' || (o.type === 'pose' && o.actor === 'hero')))).toBe(false);
        used.add(c.pose.replace('-quick', ''));
      }
      turned += into.length;
      finished += whirls.length - into.length;
      expect(play({ whirl: drawn.whirl, reducedMotion: true }).cues.some(c => c.pose?.includes('whirl'))).toBe(false);
      s = state;
    }
  }
  expect(turned).toBeGreaterThan(50);
  expect(finished).toBeGreaterThan(5);
  expect(used.size).toBe(5);
});

it.each(['hero', 'liv'])('%s: 돌려막기 카드를 낸 턴은 첫 화살 전에 끝까지 돌고, 화살 사이 간격은 그대로다', id => {
  const drawn = art(id);
  let more = 0, full = 0, turns = 0, parried = 0, sheathed = 0;
  for (const start of [{ rally: true }, { startDistance: 'close' }, { startDistance: 'mid' }, { startDistance: 'far' }]) for (let seed = 1; seed <= 25; seed++) {
    let s = createBattle(seed, { ...start, fighter: id });
    for (let i = 0; i < 3 && s.phase === 'plan'; i++) {
      const { state, events } = commitTurn(s, STRATEGIES.greedy(s));
      const play = (list, extra) => compileTurn(list, { liveDefense: drawn.liveDefense, cutFighter: id, doctrineArt: true, whirl: drawn.whirl, ...extra });
      const card = events.map(e => e.type === 'volley' ? { ...e, defense: { ...e.defense, flourish: true } } : e);
      const plain = play(events), fancy = play(card);
      const hits = script => script.cues.filter(c => c.type === 'contact').map(c => c.t);
      const [a, b] = [hits(plain), hits(fancy)];
      b.forEach((t, n) => expect(t - a[n]).toBeCloseTo(b[0] - a[0], 2));
      expect(b.length ? b[0] - a[0] : 0).toBeLessThan(.31);
      const whirls = script => script.cues.filter(c => c.pose?.includes('whirl'));
      const spun = whirls(fancy);
      for (const c of spun) {
        const end = c.t + drawn.clip(c.pose).total;
        expect(fancy.cues.some(o => o !== c && o.t > c.t && o.t < end - .002 && (o.type === 'contact' || (o.type === 'pose' && o.actor === 'hero')))).toBe(false);
      }
      expect(fancy.cues.filter(c => c.fx === 'whirlRing')).toHaveLength(spun.length);
      expect(plain.cues.some(c => c.fx === 'whirlRing')).toBe(false);
      // 패링으로 끝나고 다른 행동이 없으면 반격 뒤에 무기를 거둔다
      if (events.findLast(e => e.type === 'shot')?.kind === 'parry' && !events.some(e => ['move', 'strike', 'followup', 'end'].includes(e.type))) {
        parried++;
        if (spun.some(c => c.pose.includes('out'))) sheathed++;
      }
      more += spun.length - whirls(plain).length;
      if (spun.length) { turns++; if (spun.some(c => !c.pose.includes('quick'))) full++; }
      expect(play(card, { reducedMotion: true }).cues.some(c => c.pose?.includes('whirl') || c.fx === 'whirlRing')).toBe(false);
      s = state;
    }
  }
  // 카드를 낸 턴은 언제나 빠른 판이 아닌 온전한 한 바퀴가 들어간다
  expect(full).toBe(turns);
  expect(parried).toBeGreaterThan(5);
  expect(sheathed / parried).toBeGreaterThan(.8);
  expect(more).toBeGreaterThan(20);
});
