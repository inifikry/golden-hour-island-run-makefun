// Golden Hour Island Run — keyboard (and menu clicks).
// Tracks held keys and edge-triggered presses. The flight model
// reads pitch/roll/throttle from here each frame; the screens read
// the pressed keys. No mouse flying: the mouse only picks a sortie
// on the title screen.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let clickX = -1;
  let clickY = -1;
  let clicked = false;

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.key.toLowerCase());
    keys.add(event.key.toLowerCase());
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    clickX = ((event.clientX - rect.left) / rect.width) * 1280;
    clickY = ((event.clientY - rect.top) / rect.height) * 720;
    clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  function held(...names) {
    return names.some((name) => keys.has(name));
  }

  return {
    // Continuous flight axes, -1..1.
    readFlight() {
      const pitch = (held('arrowdown', 's') ? 1 : 0) - (held('arrowup', 'w') ? 1 : 0);
      const roll = (held('arrowleft', 'a') ? 1 : 0) - (held('arrowright', 'd') ? 1 : 0);
      const throttleDelta = (held('shift') ? 0.55 : 0) - (held('control') ? 0.55 : 0);
      return { pitch, roll, throttleDelta, brake: held(' ') };
    },
    // True once for the frame the key went down.
    wasPressed(name) {
      return pressed.has(name.toLowerCase());
    },
    // True once for a click; coordinates are in HUD space (1280x720).
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    endFrame() {
      pressed.clear();
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('click', onClick);
    },
  };
}
