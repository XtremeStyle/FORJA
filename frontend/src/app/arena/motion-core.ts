import type { AIPilot } from '../../../public/legacy/ai-policy.js';

export interface MotionControls {
  throttle: number;
  turn: number;
}

export interface MotionArena {
  obstacles: Array<[x: number, z: number, width: number, depth: number]>;
}

export interface MotionPilot extends AIPilot {
  y: number;
  wheel: number;
  face: number;
  m: AIPilot['m'] & { speed: number; scale: number };
  buffs: Record<string, number> & { nitro: number };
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

export interface MotionOptions {
  physics?: MotionPhysicsAdapter | null;
  arena: MotionArena;
  boost: boolean;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

/** One deterministic horizontal chassis step; rendering and effects stay outside. */
export function stepChassisMotion(
  bot: MotionPilot,
  controls: MotionControls,
  dt: number,
  { physics = null, arena, boost }: MotionOptions,
): MotionResult {
  const speed = bot.m.speed * (0.54 + 0.46 * bot.hp / bot.m.hp) *
    Math.min(1.45, (boost ? 1.30 : 1) * (bot.buffs.nitro > 0 ? 1.18 : 1));
  const drive = bot.flipTimer > 0 || bot.y > 0.18 || bot.hp <= 0 ? 0 : controls.throttle;
  bot.face = wrapAngle(bot.face + controls.turn * dt * 2.75 * (bot.flipTimer > 0 ? 0.06 : 1));
  const targetX = Math.sin(bot.face) * drive * speed;
  const targetZ = Math.cos(bot.face) * drive * speed;
  const gain = dt * (Math.abs(drive) > 0.01 ? 3.7 : 2.8);

  if (physics) physics.drive(bot, targetX, targetZ, gain);
  else {
    bot.vx += (targetX - bot.vx) * gain;
    bot.vz += (targetZ - bot.vz) * gain;
    bot.x += bot.vx * dt;
    bot.z += bot.vz * dt;
  }

  bot.wheel += drive * speed * dt * 3;
  const boundaryHits: MotionResult['boundaryHits'] = [];
  if (!physics) {
    const radius = bot.m.scale * 0.94;
    const oldX = bot.x;
    const oldZ = bot.z;
    bot.x = clamp(bot.x, -10 + radius, 10 - radius);
    bot.z = clamp(bot.z, -8 + radius, 8 - radius);
    if (oldX !== bot.x) {
      bot.vx *= -0.42;
      boundaryHits.push({ x: bot.x, z: bot.z });
    }
    if (oldZ !== bot.z) {
      bot.vz *= -0.42;
      boundaryHits.push({ x: bot.x, z: bot.z });
    }
    for (const [x, z, width, depth] of arena.obstacles) {
      if (Math.abs(bot.x - x) < width / 2 + radius && Math.abs(bot.z - z) < depth / 2 + radius) {
        const overlapX = width / 2 + radius - Math.abs(bot.x - x);
        const overlapZ = depth / 2 + radius - Math.abs(bot.z - z);
        if (overlapX < overlapZ) {
          bot.x = x + Math.sign(bot.x - x || 1) * (width / 2 + radius);
          bot.vx *= -0.5;
        } else {
          bot.z = z + Math.sign(bot.z - z || 1) * (depth / 2 + radius);
          bot.vz *= -0.5;
        }
      }
    }
  }
  return { boost, drive, speed, boundaryHits };
}
