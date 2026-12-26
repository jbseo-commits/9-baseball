import { createBattle, commitTurn } from '../engine/index.js';
import { storagePrefix } from '../storage-scope.js';
import { chooseOpening } from '../campaign/first-exchange.js';
import { worstContact } from './defeat-recap.js';

// Store inputs, never an arbitrary battle object or a copy of the hidden draw.
// Keep one receipt in this tab per fighter and mode, scoped to a dated scar.
const cache = new Map();
const slot = (fighter, ego) => storagePrefix + 'melee:lesson:1:' + fighter + (ego ? ':orders' : ':cards');
export function keepStudy(fighter, ego, trace, receipt) {
  if (!receipt || !trace) return;
  const key = slot(fighter, ego);
  const row = { ...receipt, enemy:trace.enemy, at:trace.at, fighter, ego };
  cache.set(key, row);
  try { sessionStorage.setItem(key, JSON.stringify(row)); } catch { /* this page only */ }
}

export function readStudy(fighter, ego, trace) {
  if (!trace) return null;
  const key = slot(fighter, ego);
  try {
    const data = cache.get(key) ?? JSON.parse(sessionStorage.getItem(key));
    if (data?.fighter === fighter && data.ego === ego && data.enemy === trace.enemy && data.at === trace.at
      && data.turn > 0 && data.turn <= 80 && data.plans?.length === data.turn && Array.isArray(data.deck)
      && Number.isInteger(data.zone) && data.zone >= 0 && data.zone < 9) return data;
  } catch { /* no storage */ }
  return null;
}

// 손으로 맞춘 턴은 그때 누른 결과까지 있어야 같은 턴이 된다
const byHand = action => action.marks ? { marks: action.marks } : null;

export function rebuildTurn(receipt, encounter) {
  try {
    const { fighter, startDistance, rally = false, deck, hp, mods, plans, seed, turn } = receipt;
    if ((encounter?.id ?? null) !== receipt.enemy || plans.length !== turn || turn > 80) return null;
    if (encounter && Number.isInteger(receipt.opening)) {
      encounter = chooseOpening({ encounter }, { move:receipt.opening, pair:receipt.pair, hp:receipt.enemyHp }).encounter;
    }
    let before = createBattle(seed, { fighter, startDistance, encounter, expeditionDeck:deck, playerHp:hp, run:mods, rally });
    for (const action of plans.slice(0, -1)) before = commitTurn(before, action.plan, byHand(action)).state;
    const attempt = plans.at(-1);
    const original = commitTurn(before, attempt.plan, byHand(attempt));
    const worst = worstContact(null, before, original);
    if (before.turn !== turn || worst?.lost !== receipt.lost || worst?.shot.zone !== receipt.zone
      || before.intent.patternId !== receipt.pattern || before.hand.join() !== receipt.hand) return null;
    return { before, attempt, index:worst.shot.index, ground:!!worst.shot.ground, lost:worst.lost, zone:receipt.zone,
      total:before.player.hp - original.state.player.hp };
  } catch { return null; } // moved cards or an obsolete rule set cannot masquerade as the same hand
}

export function compareTurn(study, outcome) {
  const shot = outcome.events.find(e => e.type === 'shot' && e.index === study.index);
  return { delta:study.total - (study.before.player.hp - outcome.state.player.hp),
    taken:study.before.player.hp - outcome.state.player.hp,
    status:shot ? shot.pierceGuard ? '관통 완화' : ({ hit:'피격', evade:'회피', guard:'막기', parry:'패링' })[shot.kind]
      : outcome.state.phase === 'lost' ? '앞선 공격에 쓰러짐' : '공격 전 차단' };
}
