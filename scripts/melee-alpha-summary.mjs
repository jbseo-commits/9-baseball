// Supply one latest, voluntarily exported report per test profile.
// Real people and installs cannot be deduplicated by this ID-free format.
import { readFile } from 'node:fs/promises';
import { checks } from '../src/melee/alpha.js';

const files = process.argv.slice(2);
if (!files.length) throw Error('사용법  node scripts/melee-alpha-summary.mjs 결과/*.json');
const reports = [];
for (const file of files) {
  const report = JSON.parse(await readFile(file,'utf8'));
  if (report?.v !== 1 || !report.checks ||
      ![report.deck,report.ego].every(m => typeof m?.played === 'boolean' &&
        [m.d1,m.d7].every(v => v === null || typeof v === 'boolean'))) {
    throw Error('지원하지 않는 알파 기록 ' + file);
  }
  reports.push(report);
}

function summary(rows, mode) {
  const counts = rows.map(r=>r[mode]);
  const sum = key => counts.reduce((total,m) => total +
    (Number.isSafeInteger(m[key]) && m[key] >= 0 ? m[key] : 0), 0);
  const played = counts.filter(m => m.played);
  const rate = (values,success) => ({ yes:values.filter(success).length, observed:values.length });
  const returns = key => rate(played.filter(m => m[key] != null),m => m[key]);
  const answers = Object.keys(checks).map(name => {
    const key = mode + '-' + name;
    const marked = rows.filter(r=>typeof r.checks[key] === 'boolean');
    return [key,rate(marked,r=>r.checks[key])];
  });
  return {
    exposures:sum('exposure'), played:played.length, starts:sum('run'), secondRunDayZero:rate(played,m=>m.dayZeroRuns >= 2),
    secondChoiceIn60s:rate(counts.filter(m=>m.first),m=>Number.isFinite(m.seconds) && m.seconds >= 0 && m.seconds <= 60),
    retries:sum('retry'), losses:sum('loss'), clears:sum('clear'), d1:returns('d1'), d7:returns('d7'),
    shared:sum('shared'), attempts:sum('share'), cancelled:sum('cancel'), errors:sum('error'), downloads:sum('download'),
    checks:Object.fromEntries(answers),
  };
}

const group = rows => ({ profiles:rows.length, deck:summary(rows,'deck'), ego:summary(rows,'ego') });
const split = key => Object.fromEntries([...new Set(reports.map(r=>r[key]))].map(value =>
  [value,group(reports.filter(r=>r[key] === value))]));
console.log(JSON.stringify({all:group(reports),experience:split('experience'),source:split('source')},null,2));
