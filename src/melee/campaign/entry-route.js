// Where the player lands when the gate prologue closes. The deck expedition is the main road: a first-run
// prologue leads into it whether it was played to the end or skipped. The ?tutorial preview returns to the
// practice map.
export function afterPrologue(status, screen) {
  return screen === 'tutorial' && (status === 'completed' || status === 'skipped') ? 'expedition' : 'map';
}
