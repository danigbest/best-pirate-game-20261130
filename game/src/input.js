// Keyboard + mouse state. The game reads this, never the DOM directly,
// so the same input map works for play and for scripted screenshots.
export const keys = Object.create(null);
export const mouse = { x: 0, y: 0, clicked: false, down: false };

export function bindInput(canvas, onAction) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!keys[e.key]) onAction(e.key);
    keys[e.key] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.down = true;
    mouse.clicked = true;
    onAction('click');
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    mouse.down = false;
  });
}

export function pressed(...names) {
  return names.some((n) => keys[n]);
}

export function consumeClick() {
  const c = mouse.clicked;
  mouse.clicked = false;
  return c;
}
