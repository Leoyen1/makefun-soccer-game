// Backstreet Strikers — keyboard and mouse input.
// Reads WASD / arrow keys to run, Shift to sprint, Space or J to pass,
// K or a mouse click to shoot, and a click on a teammate to pass to them.
// Edge-triggered actions (passPressed, shootPressed) are set on the key or
// click and cleared by main.js after each simulation step, so one press
// fires exactly one action.

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    // The mouse position in canvas coordinates, or null when never moved.
    mouseX: null,
    mouseY: null,
    // Where the last shot was aimed, in canvas coordinates.
    aimX: null,
    aimY: null,
    // The id of a teammate the mouse is currently over, or null.
    hoveredMate: null,
    // The id of a teammate clicked this frame (a pass target), or null.
    clickedMate: null,
    // Set by main.js each frame so clicks can be mapped to world players.
    worldAt: null,
  };

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'KeyJ') {
      if (!event.repeat) input.passPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyK') {
      if (!event.repeat) input.shootPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') {
      if (!event.repeat) input.confirmPressed = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.aimX = point.x;
    input.aimY = point.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.aimX = point.x;
    input.aimY = point.y;
    // A click on a teammate passes to them; anywhere else shoots.
    if (typeof input.worldAt === 'function') {
      const mate = input.worldAt(point.x, point.y);
      if (mate) {
        input.clickedMate = mate;
        input.passPressed = true;
        return;
      }
    }
    input.shootPressed = true;
  });

  // The page never scrolls away from the game while it has focus.
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.sprint = false;
  });

  return input;
}

// Clear the one-shot actions after the simulation consumed them.
export function clearEdgeInput(input) {
  input.passPressed = false;
  input.shootPressed = false;
  input.confirmPressed = false;
  input.clickedMate = null;
}
