import { applyMeleeContact, selectMeleeContacts } from '../../../public/legacy/combat-core.js';
import type { MeleeImpact } from '../../../public/legacy/combat-core.js';
import { resolveBotCollision } from '../../../public/legacy/collision-core.js';
import { applyPowerUp, canCollectPower, selectPickupCollector } from '../../../public/legacy/pickup-core.js';
import type { Pickup, PickupType } from '../../../public/legacy/pickup-core.js';
import { resolveRoundWinner } from '../../../public/legacy/round-core.js';
import { stepPilotSimulation } from '../../../public/legacy/pilot-simulation.js';
import type { Pilot, PilotControls, PilotPhysicsPort, PilotStepEvents } from '../../../public/legacy/pilot-simulation.js';
import { resolveArenaSurge } from '../../../public/legacy/arena-event.js';
import type { ArenaSurge } from '../../../public/legacy/arena-event.js';

export interface MatchStat {
  actions: number;
  hits: number;
  damage: number;
  control: number;
  pickups: number;
  bestCombo: number;
}

export type MatchPilot = Pilot & {
  i: 0 | 1;
  y: number;
  collected: number;
  m: Pilot['m'] & { name: string; weight: number; damage: number };
  buffs: { shield: number; charge: number; nitro: number };
};

export interface MatchStepState {
  bots: MatchPilot[];
  stats: MatchStat[];
  pickups: Array<Pickup & { cooldown: number }>;
  roundBase: Array<{ damage: number; hits: number; control: number }>;
  round: number;
  simTime: number;
  timer: number;
  trainingMoved: boolean;
  arenaSurge?: ArenaSurge;
  pressed?: Set<string>;
  config?: { mode: string };
}

export interface ImpactEvent {
  attackerIndex: number;
  attackerName: string;
  targetIndex: number;
  targetName: string;
  attackerPosition: { x: number; y: number; z: number };
  targetPosition: { x: number; y: number; z: number; hp: number; damageStage: number; flipTimer: number };
  normal: { nx: number; nz: number };
  sign: 1 | -1;
  impact: MeleeImpact;
  oldStage: number;
  combo: number;
  skillTriggered: boolean;
  hitCount: number;
}

export interface MatchStepEvents {
  pilots: Array<PilotStepEvents & { pilotIndex: number }>;
  pickups: Array<{ pilotIndex: number; x: number; z: number; type: PickupType; pilotName: string }>;
  impacts: ImpactEvent[];
  trainingKnockouts: number[];
  winner: number | null;
  surgeChanged: ArenaSurge | null;
}

export interface PhysicsMatchPort extends PilotPhysicsPort {
  step?(): void;
  sync?(bots: Pilot[]): void;
  reconcile?(bots: Pilot[]): void;
  tip?(bot: Pilot, impulseX: number, impulseZ: number): void;
}

export function advanceReadyPowerups(
  match: MatchStepState,
  dt: number,
  { training = false }: { training?: boolean } = {},
): MatchStepEvents['pickups'] {
  const events: MatchStepEvents['pickups'] = [];
  for (const pickup of match.pickups) {
    pickup.cooldown = Math.max(0, pickup.cooldown - dt);
    if (pickup.cooldown > 0) continue;
    const pilot = selectPickupCollector(match.bots, pickup, { training, canCollect: canCollectPower });
    if (!pilot) continue;
    Object.assign(pilot, applyPowerUp(pilot, pickup.type));
    pickup.cooldown = pickup.type.respawn;
    pilot.collected++;
    match.stats[pilot.i].pickups++;
    events.push({ pilotIndex: pilot.i, x: pickup.x, z: pickup.z, type: pickup.type, pilotName: pilot.m.name });
  }
  return events;
}

export function resolveActiveContacts(match: MatchStepState, physics: PhysicsMatchPort | null = null): ImpactEvent[] {
  const [a, b] = match.bots;
  const normal = resolveBotCollision(a, b);
  if (!normal) return [];
  const events: ImpactEvent[] = [];
  for (const [attacker, target, sign] of selectMeleeContacts(a, b)) {
    const result = applyMeleeContact(attacker, target, match.stats, match.stats[attacker.i].hits, normal, sign);
    if (result.impact.flipDuration) physics?.tip?.(target, normal.nx * sign, normal.nz * sign);
    events.push({
      attackerIndex: attacker.i, attackerName: attacker.m.name,
      targetIndex: target.i, targetName: target.m.name,
      attackerPosition: { x: attacker.x, y: attacker.y, z: attacker.z },
      targetPosition: { x: target.x, y: target.y, z: target.z, hp: target.hp, damageStage: target.damageStage, flipTimer: target.flipTimer },
      normal, sign, impact: result.impact, oldStage: result.oldStage, combo: result.combo,
      skillTriggered: result.skillTriggered, hitCount: match.stats[attacker.i].hits,
    });
  }
  return events;
}

export function advanceActiveMatch(
  match: MatchStepState,
  dt: number,
  {
    physics = null,
    arena,
    getControls,
    training = match.config?.mode === 'training',
  }: {
    physics?: PhysicsMatchPort | null;
    arena: { obstacles: [number, number, number, number][] };
    getControls: (bot: Pilot, other: Pilot) => PilotControls;
    training?: boolean;
  },
): MatchStepEvents {
  match.simTime += dt;
  if (Number.isFinite(match.timer)) match.timer -= dt;
  const previousSurge = match.arenaSurge?.phase || 'idle';
  match.arenaSurge = resolveArenaSurge(match.simTime, { training });
  const pilots: MatchStepEvents['pilots'] = [];
  for (const bot of match.bots) {
    const other = match.bots[1 - bot.i];
    const events = stepPilotSimulation(bot, other, getControls(bot, other), dt, {
      physics,
      arena,
      energyRegenMultiplier: match.arenaSurge.energyMultiplier,
    });
    if (events.actionStarted) match.stats[bot.i].actions++;
    match.stats[bot.i].control += events.controlTime;
    pilots.push({ pilotIndex: bot.i, ...events });
  }
  if (physics) {
    physics.step?.();
    physics.sync?.(match.bots);
  }
  match.pressed?.clear();
  const pickups = advanceReadyPowerups(match, dt, { training });
  const impacts = resolveActiveContacts(match, physics);
  physics?.reconcile?.(match.bots);
  if (training && Math.hypot(match.bots[0].x + 5.7, match.bots[0].z) > 0.8) match.trainingMoved = true;
  const trainingKnockouts: number[] = [];
  let winner: number | null = null;
  if (training) {
    for (const bot of match.bots) if (bot.hp <= 0) trainingKnockouts.push(bot.i);
  } else if (match.bots.some(bot => bot.hp <= 0) || match.timer <= 0) {
    winner = resolveRoundWinner(match.bots[0], match.bots[1], match.stats, match.roundBase);
  }
  return {
    pilots, pickups, impacts, trainingKnockouts, winner,
    surgeChanged: previousSurge === match.arenaSurge.phase ? null : { ...match.arenaSurge },
  };
}

export function resetTrainingPilots(match: MatchStepState, indices: number[], physics: PhysicsMatchPort | null = null): void {
  for (const i of indices) {
    const bot = match.bots[i];
    bot.hp = bot.m.hp;
    bot.damageStage = 0;
    bot.impactFlash = 0;
    bot.roll = 0;
    bot.energy = 100;
    bot.heat = 0;
    bot.overheated = false;
    bot.buffs = { shield: 0, charge: 0, nitro: 0 };
    bot.combo = 0;
    bot.comboTime = 0;
    bot.x = bot.i ? 5.7 : -5.7;
    bot.z = 0;
    bot.flip = 0;
    bot.flipTimer = 0;
    bot.y = 0;
    bot.vy = 0;
    bot.vx = 0;
    bot.vz = 0;
  }
  if (indices.length) physics?.reconcile?.(match.bots);
}
