/**
 * Browser-independent fixed-step clock. The game owns simulation updates;
 * renderers consume the returned interpolation fraction separately.
 */
export class FixedStepClock {
  constructor({ stepSeconds = 1 / 60, maxFrameSeconds = 0.15 } = {}) {
    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) throw new RangeError('stepSeconds must be positive');
    if (!Number.isFinite(maxFrameSeconds) || maxFrameSeconds < stepSeconds) throw new RangeError('maxFrameSeconds must be at least one step');
    this.stepSeconds = stepSeconds;
    this.maxFrameSeconds = maxFrameSeconds;
    this.previousTimestamp = null;
    this.accumulator = 0;
  }

  reset() {
    this.previousTimestamp = null;
    this.accumulator = 0;
  }

  advance(timestampMs, update, canContinue = () => true) {
    if (!Number.isFinite(timestampMs)) throw new TypeError('timestampMs must be finite');
    if (typeof update !== 'function' || typeof canContinue !== 'function') throw new TypeError('clock callbacks must be functions');
    const elapsedSeconds = this.previousTimestamp === null
      ? 0
      : Math.max(0, (timestampMs - this.previousTimestamp) / 1000);
    this.previousTimestamp = timestampMs;
    const deltaSeconds = Math.min(this.maxFrameSeconds, elapsedSeconds);
    this.accumulator += deltaSeconds;

    let steps = 0;
    while (this.accumulator + 1e-12 >= this.stepSeconds && canContinue()) {
      this.accumulator = Math.max(0, this.accumulator - this.stepSeconds);
      update(this.stepSeconds);
      steps++;
    }

    return {
      elapsedSeconds,
      deltaSeconds,
      steps,
      alpha: Math.min(1, this.accumulator / this.stepSeconds),
    };
  }
}

/** Interpolates only presentation pose; simulation state remains authoritative. */
export function interpolatePose(previous, current, alpha) {
  const amount = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 0));
  const mix = (from, to) => from + (to - from) * amount;
  const angle = (from, to) => {
    const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + delta * amount;
  };
  return {
    ...current,
    x: mix(previous.x, current.x),
    y: mix(previous.y, current.y),
    z: mix(previous.z, current.z),
    face: angle(previous.face, current.face),
    flip: mix(previous.flip, current.flip),
    roll: mix(previous.roll, current.roll),
  };
}
