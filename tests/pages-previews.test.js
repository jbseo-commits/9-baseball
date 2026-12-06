import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { copyWithoutLinks, indexHtml, restorePreviews, safeName, selectPreviews, selectTrustedPreviews, unpack, validateMeleePreview } from '../scripts/pages-restore-previews.mjs';

const NOW = Date.parse('2026-12-06T00:00:00Z');
const REPO = 1398727832;
const at = (h) => new Date(NOW - h * 3600e3).toISOString();
let runId = 1;
const run = (branch, extra = {}) => ({ id: runId++, head_branch: branch, repository_id: REPO, head_repository_id: REPO, ...extra });
const preview = (branch, h, extra = {}) => ({ id: Math.random(), name: `pages-preview-${safeName(branch)}`, created_at: at(h), expired: false, size_in_bytes: 50e6, workflow_run: run(branch), ...extra });
const site = (branch, h, extra = {}) => ({ id: Math.random(), name: 'github-pages', created_at: at(h), expired: false, size_in_bytes: 100e6, workflow_run: run(branch), ...extra });
const pick = (list) => list.map((p) => `${p.safe}:${p.kind}`);

describe('pages preview restore', () => {
  it('names a branch the way the workflow does', () => {
    expect(safeName('claude/melee-rebirth')).toBe('claude-melee-rebirth');
    expect(safeName('codex/a b/c')).toBe('codex-a-b-c');
  });

  it('keeps one preview per live branch, its newest own artifact, newest first', () => {
    const branches = ['main', 'claude/melee-rebirth', 'ag/q1', 'codex/x'];
    const got = selectPreviews(branches, [
      preview('claude/melee-rebirth', 5), preview('claude/melee-rebirth', 1), preview('ag/q1', 30), preview('codex/x', 3),
    ], { now: NOW });
    expect(pick(got)).toEqual(['claude-melee-rebirth:preview', 'codex-x:preview', 'ag-q1:preview']);
    expect(got[0].created_at).toBe(at(1));
    expect(got[0].branch).toBe('claude/melee-rebirth');
  });

  it('drops deleted branches, expired or old artifacts, main, and the branch this run already built', () => {
    const got = selectPreviews(['claude/live', 'claude/old', 'claude/exp', 'claude/self', 'feature/x'], [
      preview('claude/gone', 1), preview('claude/old', 24 * 15), preview('claude/exp', 2, { expired: true }),
      preview('claude/self', 1), preview('claude/live', 2), site('main', 1), site('feature/x', 1),
    ], { now: NOW, current: 'claude-self' });
    expect(pick(got)).toEqual(['claude-live:preview']);
  });

  it('ignores artifacts a fork or another branch made under a preview name', () => {
    const fork = { head_repository_id: 999 };
    const got = selectPreviews(['claude/a', 'claude/b'], [
      preview('claude/a', 5),
      preview('claude/a', 1, { workflow_run: run('claude/a', fork) }), // fork PR run, newest
      site('claude/b', 1, { workflow_run: run('claude/b', fork) }),
      { ...preview('claude/b', 1), workflow_run: run('claude/a') }, // named for b, made on a
      { ...preview('claude/b', 1), workflow_run: undefined },
    ], { now: NOW });
    expect(pick(got)).toEqual(['claude-a:preview']);
    expect(got[0].created_at).toBe(at(5));
  });

  it('bridges branches that last deployed with the old workflow from their site artifact', () => {
    const got = selectPreviews(['ag/old-style', 'claude/new'], [site('ag/old-style', 4), preview('claude/new', 2)], { now: NOW });
    expect(pick(got)).toEqual(['claude-new:preview', 'ag-old-style:site']);
  });

  it('never bridges from the site artifact of a run that also saved a preview, however late it landed', () => {
    const p = preview('claude/new', 5);
    const late = site('claude/new', 1, { workflow_run: p.workflow_run });
    expect(pick(selectPreviews(['claude/new'], [p, late], { now: NOW }))).toEqual(['claude-new:preview']);
  });

  it('a later old-style push beats an earlier preview artifact', () => {
    const got = selectPreviews(['ag/x'], [preview('ag/x', 10), site('ag/x', 2)], { now: NOW });
    expect(pick(got)).toEqual(['ag-x:site']);
  });

  it('falls back to the older trusted artifact from the same branch', async () => {
    const branch = 'claude/melee-rebirth';
    const recent = preview(branch, 1);
    const older = preview(branch, 2);
    const trusted = await selectTrustedPreviews([branch], [recent, older], { now: NOW }, async (artifact) => artifact.id === older.id);
    expect(trusted.map((artifact) => artifact.id)).toEqual([older.id]);
  });

  it('propagates a failure to fetch provenance instead of replacing the published branch list', async () => {
    const branch = 'claude/melee-rebirth';
    await expect(selectTrustedPreviews([branch], [preview(branch, 1)], { now: NOW }, async () => {
      throw new Error('workflow API unavailable');
    })).rejects.toThrow('workflow API unavailable');
  });

  it('caps the count, keeping the most recently pushed', () => {
    const branches = Array.from({ length: 20 }, (_, i) => `claude/b${i}`);
    const got = selectPreviews(branches, branches.map((b, i) => preview(b, i + 1)), { now: NOW, maxPreviews: 12 });
    expect(got).toHaveLength(12);
    expect(got[0].safe).toBe('claude-b0');
    expect(got.at(-1).safe).toBe('claude-b11');
  });

  it('copies a restored preview without its symbolic links (the Pages upload would follow them)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'previews-test-'));
    try {
      const src = path.join(dir, 'src');
      fs.mkdirSync(path.join(src, 'assets'), { recursive: true });
      fs.writeFileSync(path.join(src, 'index.html'), 'i');
      fs.writeFileSync(path.join(src, 'assets', 'a.js'), 'a');
      fs.symlinkSync('/etc/hostname', path.join(src, 'leak.txt'));
      fs.symlinkSync('/etc', path.join(src, 'assets', 'etc'));
      const dest = path.join(dir, 'site', 'previews', 'claude-x');
      fs.mkdirSync(dest, { recursive: true });
      fs.writeFileSync(path.join(dest, 'stale.html'), 'old');
      copyWithoutLinks(src, dest);
      expect(fs.readdirSync(dest).sort()).toEqual(['assets', 'index.html']);
      expect(fs.readdirSync(path.join(dest, 'assets'))).toEqual(['a.js']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('restores a previous site artifact without separating its melee entry from the referenced chunk', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-bridge-'));
    try {
      const original = path.join(dir, 'original', 'previews', 'claude-melee-rebirth');
      const archive = path.join(dir, 'artifact.tar');
      const zip = path.join(dir, 'github-pages.zip');
      const dest = path.join(dir, 'restored');
      const stage = 'assets/melee/stage-DdKc6FBl.js';
      fs.mkdirSync(path.join(original, 'assets', 'melee'), { recursive: true });
      fs.writeFileSync(path.join(original, 'index.html'), 'baseball');
      fs.writeFileSync(path.join(original, 'melee.html'), `<script type="module" src="/9-baseball/previews/claude-melee-rebirth/${stage}"></script>`);
      fs.writeFileSync(path.join(original, stage), 'export const loaded = true;');
      execFileSync('tar', ['-cf', archive, '-C', path.join(dir, 'original'), './previews']);
      execFileSync('zip', ['-q', zip, 'artifact.tar'], { cwd: dir });
      unpack({ kind: 'site', safe: 'claude-melee-rebirth' }, zip, dest, dir);
      expect(fs.readFileSync(path.join(dest, 'melee.html'), 'utf8')).toContain(stage);
      expect(fs.readFileSync(path.join(dest, stage), 'utf8')).toBe('export const loaded = true;');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('validates the dynamic stage, its imports and Vite preloads before publication', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'melee-modules-'));
    try {
      const assets = path.join(dir, 'assets');
      fs.mkdirSync(assets);
      fs.writeFileSync(path.join(dir, 'melee.html'), '<script type="module" crossorigin src="./assets/app.js?v=1"></script>');
      fs.writeFileSync(path.join(assets, 'app.js'), 'const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/combat.css"])))=>i; import("./stage.js")');
      fs.writeFileSync(path.join(assets, 'stage.js'), 'import { effect } from "./effect.js";');
      const validate = () => validateMeleePreview(dir, 'claude-melee-rebirth', '9-baseball');
      expect(validate).toThrow('assets/effect.js');
      fs.writeFileSync(path.join(assets, 'effect.js'), 'export const effect = true;');
      expect(validate).toThrow('assets/combat.css');
      fs.writeFileSync(path.join(assets, 'combat.css'), 'main{color:black}');
      expect(validate).not.toThrow();
      fs.rmSync(path.join(assets, 'stage.js'));
      expect(validate).toThrow('assets/stage.js');
      fs.writeFileSync(path.join(assets, 'stage.js'), 'import("/9-baseball/previews/claude-other/assets/effect.js")');
      expect(validate).toThrow('outside its preview');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps the prior manifest and preview folders when a restore fails', async () => {
    const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-publish-'));
    try {
      const directory = path.join(siteDir, 'previews');
      fs.mkdirSync(directory);
      fs.writeFileSync(path.join(directory, 'manifest.json'), 'previous manifest');
      const branch = 'claude/melee-rebirth';
      const chosen = selectPreviews([branch], [preview(branch, 1)], { now: NOW });
      await expect(restorePreviews(siteDir, chosen, {
        project: '9-baseball', budget: 1e9,
        readArtifact: async () => { throw new Error('storage HTTP 503'); },
      })).rejects.toThrow('unable to restore claude-melee-rebirth: storage HTTP 503');
      expect(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8')).toBe('previous manifest');
      expect(fs.readdirSync(directory)).toEqual(['manifest.json']);
    } finally {
      fs.rmSync(siteDir, { recursive: true, force: true });
    }
  });

  it('the index lists every preview and escapes branch names', () => {
    const html = indexHtml([{ safe: 'claude-a', branch: 'claude/a<b>', updated: at(1) }, { safe: 'ag-q', branch: 'ag/q', updated: at(2) }]);
    expect(html).toContain('href="./claude-a/"');
    expect(html).toContain('href="./ag-q/"');
    expect(html).toContain('claude/a&lt;b&gt;');
    expect(html).not.toContain('<b>');
  });
});
