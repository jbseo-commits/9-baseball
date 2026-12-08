// Where the player lands when the gate prologue closes. Only a first-run prologue that was played to the
// end leads into the deck expedition (the main road); a skip, the ?tutorial preview and a replay from the
// map all return to the map.
export function afterPrologue(status, screen) {
  return status === 'completed' && screen === 'tutorial' ? 'expedition' : 'map';
}
