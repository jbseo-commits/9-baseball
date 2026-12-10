import { clipEdition, cohort, devices, download, gateResults, order, readResponse } from './records.js';

const TYPE = 'melee-playtest-observations';
const keys = ['danger', 'gap', 'cue'];
const $ = (id) => document.getElementById(id);
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
};
const records = new Map();
const waiting = () => ({ danger: null, gap: null, cue: null });
const firstHolds = (slot) => order(slot)[0] === 'a';
const expected = (slot) => firstHolds(slot) ? 'first-hold' : 'first-advance';
const motions = { 'first-hold': '첫 장면에서 버티고, 둘째 장면에서 전진', 'first-advance': '첫 장면에서 전진하고, 둘째 장면에서 버팀', unsure: '구별하기 어려움' };

function verdict({ response, grades }, question) {
  const { help, answers, slot } = response;
  if (question === 'risk') {
    if (grades.danger === null || grades.gap === null) return null;
    return !help.risk && grades.danger && grades.gap;
  }
  if (grades.cue === null) return null;
  return !help.motion && grades.cue && answers.motion === expected(slot);
}

function totals(group, question) {
  const values = group.map((record) => verdict(record, question));
  return { judged: values.filter((v) => v !== null).length, passed: values.filter((v) => v === true).length };
}

function report({ judged, passed }, novices) {
  if (judged < 5) return `판정 ${judged}/5 · 무도움 성공 ${passed}명`;
  return novices ? `${passed >= 4 ? '통과' : '미달'} · ${passed}/5` : `무도움 성공 ${passed}/5`;
}

function renderTotals() {
  $('results').replaceChildren();
  for (const start of [1, 6]) {
    const group = [...records.values()].filter(({ response }) => cohort(response.slot) === cohort(start));
    const row = element('tr');
    const name = element('th', cohort(start));
    name.scope = 'row';
    row.append(name, element('td', `${group.length}/5`));
    for (const question of ['risk', 'motion']) row.append(element('td', report(totals(group, question), start === 1)));
    $('results').append(row);
  }
}

function gradeControl(label, record, key, onChange) {
  const field = element('label', label);
  const select = element('select');
  for (const [value, text] of [['', '미판정'], ['yes', '일치'], ['no', '불일치']]) {
    select.add(new Option(text, value));
  }
  select.value = record.grades[key] === null ? '' : record.grades[key] ? 'yes' : 'no';
  select.addEventListener('change', () => {
    record.grades[key] = select.value === '' ? null : select.value === 'yes';
    onChange();
    renderTotals();
  });
  field.append(select);
  return field;
}

function renderRecord(record) {
  const { answers, help, slot } = record.response;
  const article = element('article');
  const details = element('details');
  const heading = element('summary', `참가 번호 ${String(slot).padStart(2, '0')} · ${cohort(slot)}`);
  details.append(heading, element('p', `${clipEdition(record.response)} / 기기 · ${devices[record.response.device] ?? '기록 없음'} / 첫 관문 · ${gateResults[record.response.gateResult] ?? '기록 없음'}`));
  const quote = (text) => { const p = element('p', text); p.className = 'ob-quote'; return p; };
  const assist = (q) => element('p', help[q] ? '도움 받음' : '도움 없이 응답');
  const risk = element('strong'), motion = element('strong');
  const update = () => {
    for (const [question, node] of [['risk', risk], ['motion', motion]]) {
      const result = verdict(record, question);
      node.textContent = result === null ? '미판정' : result ? '무도움 성공' : '통과 조건 미충족';
    }
  };
  update();
  details.append(element('h3', '첫 관문의 위험 칸과 빈칸'), quote(answers.risk), assist('risk'),
    gradeControl('실제 위험 칸과 일치', record, 'danger', update), gradeControl('선택한 카드의 빈칸과 일치', record, 'gap', update), risk,
    element('h3', '버티기와 전진을 구별한 단서'), quote(motions[answers.motion]), quote(answers.cue), assist('motion'),
    element('p', `이 번호의 재생 순서 · ${motions[expected(slot)]}`),
    gradeControl('설명한 단서가 화면의 자세·이동과 일치', record, 'cue', update), motion,
    element('h3', '다음 원정에서 고를 카드'), quote(answers.next), assist('next'));
  article.append(details);
  return article;
}

function refresh() {
  renderTotals();
  $('entries').replaceChildren(...[...records.keys()].sort((a, b) => a - b).map((slot) => renderRecord(records.get(slot))));
  $('empty').hidden = records.size > 0;
  $('export').disabled = !records.size;
}

function unpack(json) {
  if (json?.type !== TYPE) return [{ response: readResponse(json), grades: waiting() }];
  if (json.version !== 1 || !Array.isArray(json.entries) || !json.entries.length || json.entries.length > 10) throw new Error('판정 파일 형식을 확인하세요.');
  return json.entries.map((entry) => {
    if (!keys.every((key) => [null, true, false].includes(entry?.grades?.[key]))) throw new Error('판정 항목이 올바르지 않습니다.');
    return { response: readResponse(entry.response), grades: Object.fromEntries(keys.map((key) => [key, entry.grades[key]])) };
  });
}

function merge(target, incoming) {
  const previous = target.values().next().value;
  if (previous && clipEdition(previous.response) !== clipEdition(incoming.response)) {
    throw new Error('재생한 영상 버전이 다릅니다. 새 관찰자 탭에서 같은 버전의 응답끼리 집계하세요.');
  }
  const { slot } = incoming.response;
  const old = target.get(slot);
  if (!old) { target.set(slot, incoming); return; }
  const conflict = `참가 번호 ${slot}에 다른 응답 또는 판정이 있습니다. 파일을 확인하세요.`;
  if (JSON.stringify(old.response) !== JSON.stringify(incoming.response)) throw new Error(conflict);
  const grades = { ...old.grades };
  for (const key of keys) {
    if (incoming.grades[key] === null) continue;
    if (grades[key] !== null && grades[key] !== incoming.grades[key]) throw new Error(conflict);
    grades[key] = incoming.grades[key];
  }
  target.set(slot, { response: old.response, grades });
}

$('imports').addEventListener('change', async (event) => {
  const input = event.currentTarget;
  const files = [...input.files];
  if (!files.length) return;
  input.disabled = true;
  try {
    const entries = [];
    for (const file of files) {
      if (file.size > 1024 * 1024) throw new Error('파일 한 개의 크기는 1MiB 이하여야 합니다.');
      entries.push(...unpack(JSON.parse(await file.text())));
    }
    const merged = new Map(records);
    for (const entry of entries) merge(merged, entry);
    for (const [slot, record] of merged) records.set(slot, record);
    refresh();
    $('import-status').textContent = `불러온 응답 ${records.size}/10`;
  } catch (e) {
    $('import-status').textContent = `가져오지 못했습니다. ${e instanceof SyntaxError ? 'JSON 파일을 확인하세요.' : e.message}`;
  } finally {
    input.value = '';
    input.disabled = false;
  }
});
$('export').addEventListener('click', () => {
  const entries = [...records.values()].sort((a, b) => a.response.slot - b.response.slot);
  const groups = [1, 6].map((start) => {
    const group = entries.filter(({ response }) => cohort(response.slot) === cohort(start));
    return { cohort: cohort(start), responses: group.length, risk: totals(group, 'risk'), motion: totals(group, 'motion') };
  });
  download('melee-playtest-observations.json', { type: TYPE, version: 1, entries, groups });
});
refresh();
