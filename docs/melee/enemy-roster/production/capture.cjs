/* Replay a redrawn candidate in the original battle stage and retain frame/response evidence. */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.MELEE_PLAYWRIGHT ?? 'playwright-core');

const [target, ...ids] = process.argv.slice(2);
if (!target || !ids.length) throw new Error('Pass a capture directory and at least one enemy ID');
const origin = process.env.MELEE_REVIEW_ORIGIN ?? 'http://127.0.0.1:4176';
const viewport = { width: 844, height: 390 };

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.MELEE_CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    for (const id of ids) {
      const directory = path.join(target, id);
      const manifestPath = path.join(__dirname, id, 'manifest.json');
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      fs.mkdirSync(directory, { recursive: true });
      const url = new URL('/docs/melee/enemy-roster/review.html', origin);
      url.search = new URLSearchParams({ id, style: 'production', capture: '1' });
      await page.goto(url.href);
      await page.waitForFunction(() => Boolean(window.enemyReview));
      const clips = await page.evaluate(() => window.enemyReview.clips());
      const expected = Object.values(manifest.animations).flat().length;
      const shown = new Set(clips.flatMap(clip => clip.frames.map(frame => frame.index)));
      if (shown.size !== expected) throw new Error(`${id}: reviewer loaded ${shown.size} of ${expected} unique frames`);
      const outcomes = [];
      const movie = [];
      const end = clips.at(-1).end;
      const attacks = clips.filter(clip => clip.state.startsWith('release')).map(clip => clip.pattern);
      const displayShots = Object.fromEntries(attacks.filter(p => p.displayShot).map(p => [p.release, p.displayShot]));
      async function save(name, ms, delta = 30) {
        const result = await page.evaluate(([ms, dt]) => ({
          sample: window.enemyReview.render(ms, dt), data: window.enemyReview.frame(),
        }), [ms, delta]);
        const pixels = Buffer.from(result.data.split(',')[1], 'base64');
        if (pixels.length < 15000 || pixels.readUInt32BE(16) !== viewport.width || pixels.readUInt32BE(20) !== viewport.height) {
          throw new Error(`${id}: invalid mobile capture ${name}`);
        }
        fs.writeFileSync(path.join(directory, `${name}.png`), pixels);
        return result.sample;
      }
      async function select(distance, response) {
        await page.evaluate(([id, d, r]) => window.enemyReview.select(id, d, r), [id, distance, response]);
      }
      const keyPoints = clips.flatMap(clip => {
        let at = clip.start;
        return clip.frames.map(frame => { const start = at; at += frame.ms; return start; });
      });
      const events = attacks.flatMap(p => [p.launch, ...p.shots.map(s => s.contact),
        p.launch + p.secondContactMs, p.launch + p.reattachMs].filter(Number.isFinite));
      const times = [...new Set([...keyPoints, ...events, ...Array.from({ length: Math.ceil(end / 85) }, (_, i) => i * 85)])]
        .filter(time => time < end).sort((a, b) => a - b);
      for (const [i, ms] of times.entries()) {
        const name = 'frame-' + String(i).padStart(3, '0');
        const sample = await save(name, ms, ms - (times[i - 1] ?? 0));
        movie.push({ file: `${name}.png`, sample, duration: (times[i+1] ?? end) - ms });
      }
      const observedFrames = new Set(movie.map(item => item.sample.frame));
      if (observedFrames.size !== expected) throw new Error(`${id}: movie rendered ${observedFrames.size} of ${expected} frames`);
      for (const distance of ['close', 'mid', 'far']) {
        for (const choice of ['guard', 'parry', 'hit']) {
          await select(distance, choice);
          for (const [i, pattern] of attacks.entries()) {
            const ground = ['stamp', 'ring', 'ridge', 'cross'].includes(pattern.travel);
            for (const [index, shot] of pattern.shots.entries()) {
              const name = `${distance}-${choice}-${i+1}${index ? `-shot-${index+1}` : ''}`;
              const sample = await save(name, shot.contact);
              if (sample.outcome !== (ground && choice !== 'hit' ? 'avoid' : choice)) {
                throw new Error(`${id}: wrong outcome ${name}`);
              }
              outcomes.push({ choice, attack: i+1, shot: index+1, ...sample });
            }
            if (Number.isFinite(pattern.secondContactMs)) {
              const name = `${distance}-${choice}-${i+1}-return`;
              const sample = await save(name, pattern.launch + pattern.secondContactMs);
              if (sample.outcome !== choice || sample.targetZone !== pattern.zones[1]) {
                throw new Error(`${id}: wrong return response ${name}`);
              }
              outcomes.push({ choice, attack: i+1, shot: 1, leg: 'return', ...sample });
            }
          }
        }
      }
      await select('mid', 'parry');
      const keyposes = [];
      for (const [i, p] of attacks.entries()) {
        const n = i+1;
        for (const [state, ms] of [['tell', p.launch - 20], ['launch', p.launch],
          ['flight', (p.launch+p.contact)/2], ['contact', p.contact], ['return', p.launch+p.secondContactMs],
          ['return-before-socket', p.launch+p.reattachMs-20], ['reattached', p.launch+p.reattachMs]]) {
          if (!Number.isFinite(ms)) continue;
          const name = `${state}-${n}`;
          keyposes.push({ name, ...await save(name, ms) });
        }
        for (const [index, shot] of p.shots.slice(1).entries()) {
          for (const [state, ms] of [['launch', shot.launch], ['flight', (shot.launch+shot.contact)/2], ['contact', shot.contact]]) {
            const name = `${state}-${n}-shot-${index+2}`;
            keyposes.push({ name, ...await save(name, ms) });
          }
        }
      }
      const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(manifestPath)).digest('hex');
      fs.writeFileSync(path.join(directory, 'browser.json'), JSON.stringify({ id, viewport, sha, displayShots, movie, outcomes, keyposes }, null, 2) + '\n');
      if (errors.length) throw new Error(errors.join('\n'));
      console.log(`${id}: ${expected} poses, ${movie.length} screen samples, ${outcomes.length} responses`);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
