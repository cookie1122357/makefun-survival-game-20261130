// Emberwood — keyboard and mouse, nothing else.
// Keys are read as held directions; `pressed` holds the keys that went down
// since the last frame (main.js clears it after each update). Mouse positions
// are in the canvas's 1280 x 720 logical pixels; main.js adds the camera to
// get world coordinates.

import { VIEW } from './config.js';

export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    /** Keys pressed since the last frame; main.js clears this set. */
    pressed: new Set(),
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, down: false, worldX: 0, worldY: 0 },
    /** True for one frame when the left button went down. */
    clicked: false,
  };

  const updateDirection = (code, isDown) => {
    if (code === 'KeyW' || code === 'ArrowUp') input.up = isDown;
    if (code === 'KeyS' || code === 'ArrowDown') input.down = isDown;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = isDown;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = isDown;
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    updateDirection(event.code, true);
    input.pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    updateDirection(event.code, false);
  });
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.mouse.down = false;
  });

  const trackMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  };
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    trackMouse(event);
    input.mouse.down = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0) return;
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** Called by main.js after each update: edge events live for one frame only. */
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = false;
  };

  return input;
}
