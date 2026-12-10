export const currentStudyVersion = 3;
export const clipEdition = ({ version }) => version === 3 ? '접점 수정본' : '초기 녹화본';
export const cohort = (slot) => slot <= 5 ? '초심자' : '덱빌더 경험자';
export const devices = { phone: '휴대폰', tablet: '태블릿', pc: 'PC' };
export const gateResults = { won: '승리', lost: '패배', left: '중간 종료' };
export const order = (slot) => slot % 2 ? ['a', 'b'] : ['b', 'a'];

// Copy only protocol fields. Imported files never supply markup, links or participant identity.
export function readResponse(value) {
  const { version, slot, answers, help } = value ?? {};
  if (![1, 2, currentStudyVersion].includes(version) || !Number.isInteger(slot) || slot < 1 || slot > 10 || !answers || !help) throw new Error('참가 기록 형식을 확인하세요.');
  const response = { version, slot, answers: {}, help: {} };
  if (version >= 2) {
    if (typeof value.device !== 'string' || !Object.hasOwn(devices, value.device)
      || typeof value.gateResult !== 'string' || !Object.hasOwn(gateResults, value.gateResult)) throw new Error('플레이 기기와 첫 관문 결과를 확인하세요.');
    response.device = value.device;
    response.gateResult = value.gateResult;
  }
  for (const key of ['risk', 'cue', 'next']) {
    if (typeof answers[key] !== 'string' || !answers[key].trim() || answers[key].length > 1200) throw new Error('답변을 확인하세요.');
    response.answers[key] = answers[key].trim();
  }
  if (!['first-hold', 'first-advance', 'unsure'].includes(answers.motion)) throw new Error('장면 구분 답변을 확인하세요.');
  response.answers.motion = answers.motion;
  for (const key of ['risk', 'motion', 'next']) {
    if (typeof help[key] !== 'boolean') throw new Error('문항별 도움 여부를 확인하세요.');
    response.help[key] = help[key];
  }
  return response;
}

export function download(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
