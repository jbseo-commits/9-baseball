import { expect, it, vi } from 'vitest';
import { bossBeat, bossCues, paintOverture, tableauEnd } from '../../src/melee/art/boss-overture.js';
import { bossCut } from '../../src/melee/campaign/world-lore.js';
import { memoryCut } from '../../src/melee/campaign/hearth.js';
import { gatePassage } from '../../src/melee/campaign/gate-passage.js';
import { ENEMIES } from '../../src/melee/campaign/route.js';
import { expeditionBattles } from '../../src/melee/campaign/expedition.js';
import bell from '../../docs/melee/enemy-roster/production/BELL-B01/manifest.json';
import kiln from '../../docs/melee/enemy-roster/production/KILN-B01/manifest.json';
import ash from '../../docs/melee/enemy-roster/production/ASH-B01/manifest.json';

it.each([['BELL-B01',bell],['KILN-B01',kiln],['ASH-B01',ash]])(
  '%s enters on the original pivot without firing or changing phase', (id, atlas) => {
    const g = { clearRect: vi.fn(), drawImage: vi.fn() };
    const image = {};
    const sources = [...atlas.animations.idle, ...atlas.animations.tell];
    const { beats, sound } = bossCues(id);
    const cels = new Set();
    for (const [time, index] of beats) {
      const frame = sources[index];
      expect(frame.foot).toEqual([80,144]);
      expect(paintOverture(g,id,image,null,time)).toBe(index);
      expect(g.drawImage).toHaveBeenLastCalledWith(image,...frame.rect,16,0,160,160);
      cels.add(index);
    }
    expect([...cels]).toEqual([0,1,2,3]);
    expect(bossBeat(id,tableauEnd)).toBe(0);
    expect(sound.every(([ms])=>ms>0 && ms<tableauEnd)).toBe(true);
  });

it.each(['hero','liv'])('only the first arrival gets a first reply from %s. The gate points beyond itself.', fighter => {
  const [gate] = gatePassage({ fighter, released: true });
  expect(gate.lines[1][1]).toMatch(/바다 성.*첫 종/);
  const route = expeditionBattles(43, { fighter });
  for (const index of [3,6,9]) {
    const stop = route[index];
    const fresh = bossCut(stop,ENEMIES[stop.enemy],fighter);
    expect(fresh.reply[0]).toBe(index === 6 ? null : fighter === 'hero' ? '검은 검사' : '리브');
    expect(fresh.reply[1]).not.toMatch(/이름|나루|전생|대답을 기다/);
    const past = { last:null, returns:1 };
    const rematch = memoryCut(fresh,{ ...past, last:{ index, enemy:stop.enemy, won:false } },stop,index,{},fighter);
    expect(rematch.reply).toBeUndefined();
    expect(rematch.speech).not.toBe(fresh.speech);
    expect(memoryCut(fresh,past,stop,index,{ acts:3 },fighter).reply).toBeUndefined();
  }
});
