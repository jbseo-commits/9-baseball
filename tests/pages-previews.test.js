import { describe, expect, it } from 'vitest';
import { indexHtml, safeName, selectPreviews } from '../scripts/pages-restore-previews.mjs';

const NOW = Date.parse('2026-12-06T00:00:00Z');
const at = (h) => new Date(NOW - h * 3600e3).toISOString();
const preview = (safe, h, extra = {}) => ({ id: Math.random(), name: `pages-preview-${safe}`, created_at: at(h), expired: false, size_in_bytes: 50e6, ...extra });
const site = (branch, h, extra = {}) => ({ id: Math.random(), name: 'github-pages', created_at: at(h), expired: false, size_in_bytes: 100e6, workflow_run: { head_branch: branch }, ...extra });
const pick = (list) => list.map((p) => `${p.safe}:${p.kind}`);

describe('pages preview restore', () => {
  it('names a branch the way the workflow does', () => {
    expect(safeName('claude/melee-rebirth')).toBe('claude-melee-rebirth');
    expect(safeName('codex/a b/c')).toBe('codex-a-b-c');
  });

  it('keeps one preview per live branch, its newest own artifact, newest first', () => {
    const branches = ['main', 'claude/melee-rebirth', 'ag/q1', 'codex/x'];
    const got = selectPreviews(branches, [
      preview('claude-melee-rebirth', 5), preview('claude-melee-rebirth', 1), preview('ag-q1', 30), preview('codex-x', 3),
    ], { now: NOW });
    expect(pick(got)).toEqual(['claude-melee-rebirth:preview', 'codex-x:preview', 'ag-q1:preview']);
    expect(got[0].created_at).toBe(at(1));
    expect(got[0].branch).toBe('claude/melee-rebirth');
  });

  it('drops deleted branches, expired or old artifacts, main, and the branch this run already built', () => {
    const got = selectPreviews(['claude/live', 'claude/old', 'claude/exp', 'claude/self', 'feature/x'], [
      preview('claude-gone', 1), preview('claude-old', 24 * 15), preview('claude-exp', 2, { expired: true }),
      preview('claude-self', 1), preview('claude-live', 2), site('main', 1), site('feature/x', 1),
    ], { now: NOW, current: 'claude-self' });
    expect(pick(got)).toEqual(['claude-live:preview']);
  });

  it('bridges branches that last deployed with the old workflow from their site artifact', () => {
    const got = selectPreviews(['ag/old-style', 'claude/new'], [site('ag/old-style', 4), preview('claude-new', 2), site('claude/new', 1.9)], { now: NOW });
    expect(pick(got)).toEqual(['claude-new:preview', 'ag-old-style:site']);
  });

  it('a later old-style push beats an earlier preview artifact', () => {
    const got = selectPreviews(['ag/x'], [preview('ag-x', 10), site('ag/x', 2)], { now: NOW });
    expect(pick(got)).toEqual(['ag-x:site']);
  });

  it('caps the count, keeping the most recently pushed', () => {
    const branches = Array.from({ length: 20 }, (_, i) => `claude/b${i}`);
    const got = selectPreviews(branches, branches.map((b, i) => preview(safeName(b), i + 1)), { now: NOW, maxPreviews: 12 });
    expect(got).toHaveLength(12);
    expect(got[0].safe).toBe('claude-b0');
    expect(got.at(-1).safe).toBe('claude-b11');
  });

  it('the index lists every preview and escapes branch names', () => {
    const html = indexHtml([{ safe: 'claude-a', branch: 'claude/a<b>', updated: at(1) }, { safe: 'ag-q', branch: 'ag/q', updated: at(2) }]);
    expect(html).toContain('href="./claude-a/"');
    expect(html).toContain('href="./ag-q/"');
    expect(html).toContain('claude/a&lt;b&gt;');
    expect(html).not.toContain('<b>');
  });
});
