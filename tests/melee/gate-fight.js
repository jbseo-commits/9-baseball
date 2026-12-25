import { commitTurn } from '../../src/melee/engine/battle.js';
import { egoCandidates, egoDecide } from '../../src/melee/engine/ego.js';
import { createGateFight, gateFight, gatePlans, gateUnion, GATE_ROUNDS, nextGateFight, setGateRound } from '../../src/melee/campaign/trust-gate.js';
import { egoAfterTurn, syncReason } from '../../src/melee/ui/ego-mode.js';

/** 화면 없이 1장의 한 싸움을 화면과 같은 규칙으로 치른다. 지시를 안 주면 권한 지시를 따른다. */
export function playGateFight(fighter, carry, orders = Array(GATE_ROUNDS).fill(gateFight(fighter, carry.index).order)) {
  let state = createGateFight(fighter, carry), trust = carry.trust;
  const rounds = [];
  for (let at = 0; at < GATE_ROUNDS; at++) {
    const before = state, order = orders[at], united = gateUnion(fighter, carry.index, at);
    const decision = egoDecide(state, { fighter, order, trust, united }, gatePlans(fighter, carry.index, at, egoCandidates(state)));
    const { state: after, events, analysis } = commitTurn(state, decision.plan);
    const heard = egoAfterTurn(trust, before, after, decision);
    rounds.push({ order, decision, sync: heard.sync, delta: heard.sync - trust, raw: heard.delta, why: syncReason(decision, before, after), united,
      taken: before.player.hp - after.player.hp, dealt: before.enemy.hp - after.enemy.hp, before, events, analysis,
      spot: events.findLast(e => e.type === 'shot' && e.kind === 'hit')?.zone ?? null });
    trust = heard.sync;
    state = at + 1 < GATE_ROUNDS ? setGateRound(after, fighter, carry.index, at + 1) : after;
  }
  return { state, rounds, carry: nextGateFight(carry, { hp: state.player.hp, enemyHp: state.enemy.hp, trust, order: orders.at(-1), rounds }) };
}
