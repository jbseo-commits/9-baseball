import { deckEntryDef } from '../engine/content.js';
import { rewardOptions, rewardStopKind } from './deck-run.js';

// 에고 원정의 카드 보상 (작가 요청 2026-12-25: "에고에 따라 집으려는 카드가 있고 거기에 따라 신뢰도 업다운").
// 전사는 성향대로 한 장에 손을 뻗는다. 집어 주면 신뢰가 오르고, 다른 걸 고르면 내린다.
// 다만 내가 고른 카드가 다음 싸움들에서 실제로 쓰여 이기면 "네가 고른 게 맞았군" 하고 더 크게 돌아온다. 수치는 가안이다.
export const WISH = { grant: .1, deny: -.07, denyTrusted: -.03, trusted: .6, repay: .1, cap: .95 };

const blow = d => (d.strike ? Math.max(...Object.values(d.strike)) / 4 : 0) + (d.woundStrike ? 2 : 0);
const cells = d => ({ row: 3, cross: 5 })[d.shape] ?? 0;
// 검사: 맞바꾸고 크게 친다. 넓게 막는 카드는 눈에 안 든다
const hero = d => blow(d) * 2 + (d.role === 'followup' ? 4 : 0) + (d.counterBonus ?? 0) / 2 + (d.preciseBonus ?? 0) / 3 + (d.precise ? 2 : 0) + (d.hpCost ? 1 : 0) - cells(d);
// 리브: 넓게 덮고 덜 맞는다. 제 몸을 깎는 카드는 싫어한다
const liv = d => cells(d) * 1.5 + (d.shield ?? 0) + (d.ward ?? 0) / 2 + (d.draw ?? 0) + (d.energyNext ?? 0) - (d.hpCost ? 5 : 0) - blow(d) / 2;
const TASTE = { hero, liv };
// 많이 다친 채로 고르면 성향이 더 뚜렷해진다
const mood = run => (run.hp <= 50 ? 'hurt' : 'calm');

/** 이번 보상에서 전사가 손을 뻗는 카드. 후보가 하나뿐이거나 이야기 없는 인물이면 없다. */
export function cardWish(run, stop) {
  if (!TASTE[run.fighter] || !run.pending || run.relicPending || rewardStopKind(run, stop) === 'camp') return null;
  return reachFor(run, rewardOptions(run, stop));
}

/** 놓인 카드들 가운데 전사가 손을 뻗는 것. 전투 보상과 2장의 모닥불이 같이 쓴다. */
export function reachFor(run, offers) {
  const taste = TASTE[run.fighter];
  if (!taste || offers.length < 2) return null;
  let top = null, best = -Infinity;
  for (const { kind, entry } of offers) {
    const score = taste(deckEntryDef(entry ?? kind));
    if (score > best) { best = score; top = kind; }
  }
  const def = deckEntryDef(offers.find(o => o.kind === top).entry ?? top);
  const why = run.fighter === 'hero' ? (def.strike ? 'strike' : 'reach') : cells(def) ? 'wide' : 'reach';
  return { kind: top, why: mood(run) === 'hurt' ? 'hurt' : why };
}

// 카드로는 95%까지만 오른다. 싸움으로 이미 그 위에 있다면 깎지 않는다
const clamp = (t, from = 0) => Math.max(0, Math.min(t > from ? Math.max(WISH.cap, from) : 1, Math.round(t * 100) / 100));
export const denyCost = trust => ((trust ?? 0) >= WISH.trusted ? WISH.denyTrusted : WISH.deny);

/** 고른 결과. 다른 카드를 골랐다면 그 카드를 기억해 두었다가 쓰일 때 갚는다. */
export function settleWish(run, wish, choice) {
  const trust = run.trust ?? 0;
  if (!wish || choice?.field) return { trust: run.trust, wish: run.wish, reply: null };
  const granted = choice?.kind === wish.kind;
  const next = clamp(trust + (granted ? WISH.grant : denyCost(trust)), trust);
  return { trust: next || undefined, wish: granted ? undefined : choice?.kind ?? undefined,
    reply: granted ? 'granted' : !choice ? 'skipped' : trust >= WISH.trusted ? 'yielded' : 'denied', change: next - trust };
}

/** 이긴 싸움에서 내가 고른 카드가 정말 쓰였는가. */
export function repayWish(run, trust, log = []) {
  if (!run.wish) return null;
  const used = log.some(({ plan }) => plan.covers.some(c => c.split('@')[0] === run.wish) || plan.mods.includes(run.wish)
    || plan.followup === run.wish || plan.strike?.includes(run.wish));
  if (!used) return null;
  const next = clamp((trust ?? 0) + WISH.repay, trust ?? 0);
  return { trust: next, kind: run.wish, change: next - (trust ?? 0) };
}

// 대사 (가안)
export const WISH_LINES = {
  hero: { strike: '저 칼로 하지. 먼저 벨 수 있어.', reach: '저걸로 하지. 손이 먼저 갔다.', hurt: '맞은 만큼 돌려줄 게 필요해. 저거다.',
    granted: '좋은 눈이군. 이거면 돼.', denied: '…칼을 쥐는 건 나인데.', yielded: '네가 고른 데엔 까닭이 있겠지.', skipped: '빈손으로 가자고?', repaid: '네가 고른 게 맞았군.' },
  liv: { wide: '나 저거 갖고 싶어. 넓게 덮이잖아.', reach: '저거, 손에 익을 것 같아.', hurt: '이제 그만 맞고 싶어. 저걸로 하자.',
    granted: '고마워. 꼭 쥐고 있을게.', denied: '…알았어. 네 말대로 할게.', yielded: '네가 골랐으면, 믿어볼게.', skipped: '아무것도 안 가져가?', repaid: '네가 골라 준 거, 덕분에 살았어.' },
};
