import type { AIPilot } from './ai-policy.js';

export interface MotionControls {
  throttle: number;
  turn: number;
}

export interface MotionArena {
  obstacles: Array<[x: number, z: number, width: number, depth: number]>;
}

export interface MotionPhysicsAdapter {
  drive(bot: AIPilot, targetX: number, targetZ: number, gain: number): void;
}

export interface MotionResult {
  boost: boolean;
  drive: number;
  speed: number;
  boundaryHits: Array<{ x: number; z: number }>;
}

export function stepChassisMotion(
  bot: AIPilot & { y: number; wheel: number; m: AIPilot['m'] & { speed: number; scale: number }; buffs: { nitro: number } },
  controls: MotionControls,
  dt: number,
  options: { physics?: MotionPhysicsAdapter | null; arena: MotionArena; boost: boolean },
): MotionResult;
