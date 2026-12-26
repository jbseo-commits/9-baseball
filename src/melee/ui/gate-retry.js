import { ZONES } from '../engine/zones.js';

// One answer to the first gap in this attempt. The player has just seen the
// exchange, so never ask them to redo a parry they already landed.
export function gateRetry(lesson, fighter, { shots, remedy }) {
  const firstHit = shots.find(s => s.kind === 'hit');
  const lost = shots.reduce((sum, s) => sum + (s.playerDamage || 0), 0);
  const target = firstHit && ZONES[firstHit.zone].short;
  const outcome = !firstHit ? '피해 없이 방어' : target + ' 피격 · ' + (shots.filter(s => s.kind === 'hit').length > 1 ? '총 ' : '') + '피해 ' + lost;
  const reply = (line, instruction) => ({ line, instruction, outcome, hit: !!firstHit });
  const liv = fighter === 'liv', kind = remedy?.kind;
  // 까닭은 전사가 한마디로, 할 일은 어느 카드를 누를지 한 문장으로만 말한다
  const line = kind && (liv || fighter === 'hero') && {
    advance: liv ? '튕겨 내고 다가갔어야 했어.' : '튕겨 냈는데, 발이 늦었다.',
    finisher: '줄이 코앞이었는데. 한 번 더.',
    hookReap: '갈고리를 걸 틈이었는데.', ironPoint: '튕겼는데 찌르질 못했군.',
    cut: '두 번째 화살을 못 막았다.',
    wide: liv ? '튕겨 냈더니, 다리로 또 왔어.' : '위쪽을 넓게 막아야 했다.',
    shaftGuard: '긴 자루를 앞에 세우면 다 막을 수 있어.',
    assist: liv ? '튕겨 냈더니, 또 한 발이 왔어.' : '두 번째 화살을 못 막았다.',
    precise: lesson.shots[0].profile === 'heavy' ? (liv ? '붉은 화살은 튕겨 내야 해. 막아도 뚫고 와.' : '붉은 화살은 막아도 뚫고 들어온다.') : liv ? '이번엔 어디로 올지 알아. 튕겨 낼게.' : '어디로 올지 안다. 이번엔 튕겨 낸다.',
  }[kind];
  return line ? reply(line, '빛나는 카드를 차례로 모두 누르고 ‘결정’을 누르세요. ' + '빠진 카드는 ‘' + NAMES[kind] + (kind === 'finisher' ? '’이에요.' : '’예요.'))
    : reply('한 번만 더. 이번엔 놓치지 않겠어.', lesson.retry);
}
const NAMES = { advance: '돌파', finisher: '일섬', hookReap: '가시 휩쓸기', ironPoint: '철야 찌르기', cut: '커트 가드', wide: '넓은 가드', shaftGuard: '자루 가로막기', assist: '보조 받기', precise: '정밀 받기' };
