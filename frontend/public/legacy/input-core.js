const CONTROL_KEYS = Object.freeze([
  Object.freeze({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', action: 'KeyF', recover: 'KeyR', boost: 'KeyQ' }),
  Object.freeze({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', action: 'KeyJ', recover: 'KeyK', boost: 'KeyL' }),
]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const neutralControls = () => ({ throttle: 0, turn: 0, action: false, recover: false, boost: false });

/** Translate device state into the stable pilot-control port used by simulation. */
export function resolvePlayerControls({ pilot, mode, keys, pressed = new Set(), gamepads = [], external = {} }) {
  if (mode === 'training' && pilot.i !== 0) return neutralControls();
  if (pilot.i !== 0 && mode !== 'local') return null;

  const keymap = CONTROL_KEYS[pilot.i];
  const down = name => keys.has(keymap[name]) || pressed.has(keymap[name]);
  const pad = gamepads[pilot.i];
  const axis = index => Math.abs(pad?.axes?.[index] || 0) > 0.17 ? pad.axes[index] : 0;
  const button = index => !!pad?.buttons?.[index]?.pressed;

  return {
    throttle: clamp(Number(down('up')) - Number(down('down')) - axis(1) + (external.throttle || 0), -1, 1),
    turn: clamp(Number(down('left')) - Number(down('right')) - axis(0) + (external.turn || 0), -1, 1),
    action: down('action') || button(7) || button(0) || !!external.action,
    recover: down('recover') || button(2) || !!external.recover,
    boost: down('boost') || button(1) || !!external.boost,
  };
}

export { CONTROL_KEYS };
