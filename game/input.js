// input.js — one job: keyboard + mouse input for Gobble Getaway.
// Tracks held keys, edge-triggered presses, and canvas clicks (scaled to
// the canvas's own 1280x720 coordinates). The game consumes presses once
// per frame through endFrame(), so a single keydown never double-fires.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
    'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  ]);

  function onKeyDown(event) {
    if (GAME_KEYS.has(event.key)) event.preventDefault();
    if (!event.repeat) pressed.add(event.key);
    held.add(event.key);
  }

  function onKeyUp(event) {
    held.delete(event.key);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    clicks.push({ x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // True while any of the named keys is held down.
    down(...names) {
      return names.some((name) => held.has(name));
    },
    // True if any of the named keys went down since the last endFrame().
    wasPressed(...names) {
      return names.some((name) => pressed.has(name));
    },
    // Clicks since the last takeClicks(), in canvas coordinates.
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    // Call once at the end of every frame to clear edge-triggered presses.
    endFrame() {
      pressed.clear();
    },
  };
}
