#!/usr/bin/env node
// GitHub Pages hosts one site per repository, so every deploy replaces the whole site. This script lets each
// deploy carry the other branches' previews forward: it restores, into `<site>/previews/<safe-branch>/`, the
// latest preview artifact of every live ag/ · codex/ · claude/ branch, newest first, within a count and size
// budget, and writes the preview index. If a selected preview cannot be restored or validated, the
// workflow keeps the published site in place.
//
// Artifacts it reads:
//   pages-preview-<safe>  — the built preview of one branch (uploaded by the preview job, kept 14 days)
//   github-pages          — a whole deployed site (kept 1 day); only used as a bridge for branches that last
//                           deployed with the old single-preview workflow (their preview sits in previews/<safe>/)
// Only artifacts made by this workflow on a push (or manual run) of this repository's own branch are used: a fork's
// pull_request run can upload an artifact of any name, and what is restored is published on the shared Pages origin.
//
// Env: GITHUB_REPOSITORY, GITHUB_TOKEN, SITE_DIR (the site being deployed), CURRENT_SAFE (the branch built in
// this run, already in place; empty on main), MAX_PREVIEWS (12), MAX_AGE_DAYS (14), SITE_BUDGET_MB (900),
// DRY_RUN=1 (list the choice, download nothing).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const PREVIEW_BRANCH = /^(ag|codex|claude)\//;
export const PREVIEW_ARTIFACT = 'pages-preview-';
export const WORKFLOW_PATH = '.github/workflows/deploy-pages.yml';

/** The directory name a branch's preview lives under (same rule as the workflow). */
export const safeName = (branch) => branch.replace(/[^A-Za-z0-9._-]+/g, '-');

/**
 * Which previews to restore. Pure: `branches` are live branch names, `artifacts` the repository's artifacts as
 * the REST API lists them. An artifact counts only if a run of this repository's own branch made it, and a preview
 * artifact only under that branch's name. Per branch the newer of its own newest preview artifact and its newest
 * bridge site artifact wins; a site artifact from a run that also uploaded a preview (the new workflow) is never a
 * bridge. Newest first, capped.
 */
export function selectPreviews(branches, artifacts, { now = Date.now(), maxAgeDays = 14, maxPreviews = 12, current = '' } = {}) {
  const live = new Map();
  for (const b of branches) if (PREVIEW_BRANCH.test(b)) live.set(safeName(b), b);
  const oldest = now - maxAgeDays * 86400e3;
  const previewRuns = new Set(artifacts.filter((a) => a.name.startsWith(PREVIEW_ARTIFACT)).map((a) => a.workflow_run?.id));
  const newest = { preview: new Map(), site: new Map() };
  for (const a of artifacts) {
    const run = a.workflow_run;
    if (a.expired || !(Date.parse(a.created_at) >= oldest)) continue;
    if (!run || run.repository_id == null || run.head_repository_id !== run.repository_id || !PREVIEW_BRANCH.test(run.head_branch ?? '')) continue;
    const safe = safeName(run.head_branch);
    let kind;
    if (a.name === PREVIEW_ARTIFACT + safe) kind = 'preview';
    else if (a.name === 'github-pages' && !previewRuns.has(run.id)) kind = 'site';
    else continue;
    if (live.get(safe) !== run.head_branch || safe === current) continue;
    const prev = newest[kind].get(safe);
    if (!prev || Date.parse(a.created_at) > Date.parse(prev.created_at)) newest[kind].set(safe, a);
  }
  const out = [];
  for (const [safe, branch] of live) {
    const p = newest.preview.get(safe), s = newest.site.get(safe);
    const pick = p && (!s || Date.parse(s.created_at) <= Date.parse(p.created_at)) ? { ...p, kind: 'preview' } : s ? { ...s, kind: 'site' } : null;
    if (pick) out.push({ ...pick, safe, branch });
  }
  return out.sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at)).slice(0, maxPreviews);
}

export async function selectTrustedPreviews(branches, artifacts, opts, verify) {
  const accepted = new Set();
  const excluded = new Set();
  for (;;) {
    const chosen = selectPreviews(branches, artifacts.filter((a) => !excluded.has(a.workflow_run?.id)), opts);
    let changed = false;
    for (const artifact of chosen) {
      const id = artifact.workflow_run.id;
      if (accepted.has(id)) continue;
      if (await verify(artifact)) {
        accepted.add(id);
      } else {
        console.log(`  ignored ${artifact.name} from a different workflow or event (run ${id})`);
        excluded.add(id);
        changed = true;
      }
    }
    if (!changed) return chosen;
  }
}

/** The preview index page: every preview on the site, newest first. */
export function indexHtml(entries) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const rows = entries.map((e) => `<li><a style="color:#7dd3fc" href="./${esc(e.safe)}/">${esc(e.branch)}</a> <small style="color:#94a3b8">${esc(e.updated.slice(0, 16).replace('T', ' '))} UTC</small></li>`).join('');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>9 Baseball Preview</title>`
    + `<body style="font-family:system-ui;background:#071018;color:#fff;padding:24px;line-height:1.7"><h1>9 Baseball branch previews</h1>`
    + `<p style="color:#94a3b8">A preview stays up while its branch exists and was pushed in the last 14 days (newest ${entries.length} shown).</p>`
    + `<ul>${rows}</ul><p><a style="color:#94a3b8" href="/9-baseball/">Production main</a></p></body>\n`;
}

const dirBytes = (dir) => {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? dirBytes(p) : e.isFile() ? fs.statSync(p).size : 0;
  }
  return n;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One REST call, retried on network errors, 5xx and rate limits. */
async function api(route, token, tries = 3) {
  let last;
  for (let i = 1; i <= tries; i++) {
    if (i > 1) await sleep(3000 * (i - 1));
    let res;
    try {
      res = await fetch(`https://api.github.com/${route}`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' }, signal: AbortSignal.timeout(30e3) });
    } catch (e) { last = e; continue; }
    if (res.ok) return res.json();
    last = new Error(`${route}: HTTP ${res.status}`);
    if (res.status < 500 && res.status !== 403 && res.status !== 429) break;
  }
  throw last;
}

async function listAll(route, key, token, maxPages = 10) {
  const out = [];
  for (let page = 1; page <= maxPages; page++) {
    const sep = route.includes('?') ? '&' : '?';
    const body = await api(`${route}${sep}per_page=100&page=${page}`, token);
    const items = key ? body[key] : body;
    out.push(...items);
    if (items.length < 100) return out;
  }
  throw new Error(`incomplete GitHub listing after ${maxPages} pages: ${route}`);
}

/** Download an artifact zip: the API answers with a redirect to storage, which must not receive the token. */
async function download(repo, id, token, file) {
  const signal = AbortSignal.timeout(10 * 60e3);
  const first = await fetch(`https://api.github.com/repos/${repo}/actions/artifacts/${id}/zip`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' }, redirect: 'manual', signal });
  const res = first.status >= 300 && first.status < 400 ? await fetch(first.headers.get('location'), { signal }) : first;
  if (!res.ok) throw new Error(`artifact ${id}: HTTP ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

/** Replace `dest` with a copy of `src`, leaving out symbolic links. */
export function copyWithoutLinks(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, filter: (from) => !fs.lstatSync(from).isSymbolicLink() });
}

/** Is this artifact's run this workflow on a push or manual run? (Same-repository workflows can upload too.) */
async function verifyRun(repo, a, token) {
  const run = await api(`repos/${repo}/actions/runs/${a.workflow_run.id}`, token);
  return run.path === WORKFLOW_PATH && ['push', 'workflow_dispatch'].includes(run.event);
}

/**
 * Unpack one chosen artifact into `dest`. A bridge site artifact contributes only its previews/<safe>/ folder.
 * Symbolic links are left out: the Pages upload dereferences links, which would publish files from the runner.
 */
export function unpack(a, zip, dest, work) {
  const tmp = fs.mkdtempSync(path.join(work, 'x-'));
  try {
    execFileSync('unzip', ['-q', zip, '-d', tmp]);
    let src = tmp;
    if (a.kind === 'site') {
      const tar = path.join(tmp, 'artifact.tar');
      const out = path.join(tmp, 'site');
      fs.mkdirSync(out);
      let ok = false;
      for (const member of [`./previews/${a.safe}`, `previews/${a.safe}`]) {
        try { execFileSync('tar', ['-xf', tar, '-C', out, member], { stdio: 'ignore' }); ok = true; break; } catch { /* try the other spelling */ }
      }
      if (!ok) throw new Error(`no previews/${a.safe} in the site artifact`);
      src = path.join(out, 'previews', a.safe);
    }
    if (fs.lstatSync(src).isSymbolicLink() || !fs.existsSync(path.join(src, 'index.html'))) throw new Error('no index.html');
    copyWithoutLinks(src, dest);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Check a Vite melee build's local module graph without executing the archived code. */
export function validateMeleePreview(directory, safe, project) {
  const entry = path.join(directory, 'melee.html');
  if (!fs.existsSync(entry)) return;
  const base = new URL(`/${project}/previews/${safe}/`, 'https://preview.invalid');
  const html = fs.readFileSync(entry, 'utf8');
  const entries = [...html.matchAll(/<script\b[^>]*>/gi)]
    .filter(([tag]) => /\stype=["']module["']/i.test(tag))
    .map(([tag]) => tag.match(/\ssrc=["']([^"']+)["']/i)?.[1]).filter(Boolean);
  if (!entries.length) throw new Error(`${safe}/melee.html has no module entry`);
  const stylesAndPreloads = [...html.matchAll(/<link\b[^>]*>/gi)]
    .filter(([tag]) => /\srel=["'](?:modulepreload|stylesheet)["']/i.test(tag))
    .map(([tag]) => tag.match(/\shref=["']([^"']+)["']/i)?.[1]).filter(Boolean);
  const visited = new Set();

  function check(ref, from) {
    const url = new URL(ref, from);
    if (url.origin !== base.origin || visited.has(url.pathname)) return;
    if (!url.pathname.startsWith(base.pathname)) throw new Error(`${safe} refers outside its preview: ${url.pathname}`);
    visited.add(url.pathname);
    const relative = decodeURIComponent(url.pathname.slice(base.pathname.length));
    const file = path.resolve(directory, relative);
    if (!file.startsWith(path.resolve(directory) + path.sep)) throw new Error(`${safe} refers outside its preview: ${url.pathname}`);
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.size === 0) throw new Error(`${safe} is missing or has an empty ${relative}`);
    if (!url.pathname.endsWith('.js')) return;
    const source = fs.readFileSync(file, 'utf8');
    for (const [, , target] of source.matchAll(/\b(?:import\s*\(\s*|import\s*|from\s*)(["'])((?:\.{1,2}\/|\/)[^"'\s]+\.js(?:[?#][^"'\s]*)?)\1/g)) {
      check(target, url);
    }
    const preload = source.match(/__vite__mapDeps[^;]*?\.f=\[([^\]]*)\]/)?.[1] ?? '';
    for (const [, , target] of preload.matchAll(/(["'])([^"']+\.(?:js|css))\1/g)) check(target, base);
  }

  for (const entry of [...entries, ...stylesAndPreloads]) check(entry, base);
}

/** Assemble validated previews; the caller publishes only after this function succeeds. */
export async function restorePreviews(site, chosen, { project, budget, current, currentBranch, readArtifact }) {
  const entries = [];
  const prevDir = path.join(site, 'previews');
  if (current) {
    const directory = path.join(prevDir, current);
    if (!fs.existsSync(path.join(directory, 'index.html'))) throw new Error(`missing current preview ${current}`);
    validateMeleePreview(directory, current, project);
    entries.push({ safe: current, branch: currentBranch || current, updated: new Date().toISOString() });
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'previews-'));
  const staged = [];
  let used = dirBytes(site);
  try {
    for (const artifact of chosen) {
      const directory = path.join(work, artifact.safe);
      const zip = path.join(work, `${artifact.id}.zip`);
      try {
        await readArtifact(artifact, zip);
        unpack(artifact, zip, directory, work);
        validateMeleePreview(directory, artifact.safe, project);
      } catch (error) {
        throw new Error(`unable to restore ${artifact.safe}: ${error.message}`, { cause: error });
      } finally {
        fs.rmSync(zip, { force: true });
      }
      const size = dirBytes(directory);
      if (used + size > budget) {
        console.log(`  stop: ${artifact.safe} would take the site past ${budget / 1048576} MiB`);
        break;
      }
      used += size;
      staged.push({ directory, safe: artifact.safe });
      entries.push({ safe: artifact.safe, branch: artifact.branch, updated: artifact.created_at });
    }

    fs.mkdirSync(prevDir, { recursive: true });
    for (const { directory, safe } of staged) {
      copyWithoutLinks(directory, path.join(prevDir, safe));
      console.log(`  restored ${safe}`);
    }
    fs.writeFileSync(path.join(prevDir, 'index.html'), indexHtml(entries));
    fs.writeFileSync(path.join(prevDir, 'manifest.json'), `${JSON.stringify(entries, null, 1)}\n`);
    console.log(`site ${(used / 1048576).toFixed(1)} MiB, ${entries.length} preview(s)`);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

async function main() {
  const env = process.env;
  const repo = env.GITHUB_REPOSITORY;
  const token = env.GITHUB_TOKEN;
  const site = env.SITE_DIR;
  const current = env.CURRENT_SAFE ?? '';
  const dry = env.DRY_RUN === '1';
  const opts = { maxPreviews: Number(env.MAX_PREVIEWS ?? 12), maxAgeDays: Number(env.MAX_AGE_DAYS ?? 14), current };
  const budget = Number(env.SITE_BUDGET_MB ?? 900) * 1048576;
  if (!repo || !token || (!site && !dry)) throw new Error('GITHUB_REPOSITORY, GITHUB_TOKEN and SITE_DIR are required');

  const branches = (await listAll(`repos/${repo}/branches`, null, token)).map((b) => b.name);
  const artifacts = await listAll(`repos/${repo}/actions/artifacts`, 'artifacts', token);
  const chosen = await selectTrustedPreviews(branches, artifacts, opts, (artifact) => verifyRun(repo, artifact, token));
  console.log(`restoring ${chosen.length} preview(s)${current ? ` besides ${current}` : ''}:`);
  for (const a of chosen) console.log(`  ${a.safe}  ${a.kind}  ${a.created_at}  ${(a.size_in_bytes / 1048576).toFixed(1)} MiB zip`);
  if (dry) return;

  await restorePreviews(site, chosen, {
    project: repo.split('/')[1], budget, current, currentBranch: env.CURRENT_BRANCH,
    readArtifact: (artifact, zip) => download(repo, artifact.id, token, zip),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`preview assembly failed: ${e.message}`);
    process.exitCode = 1;
  });
}
