export const TECH_FORM_PARRY = 0.12;
export const TECH_PIERCE_REDUCTION = 3;

export function availableMastery(state, kind) {
  const tech = state.pilot?.tech;
  if (!tech || tech.signature !== kind || state.pilot?.masterySpent) return null;
  return tech.capstone ?? null;
}

/** Called only on a resolved signature, on the resolver's private state clone. */
export function applyTechFollowThrough(state, events, kind, mastery) {
  const pilot = state.pilot;
  const tree = pilot?.tech;
  if (tree?.signature !== kind) return 0;
  const hpBefore = state.player.hp;
  if (tree.relay === 'prepare') pilot.techDraw = tree.support;
  if (tree.relay === 'breath') pilot.techEnergy = Math.max(pilot.techEnergy ?? 0, 1);
  if (tree.relay === 'ward') pilot.techWard = 3;
  if (tree.relay === 'mend' && !events.some((event) => event.type === 'shot' && event.kind === 'hit')) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
  }
  if (mastery) {
    pilot.masterySpent = true;
    if (mastery.mode === 'tempo' || mastery.mode === 'retreat') pilot.techDraw = tree.support;
    if (mastery.mode === 'tempo') pilot.techEnergy = 2;
    if (mastery.mode === 'breach' || mastery.mode === 'rip') pilot.techEnergy = Math.max(pilot.techEnergy ?? 0, 1);
    if (mastery.mode === 'guard') {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8);
      pilot.techWard = 8;
    }
  }
  return state.player.hp - hpBefore;
}

export function masteryDamage(mastery) {
  if (mastery?.mode === 'crush') return 12;
  if (mastery?.mode === 'rip') return 9;
  return 0;
}
