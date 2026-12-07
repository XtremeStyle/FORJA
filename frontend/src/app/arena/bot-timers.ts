export interface TimedBot {
  flipTimer: number;
  recover: number;
  roll: number;
  fxClock: number;
  damageStage: number;
  cd: number;
  active: number;
  hit: number;
  impactFlash: number;
  combo: number;
  comboTime: number;
  buffs: Record<string, number>;
}

export interface BotTimerEvents {
  damageEffect: boolean;
  recovered: boolean;
  flipTarget: number;
}

/** Advance pilot timers and return the domain events needed by the simulation step. */
export function advanceBotTimers(bot: TimedBot, dt: number, recoverPressed = false): BotTimerEvents {
  for (const id of Object.keys(bot.buffs)) bot.buffs[id] = Math.max(0, bot.buffs[id] - dt);
  bot.comboTime = Math.max(0, bot.comboTime - dt);
  if (!bot.comboTime) bot.combo = 0;
  bot.hit = Math.max(0, bot.hit - dt);
  bot.impactFlash = Math.max(0, bot.impactFlash - dt);
  bot.roll *= Math.exp(-dt * 6);
  bot.fxClock -= dt;

  let damageEffect = false;
  if (bot.damageStage > 0 && bot.fxClock <= 0) {
    bot.fxClock = bot.damageStage === 3 ? 0.14 : bot.damageStage === 2 ? 0.32 : 0.65;
    damageEffect = true;
  }

  bot.cd = Math.max(0, bot.cd - dt);
  bot.active = Math.max(0, bot.active - dt * 2.4);
  bot.recover = Math.max(0, bot.recover - dt);
  bot.flipTimer = Math.max(0, bot.flipTimer - dt);

  let recovered = false;
  if (bot.flipTimer > 0 && recoverPressed && bot.recover <= 0) {
    bot.flipTimer = Math.min(bot.flipTimer, 0.55);
    bot.recover = 1.5;
    recovered = true;
  }
  return { damageEffect, recovered, flipTarget: bot.flipTimer > 0 ? Math.PI : 0 };
}
