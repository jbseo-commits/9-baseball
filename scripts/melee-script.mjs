// 근딜 대본: 게임이 실제로 부르는 함수로 장면을 차례대로 이어, 화면에 나오는 순서와 화자 그대로 적는다.
// node scripts/melee-script.mjs [hero|liv] [ego|deck] [knock|water]  — 인자를 빼면 전부 이어서 적는다.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// 게임은 Vite가 JSON을 풀어 준다. 여기서는 노드에게 같은 일을 시킨다.
registerHooks({ load(url, context, next) {
  return url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + readFileSync(fileURLToPath(url), 'utf8') } : next(url, context);
} });
const { STORY_START, advanceStory, gateStoryScene, storyScene } = await import('../src/melee/campaign/gate-story.js');
const { egoExchange, egoOpening } = await import('../src/melee/campaign/ego-gate.js');
const { gatePassage } = await import('../src/melee/campaign/gate-passage.js');
const { ACT_GOALS, fallLines, journeyEnding } = await import('../src/melee/campaign/journey.js');
const { afterOrders, gateVoices } = await import('../src/melee/ui/order-dialogue.js');
const { bossCut, openingPage, regionCut, WORLD_INTRO } = await import('../src/melee/campaign/world-lore.js');

const NAME = { hero: '검은 검사', liv: '리브' };
const ECHOES = ['hurt', 'refused', 'held', 'trusted', 'heard'];
const round = (order, extra = {}) => ({ order, taken: 0, dealt: 0, sync: 0, decision: { refused: null, held: [], active: [], ...extra } });
const OUTCOMES = {
  liv: [['거절하고 맞음', [round('press', { refused: { reason: 'fear' } }), { ...round('press', { refused: { reason: 'fear' } }), taken: 6 }]],
    ['거절, 안 맞음', [round('press', { refused: { reason: 'fear' } })]], ['몰아쳐를 따름', [round('press', { held: ['hesitate'] })]],
    ['따랐지만 맞음', [{ ...round('press', { held: ['hesitate'] }), taken: 6 }]], ['맡긴다', [round('free', { active: ['hesitate'] })]],
    ['버텨, 머뭇거림', [round('hold', { active: ['hesitate'] })]]],
  hero: [['거절하고 맞음', [{ ...round('guard', { refused: { reason: 'scorn' } }), taken: 6 }]], ['오만으로 거절', [round('guard', { refused: { reason: 'scorn' } })]],
    ['굳혀를 따름', [round('guard', { held: ['bravado'] })]], ['따랐지만 맞음', [{ ...round('guard', { held: ['bravado'] }), taken: 6 }]],
    ['맡긴다', [round('free', { active: ['bravado'] })]], ['버텨, 자만', [round('hold', { active: ['bravado'] })]]],
};

export function playScript(fighter, mode, response) {
  const ego = mode === 'ego', out = [];
  const who = { fighter: NAME[fighter], yeon: '연', archer: '사수', voice: '문 안쪽 목소리', narrator: '', inner: '나(속말)' };
  const say = (speaker, text) => out.push((speaker ? `**${speaker}**: ` : '') + text.replace(/\n/g, ' ⏎ '));
  const scene = (s, note) => {
    out.push('', `### ${s.chapter ? s.chapter + ' · ' : ''}${s.title}${note ? ` (${note})` : ''}`);
    for (const [k, t] of s.lines ?? []) say(who[k] ?? k, t);
    const picks = s.actions?.map(a => a.label) ?? (s.action ? [s.action] : []);
    if (picks.length) out.push('> ' + picks.join(' / '));
  };
  out.push(`## ${NAME[fighter]} · ${ego ? '에고' : '덱빌딩'} · ${response === 'water' ? '물병' : '두드림'}`);
  WORLD_INTRO.forEach((_, i) => { const p = openingPage(i, ego); scene({ title: p.kicker, lines: p.lines.map(t => ['narrator', t]) }); });
  const open = ego ? egoOpening : storyScene;
  let state = STORY_START;
  for (const id of ['breathe', 'take', 'arrows', 'look-back', 'listen', response, 'latch', null]) { scene(open(state, fighter)); if (id) state = advanceStory(state, id, fighter); }
  if (ego) {
    const v = gateVoices[fighter];
    scene(egoExchange('face', state, fighter));
    for (const [note, key, speaker] of [['경고', 'grip', '나(속말)'], ['첫 대답', response, NAME[fighter]], ['같이 하자고 답함', 'together', NAME[fighter]], ['믿어도 되겠냐고 답함', 'trust', NAME[fighter]], ['바로 지시', 'skip', NAME[fighter]], ['다시 연습', 'retry', NAME[fighter]]]) scene({ title: note, lines: [[speaker, v[key]]] });
    out.push(`> ${v.offer} / 나를 믿어도 되겠어?`);
    for (const [note, rounds] of OUTCOMES[fighter]) scene({ title: `연습 뒤 · ${note}`, lines: [[NAME[fighter], afterOrders(fighter, rounds, response)]] });
    scene({ title: v.question, lines: [[NAME[fighter], v.memory]] });
    for (const echo of ECHOES) out.push('', `(${echo}) ` + egoExchange('ankle', state, fighter, echo).lines[0][1]);
    for (const step of ['wound', 'gap', 'ankle', 'secured', 'reunion', 'map']) scene(egoExchange(step, state, fighter, 'heard'));
  } else {
    for (let i = 0; i < 4; i++) scene(gateStoryScene(i, state, fighter));
    for (const i of [3, 4, 5]) scene(gateStoryScene(i, state, fighter, true));
  }
  for (let act = 0; act < 3; act++) {
    const g = ACT_GOALS[act], stop = { act, index: 0, region: { id: g.region, name: g.region, zone: g.region, worldLink: '' }, enemy: g.region + '-N01' };
    const r = regionCut(stop, null, fighter); scene({ title: `${act + 1}막 · ${r.goal.goal}`, lines: [...r.lines.map(t => ['narrator', t]), ['narrator', g.why], g.voice] });
    const boss = { act, index: 3, endOfAct: true, enemy: g.region + '-B01' };
    if (act === 0) for (const cut of gatePassage({ fighter, response, met: true, ego, echo: 'heard' })) scene({ ...cut, lines: [['narrator', cut.caption], ...cut.lines] });
    const b = bossCut(boss, null, fighter); scene({ title: b.kicker, lines: [['narrator', b.narration], [b.speaker, b.speech], ...(b.reply ? [b.reply.map(x => x ?? '')] : [])] });
    if (act === 0) for (const cut of gatePassage({ fighter, response, ego, released: true })) scene({ ...cut, lines: [['narrator', cut.caption], ...cut.lines] });
    scene({ title: '이긴 뒤', lines: [['narrator', g.won]] });
  }
  for (const act of [0, 1, 2]) { const f = fallLines(act, null, { fighter }); scene({ title: f.title, lines: [...f.lines.map(t => ['narrator', t]), [f.wake.who, f.wake.line]] }, `${act + 1}막에서 쓰러짐`); }
  for (const n of [1, 2, 3, 4]) { const e = journeyEnding(n, fighter); scene({ title: e.title, lines: [...e.lines.map(t => ['narrator', t]), ...Object.values(e.voices ?? {}).flat()] }, `${n}번째 완주`); }
  return out.join('\n') + '\n';
}

if (process.argv[1]?.endsWith('melee-script.mjs')) {
  const pick = (list, value) => list.includes(value) ? [value] : list;
  const [f, m, r] = process.argv.slice(2);
  console.log(pick(['liv', 'hero'], f).flatMap(a => pick(['ego', 'deck'], m).flatMap(b => pick(['knock', 'water'], r).map(c => playScript(a, b, c)))).join('\n'));
}
