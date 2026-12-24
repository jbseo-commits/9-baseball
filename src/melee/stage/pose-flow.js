// 동작 잇기 (작가 확정 2026-12-24: 모든 덱의 연결 동작을 원본 영상처럼).
// 닿는 순간의 그림은 timeline.js가 정한 시각에 그대로 두고, 그 사이를 원본 영상의 그림으로 채운다.
// 영상의 그림은 모두 점이고, 비슷한 자세끼리 이어진다. 앞 자세에서 다음 자세까지 가장 덜 튀는 길을 고른다.
// 그림만 고른다: 피해, 시각, 부위, 화살의 자리는 건드리지 않는다.
import { frozenBefore } from './timeline.js';

export const STEP = 1 / 24; // 원본 영상의 한 장
const HELD = .075; // 막은 순간의 그림이 멈춘 화면이 풀린 뒤에도 머무는 시간
const REST = .4, LONG = .95; // 이보다 오래 비면 싸움 자세로 돌아와 쉰다
const NEAR = 110; // 길을 찾을 때 살펴보는 그림 수

const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** 그림 사이의 거리표. 반쪽만 담겨 있고 한 칸은 0~63이다 (scripts/melee-flow-ingest.py). */
function readDistances(text, n) {
  const table = new Float32Array(n * n);
  const level = Array.from(digits, (_, q) => (q / 63) ** 2 * 32);
  const code = new Map(Array.from(digits, (d, q) => [d, level[q]]));
  let at = 0;
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) table[i * n + j] = table[j * n + i] = code.get(text[at++]);
  return table;
}

export class PoseGraph {
  /** data: { v, trunk, flag, distances, cells: { reel, guard, wide }, dash, rest } */
  constructor(data) {
    const n = data.v.length;
    Object.assign(this, { n, v: data.v, trunk: data.trunk, flag: data.flag, cells: data.cells, dash: data.dash, rest: data.rest });
    this.d = readDistances(data.distances, n);
    this.after = data.v.map((v, i) => i + 1 < n && this.film(i + 1) === this.film(i) ? i + 1 : -1);
  }

  film(i) { return Math.floor(this.v[i] / 288); }
  distance(a, b) { return this.d[a * this.n + b]; }

  /** 한 그림에서 다음 그림으로 넘어가는 값. 영상 순서대로면 거의 없고, 다른 곳으로 뛰면 자세가 다를수록 크다. */
  step(a, b) {
    if (a === b) return .55;
    const gap = this.distance(a, b), pace = (gap / 7) ** 2 * .35;
    const order = this.film(a) === this.film(b) ? b - a : 9;
    const run = order === 1 ? 0 : order === 2 ? .12 : order === -1 ? .35 : order === -2 ? .6 : Infinity;
    // 이어질 그림과 견주어, 움직이던 방향이 이어지는 곳으로 옮겨 탄다
    let miss = gap;
    if (this.after[a] >= 0) miss = Math.min(miss, this.distance(this.after[a], b));
    if (b > 0 && this.after[b - 1] === b) miss = Math.min(miss, this.distance(a, b - 1));
    return Math.min(run, (miss / 3) ** 2 + .2) + pace;
  }

  /** a와 b 사이에 넣을 n장. cut: 베는 동작끼리는 칼 궤적과 뛰는 그림을 써도 된다. */
  path(a, b, n, { cut = false } = {}) {
    if (n < 1) return [];
    const near = i => Math.min(this.distance(a, i), this.distance(b, i), cut ? Infinity : this.distance(this.rest, i));
    const wild = i => { // 1: 불꽃이나 조각, 2: 떠 있음, 4: 칼 궤적
      const f = this.flag[i];
      if (i === a || i === b) return 0;
      return (f & 1 ? 6 : 0) + (f & 2 && !((this.flag[a] | this.flag[b]) & 2) ? 2.5 : 0) + (f & 4 && !cut ? 1.8 : 0)
        + (!cut && !this.film(i) && this.film(a) && this.film(b) ? .8 : 0);
    };
    const cost = i => (i === a || i === b ? 0 : near(i) * (cut ? .025 : .11) + wild(i));
    const all = Array.from({ length: this.n }, (_, i) => i);
    const pick = new Set(all.map(i => [cost(i), i]).sort((p, q) => p[0] - q[0]).slice(0, NEAR).map(p => p[1]));
    for (const end of [a, b]) for (let k = -6; k <= 6; k++) if (end + k >= 0 && end + k < this.n && this.film(end + k) === this.film(end) && !(this.flag[end + k] & 1)) pick.add(end + k);
    const list = [...pick], m = list.length, own = list.map(cost);
    const move = new Float32Array(m * m);
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) move[i * m + j] = this.step(list[i], list[j]) + own[j];
    let sum = list.map((i, j) => this.step(a, i) + own[j]);
    const back = [];
    for (let k = 1; k < n; k++) {
      const from = new Int16Array(m), next = new Array(m).fill(Infinity);
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
        const c = sum[i] + move[i * m + j];
        if (c < next[j]) { next[j] = c; from[j] = i; }
      }
      back.push(from); sum = next;
    }
    let j = 0, best = Infinity;
    list.forEach((i, k) => { const c = sum[k] + this.step(i, b); if (c < best) { best = c; j = k; } });
    const out = [list[j]];
    for (let k = back.length - 1; k >= 0; k--) { j = back[k][j]; out.push(list[j]); }
    return out.reverse();
  }

  /**
   * 그림마다 몸통을 둘 자리(발 기준점에서 칸 픽셀). 영상에서 이어진 그림은 영상 속 움직임을 그대로 따라
   * 딛은 발이 미끄러지지 않고, 어긋난 만큼은 끝까지 조금씩 나눠 맞춘다.
   */
  places(a, b, path, from, to) {
    const run = [];
    let x = from, last = a;
    for (const i of [...path, b]) {
      if (this.film(i) === this.film(last) && Math.abs(i - last) <= 2) x += this.trunk[i] - this.trunk[last];
      run.push(x); last = i;
    }
    const miss = to - run.pop();
    return run.map((p, k) => Math.round(p + miss * (k + 1) / (run.length + 1)));
  }
}

/** 이 자세의 그림 가운데 시각을 지켜야 하는 것: [첫 번째, 마지막 다음, 마지막 그림을 붙드는 시간, 베는 동작인가] */
export function fixedFrames(pose, count, span) {
  const p = pose.replace('hero-', '');
  if (/^(ward-\d|reel-wide-\d-contact)$/.test(p)) return [0, 1, HELD];
  if (/^(finisher|victory|down|rest|rise)|^reel-(finisher|chainSlam)/.test(p)) return [0, count, null, true];
  if (/^reel-whirl/.test(p)) return [1, Math.max(2, count - 1), .04, true];
  if (/^reel-.*-cut$/.test(p)) return [0, Math.min(4, Math.max(1, count - 1)), .05, true];
  if (/^reel-.*-wind$/.test(p)) return [count - 1, count, null, true];
  if (/counter/.test(p)) return [0, Math.max(1, count - 1), .05, true];
  if (/^brace-hit/.test(p)) return [0, 2, null];
  if (/^hit/.test(p)) return [0, 1, .13];
  if (/^(ready|idle)/.test(p) && span > .5) return 'rest';
  return null;
}

/** 빠르게 휘두르는 동안은 영상의 한 장씩 모두 보여 준다. 닿는 첫 그림은 그대로 둔다. */
function smooth(graph, out) {
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i], b = out[i + 1], mid = a.node + 1;
    if (!a.cut || !b.cut || b.node !== a.node + 2 || graph.film(a.node) !== graph.film(b.node) || graph.flag[mid] & 1) continue;
    if (a.t1 - a.t0 < .036 || b.t0 - a.t1 > .001) continue;
    const half = (a.t0 + a.t1) / 2;
    out.splice(i + 1, 0, { t0: half, t1: a.t1, node: mid, cut: true, order: a.order, mid: b });
    a.t1 = half;
  }
}

/**
 * 한 턴의 그림 순서. poses: [{ at, pose, fit, lead, hold }] (배우 시계), art: 전투에서 쓰는 인물 그림.
 * 돌려주는 조각은 { t0, t1, key } 이거나 { t0, t1, node } 이고, 그 사이의 빈틈은 fill()이 채운다.
 */
export function fixedPoses(art, graph, poses, end) {
  const keys = art.flowKeys, out = []; // art/flow.js가 더한 이름표
  let order = 0; // 몇 번째 자세 큐의 그림인가
  const add = (t0, t1, part) => out.push({ t0, t1: Math.max(t0, t1), order, ...part });
  const rest = (from, to) => {
    const clip = art.clip('hero-ready');
    for (let t = from; t < to - .001;) {
      const f = art.frameAt(clip, t), key = `${clip.row}:${f.i}`, until = Math.min(to, t + f.d);
      add(t, until, { key, node: keys.get(key), rest: true });
      t = until;
    }
  };
  poses.forEach((cue, n) => {
    order = n;
    const stop = poses[n + 1]?.at ?? end, span = stop - cue.at;
    if (/^hero-(dash|step-back)$/.test(cue.pose)) {
      const run = cue.pose === 'hero-dash' && span > .1 ? graph.dash : [];
      run.forEach((node, k) => add(cue.at + .03 + k * STEP, k + 1 < run.length ? cue.at + .03 + (k + 1) * STEP : Math.max(cue.at + .03 + k * STEP, stop - .05), { node, dash: true }));
      return;
    }
    const clip = art.clip(cue.pose);
    const fixed = fixedFrames(cue.pose, clip.frames.length, span);
    if (!fixed) return;
    if (fixed === 'rest') { rest(cue.at + Math.min(.3, span / 3), stop - (n + 1 < poses.length ? .25 : 0)); return; }
    const pace = cue.fit ? cue.fit / clip.total : 1, start = cue.lead == null ? cue.at : cue.at + cue.lead - clip.total;
    const [first, past, held, cut = false] = fixed;
    const sudden = /hit/.test(cue.pose); // 맞는 것은 미리 알 수 없다. 앞에서 몸을 숙이고 기다리지 않는다
    let t = start;
    clip.frames.forEach((f, k) => {
      const t0 = Math.max(cue.at, t), last = k === past - 1;
      t += f.d * pace;
      if (k < first || k >= past || t0 > stop || (t < cue.at)) return;
      const key = `${f.row ?? clip.row}:${f.i}`, node = keys.get(key);
      if (node == null) return; // 새 그림이 없는 자세는 앞뒤를 이어서 지나간다
      const until = last ? (held == null ? stop : Math.min(stop, t0 + Math.min(held, held === HELD ? held : f.d * pace))) : Math.min(stop, t);
      // 화면이 멈춘 동안 다음 자세가 정해져도, 닿은 그림은 잠깐 남는다
      add(t0, last && held === HELD ? t0 + HELD : until, { key, node, cut, ...(sudden && k === first && { sudden }) });
    });
  });
  for (let i = 0; i + 1 < out.length; i++) out[i].t1 = Math.min(out[i].t1, out[i + 1].t0);
  smooth(graph, out);
  const tail = out.at(-1);
  if (tail && end - tail.t1 > .25 && !tail.rest) rest(Math.min(end - .05, tail.t1 + REST), end);
  for (let i = out.length - 1; i > 0; i--) if (out[i].t0 - out[i - 1].t1 > LONG) {
    const from = out[i - 1].t1 + REST, to = out[i].t0 - REST, late = out.splice(i);
    rest(from, to); out.push(...late);
  }
  return out;
}

/** 화면에 낼 순서. 빈틈의 길은 그 시각이 되어야 찾는다: 막는 자세는 화살을 쏠 때 바뀔 수 있다. */
export class PoseFlow {
  constructor(art, graph, poses, end, start = null) {
    Object.assign(this, { art, graph, poses, end });
    this.fixed = fixedPoses(art, graph, poses, end);
    if (start && this.fixed[0]?.t0 > .1) this.fixed.unshift({ ...start, key: start.key?.startsWith('flow:') ? undefined : start.key, t0: 0, t1: .04 });
    this.gap = null;
    this.order = Infinity;
  }

  /** 이 자세 큐까지 왔다. 화면이 멈춘 동안은 배우 시계가 같아서, 닿은 그림과 다음 그림을 큐의 순서로 가른다. */
  arrive(cue) {
    const n = this.poses.findIndex(p => p.cue === cue);
    if (n >= 0) this.order = n;
  }

  /** 앞으로 나올 자세가 바뀌었다. 이미 보여 준 것은 두고 남은 길만 다시 찾는다. */
  revise(poses, t) {
    const shown = this.at(t);
    this.poses = poses;
    this.fixed = fixedPoses(this.art, this.graph, poses, this.end);
    const next = this.fixed.findIndex(f => f.t0 > t);
    this.gap = null;
    if (shown?.between && next >= 0) this.gap = this.fill({ node: shown.node, place: shown.place, t1: t, cut: false }, this.fixed[next]);
  }

  place(part) {
    if (part.place != null) return part.place;
    if (part.mid) return this.place(part.mid) + this.graph.trunk[part.node] - this.graph.trunk[part.mid.node];
    const pivot = part.key && this.art.flowPivots.get(part.key);
    return pivot == null ? this.graph.trunk[this.graph.rest] - 83 : this.graph.trunk[part.node] - pivot;
  }

  fill(a, b) {
    const n = Math.max(0, Math.round((b.t0 - a.t1) / STEP) - (a.key || a.dash ? 0 : 1));
    if (b.sudden) { // 싸움 자세로 돌아오다가 맞는다
      const { rest } = this.graph, place = this.place({ node: rest });
      const path = this.graph.path(a.node, rest, n);
      return { a, b, t0: a.t1, t1: b.t0, path, places: this.graph.places(a.node, rest, path, this.place(a), place) };
    }
    const cut = !!(a.cut && b.cut), path = this.graph.path(a.node, b.node, n, { cut });
    return { a, b, t0: a.t1, t1: b.t0, path, places: this.graph.places(a.node, b.node, path, this.place(a), this.place(b)) };
  }

  /** 이 시각의 그림: { key } 는 원래 그림, { node, place } 는 사이 그림. 정할 것이 없으면 null */
  at(t) {
    const { fixed } = this;
    if (this.gap && t >= this.gap.t0 && t < this.gap.t1) return this.between(this.gap, t);
    let i = fixed.length - 1;
    while (i >= 0 && (fixed[i].t0 > t + 1e-6 || (fixed[i].order > this.order && fixed[i].t0 > t - .02))) i--;
    if (i < 0) return null;
    const now = fixed[i], next = fixed[i + 1];
    if (t < now.t1 || t === now.t0 || !next) return next || t < now.t1 ? { key: now.key, node: now.node, place: this.place(now) } : null;
    this.gap = this.fill(now, next);
    return this.between(this.gap, t);
  }

  between({ a, path, places, t0, t1 }, t) {
    if (!path.length) return { key: a.key, node: a.node, place: this.place(a) };
    const k = Math.min(path.length - 1, Math.max(0, Math.floor((t - t0) / (t1 - t0) * path.length)));
    return { node: path[k], place: places[k], between: true };
  }
}

/** 턴 각본에서 주인공의 자세만, 배우 시계로. */
export function heroPoses(script, resolve) {
  const out = [];
  for (const c of script.cues) {
    if (c.type !== 'pose' || c.actor !== 'hero') continue;
    if (c.beat === 'keep' && out.at(-1)?.pose.startsWith(`hero-reel-${c.reel}-`)) continue;
    out.push({ cue: c, at: c.t - frozenBefore(script, c.t), pose: resolve(c), fit: c.fit, lead: c.lead });
  }
  return out;
}

/** 턴 밖에서 자세가 바뀔 때(카드를 고르는 동안) 짧게 이어 준다. */
export function glide(flow, from, to, t) {
  const gap = flow.graph.distance(from.node, to.node);
  if (gap < 2.2) return null;
  const n = gap > 6 ? 5 : 3, path = flow.graph.path(from.node, to.node, n);
  return { t0: t, t1: t + n * STEP, path, places: flow.graph.places(from.node, to.node, path, from.place, to.place) };
}
