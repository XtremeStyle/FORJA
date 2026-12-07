import { advanceBotTimers } from './bot-timers.js';
import { stepChassisMotion } from './motion-core.js';
import { advancePilotResources, resolveBoostState } from './resource-core.js';
export function stepPilotSimulation(bot, other, controls, dt, { physics = null, arena, energyRegenMultiplier = 1 }) {
    const timers = advanceBotTimers(bot, dt, controls.recover);
    let damageEffect = null;
    if (timers.damageEffect) {
        damageEffect = {
            x: bot.x + Math.sin(bot.face) * -0.48,
            y: 0.65 + bot.y,
            z: bot.z + Math.cos(bot.face) * -0.48,
            stage: bot.damageStage,
        };
    }
    if (timers.recovered)
        physics?.recover?.(bot);
    bot.flip += (timers.flipTarget - bot.flip) * Math.min(1, dt * 7);
    if (!physics) {
        bot.vy -= 10 * dt;
        bot.y += bot.vy * dt;
        if (bot.y < 0) {
            bot.y = 0;
            bot.vy = Math.max(0, -bot.vy * 0.18);
            if (bot.vy < 0.2)
                bot.vy = 0;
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
