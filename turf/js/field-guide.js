// One short line under the board while nothing is in hand. It reads the fight
// and never drives it; what a plan would do is the strip's job (main.js).
export function fieldGuide(state, device) {
  if (!state || state.result) return '';
  if (state.turn !== 'player') return '';
  const crew = state.units.filter(u => u.faction === 'player' && u.hp > 0), pad = device === 'pad';
  const ready = crew.filter(u => !(u.actedMove && u.actedAction)), sel = crew.find(u => u.uid === state.selected);
  if (!ready.length) return pad ? '' : 'Everybody is done. End the turn when you are ready.';
  if (!sel) return pad ? 'R1 picks somebody up' : device === 'keys' ? 'Tab picks somebody up' : 'Pick one of yours';
  if (state.round > 2) return '';
  const point = pad || device === 'keys' ? 'Point at' : device === 'mouse' ? 'Point at' : 'Tap';
  if (sel.actedAction) return `${sel.name} can still move. ${point} a tile inside the blue line.`;
  if (sel.actedMove) return state.attackTiles?.length ? `${sel.name} can still strike.` : `Nobody in ${sel.name}'s reach. Done keeps the momentum.`;
  return state.attackTiles?.length ? `${point} a rival to hit, or a tile to move to.` : `${point} a tile inside the blue line. Running makes the next blow harder.`;
}

export function bindActivation(element, action) {
  let last = -Infinity;
  const run = e => {
    if (element.disabled) return;
    if (e.type === 'click' && e.detail !== 0) return;
    e.preventDefault();
    const now = performance.now();
    if (now - last < 300) return;
    last = now;
    action(e);
    // Counted from when the work is DONE. One tap arrives as pointerup and then
    // touchend, and painting the next block can take longer than the guard: the
    // second half of the tap then landed on the new fight and restarted the run.
    last = performance.now();
  };
  for (const event of ['pointerup', 'touchend', 'click']) element.addEventListener(event, run);
}
