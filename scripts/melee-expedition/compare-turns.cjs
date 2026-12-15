'use strict';
// Compare normal-speed turns from two live.cjs runs, with no changes to the battle.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const [before, after, ...keys] = process.argv.slice(2);
if (!before || !after) throw Error('node compare-turns.cjs BEFORE AFTER [hero-1 ...]');
const targets = keys.length ? keys : ['hero', 'liv', 'karna', 'sera', 'ines'].flatMap(id =>
  [0, 1, 2, 3].map(n => id + '-' + n));
const load = (dir, key, name) => JSON.parse(fs.readFileSync(path.join(dir, key, name + '.json'), 'utf8'));
const tenth = n => Math.round(n * 10) / 10;

function observe(dir, key) {
  const c = load(dir, key, 'capture');
  assert.ok(c.frames.length && c.frames.every(f => f.dots?.length === 9), key + ': missing body zone');
  const contacts = c.cues.filter(q => q.type === 'contact');
  const hp = c.cues.filter(q => q.type === 'hp').map(q => [q.t, q.player, q.enemy]);
  const action = c.cues.find(q => q.flourish);
  const poses = c.cues.filter(q => q.type === 'pose' && q.actor === 'hero');
  const gaps = [];
  // Only measure poses held between two resolved projectiles. Brace timings
  // are on the scene clock. Wall time includes real frame and recording jitter.
  const stamp = f => c.cells[f.pose]?.sha256 ?? f.pose;
  for (let i = 1; i < contacts.length; i++) {
    const prev = contacts[i - 1], next = contacts[i];
    if (!prev.contactPose || !next.contactPose || prev.ground || next.ground) continue;
    const beats = poses.filter(q => q.t >= prev.t && q.t <= next.t);
    const samples = c.frames.filter(f => f.t >= prev.t && f.t < next.t);
    let peak = 0, wall = 0;
    for (let j = 1; j < beats.length; j++) {
      const prior = beats[j - 1];
      if (!/^hero-(?:ward|release|parry|guard|brace|liv|transfer)-/.test(prior.pose)) continue;
      peak = Math.max(peak, beats[j].t - prior.t);
    }
    const end = c.frames.find(f => f.t >= next.t);
    if (end) samples.push(end);
    let start = 0;
    for (let j = 1; j < samples.length; j++) {
      const prior = samples[start];
      if (stamp(prior) === stamp(samples[j]) && j !== samples.length - 1) continue;
      if (/^hero-(?:ward|release|parry|guard|brace|liv|transfer)-/.test(prior.pose)) {
        wall = Math.max(wall, samples[j].wall - prior.wall);
      }
      start = j;
    }
    gaps.push({ from: prev.zone, to: next.zone, start: prev.t, end: next.t,
      pauseMs: Math.round(peak * 1000), heldMs: tenth(wall), transitions: beats.filter(b => b.betweenShots).length });
  }

  const distinct = c.frames.filter((f, i, all) => f.pose.startsWith('hero-mastery-') && f.pose !== all[i - 1]?.pose);
  const strike = distinct.findIndex(f => f.pose === action.pose);
  assert.ok(strike >= 0, key + ': missing contact');
  let longest = 0;
  for (let i = strike + 1; i < distinct.length; i++) {
    const a = distinct[i - 1].edge.tips[0], b = distinct[i].edge.tips[0];
    longest = Math.max(longest, Math.hypot(a.x - b.x, a.y - b.y));
  }
  const s = load(dir, key, 'summary');
  const audio = load(dir, key, 'audio');
  const slash = audio.notes.find(e => e.id === 'slash' && e.mastery && Math.abs(e.t - action.t) <= .16);
  const leadMs = slash ? Math.round((action.t - slash.t) * 1000) : null;
  const main = audio.events.filter(e => e.id === 'hit' && Math.abs(e.scheduledWall - distinct[strike].wall) < 50);
  return {
    log: { seed: s.seed, inputs: s.inputs, hand: s.hand, actual: s.actual, hp,
      contacts: contacts.map(x => [x.t, x.kind, x.zone]), contactTime: action.t },
    data: { frames: c.frames.length, gaps, recoveryEdge: tenth(longest), leadMs, hitLayers: main.length },
  };
}

const rows = targets.map(key => {
  const a = observe(before, key), b = observe(after, key);
  assert.deepEqual(b.log, a.log, key + ': input, contact, HP or outcome changed');
  const beforeMax = Math.max(0, ...a.data.gaps.map(x => x.pauseMs));
  const afterMax = Math.max(0, ...b.data.gaps.map(x => x.pauseMs));
  console.log(key, beforeMax, afterMax, 'recovery', a.data.recoveryEdge, b.data.recoveryEdge,
    'swing', a.data.leadMs, b.data.leadMs, 'hits', a.data.hitLayers, b.data.hitLayers);
  return { key, before: a.data, after: b.data };
});
const report = { rows };
for (const side of ['before', 'after']) {
  const gaps = rows.flatMap(r => r[side].gaps);
  report[side] = { frames: rows.reduce((n, r) => n + r[side].frames, 0),
    pairs: gaps.length, over900: gaps.filter(g => g.pauseMs >= 900).length,
    stillOver900: gaps.filter(g => g.heldMs >= 900).length,
    longestMs: Math.max(0, ...gaps.map(g => g.pauseMs)), wallMax: Math.max(0, ...gaps.map(g => g.heldMs)),
    transitions: gaps.reduce((n, g) => n + g.transitions, 0) };
}
console.log(report.before, report.after);
fs.writeFileSync(path.join(after, keys.length ? 'compare-partial.json' : 'compare.json'), JSON.stringify(report, null, 2));
assert.equal(report.after.pairs, report.before.pairs, 'pair count changed');
assert.equal(report.after.over900, 0, 'long gap between consecutive guards');
assert.equal(report.after.stillOver900, 0, 'same defense drawing held for 900 ms or more');
