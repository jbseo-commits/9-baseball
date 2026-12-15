'use strict';
// Compare two real DOM campaigns, each already checked against the engine by audit.py.
// Run after capturing the same 20 skills in folders a/ and b/.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.env.COMPARISON || 'artifacts/comparison');
const keys = process.argv.slice(2);
const read = (folder, file) => JSON.parse(fs.readFileSync(path.join(folder, file + '.json'), 'utf8'));
function inspect(side, key) {
  const folder = path.join(root, side, key);
  const s = read(folder, 'summary'), j = read(folder, 'journal'), { cues, frames } = read(folder, 'capture');
  const turn = cues.find(c => c.pose?.startsWith('hero-turn-'));
  const start = cues.find(c => c.flourish);
  const contact = cues.filter(c => c.type === 'contact' && c.t < turn.t).at(-1);
  const previous = cues.filter(c => c.actor === 'hero' && c.pose && c.t < turn.t).at(-1);
  const defeated = cues.find(c => c.pose === 'archer-down');
  const identity = key + '/' + side;
  assert.equal(j.errors.length, 0, identity);
  assert.equal(s.liveBodyCount, 9, identity);
  assert.equal(s.wins, 10, identity);
  assert.deepEqual(j.designed, j.observedPoses, identity);
  assert.ok(s.maxFootError >= 0 && s.maxFootError <= .51, identity);
  assert.notEqual(previous.pose, 'hero-ready', identity);
  // Live tapes include launches, but intentionally omit pattern assets.
  // verify.cjs separately checks the wind-ups on the complete script.
  const ordnance = cues.filter(c => c.type === 'ordnance' && !c.back);
  for (const shot of ordnance) assert.ok(cues.some(c => c.type === 'contact' && c.shot === shot.shot && c.t >= shot.t), identity);
  if (defeated) {
    assert.ok(!cues.some(c => c.pose === 'hero-ready' && c.t >= start.t), identity);
    assert.ok(cues.some(c => c.pose === 'hero-victory' && c.t > defeated.t), identity);
  }
  const nearest = t => frames.reduce((best, f, i) => Math.abs(f.t - t) < Math.abs(frames[best].t - t) ? i : best, 0);
  const framesAt = [contact.t, turn.t, start.t, start.t + .13, defeated ? defeated.t + .04 : start.t + .30].map(nearest);
  const hits = cues.filter(c => c.type === 'contact');
  const inputs = s.inputs;
  const watched = j.battles.flatMap(b => b.turns).filter(t => !t.skip && !t.skipped).length;
  return { side, key, seed: s.seed, name: s.skill, hand: s.hand, inputs, fight: s.fight, turn: s.turn,
    pose: s.pose, approach: previous.pose, effect: start.flourish, impact: start.t, defeated: defeated?.t ?? null,
    actual: s.actual, framesAt, duration: s.artifacts.live.duration, turns: s.turns, watched,
    activations: s.nativeMasteries.length, contacts: hits.length, foot: s.maxFootError };
}
const pairs = (keys.length ? keys : require('./workers.cjs').all).map(key => {
  const a = inspect('a', key), b = inspect('b', key);
  assert.equal(a.pose, b.pose, key);
  assert.notDeepEqual(a.inputs, b.inputs, key);
  const matched = a.seed === b.seed && a.fight === b.fight && a.turn === b.turn;
  if (matched) assert.deepEqual(a.hand, b.hand, key);
  return { key, matched, a, b };
});
const cases = pairs.flatMap(r => [r.a, r.b]);
const sum = k => cases.reduce((n, row) => n + row[k], 0);
const totals = { skills: pairs.length, runs: cases.length, fights: cases.length * 10, turns: sum('turns'), normal: sum('watched'),
  activations: sum('activations'), contacts: sum('contacts'), matched: pairs.filter(p => p.matched).length,
  defeats: cases.filter(r => r.defeated != null).length, maxFootError: Math.max(...cases.map(r => r.foot)) };
fs.writeFileSync(path.join(root, 'pairs.json'), JSON.stringify({ totals, pairs }, null, 2) + '\n');
console.log(totals);
