import assert from 'node:assert/strict';

// Dialogue taps must never execute a choice. Use the scene's original
// action index only once the last speaker has finished.
export async function readGateLines(world) {
  const actions = world.locator('.gate-world-actions button:enabled');
  await actions.first().waitFor({ timeout: 20000 });
  for (let i = 0; i < 6; i++) {
    const more = world.locator('.gate-next-line');
    if (!await more.count()) return;
    const before = await world.locator('.gate-voice').innerText();
    await more.tap();
    assert.notEqual(await world.locator('.gate-voice').innerText(), before);
  }
  assert.fail('conversation did not reach its action');
}

// Touch through the real prologue. Waiting for each shot catches skipped
// dialogue, an unresponsive stage after a retry, and lost choices on rotation.
async function next(page, scene, answer = 0) {
  const world = page.locator('[data-gate-scene="' + scene + '"]');
  await readGateLines(world);
  const button = world.locator('.gate-world-actions button:enabled').nth(answer);
  await button.waitFor({ timeout: 20000 });
  assert.equal(await page.locator('canvas.melee-canvas').count(), 1);
  await button.tap();
}

export async function meetYeon(page, response = 'knock') {
  for (const scene of ['wake', 'weapon', 'courtyard']) await next(page, scene);
  await next(page, 'door', response === 'water' ? 1 : 0);
  await next(page, 'answer');
  await next(page, 'warning');
  await next(page, 'orders-face');
  await page.locator('dialog.order-lesson[open]').waitFor({ timeout: 15000 });
  assert.equal(await page.locator('canvas.melee-canvas').count(), 1);
}

// 1장의 네 싸움. pick(fight)이 지시를 돌려주면 그걸 누르고, 없으면 권한 지시(노란 단추)를 누른다.
// 첫 싸움의 지시를 이미 내렸다면 from을 1로 준다.
export async function playGateFights(page, { from = 0, pick = () => null, onAfter, onScene, stop = false } = {}) {
  const dialog = page.locator('dialog.order-lesson[open]');
  for (let fight = from; fight < 4; fight++) {
    const choose = page.locator('dialog.order-lesson[open][data-scene=choose][data-fight="' + (fight + 1) + '"]');
    await choose.waitFor({ timeout: 30000 });
    if (onScene) await onScene('choose' + (fight + 1));
    const order = pick(fight);
    // 셋째 싸움은 답을 짚어 주지 않는다: 한 대는 맞는 공격에 맞는 말을 직접 고른다
    const told = choose.locator('.order-choices [data-primary]');
    const read = order ?? (await told.count() ? null : await choose.getAttribute('data-person') === 'liv' ? '몸부터 지켜' : '맞더라도 쳐');
    await (read ? choose.getByRole('button', { name: read, exact: true }) : told).tap();
    await afterFight(page, fight, onAfter);
    if (fight === 3 && stop) return;
    await leaveFight(page, dialog, fight);
  }
}
export async function afterFight(page, fight, onAfter) {
  await page.locator('dialog.order-lesson[open][data-scene=after][data-fight="' + (fight + 1) + '"]').waitFor({ timeout: 90000 });
  if (onAfter) await onAfter(fight);
}
export async function leaveFight(page, dialog, fight) {
  await dialog.getByRole('button', { name: ['몸을 살핀다', '숨을 고른다', '종줄을 따라간다', '걸쇠를 연에게 맡긴다'][fight] }).tap();
  if (fight < 3) await next(page, 'orders-' + ['wound', 'gap', 'ankle'][fight]);
}

export async function freePostern(page) {
  for (const shot of ['secured', 'reunion', 'map']) await next(page, 'orders-' + shot);
}
