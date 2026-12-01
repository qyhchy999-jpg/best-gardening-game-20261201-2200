// Gardenkeeper input: keyboard + mouse, nothing else.
// Keys: WASD/arrows move, 1/2/3 pick a seed, Space/E use the tool on the plot
// under the gardener, N end day, R restart, M mute. Mouse: click a plot to act
// on it, click a seed card to pick it, click buttons. Clicking the garden also
// walks the gardener toward that spot.
export function createInput() {
  return {
    keys: new Set(),
    pointer: { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 },
    actionPressed: false, // Space or E, consumed once per press
    endDayPressed: false,
    restartPressed: false,
    mutePressed: false,
    toolPicked: null, // 'seed' | 'can' | 'harvest' from the HUD
    seedPicked: null, // crop id from the HUD
    buyPicked: null, // crop id whose + button was clicked
    endDayClicked: false,
    startClicked: false,
  };
}

export function attachInput(input, canvas) {
  const keymap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    const dir = keymap[e.code];
    if (dir) input.keys.add(dir);
    if (e.code === 'Space' || e.code === 'KeyE') input.actionPressed = true;
    if (e.code === 'KeyN') input.endDayPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    if (e.code === 'Digit1') input.seedPicked = 'lettuce';
    if (e.code === 'Digit2') input.seedPicked = 'tomato';
    if (e.code === 'Digit3') input.seedPicked = 'pumpkin';
    if (e.code === 'Digit4') input.toolPicked = 'can';
    if (e.code === 'Digit5') input.toolPicked = 'seed';
  });
  window.addEventListener('keyup', (e) => {
    const dir = keymap[e.code];
    if (dir) input.keys.delete(dir);
  });
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (e) => {
    const p = toLocal(e);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLocal(e);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.down = true;
    input.pointer.clicked = true;
    input.pointer.clickX = p.x;
    input.pointer.clickY = p.y;
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
}

export function consumeClick(input) {
  if (!input.pointer.clicked) return null;
  input.pointer.clicked = false;
  return { x: input.pointer.clickX, y: input.pointer.clickY };
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
