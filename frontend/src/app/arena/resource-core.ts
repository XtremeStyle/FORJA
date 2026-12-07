export interface ResourceBot {
  energy: number;
  heat?: number;
  overheated?: boolean;
  charge: number;
  spinAngle: number;
  boostHeld?: boolean;
  actionHeld: boolean;
  flipTimer: number;
  hp: number;
  damageStage: number;
  cd: number;
  active: number;
  buffs: { charge: number };
  m: { charge: number; kind: string };
}

export interface ResourceControls {
  boost?: boolean;
  action?: boolean;
}

export interface ResourceStepEvents {
  actionStarted: boolean;
  overheatedStarted: boolean;
  overheatedEnded: boolean;
}

export interface BoostState {
  boost: boolean;
  started: boolean;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export function resolveBoostState(bot: ResourceBot, controls: ResourceControls): BoostState {
  if (bot.overheated && bot.heat !== undefined && bot.heat <= 42) bot.overheated = false;
  const boost = !!controls.boost && bot.energy > 8 && bot.flipTimer <= 0 && !bot.overheated;
  const started = boost && !bot.boostHeld;
  bot.boostHeld = boost;
  return { boost, started };
}

export function advancePilotResources(
  bot: ResourceBot,
  controls: ResourceControls,
  dt: number,
  boost: boolean,
  energyRegenMultiplier = 1,
): ResourceStepEvents {
  bot.energy = clamp(bot.energy + dt * (boost ? -23 : 12 * energyRegenMultiplier), 0, 100);
  const wasOverheated = !!bot.overheated;
  bot.heat = clamp((bot.heat || 0) + dt * (boost ? 34 : -18), 0, 100);
  if (bot.heat >= 88) bot.overheated = true;
  else if (bot.overheated && bot.heat <= 42) bot.overheated = false;
  bot.charge = clamp(
    bot.charge + dt * (controls.action && bot.flipTimer <= 0 && bot.hp > 0
      ? (bot.buffs.charge > 0 ? 1.55 : 1) / bot.m.charge
      : -1.1),
    0,
    1,
  );
  bot.spinAngle += dt * (bot.charge * 22 * (1 - bot.damageStage * 0.11) + 1);
  const actionStarted = !!controls.action && !bot.actionHeld;
  bot.actionHeld = !!controls.action;
  if (bot.m.kind === 'flipper' && controls.action && bot.charge > 0.95 && bot.cd === 0) {
    bot.active = Math.max(bot.active, 0.45);
  }
  return {
    actionStarted,
    overheatedStarted: !wasOverheated && !!bot.overheated,
    overheatedEnded: wasOverheated && !bot.overheated,
  };
}
