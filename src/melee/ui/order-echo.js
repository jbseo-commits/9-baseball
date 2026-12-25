// A line to the voice, after the weapons separate. Check contacts rather
// than HP (some cards cost blood), and the two real distances rather than
// predicting a step from the instruction. Nothing persists beyond the fight.
export function orderEcho({ before, decision }, after, events) {
  const hurt = events.some(e => e.type === 'shot' && e.playerDamage > 0);
  const reason = decision.refused?.reason;
  const held = decision.held[0];
  const liv = before.player?.fighter === 'liv', { right, order } = decision;
  // 신뢰가 깎인 턴에 고맙다거나 내 말이 맞았다고 하지 않는다 (engine/ego.js syncDelta와 같은 갈래)
  if (right && order !== right) {
    if (reason) return liv ? '이번엔 내가 본 게 맞았어.' : '이번엔 내가 본 게 맞았군.';
    if (hurt && order !== 'free') return liv ? '네 말대로 했는데… 아파.' : '네 말대로 했는데, 맞았다.';
  }
  switch (reason) {
    case 'scorn': return hurt ? '…한 장이면 될 줄 알았다.' : '아직은 이 손이 더 빠르다.';
    case 'pride': return hurt ? '왜 붙잡았는지 이제 알겠군.' : '아까 맞은 걸 그대로 돌려주고 싶었다.';
    case 'fear': return hurt ? '물러서면 덜 아플 줄 알았어.' : '아직은 무서워. 다음에 한 번 더 불러 줘.';
  }
  switch (held) {
    case 'hesitate': {
      const advanced = after.distance === 'close' || before.distance === 'far' && after.distance === 'mid';
      if (advanced) return '네가 재촉해 주니 한 걸음은 가볍네.';
      return hurt ? '가려고 했어. 저게 먼저 닿았네.' : '발을 뗄 틈이 없었어. 조금만 더 봐 줘.';
    }
    case 'bravado': if (decision.order === 'press') return hurt ? '한 대 값은 톡톡히 받았지.' : '가라니까 칼이 가볍군.';
      return decision.plan.covers.length > 1 ? '네 말대로 한 장 더 댔어.' : '그래, 한 번 더 살피지.';
    case 'showoff': return '…벌써 끝난 줄 알았어.';
    case 'berserk': return '검보다 내가 먼저 나갈 뻔했어.';
    case 'homeward': return '그래. 배도 물살을 봐 가며 몰아야지.';
    case 'despair': return '알았어. 나까지 버리고 가진 않을게.';
    default: return null;
  }
}

// Only for the first planning beat. No prediction of an enemy roll, and no
// claim that the player already met Yeon, heard the voice, or cleared the gate.
export function atTheThreshold(fighter, enemy) {
  const liv = fighter === 'liv';
  switch (enemy) {
    case 'BELL-B01': return liv ? '종줄이 둘이야. 엉키기 전에 잡아야 해.' : '저 쌍종을 멈춰야 수레가 나온다.';
    case 'KILN-B01': return liv ? '불 한 점이면 돼. 등 하나 켤 만큼만.' : '한 줌만 얻자. 저것도 지킬 게 있어.';
    case 'ASH-B01': return liv ? '저 다리까지만 내 옆에서 세어 줘.' : '저 행렬만 지나면 첫 종이다.';
    default: return null;
  }
}
