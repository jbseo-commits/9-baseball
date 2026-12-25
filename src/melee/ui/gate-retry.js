import { ZONES } from '../engine/zones.js';

// One answer to the first gap in this attempt. The player has just seen the
// exchange, so never ask them to redo a parry they already landed.
export function gateRetry(lesson, fighter, { shots, remedy }) {
  const firstHit = shots.find(s => s.kind === 'hit');
  const lost = shots.reduce((sum, s) => sum + (s.playerDamage || 0), 0);
  const target = firstHit && ZONES[firstHit.zone].short;
  const outcome = !firstHit ? '피해 없이 방어' : target + ' 피격 · ' + (shots.filter(s => s.kind === 'hit').length > 1 ? '총 ' : '') + '피해 ' + lost;
  const reply = (line, instruction) => ({ line, instruction, outcome, hit: !!firstHit });
  const liv = fighter === 'liv';
  const kind = remedy?.kind;
  if ((liv || fighter === 'hero') && kind) {
    if (kind === 'advance') return reply(
      liv ? '화살을 돌려보내고 뒤를 따라갔어야 했어.' : '칼은 나갔는데, 발이 늦었다.',
      '돌파도 예약한 다음 결정을 누르세요.');
    if (kind === 'finisher') return reply('줄이 손에 닿았는데. 한 번 더.',
      '정밀 받기와 함께 일섬을 예약하세요. 튕겨 내는 순간 줄을 끊습니다.');
    if (kind === 'hookReap') return reply('매듭이 풀릴 틈이었는데.',
      '결정하기 전에 가시 휩쓸기+를 예약하세요. 단련해서 기력이 들지 않아요.');
    if (kind === 'ironPoint') return reply('튕겼는데 찌르질 못했군.',
      '결정하기 전에 철야 찌르기+를 예약하세요. 단련해서 기력이 들지 않아요.');
    if (kind === 'cut') return reply('배로 오는 두 번째 발이 비었다.',
      '커트 가드를 복부에 놓으면 가슴까지 십자로 가립니다.');
    if (kind === 'wide' && liv) return reply('한 발을 튕겼더니, 발목으로 또 왔어.',
      '넓은 가드를 오른 다리에 놓으면 다리 높이 세 칸을 함께 막아요.');
    if (kind === 'wide') return reply('화살촉 끝만 쫓다간 늦겠어.',
      '넓은 가드를 한 번 누르면 위쪽 세 칸을 한꺼번에 가립니다.');
    if (kind === 'shaftGuard') return reply(lesson.id === 'liv-cross'
      ? '노를 세운다고 생각해. 머리부터 배까지 닿잖아.' : '놈의 두 발을 한 자루에 걸어 보자.',
      '자루 가로막기를 가슴에 놓으면 십자로 받아 냅니다.');
    if (kind === 'assist') return reply(
      liv ? '한 발을 튕겼더니, 발목으로 또 왔어.' : '둘째 발이 칼 밑으로 파고들었어.',
      '보조 받기로 둘째 발도 막아야 돌파할 수 있어요.');
    if (kind === 'precise') {
      if (lesson.followup === 'hookReap') return reply('받기만 해선 줄에 갈고리를 못 걸어.',
        '가슴이나 복부에 정밀 받기를 더해 한 발을 꼭 튕겨 내세요.');
      if (lesson.shots[0].profile === 'heavy') return reply(
        liv ? '붉은 촉은 힘으로 버틸 수가 없어.' : '붉은 놈은 받아도 파고드는군.',
        ZONES[remedy.zone].short + '에 정밀 받기를 놓으세요. 관통탄을 피해 없이 튕깁니다.');
      return reply(liv ? '또 낮게 쏘네. 이번엔 내가 먼저 읽었어.' : '한 곳을 노릴 때가 빈틈이야.',
        ZONES[remedy.zone].short + '에 정밀 받기를 놓아 확실히 튕겨 내세요.');
    }
  }
  return reply('한 번만 더. 이번엔 놓치지 않겠어.', lesson.retry);
}
