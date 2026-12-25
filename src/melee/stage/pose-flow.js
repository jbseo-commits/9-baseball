// 동작 잇기 (작가 확정 2026-12-24: 모든 덱의 연결 동작을 원본 영상처럼).
// 닿는 순간의 그림은 timeline.js가 정한 시각에 그대로 두고, 그 사이를 원본 영상의 그림으로 채운다.
// 영상의 그림은 모두 점이고, 비슷한 자세끼리 이어진다. 앞 자세에서 다음 자세까지 가장 덜 튀는 길을 고른다.
// 그림만 고른다: 피해, 시각, 부위, 화살의 자리는 건드리지 않는다.
import { frozenBefore } from './timeline.js';

export const STEP = 1 / 24; // 원본 영상의 한 장
const HELD = .075; // 막은 순간의 그림이 멈춘 화면이 풀린 뒤에도 머무는 시간
const REST = .4, LONG = .95; // 이보다 오래 비면 싸움 자세로 돌아와 쉰다
const NEAR = 120; // 길을 찾을 때 살펴보는 장 수. 앞뒤로 이어지는 장은 따로 더한다
const ROAM = 26; // 사이 동작에서 몸이 벗어나도 되는 칸 픽셀
export const REST_PACE = .7; // 쉬는 숨은 원본보다 느리게. 1초에 한 번씩 들썩이면 떠는 것처럼 보인다
const HOP = 1.1; // 다른 구간으로 옮겨 타는 기본값
const FILM = 288; // 영상 하나의 장 수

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
  /**
   * data: { film, trunk, flag, distances, cells, dash, idle }
   * 점은 영상의 한 장이다(24fps). 다음 장으로 가면 원본의 속도와 작은 움직임이 그대로 나온다.
   * film은 장 -> 그림 번호(없으면 -1). 두 장이 같은 그림을 쓰기도 한다.
   */
  constructor(data) {
    Object.assign(this, { film: data.film, trunk: data.trunk, flag: data.flag, cells: data.cells, dash: data.dash, idle: data.idle });
    this.n = data.trunk.length;
    this.d = readDistances(data.distances, this.n);
    this.all = data.film.flatMap((node, v) => node < 0 ? [] : [v]);
    this.rest = data.idle[0];
    this.still = new Map();
    this.stuck = data.film.map(() => 0); // 원본에서 같은 그림이 몇 장째인가
    for (let v = 1; v < data.film.length; v++) if (v % FILM && data.film[v] === data.film[v - 1]) this.stuck[v] = this.stuck[v - 1] + 1;
  }

  reel(v) { return Math.floor(v / FILM); }
  has(v) { return v >= 0 && v < this.film.length && this.film[v] >= 0; }
  distance(a, b) { return this.d[this.film[a] * this.n + this.film[b]]; }
  body(v) { return this.trunk[this.film[v]]; }
  marks(v) { return this.flag[this.film[v]]; }

  /** 한 장에서 다음 장으로 넘어가는 값. 원본 순서대로면 거의 없고, 다른 곳으로 뛰면 자세가 다를수록 크다. */
  step(a, b) {
    const order = this.reel(a) === this.reel(b) ? b - a : 9, gap = this.distance(a, b), pace = (gap / 7) ** 2 * .35;
    if (order !== 1 && this.film[a] === this.film[b]) return 1; // 제자리에 굳는 것
    // 원본도 같은 그림을 두 장씩 쓴다. 다만 오래 멈춘 구간에 머물러 있지는 않게 조금씩 값을 매긴다
    if (order === 1) return this.film[a] === this.film[b] ? (this.stuck[b] > 3 ? .8 : .2) : pace * .3;
    if (order <= 0 && order > -16) return 3 + pace; // 방금 본 곳으로 되돌아가면 부들부들 떨려 보인다
    const run = order === 2 ? .3 : order === 3 ? .5 : Infinity;
    // 이어질 장과 견주어, 움직이던 방향이 이어지는 곳으로 옮겨 탄다
    let miss = gap;
    if (this.has(a + 2) && this.reel(a + 2) === this.reel(a)) miss = Math.min(miss, this.distance(a + 2, b));
    if (this.has(b - 2) && this.reel(b - 2) === this.reel(b)) miss = Math.min(miss, this.distance(a, b - 2));
    // 옮겨 타는 값이 비싸야 원본 한 구간을 길게 탄다
    return Math.min(run, (miss / 3) ** 2 + HOP) + pace;
  }

  /** a와 b 사이에 넣을 n장. cut: 베는 동작끼리는 칼 궤적과 뛰는 그림을 써도 된다. */
  path(a, b, n, { cut = false } = {}) {
    if (n < 1) return [];
    const near = i => Math.min(this.distance(a, i), this.distance(b, i), cut ? Infinity : this.distance(this.rest, i));
    const wild = i => { // 1: 불꽃이나 조각, 2: 떠 있음, 4: 칼 궤적
      const f = this.marks(i);
      return (f & 1 ? 6 : 0) + (f & 2 && !((this.marks(a) | this.marks(b)) & 2) ? 2.5 : 0) + (f & 4 && !cut ? 1.8 : 0)
        + (!cut && !this.reel(i) && this.reel(a) && this.reel(b) ? .8 : 0)
        + (this.reel(i) > 2 && this.reel(i) !== this.reel(a) && this.reel(i) !== this.reel(b) ? 2 : 0); // 따로 받은 동작은 제 카드에서만
    };
    const cost = i => (this.film[i] === this.film[a] || this.film[i] === this.film[b] ? 0 : near(i) * (cut ? .025 : .11) + wild(i));
    const pick = new Set(this.all.map(i => [cost(i), i]).sort((p, q) => p[0] - q[0]).slice(0, NEAR).map(p => p[1]));
    const join = v => { if (this.has(v) && !(this.marks(v) & 1)) pick.add(v); };
    for (let k = 0; k <= Math.min(18, n + 4); k++) {
      if (this.reel(a + k) === this.reel(a)) join(a + k);
      if (b >= k && this.reel(b - k) === this.reel(b)) join(b - k);
    }
    pick.add(a).add(b);
    const list = [...pick], m = list.length, own = list.map(cost);
    const move = new Float32Array(m * m);
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) move[i * m + j] = this.step(list[i], list[j]) + own[j];
    let sum = Float64Array.from(list, (i, j) => this.step(a, i) + own[j]);
    const back = [];
    for (let k = 1; k < n; k++) {
      const from = new Int16Array(m), next = new Float64Array(m).fill(Infinity);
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
   * 멈춰 버티는 동안 보일 장들. 그 순간부터 원본을 계속 틀되, 자세가 달라지기 전까지만 갔다가 되돌아온다.
   * 원본도 가만히 있으면 빈 목록이다.
   */
  linger(v) {
    if (this.still.has(v)) return this.still.get(v);
    const run = [v];
    for (let k = 1; k <= 20; k++) {
      if (!this.has(v + k) || this.reel(v + k) !== this.reel(v) || this.marks(v + k) & ~this.marks(v) || this.distance(v, v + k) > 2.6) break;
      run.push(v + k);
    }
    // 몇 장 안 되는 움직임을 앞뒤로 돌리면 떨려 보인다. 충분히 길 때만 튼다
    const out = new Set(run.map(i => this.film[i])).size < 6 ? [] : [...run, ...run.slice(1, -1).reverse()];
    this.still.set(v, out);
    return out;
  }

  /**
   * 그림마다 몸통을 둘 자리(발 기준점에서 칸 픽셀). 영상에서 이어진 그림은 영상 속 움직임을 그대로 따라
   * 딛은 발이 미끄러지지 않고, 어긋난 만큼은 끝까지 조금씩 나눠 맞춘다.
   */
  places(a, b, path, from, to) {
    const count = path.length + 1, line = k => from + (to - from) * (k + 1) / count;
    // 영상 한 구간을 타는 동안 칸은 움직이지 않는다: 딛은 발이 떨리지 않는다. 다른 구간으로 옮겨 탈 때는 몸통을 잇는다
    const run = [];
    let x = from, last = a;
    for (const v of [...path, b]) {
      if (this.reel(v) === this.reel(last) && v > last && v - last <= 3) x += this.body(v) - this.body(last);
      run.push(x); last = v;
    }
    const miss = to - run.pop(); // 어긋난 만큼은 처음부터 끝까지 한 방향으로 조금씩
    const away = run.map((p, k) => p + miss * (k + 1) / count - line(k));
    const far = Math.max(1, ...away.map(d => Math.abs(d) / ROAM)); // 싸우는 자리에서 너무 멀어지지 않는다
    return away.map((d, k) => Math.round(line(k) + d / far));
  }
}

/** 이 자세의 그림 가운데 시각을 지켜야 하는 것: [첫 번째, 마지막 다음, 마지막 그림을 붙드는 시간, 베는 동작인가] */
export function fixedFrames(pose, count, span) {
  const p = pose.replace('hero-', '');
  if (/^(ward-\d|reel-wide-\d-contact)$/.test(p)) return [0, 1, HELD];
  if (/^(finisher|victory|raise|down|rest|rise)|^reel-(finisher|chainSlam)/.test(p)) return [0, count, null, true];
  if (/^reel-whirl/.test(p)) return [1, Math.max(2, count - 1), .04, true];
  if (/^reel-.*-cut$/.test(p)) return [0, Math.min(4, Math.max(1, count - 1)), .05, true];
  if (/^reel-.*-wind(-quick)?$/.test(p)) return [count - 1, count, null, true];
  if (/counter/.test(p)) return [0, Math.max(1, count - 1), .05, true];
  if (/^brace-hit/.test(p)) return [0, 2, null];
  if (/^hit/.test(p)) return [0, 1, .13];
  if (/^(ready|idle)/.test(p) && span > .5) return 'rest';
  return null;
}

/** 빠르게 휘두르는 동안은 영상의 한 장씩 모두 보여 준다. 닿는 첫 그림은 그대로 둔다. */
function smooth(graph, out) {
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i], b = out[i + 1], span = a.t1 - a.t0;
    if (!a.cut || !b.cut || b.v - a.v < 2 || b.v - a.v > 4 || graph.reel(a.v) !== graph.reel(b.v) || b.t0 - a.t1 > .001) continue;
    const between = [];
    for (let v = a.v + 1; v < b.v; v++) {
      if (graph.has(v) && !(graph.marks(v) & 1) && graph.film[v] !== graph.film[between.at(-1) ?? a.v] && graph.film[v] !== graph.film[b.v]) between.push(v);
    }
    const n = between.length + 1;
    if (n < 2 || span / n < .015) continue;
    out.splice(i + 1, 0, ...between.map((v, k) => ({ t0: a.t0 + span * (k + 1) / n, t1: a.t0 + span * (k + 2) / n, v, cut: true, order: a.order, mid: b })));
    a.t1 = a.t0 + span / n;
  }
}

/**
 * 한 턴의 그림 순서. poses: [{ at, pose, fit, lead, hold }] (배우 시계), art: 전투에서 쓰는 인물 그림.
 * 돌려주는 조각은 { t0, t1, key, v } 이거나 { t0, t1, v } 이고, 그 사이의 빈틈은 fill()이 채운다.
 */
export function fixedPoses(art, graph, poses, end) {
  const keys = art.flowKeys, out = []; // art/flow.js가 더한 이름표
  let order = 0; // 몇 번째 자세 큐의 그림인가
  const add = (t0, t1, part) => out.push({ t0, t1: Math.max(t0, t1), order, ...part });
  const rest = (from, to) => {
    if (to - from > .02) add(from, to, { v: graph.idle[0], rest: true, loop: graph.idle });
  };
  poses.forEach((cue, n) => {
    order = n;
    const stop = poses[n + 1]?.at ?? end, span = stop - cue.at;
    if (/^hero-(dash|step-back)$/.test(cue.pose) && art.clip(cue.pose).row !== 'flow') {
      const run = cue.pose === 'hero-dash' && span > .1 ? graph.dash : [];
      run.forEach((v, k) => add(cue.at + .03 + k * STEP, k + 1 < run.length ? cue.at + .03 + (k + 1) * STEP : Math.max(cue.at + .03 + k * STEP, stop - .05), { v, dash: true }));
      return;
    }
    const clip = art.clip(cue.pose);
    // 따로 받은 동작 영상(art/film-moves.js)은 적어 둔 순서를 그대로 지킨다
    const fixed = clip.row === 'flow' ? [0, clip.frames.length, null, true] : fixedFrames(cue.pose, clip.frames.length, span);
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
      const key = `${f.row ?? clip.row}:${f.i}`, v = keys.get(key);
      if (v == null) return; // 새 그림이 없는 자세는 앞뒤를 이어서 지나간다
      const until = last ? (held == null ? stop : Math.min(stop, t0 + Math.min(held, held === HELD ? held : f.d * pace))) : Math.min(stop, t);
      // 화면이 멈춘 동안 다음 자세가 정해져도, 닿은 그림은 잠깐 남는다
      add(t0, last && held === HELD ? t0 + HELD : until, { key, v, cut, ...(last && until - t0 > .16 && !cue.fit && { loop: graph.linger(v) }), ...(sudden && k === first && { sudden }) });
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
    if (shown?.between && next >= 0) this.gap = this.fill({ v: shown.v, place: shown.place, t1: t, cut: false }, this.fixed[next]);
  }

  place(part) {
    if (part.place != null) return part.place;
    if (part.mid) return this.place(part.mid) + this.graph.body(part.v) - this.graph.body(part.mid.v);
    const pivot = part.key && this.art.flowPivots.get(part.key);
    return pivot == null ? this.graph.body(part.rest ? part.v : this.graph.rest) - 83 : this.graph.body(part.v) - pivot;
  }

  fill(a, b) {
    const n = Math.max(0, Math.round((b.t0 - a.t1) / STEP) - (a.key || a.dash ? 0 : 1));
    if (b.sudden) { // 싸움 자세로 돌아오다가 맞는다
      const { rest } = this.graph, place = this.place({ v: rest, rest: true });
      const path = this.graph.path(a.v, rest, n);
      return { a, b, t0: a.t1, t1: b.t0, path, places: this.graph.places(a.v, rest, path, this.place(a), place) };
    }
    const cut = !!(a.cut && b.cut), path = this.graph.path(a.v, b.v, n, { cut });
    return { a, b, t0: a.t1, t1: b.t0, path, places: this.graph.places(a.v, b.v, path, this.place(a), this.place(b)) };
  }

  /** 이 시각의 그림: { key } 는 원래 그림, key가 없으면 영상의 장 v. 정할 것이 없으면 null */
  at(t) {
    const { fixed } = this;
    if (this.gap && t >= this.gap.t0 && t < this.gap.t1) return this.between(this.gap, t);
    let i = fixed.length - 1;
    while (i >= 0 && (fixed[i].t0 > t + 1e-6 || (fixed[i].order > this.order && fixed[i].t0 > t - .02))) i--;
    if (i < 0) return null;
    const now = fixed[i], next = fixed[i + 1];
    if (t < now.t1 || t === now.t0) return this.hold(now, t - now.t0);
    if (!next) return null;
    this.gap = this.fill(now, next);
    return this.between(this.gap, t);
  }

  /** 정해 둔 그림. 오래 머물면 그 자리에서 원본을 계속 튼다. */
  hold(part, age) {
    const place = this.place(part);
    return playLoop(this.graph, part.loop, part.v, part.rest ? age * REST_PACE : age - .1, place) ?? { key: part.key, v: part.v, place };
  }

  between({ a, path, places, t0, t1 }, t) {
    if (!path.length) return this.hold(a, 0);
    const k = Math.min(path.length - 1, Math.max(0, Math.floor((t - t0) / (t1 - t0) * path.length)));
    return { v: path[k], place: places[k], between: true };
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

/** 멈춘 자세의 장들을 원본 속도로 튼다. 아직 첫 그림이면 null */
export function playLoop(graph, loop, v, age, place) {
  if (!loop?.length || age < 0) return null;
  const now = loop[Math.floor(age / STEP) % loop.length];
  return now === v ? null : { v: now, place: place + graph.body(now) - graph.body(v) };
}

/** 턴 밖에서 자세가 바뀔 때(카드를 고르는 동안) 짧게 이어 준다. */
export function glide(flow, from, to, t) {
  const gap = flow.graph.distance(from.v, to.v);
  if (gap < 2.2) return null;
  const n = gap > 6 ? 5 : 3, path = flow.graph.path(from.v, to.v, n);
  return { t0: t, t1: t + n * STEP, path, places: flow.graph.places(from.v, to.v, path, from.place, to.place) };
}
