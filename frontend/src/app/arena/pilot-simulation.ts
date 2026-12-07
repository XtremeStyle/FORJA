import { advanceBotTimers } from '../../../public/legacy/bot-timers.js';
import type { BotTimerEvents, TimedBot } from '../../../public/legacy/bot-timers.js';
import { stepChassisMotion } from '../../../public/legacy/motion-core.js';
import type { MotionArena, MotionPhysicsAdapter, MotionResult } from '../../../public/legacy/motion-core.js';
import { advancePilotResources, resolveBoostState } from './resource-core.js';
import type { ResourceBot, ResourceControls } from './resource-core.js';

export type Pilot = TimedBot & ResourceBot & {
  i: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  face: number;
  flip: number;
  wheel: number;
  m: ResourceBot['m'] & { hp: number; speed: number; scale: number; name: string; weight: number; damage: number };
  buffs: Record<string, number> & { charge: number; nitro: number };
};

export interface PilotControls extends ResourceControls {
  throttle: number;
  turn: number;
  recover: boolean;
}

export interface PilotPhysicsPort extends MotionPhysicsAdapter {
  recover?(bot: Pilot): void;
}

export interface PilotStepEvents {
  damageEffect: null | { x: number; y: number; z: number; stage: number };
  recovered: boolean;
  boostStarted: boolean;
  actionStarted: boolean;
  overheatedStarted: boolean;
  overheatedEnded: boolean;
  boundaryHits: MotionResult['boundaryHits'];
  controlTime: number;
  drive: number;
}

export interface PilotStepOptions {
  physics?: PilotPhysicsPort | null;
  arena: MotionArena;
  energyRegenMultiplier?: number;
}

export function stepPilotSimulation(
  bot: Pilot,
  other: Pilot,
  controls: PilotControls,
  dt: number,
  { physics = null, arena, energyRegenMultiplier = 1 }: PilotStepOptions,
): PilotStepEvents {
  const timers: BotTimerEvents = advanceBotTimers(bot, dt, controls.recover);
  let damageEffect: PilotStepEvents['damageEffect'] = null;
  if (timers.damageEffect) {
    damageEffect = {
      x: bot.x + Math.sin(bot.face) * -0.48,
      y: 0.65 + bot.y,
      z: bot.z + Math.cos(bot.face) * -0.48,
      stage: bot.damageStage,
    };
  }
  if (timers.recovered) physics?.recover?.(bot);
  bot.flip += (timers.flipTarget - bot.flip) * Math.min(1, dt * 7);
  if (!physics) {
    bot.vy -= 10 * dt;
    bot.y += bot.vy * dt;
    if (bot.y < 0) {
      bot.y = 0;
      bot.vy = Math.max(0, -bot.vy * 0.18);
      if (bot.vy < 0.2) bot.vy = 0;
    }
  }
  const boostState = resolveBoostState(bot, controls);
  const motion = stepChassisMotion(bot, controls, dt, { physics, arena, boost: boostState.boost });
  const resources = advancePilotResources(bot, controls, dt, boostState.boost, energyRegenMultiplier);
  return {
    damageEffect,
    recovered: timers.recovered,
    boostStarted: boostState.started,
    actionStarted: resources.actionStarted,
    overheatedStarted: resources.overheatedStarted,
    overheatedEnded: resources.overheatedEnded,
    boundaryHits: motion.boundaryHits,
    controlTime: Math.hypot(bot.x - other.x, bot.z - other.z) < 4 && Math.abs(motion.drive) > 0.2 ? dt : 0,
    drive: motion.drive,
  };
}
