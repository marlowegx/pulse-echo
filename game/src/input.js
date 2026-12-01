// Keyboard and pointer input for Pulse Echo. The world only ever sees the
// plain object `snapshot()` returns, so the autopilot in shots.js can drive
// the same step function a human drives.
export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: 640, y: 360, down: false };
  const edges = { pulseReleased: false, restart: false, pause: false, any: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    edges.any = true;
    if (event.code === 'KeyR') edges.restart = true;
    if (event.code === 'KeyP') edges.pause = true;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (event.code === 'Space') edges.pulseReleased = true;
  }

  function onPointerMove(event) {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.down = true;
    edges.any = true;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    keys,
    pointer,
    snapshot() {
      return {
        up: keys.has('KeyW') || keys.has('ArrowUp'),
        down: keys.has('KeyS') || keys.has('ArrowDown'),
        left: keys.has('KeyA') || keys.has('ArrowLeft'),
        right: keys.has('KeyD') || keys.has('ArrowRight'),
        chargeHeld: keys.has('Space'),
        chargeReleased: edges.pulseReleased,
        restart: edges.restart,
        pause: edges.pause,
        anyKey: edges.any,
        pointerX: pointer.x,
        pointerY: pointer.y,
        pointerDown: pointer.down,
      };
    },
    consumeEdges() {
      edges.pulseReleased = false;
      edges.restart = false;
      edges.pause = false;
      edges.any = false;
    },
  };
}
