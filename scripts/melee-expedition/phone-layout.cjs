'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

// Exercise the currently open checkpoint using the browser and the original save.
module.exports = async function auditPhoneLayout(page, folder, name) {
  const original = page.viewportSize();
  try {
    for (const [width, height] of [[320, 480], [393, 774], [568, 320], [915, 412]]) {
      await page.setViewportSize({ width, height });
      const issues = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const cut = document.querySelector('.world-stop-cut');
        const map = document.querySelector('.route-map.is-choose');
        // Wait only for the bounded reveals / camera pan. The route pulses loop.
        const animations = (cut || map).getAnimations({ subtree: true });
        await Promise.allSettled(animations.filter(a => a.effect.getTiming().iterations !== Infinity
          && a.effect.getComputedTiming().endTime <= 2000).map(a => a.finished));
        const issues = [];
        function operable(button) {
          const r = button.getBoundingClientRect();
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!button.contains(top) || r.top < 0 || r.bottom > innerHeight + 1)
            issues.push('unreachable ' + button.innerText);
        }
        if (cut) {
          const copy = cut.querySelector('.world-cut-text');
          const r = copy.getBoundingClientRect();
          const go = cut.querySelector('.world-cut-next');
          operable(go);
          if (r.top < 0 || r.bottom > go.getBoundingClientRect().top || r.width < innerWidth * .48
            || copy.scrollWidth > copy.clientWidth + 1) issues.push('clipped dialogue');
          const boss = cut.querySelector('canvas');
          if (boss) {
            const b = boss.getBoundingClientRect();
            if (b.width < 1 || b.height < 1 || (!cut.matches('.boss-entrance') && b.bottom > r.top + 1 && b.left < r.right - 1))
              issues.push('overlap with boss');
            if (copy.scrollHeight > copy.clientHeight + 1) issues.push('boss requires scrolling');
          }
        } else {
          operable(map.querySelector('.deck-run-primary'));
          const board = map.querySelector('.route-map-board').getBoundingClientRect();
          const labels = [];
          for (const button of map.querySelectorAll('button.route-node')) {
            operable(button);
            const r = button.querySelector('.route-node-label').getBoundingClientRect();
            if (r.left < board.left || r.right > board.right || r.top < board.top || r.bottom > board.bottom)
              issues.push('cropped ' + button.innerText);
            if (labels.some(b => b.left < r.right && r.left < b.right && b.top < r.bottom && r.top < b.bottom))
              issues.push('overlapping route labels');
            for (const other of map.querySelectorAll('button.route-node')) {
              if (button === other) continue;
              const sprite = other.querySelector('canvas')?.getBoundingClientRect();
              if (sprite && r.left < sprite.right && sprite.left < r.right && r.top < sprite.bottom
                && sprite.top < r.bottom && Number(getComputedStyle(button).zIndex) <= Number(getComputedStyle(other).zIndex))
                issues.push('obscured by a neighboring sprite ' + button.innerText);
            }
            labels.push(r);
          }
        }
        return issues;
      });
      const file = name + '-' + width + 'x' + height;
      await page.screenshot({ path: path.join(folder, file + '.png') });
      assert.deepEqual(issues, [], file + ' ' + issues.join(', '));
    }
  } finally {
    await page.setViewportSize(original);
  }
};
