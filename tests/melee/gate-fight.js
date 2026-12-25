import { commitTurn } from '../../src/melee/engine/battle.js';
import { egoDecide, readVolley, rightOrder } from '../../src/melee/engine/ego.js';
import { createGateFight, gatePlans, gateUnion, GATE_ROUNDS, nextGateFight, setGateRound } from '../../src/melee/campaign/trust-gate.js';
import { egoAfterTurn, syncReason } from '../../src/melee/ui/ego-mode.js';

/** 화면 없이 1장의 한 싸움을 화면과 같은 규칙으로 치른다. 지시를 안 주면 매 합 공격을 읽어 맞는 말을 한다. 'keep'이면 첫 합의 말을 그대로 둔다. */
export function playGateFight(fighter, carry, orders = []) {
  let state = createGateFight(fighter, carry), trust = carry.trust;
  const rounds = [];
  let first = null;
  for (let at = 0; at < GATE_ROUNDS; at++) {
    const before = state, right = rightOrder(before, fighter), order = orders === 'keep' ? first ??= right : orders[at] ?? right, united = gateUnion(fighter, carry.index, at);
    const decision = egoDecide(state, { fighter, order, trust, united }, plans => gatePlans(fighter, carry.index, at, plans));
    const { state: after, events, analysis } = commitTurn(state, decision.plan);
    const heard = egoAfterTurn(trust, before, after, decision);
    rounds.push({ order, kind: readVolley(before).kind, leak: readVolley(before).leak, decision, sync: heard.sync, delta: heard.sync - trust, raw: heard.delta, why: syncReason(decision, before, after), united,
      taken: before.player.hp - after.player.hp, dealt: before.enemy.hp - after.enemy.hp, before, events, analysis,
      spot: events.findLast(e => e.type === 'shot' && e.kind === 'hit')?.zone ?? null });
    trust = heard.sync;
    state = at + 1 < GATE_ROUNDS ? setGateRound(after, fighter, carry.index, at + 1) : after;
  }
  return { state, rounds, carry: nextGateFight(carry, { hp: state.player.hp, enemyHp: state.enemy.hp, trust, order: rounds.at(-1).order, rounds }) };
}
