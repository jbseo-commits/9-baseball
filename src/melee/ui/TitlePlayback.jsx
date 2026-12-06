import { useEffect, useRef } from 'react';
import { loadEncounter } from '../art/encounter-assets.js';
import { STRATEGIES } from '../engine/bots.js';
import { commitTurn, createBattle } from '../engine/index.js';
import { compileTurn } from '../stage/timeline.js';

const scenes = [
  { enemy: 'BELL-N01', backdrop: 'gate' },
  { enemy: 'KILN-E02', backdrop: 'kiln' },
  { enemy: 'TIDE-N01', backdrop: 'grave' },
];

export default function TitlePlayback() {
  const host = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const element = host.current;
    let live = true;
    let stage;
    let timer;
    let resume;
    const pause = (ms) => new Promise((resolve) => {
      resume = resolve;
      timer = setTimeout(resolve, ms);
    });

    async function cycle() {
      try {
        const { MeleeStage } = await import('../stage/stage.js');
        let index = 0;
        while (live) {
          const { enemy, backdrop } = scenes[index % scenes.length];
          const encounterAssets = await loadEncounter(enemy, backdrop);
          if (!live) break;
          stage = new MeleeStage(element, { encounterAssets });
          await stage.init();
          if (!live) break;
          element.dataset.scene = enemy;
          let battle = createBattle(++index, { encounter: encounterAssets.encounter, startDistance: 'mid' });
          stage.showState(battle);
          await pause(900);
          for (let turn = 0; live && turn < 2 && battle.phase === 'plan'; turn++) {
            const next = commitTurn(battle, STRATEGIES.greedy(battle));
            await stage.play(compileTurn(next.events, { reducedMotion: true }), { speed: 1.35 });
            if (!live) break;
            battle = next.state;
            stage.showState(battle);
          }
          if (!live) break;
          await pause(850);
          if (!live) break;
          stage.destroy();
          stage = null;
        }
      } catch {
        stage?.destroy();
        stage = null;
        delete element.dataset.scene;
      }
    }
    cycle();
    return () => {
      live = false;
      clearTimeout(timer);
      resume?.();
      stage?.destroy();
    };
  }, []);

  return <div ref={host} className="premiere-attract" aria-hidden="true" />;
}
