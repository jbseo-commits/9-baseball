// 처음 켠 사람: 저장이 없는 폰에서 큰 단추만 따라가 튜토리얼까지 간다. 글씨와 단추 크기, 어려운 말도 본다.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.default ?? pw;
const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:4176/'), out = process.env.QA_OUT ?? 'test-results/welcome';
await mkdir(out, { recursive: true });
const browser = await chromium.launch(), failed = [];
async function walk([mode, who, width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(30000);
  let n = 0; const shot = () => page.screenshot({ path: `${out}/welcome-${width}-${n++}.png` });
  const fits = async () => {
    const bad = await page.evaluate(() => [...document.querySelectorAll('main button')].filter(b => b.getClientRects().length).flatMap(b => {
      const r = b.getBoundingClientRect(); return r.height < 43 || r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1 ? [b.innerText.slice(0, 16) + ' ' + [r.x, r.y, r.width, r.height].map(Math.round)] : []; }));
    if (bad.length) failed.push([width, n, ...bad]);
  };
  await page.goto(base.href + 'melee.html'); const start = page.getByRole('button', { name: '시작하기' }); await start.waitFor(); await page.waitForTimeout(3500);
  assert.equal(await page.getByRole('button', { name: /에고 모드|덱빌딩 모드|오늘의 시련/ }).count(), 0); await fits(); await shot();
  await start.tap();
  for (const label of ['다음', '알겠어요']) { await page.waitForTimeout(500); await fits(); await shot(); assert.doesNotMatch(await page.locator('.welcome').innerText(), /덱|패링|에고|원정|가드/); await page.getByRole('button', { name: label, exact: true }).tap(); }
  await page.waitForTimeout(400); await fits(); await shot(); await page.locator(`.welcome-choices [data-mode=${mode}]`).tap();
  await page.waitForTimeout(400); await fits(); await shot(); await page.locator('.welcome-choices button').filter({ hasText: who }).tap();
  for (let i = 0; i < 2; i++) { await page.locator('.clash-coach').waitFor(); await page.waitForTimeout(1600); await fits(); await shot(); await page.locator('.clash-acts button').first().tap(); await page.waitForTimeout(500); }
  await page.getByRole('button', { name: '쪽문으로 간다' }).tap(); await page.locator('.gate-world').waitFor(); await page.waitForTimeout(3000); await shot();
  assert.equal(new URL(page.url()).searchParams.get('ego'), mode === 'ego' ? '1' : '0'); assert.deepEqual(errors, []);
  await page.reload(); await page.locator('.gate-world').waitFor(); // 새로고침해도 튜토리얼에 머문다
  await page.goto(base.href + 'melee.html'); await start.waitFor(); // 배우다 껐다 켜도 다시 환영한다
  await page.getByRole('button', { name: '해 본 적 있어요' }).tap(); await page.getByRole('button', { name: '게임 시작' }).waitFor(); await page.waitForTimeout(2500); await fits(); await shot();
  await page.reload(); await page.getByRole('button', { name: '처음이에요' }).waitFor();
  console.log(mode, who, width, 'ok'); await context.close();
}
const queue = [['ego', '검은 검사', 390, 844], ['deck', '리브', 844, 390], ['deck', '검은 검사', 320, 568], ['ego', '리브', 568, 320]];
await Promise.all([0, 1].map(async () => { for (let q; (q = queue.shift());) await walk(q).catch(e => failed.push([q.join(), e.message.slice(0, 300)])); }));
await browser.close(); for (const f of failed) console.log('실패', ...f); process.exit(failed.length ? 1 : 0);
