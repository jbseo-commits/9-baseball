import { touchBonus } from '../engine/timing.js';
import { ZONES } from '../engine/zones.js';

/**
 * What the player just committed to with a card, so the screen can say it out loud: a placed guard flies from the hand
 * and pins to the body where it now blocks, and a toggled card (stance, counter, advance, finisher, evade, technique)
 * pops its effect over the hero. Only additions speak; taking a card back simply returns it to the hand.
 *
 *   prev, next  plans before and after the change (covers: [{ source, zone }], mods, move, finisher, evade, followup, mastery)
 *   describe    (source) -> { name, text } for a hand card or a basic action
 *   analysis    the next plan's analysis (covers with their cells, parryChance per zone)
 * Returns [{ source, name, text, zone, zones, chance }] where zone is the body point to fly to (null: pop over the hero).
 */
export function planUses(prev, next, describe, analysis) {
  if (!prev || !next) return [];
  const uses = [];
  const was = new Map(prev.covers.map((c) => [c.source, c.zone]));
  for (const cover of next.covers) {
    if (was.get(cover.source) === cover.zone) continue;
    const card = describe(cover.source);
    if (!card) continue;
    const cells = analysis?.covers?.find((c) => c.source === cover.source)?.cells ?? [cover.zone];
    const chance = analysis?.parryChance?.[cover.zone];
    const pierce = analysis?.shots?.some(s => s.red && s.target === cover.zone && s.parry === 0);
    uses.push({ source: cover.source, name: card.name, text: card.text, zone: cover.zone, moved: was.has(cover.source), pierce,
      zones: cells.map((z) => ZONES[z]?.short).filter(Boolean),
      chance: card.precise ? 1 : Number.isFinite(chance) ? chance : null });
  }
  for (const uid of next.mods ?? []) {
    if ((prev.mods ?? []).includes(uid)) continue;
    const card = describe(uid);
    if (card) uses.push({ source: uid, name: card.name, text: card.text, zone: null, zones: [], chance: null });
  }
  const toggles = [['move', 'advance'], ['finisher', 'finisher'], ['evade', 'evade'], ['mastery', 'mastery'], ['focus', 'focus']];
  for (const [key, source] of toggles) {
    if (!next[key] || prev[key]) continue;
    const card = describe(source);
    if (card) uses.push({ source, name: card.name, text: card.text, zone: null, zones: [], chance: null });
  }
  if (next.followup && next.followup !== prev.followup) {
    const card = describe(next.followup);
    if (card) uses.push({ source: next.followup, name: card.name, text: card.text, zone: null, zones: [], chance: null });
  }
  return uses;
}

/** The one line a use says: what it blocks (or does) right now. */
export function useLine(use, touch = false) {
  if (use.zones.length) {
    const where = use.zones.length > 1 ? use.zones.length + '부위' : use.zones[0];
    if (use.pierce) return where + ' · 관통 피해 감소';
    const gain = touch && use.chance != null ? touchBonus(use.chance) : 0;
    if (touch) return where + ' 방어' + (use.chance >= 1 ? ' · 패링 확정' : gain ? ` · 맞추면 반격 +${gain}` : '');
    const odds = use.chance == null ? '' : use.chance >= 1 ? ' · 패링 확정' : ` · 패링 ${Math.round(use.chance * 100)}%`;
    return where + ' 방어' + (use.zones.length > 1 ? odds.replace('패링', '중심 패링') : odds);
  }
  return use.text ?? '';
}
