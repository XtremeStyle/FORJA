export interface PresentationPose {
  x: number;
  y: number;
  z: number;
  face: number;
  flip: number;
  roll: number;
  [key: string]: unknown;
}

export interface FixedStepFrame {
  elapsedSeconds: number;
  deltaSeconds: number;
  steps: number;
  alpha: number;
}

export class FixedStepClock {
  constructor(options?: { stepSeconds?: number; maxFrameSeconds?: number });
  readonly stepSeconds: number;
  readonly maxFrameSeconds: number;
  reset(): void;
  advance(timestampMs: number, update: (stepSeconds: number) => void, canContinue?: () => boolean): FixedStepFrame;
}

export function interpolatePose<T extends PresentationPose>(previous: T, current: T, alpha: number): T;
