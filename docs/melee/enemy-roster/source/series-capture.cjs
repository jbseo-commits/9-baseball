/* Capture authored key poses in the existing Pixi stage at the 844×390 landscape viewport. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require(process.env.MELEE_PLAYWRIGHT ?? 'playwright-core');

const root = path.resolve(__dirname, '..');
const [family, output, port = '4177'] = process.argv.slice(2);
if (!family || !output) throw new Error('Pass a family ID and a capture output directory');
const batch = fs.readdirSync(root).find(dir => dir.endsWith('-' + family) && dir.startsWith('batch-'));
if (!batch) throw new Error('No generated family directory for ' + family);

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.MELEE_CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const allIds = fs.readdirSync(path.join(root, batch)).filter(name => fs.existsSync(path.join(root,batch,name,'manifest.json')));
  const ids = process.env.MELEE_CAPTURE_IDS ? process.env.MELEE_CAPTURE_IDS.split(',') : allIds;
  if (ids.some(id => !allIds.includes(id))) throw new Error('Capture selection is outside family ' + family);
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url() + ' ' + response.status()); });
  const reportPath = path.join(output, 'mobile.json');
  const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')).ids : {};
  try {
    await page.goto('http://127.0.0.1:' + port + '/docs/melee/enemy-roster/review.html?capture=1&id=' + ids[0]);
    await page.waitForFunction(() => Boolean(window.enemyReview));
    for (const id of ids) {
      const record = await page.evaluate(async id => {
        const view = window.enemyReview;
        await view.select(id);
        const clips = view.clips();
        const patterns = clips.filter(c => c.state.startsWith('release')).map(c => c.pattern);
        const samples = clips.map(c => view.render(c.start));
        const frames = {};
        for (const [i, p] of patterns.entries()) {
          const index = i+1;
          view.render(p.launch - 25);
          frames['tell-' + index] = view.frame();
          view.render(p.launch, 30);
          frames['release-' + index] = view.frame();
          view.render(p.contact, 40);
          frames['contact-' + index] = view.frame();
          if (p.shots.length > 1) {
            view.render(p.shots.at(-1).contact, 40);
            frames['last-contact-' + index] = view.frame();
          }
          if (p.secondContactMs) {
            view.render(p.launch + p.secondContactMs, 40);
            frames['return-' + index] = view.frame();
          }
        }
        view.render(clips.find(c => c.state === 'hurt').start, 30);
        frames.hurt = view.frame();
        view.render(clips.at(-1).end - 20, 30);
        frames.defeat = view.frame();
        const outcomes = {};
        for (const outcome of ['guard', 'hit']) {
          await view.select(id, 'mid', outcome);
          outcomes[outcome] = patterns.map(p => view.render(p.contact, 30).outcome);
          frames[outcome] = view.frame();
        }
        await view.select(id, 'close');
        const close = view.render(patterns[0].tellStart + 120);
        frames.close = view.frame();
        await view.select(id, 'far');
        const far = view.render(patterns[0].tellStart + 120);
        return { samples, frames, outcomes, close, far, patterns };
      }, id);
      const folder = path.join(output, id);
      fs.mkdirSync(folder, { recursive: true });
      for (const [name, data] of Object.entries(record.frames)) {
        const bytes = Buffer.from(data.split(',')[1], 'base64');
        if (bytes.length < 15000 || bytes.readUInt32BE(16) !== 844 || bytes.readUInt32BE(20) !== 390) {
          throw new Error('Invalid mobile sample for ' + id + ' ' + name);
        }
        fs.writeFileSync(path.join(folder, name + '.png'), bytes);
      }
      delete record.frames;
      const manifest = fs.readFileSync(path.join(root, batch, id, 'manifest.json'));
      record.manifestSha256 = crypto.createHash('sha256').update(manifest).digest('hex');
      report[id] = record;
      if (errors.length) throw new Error(errors.join('\n'));
      console.log(id, record.patterns.length, 'patterns captured');
    }
    fs.writeFileSync(reportPath, JSON.stringify({ viewport: [844, 390], ids: report }) + '\n');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
