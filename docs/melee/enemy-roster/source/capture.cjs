/* Record exact samples from the review route in Chromium. */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.MELEE_PLAYWRIGHT || 'playwright-core');

const root = path.resolve(__dirname, '..');
const roster = require(path.join(root, 'roster.json'));
const location = process.argv[2] ?? 'http://127.0.0.1:4176/docs/melee/enemy-roster/review.html';
const output = process.argv[3];
if (!output) throw new Error('Pass the output directory for browser captures');

async function frame(page, at, dt = 0) {
  const { data, sample } = await page.evaluate(([at, dt]) => {
    const sample = window.enemyReview.render(at, dt);
    return { data: window.enemyReview.frame(), sample };
  }, [at, dt]);
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  if (bytes.length < 15000) throw new Error(`Empty battle frame: ${bytes.length} bytes`);
  return { bytes, sample };
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.MELEE_CHROMIUM || '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  try {
    await page.goto(location + '?capture=1');
    await page.waitForFunction(() => Boolean(window.enemyReview));
    const summary = {};
    for (const { id } of roster.enemies.filter(entry => entry.batch === 1)) {
      const directory = path.resolve(output, id);
      fs.mkdirSync(directory, { recursive: true });
      const select = (distance, outcome) => page.evaluate(([id, d, o]) => window.enemyReview.select(id, d, o),
        [id, distance, outcome]);
      await select('mid', 'parry');
      const clips = await page.evaluate(() => window.enemyReview.clips());
      const end = clips.at(-1).end;
      // Add every action boundary and the exact release/contact beats to the uniform 80 ms sample.
      const steps = [...Array.from({ length: Math.ceil(end / 80) }, (_, i) => i * 80), end - 10];
      for (const c of clips) steps.push(c.start, ...(c.pattern ?
        [c.pattern.launch, c.pattern.contact, ...(c.pattern.secondContactMs ? [c.pattern.launch + c.pattern.secondContactMs] : [])] : []));
      const points = [...new Set(steps)].sort((a,b) => a-b);
      const timing = [];
      for (let i = 0; i < points.length; i++) {
        const ms = points[i];
        const { bytes, sample } = await frame(page, ms, ms - (points[i-1] ?? 0));
        const file = 'frame-' + String(i).padStart(3, '0') + '.png';
        fs.writeFileSync(path.join(directory, file), bytes);
        timing.push({ file, ms: (points[i+1] ?? end + 240) - ms, ...sample });
      }
      fs.writeFileSync(path.join(directory, 'frames.json'), JSON.stringify(timing));
      const play = clips.find(c => c.pattern).pattern;
      const tell = clips.find(c => c.pattern);
      const screens = {};
      for (const [test, size, distance, response, time] of [
        ['mobile-far-tell', [844,390], 'far', 'parry', tell.end - 10],
        ['mobile-close-tell', [844,390], 'close', 'parry', tell.end - 10],
        ['mobile-guard', [844,390], 'mid', 'guard', play.contact],
        ['mobile-hit', [844,390], 'mid', 'hit', play.contact],
        ['small-landscape', [667,375], 'mid', 'parry', tell.end - 10],
        ['portrait', [390,844], 'mid', 'parry', tell.end - 10],
        ['desktop', [1440,900], 'mid', 'parry', tell.end - 10],
      ]) {
        await page.setViewportSize({ width: size[0], height: size[1] });
        await select(distance, response);
        const { bytes, sample } = await frame(page, time, 30);
        if (bytes.readUInt32BE(16) !== size[0] || bytes.readUInt32BE(20) !== size[1]) {
          throw new Error(test + ' canvas did not match the requested viewport');
        }
        fs.writeFileSync(path.join(directory,test + '.png'), bytes);
        screens[test] = sample;
      }
      await page.setViewportSize({ width: 844, height: 390 });
      summary[id] = { states: [...new Set(timing.map(item => item.state))], gifSamples: timing.length, screens };
      console.log(id, end + 'ms', timing.length + ' animation samples');
    }
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(output, 'browser.json'), JSON.stringify(summary, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
