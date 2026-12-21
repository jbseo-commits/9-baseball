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

export async function freePostern(page) {
  await page.getByRole('button', { name: '종줄을 따라간다' }).tap();
  for (const shot of ['ankle', 'secured', 'reunion', 'map']) await next(page, 'orders-' + shot);
}
