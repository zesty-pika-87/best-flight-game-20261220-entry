// Keyboard and mouse controls: A/D or arrows bank, arrows pitch, W/S
// throttle, and the mouse steers gently toward the cursor while held.
import { clamp } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, held: false };
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) / rect.width;
    mouse.y = (event.clientY - rect.top) / rect.height;
  });
  canvas.addEventListener('pointerdown', () => { mouse.held = true; });
  window.addEventListener('pointerup', () => { mouse.held = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheelDelta += event.deltaY < 0 ? 0.08 : -0.08;
  }, { passive: false });

  const input = {
    bank: 0, pitch: 0, throttleUp: false, throttleDown: false,
    throttleSet: null, wheelDelta: 0, mouse,
    read(state) {
      let bank = 0, pitch = 0;
      if (keys.has('a') || keys.has('arrowleft')) bank -= 1;
      if (keys.has('d') || keys.has('arrowright')) bank += 1;
      if (keys.has('arrowup')) pitch += 1;
      if (keys.has('arrowdown')) pitch -= 1;
      if (mouse.held && state.mode === 'fly') {
        bank += clamp((mouse.x - 0.5) * 2.4, -1, 1);
        pitch += clamp((0.5 - mouse.y) * 2.2, -1, 1);
      }
      input.bank = clamp(bank, -1, 1);
      input.pitch = clamp(pitch, -1, 1);
      input.throttleUp = keys.has('w') || keys.has('shift');
      input.throttleDown = keys.has('s') || keys.has('control');
      input.throttleSet = input.wheelDelta !== 0
        ? clamp(state.throttle + input.wheelDelta, 0, 1) : null;
      input.wheelDelta = 0;
      return input;
    },
    wasPressed(key) {
      if (pressed.has(key)) { pressed.delete(key); return true; }
      return false;
    },
    clearPressed() { pressed.clear(); },
  };
  return input;
}

// Which mission card a click lands on, for the title screen.
export function missionCardAt(mouse) {
  if (mouse.y < 548 / 720 || mouse.y > 676 / 720) return -1;
  const x = mouse.x * 1280;
  for (let i = 0; i < 3; i++) {
    const cardX = 44 + i * 404;
    if (x >= cardX && x <= cardX + 384) return i;
  }
  return -1;
}
