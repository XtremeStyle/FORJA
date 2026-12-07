import { AI_LEVELS } from './data.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Stateful game-policy boundary: no renderer, DOM, audio, clock or persistence. */
export class ArenaAIPolicy {
  constructor(difficulty = 'normal') {
    this.level = AI_LEVELS[difficulty] || AI_LEVELS.normal;
    this.reset();
  }

  reset() {
    this.nextDecisionAt = 0;
    this.intent = null;
    this.thermalPause = false;
  }

  decide(bot, opponent, { simTime, pickups, canCollect }) {
    const { level } = this;
    const hard = level === AI_LEVELS.hard;
    const easy = level === AI_LEVELS.easy;
    const heat = bot.heat || 0;
    if (bot.overheated || heat >= 70) this.thermalPause = true;
    else if (heat <= 42) this.thermalPause = false;

    if (bot.flipTimer > 0) {
      return { throttle: 0, turn: 0, action: false, recover: !easy || Math.sin(simTime * 3) > 0, boost: false };
    }

    if (!this.intent || simTime >= this.nextDecisionAt) {
      this.nextDecisionAt = simTime + level.interval;
      let target = { x: opponent.x + (hard ? opponent.vx * 0.32 : 0), z: opponent.z + (hard ? opponent.vz * 0.32 : 0) };
      let mode = 'duel';
      const opponentDistance = distance(bot, opponent);

      if (!easy) {
        const useful = pickups
          .filter(pickup => pickup.cooldown <= 0 && canCollect(bot, pickup.type))
          .map(pickup => ({
            pickup,
            value: (pickup.type.id === 'repair'
              ? (1 - bot.hp / bot.m.hp) * 14
              : pickup.type.id === 'nitro'
                ? (1 - bot.energy / 100) * 5
                : hard ? 3.5 : 2) - distance(bot, pickup) * 0.55,
          }))
          .sort((a, b) => b.value - a.value)[0];

        if (useful && useful.value > (hard ? -0.1 : 1.5) && opponentDistance > 2.2) {
          target = useful.pickup;
          mode = 'pickup';
        } else if (hard && bot.charge < 0.4 && opponent.charge > 0.55 && opponentDistance < 3.0) {
          target = {
            x: clamp(bot.x + (bot.x - opponent.x) * 2, -7.8, 7.8),
            z: clamp(bot.z + (bot.z - opponent.z) * 2, -6, 6),
          };
          mode = 'recharge';
        }
      }

      this.intent = { target, mode };
    }

    const { target, mode } = this.intent;
    const opponentDistance = distance(bot, opponent);
    const angle = wrapAngle(Math.atan2(target.x - bot.x, target.z - bot.z) - bot.face);
    const facing = Math.abs(angle);
    return {
      throttle: facing < 0.9 ? 1 : facing < 1.6 ? 0.35 : 0,
      turn: clamp(angle * (easy ? 0.85 : 1.7), -1, 1) * level.aim,
      action: easy ? opponentDistance < 3.4 && Math.sin(simTime * 1.9) > -0.25 : mode !== 'pickup' || opponentDistance < 3,
      recover: true,
      boost: level.boost && !this.thermalPause && heat < 70 && mode !== 'pickup' && opponentDistance > 4 && facing < 0.42 && bot.energy > (hard ? 22 : 55),
    };
  }
}
