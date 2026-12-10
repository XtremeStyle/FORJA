export interface Combatant {
  hp: number;
  damageStage: number;
  flipTimer: number;
  buffs: { shield: number };
  m: { hp: number; damage: number; kind: string; id?: string };
}

export interface CombatPilot extends Combatant {
  i: 0 | 1;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  face: number;
  charge: number;
  actionHeld: boolean;
  cd: number;
  active: number;
  roll: number;
  hit: number;
  impactFlash: number;
  combo: number;
  comboTime: number;
  m: Combatant['m'] & { name: string; weight: number; scale: number };
  buffs: { shield: number; charge: number; nitro: number };
}

export interface CombatStats {
  hits: number;
  damage: number;
  bestCombo?: number;
}

export interface MeleeImpact {
  damage: number;
  hp: number;
  stage: 0 | 1 | 2 | 3;
  stageChanged: boolean;
  flipDuration: number;
  verticalImpulse: number;
  heavy: boolean;
}

export interface CollisionNormal {
  nx: number;
  nz: number;
}

type LiftTuning = { duration: number; impulse: number; cooldown: number };

const LIFT_TUNING: Readonly<Record<string, LiftTuning | undefined>> = {
  atlas: { duration: .72, impulse: 1.7, cooldown: 1.48 },
  cefiro: { duration: .56, impulse: 1.4, cooldown: 1.35 },
};

const DEFAULT_LIFT = { duration: 2.4, impulse: 4.1, cooldown: .78 };

export function damageLevel(bot: Pick<Combatant, 'hp'> & { m: Pick<Combatant['m'], 'hp'> }): 0 | 1 | 2 | 3 {
  return bot.hp <= 0 || bot.hp / bot.m.hp < 0.30 ? 3 : bot.hp / bot.m.hp < 0.60 ? 2 : bot.hp / bot.m.hp < 0.82 ? 1 : 0;
}

export function selectMeleeContacts<T extends CombatPilot>(a: T, b: T): Array<[T, T, 1 | -1]> {
  const candidates: Array<[T, T, 1 | -1]> = [[a, b, 1], [b, a, -1]];
  return candidates.filter(([attacker, target]) => {
    const angle = Math.atan2(target.x - attacker.x, target.z - attacker.z) - attacker.face;
    const facing = Math.atan2(Math.sin(angle), Math.cos(angle));
    return attacker.hp > 0 && target.hp > 0 && attacker.flipTimer <= 0 && attacker.cd <= 0 &&
      attacker.charge >= 0.75 && attacker.actionHeld && Math.abs(facing) <= 1.3;
  });
}

/** Resolve the deterministic rules for one eligible melee contact. */
export function resolveMeleeImpact(attacker: Combatant, defender: Combatant, previousHits = 0): MeleeImpact {
  const damage = Math.min(defender.hp, Math.max(1, Math.round(attacker.m.damage * (defender.buffs.shield > 0 ? 0.6 : 1))));
  const hp = Math.max(0, defender.hp - damage);
  const stage = damageLevel({ ...defender, hp });
  const oldStage = defender.damageStage;
  const lift = attacker.m.kind === 'flipper' ? LIFT_TUNING[attacker.m.id ?? ''] ?? DEFAULT_LIFT : undefined;
  const flipDuration = lift?.duration ?? (hp < defender.m.hp * 0.4 && previousHits % 3 === 2 ? 1.9 : 0);
  return {
    damage,
    hp,
    stage,
    stageChanged: stage > oldStage,
    flipDuration,
    verticalImpulse: lift?.impulse ?? (flipDuration ? 2.5 : 0),
    heavy: damage >= 17 || attacker.m.kind === 'flipper' || stage > oldStage,
  };
}

/** Apply authoritative local combat state for an already-selected contact. */
export function applyMeleeContact<T extends CombatPilot>(
  attacker: T,
  defender: T,
  stats: CombatStats[],
  previousHits: number,
  normal: CollisionNormal,
  sign: 1 | -1,
): { impact: MeleeImpact; oldStage: number; combo: number; skillTriggered: boolean } {
  const impact = resolveMeleeImpact(attacker, defender, previousHits);
  const oldStage = defender.damageStage;
  defender.hp = impact.hp;
  defender.damageStage = impact.stage;
  attacker.charge = 0;
  const mechanism = attacker.m.kind;
  const id = attacker.m.id;
  attacker.cd = LIFT_TUNING[id ?? '']?.cooldown ?? (mechanism === 'drum' ? .57 : mechanism === 'rammer' ? 1.05 : .78);
  attacker.active = 1;
  defender.hit = 0.25;
  defender.impactFlash = 0.5;
  defender.roll = sign * 0.23;
  const thrust = mechanism === 'rammer' ? 6.2 : mechanism === 'brawler' ? 4.8 : 3.8;
  const sweep = mechanism === 'horizontal' ? 2.6 : id === 'brasa' ? 1.8 : 0;
  defender.vx += (normal.nx * thrust - normal.nz * sweep) * sign;
  defender.vz += (normal.nz * thrust + normal.nx * sweep) * sign;
  if (id === 'gavilan') attacker.vy += 1.4;
  attacker.vx -= normal.nx * sign * 1.3;
  attacker.vz -= normal.nz * sign * 1.3;
  if (impact.flipDuration) {
    defender.vy = impact.verticalImpulse;
    defender.flipTimer = impact.flipDuration;
  }
  const attackerStats = stats[attacker.i];
  attackerStats.hits++;
  attackerStats.damage += impact.damage;
  attacker.combo = attacker.comboTime > 0 ? attacker.combo + 1 : 1;
  attacker.comboTime = 10;
  attackerStats.bestCombo = Math.max(attackerStats.bestCombo || 0, attacker.combo);
  return { impact, oldStage, combo: attacker.combo, skillTriggered: attacker.combo >= 2 };
}
