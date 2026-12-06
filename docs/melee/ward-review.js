import { ZONES, createBattle } from '../../src/melee/engine/index.js';
import { MeleeStage } from '../../src/melee/stage/stage.js';
import { compileTurn } from '../../src/melee/stage/timeline.js';
import { WARD_FIGHTERS } from './ward-review-art.js';

const el = (id) => document.getElementById(id);
const actor = el('actor');
const play = el('play');
const skip = el('skip');
const status = el('status');
const DEFAULT = [0, 8, 1, 6, 2, 7, 3, 5, 4];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let order = DEFAULT.slice();
let stage;
let busy = false;
let loaded = false;

for (const [id, art] of Object.entries(WARD_FIGHTERS)) {
  actor.add(new Option(art.data.name ?? '검은 검사', id));
}
const initial = new URLSearchParams(location.search).get('actor');
if (Object.hasOwn(WARD_FIGHTERS, initial)) actor.value = initial;

const controls = ZONES.map((zone) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = zone.short;
  button.setAttribute('aria-label', zone.name);
  button.addEventListener('click', () => {
    order.push(zone.id);
    update();
  });
  el('zones').append(button);
  return button;
});

function update() {
  el('queue').value = order.map((zone) => ZONES[zone].short).join(' → ');
  actor.disabled = busy;
  play.disabled = busy || !loaded || order.length === 0;
  skip.disabled = !stage?.script;
  for (const button of controls) button.disabled = busy || order.length >= 9;
  el('clear').disabled = busy || order.length === 0;
  el('all').disabled = busy;
  el('mode').disabled = busy;
}

async function loadActor() {
  busy = true;
  loaded = false;
  update();
  stage?.destroy();
  stage = new MeleeStage(el('stage'), { heroArt: WARD_FIGHTERS[actor.value], reducedMotion });
  try {
    await stage.init();
    stage.showState(createBattle(9, { startDistance: 'mid' }));
    loaded = true;
    status.textContent = '';
  } catch (error) {
    status.textContent = `검수 화면을 불러오지 못했습니다. ${error.message}`;
  } finally {
    busy = false;
    update();
  }
}

el('clear').addEventListener('click', () => { order = []; update(); });
el('all').addEventListener('click', () => { order = DEFAULT.slice(); update(); });
actor.addEventListener('change', loadActor);
skip.addEventListener('click', () => stage?.skip());
play.addEventListener('click', async () => {
  busy = true;
  const mixed = el('mode').value === 'mixed';
  const shots = order.map((zone, index) => {
    const parry = mixed && index % 3 === 1;
    return {
      type: 'shot', zone, index, kind: parry ? 'parry' : 'guard', profile: index % 2 ? 'drop' : 'rush',
      red: false, precise: parry, covered: true, playerDamage: 0,
      enemyDamage: parry ? 6 : 0, playerHp: 100, enemyHp: 120,
    };
  });
  const script = compileTurn([
    { type: 'volley', distance: 'mid', shots: shots.length }, ...shots, { type: 'turn' },
  ], { reducedMotion });
  const finished = stage.play(script);
  update();
  await finished;
  busy = false;
  update();
});

loadActor();
