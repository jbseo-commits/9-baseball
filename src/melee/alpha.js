import { storagePrefix } from './storage-scope.js';

// Voluntary, local to the current release or preview. No network, device ID,
// seed, user-agent, free text, saved hands, or telemetry in expedition slots.
const key = storagePrefix + 'melee:alpha:1';
const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
const mode = ego => ego ? 'ego' : 'deck';
const events = ['exposure','start','first','second','continue','order','fight','run','combat','win','loss','clear','retry','study','share','shared','cancel','error','download','hide','resume','rotate','sound','silent','movie','still'];
const active = ['first','second','continue','order','fight','run','study'];
const clocks = {};
function cleanMode(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = {};
  for (const name of [...events, 'began','seconds','dayZeroRuns','hero','liv']) {
    if (Number.isSafeInteger(value[name]) && value[name] >= 0) result[name] = value[name];
  }
  for (const name of ['fell','d1','d7']) if (value[name] === true) result[name] = true;
  return result;
}

export function alphaData() {
  try {
    const row = JSON.parse(localStorage.getItem(key));
    if (row?.v !== 1 || !row.checks || typeof row.checks !== 'object') return null;
    const ego = cleanMode(row.ego), deck = cleanMode(row.deck);
    if (!ego || !deck) return null;
    const verified = {};
    for (const id of ['ego','deck']) for (const name of Object.keys(checks)) {
      const flag = id + '-' + name;
      if (typeof row.checks[flag] === 'boolean') verified[flag] = row.checks[flag];
    }
    return { v:1, ego, deck, checks:verified, experience:row.experience === 'experienced' ? 'experienced' : 'new',
      source:['invited','link','organic'].includes(row.source) ? row.source : 'unknown' };
  } catch { return null; }
}

function persist(row) {
  try {
    if (row) localStorage.setItem(key, JSON.stringify(row));
    else localStorage.removeItem(key);
    return true;
  } catch { return false; }
}

export function setAlpha(enabled, experience, source) {
  delete clocks.deck;
  delete clocks.ego;
  return persist(enabled ? { v:1, deck:{}, ego:{}, checks:{},
    experience:experience === 'experienced' ? experience : 'new',
    source:['invited','link','organic'].includes(source) ? source : 'unknown' } : null);
}

export function recordAlpha(ego, event, fighter, now = new Date()) {
  if (!events.includes(event)) return;
  const row = alphaData();
  if (!row) return;
  const id = mode(ego);
  const m = row[id];
  const today = day(now);
  m[event] = (m[event] || 0) + 1;
  if (event === 'start') clocks[id] = +now;
  if (event === 'second' && clocks[id] != null && m.seconds == null) {
    m.seconds = Math.max(0, Math.ceil((+now - clocks[id]) / 1000));
  }
  if (active.includes(event) || (!ego && event === 'combat')) {
    m.began ??= today;
    const offset = today - m.began;
    if (offset === 1 || offset === 7) m['d' + offset] = true;
  }
  if (event === 'loss') m.fell = true;
  if (event === 'run') {
    if (fighter === 'hero' || fighter === 'liv') m[fighter] = (m[fighter] || 0) + 1;
    if (today === m.began) m.dayZeroRuns = (m.dayZeroRuns || 0) + 1;
    if (m.fell) m.retry = (m.retry || 0) + 1;
    m.fell = false;
  }
  persist(row);
}

export const checks = {
  order:'카드를 고르는 주체를 설명했다', reaction:'거부 뒤 다른 지시를 시도했다',
  warning:'교체 전에 사라지는 기술을 짚었다', wound:'패배 후 다음에 막을 부위와 이유를 설명했다',
  switch:'화면 잠금과 앱 전환 뒤 같은 합을 재개했다', hear:'복귀 후 효과음이 한 번씩 들렸다',
  rotate:'회전 뒤 아홉 칸과 손패 터치가 맞았다', save:'새로 열어도 원정과 체력이 맞았다',
  share:'다른 앱에서 공유한 파일을 열었다',
};

export function alphaCheck(ego, id, value) {
  const row = alphaData();
  if (!row || !Object.hasOwn(checks,id)) return false;
  row.checks[mode(ego) + '-' + id] = value;
  return persist(row);
}

export function alphaReport(row, now = new Date()) {
  if (!row) return null;
  const summary = m => {
    const { began, fell, ...counts } = m;
    const age = day(now) - began;
    // A player who has not had the opportunity to return is not a missing return.
    const returned = offset => m['d' + offset] || (age > offset ? false : null);
    return { ...counts, played:began != null, d1:returned(1), d7:returned(7) };
  };
  return { ...row, deck:summary(row.deck), ego:summary(row.ego) };
}
