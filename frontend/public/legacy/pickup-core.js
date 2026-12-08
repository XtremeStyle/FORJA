import { damageLevel } from './combat-core.js';
export function canCollectPower(bot, type) {
    return bot.hp > 0 && bot.y < 0.35 && bot.flipTimer <= 0 &&
        (type.id === 'repair' ? bot.hp < bot.m.hp - 0.5 :
            type.id === 'nitro' ? bot.buffs.nitro <= 0 || bot.energy < 65 :
                type.id === 'coolant' ? (bot.heat ?? 0) >= 20 :
                    type.id === 'capacitor' ? (bot.charge ?? 0) < 0.75 : bot.buffs[type.id] <= 0);
}
/** Resolve a pickup claim with the arena's nearest-player and fair-tie rules. */
export function selectPickupCollector(bots, pickup, { training = false, canCollect = canCollectPower, range = 1.15, tieDistance = 0.03, } = {}) {
    const eligible = bots.filter(bot => (!training || bot.i === 0) && canCollect(bot, pickup.type) &&
        Math.hypot(bot.x - pickup.x, bot.z - pickup.z) < range)
        .map(bot => ({ bot, distance: Math.hypot(bot.x - pickup.x, bot.z - pickup.z) }))
        .sort((a, b) => a.distance - b.distance);
    if (!eligible.length || eligible.length === 2 && Math.abs(eligible[0].distance - eligible[1].distance) < tieDistance)
        return null;
    return eligible[0].bot;
}
/** Return authoritative domain changes for a collected power-up. */
export function applyPowerUp(bot, type) {
    if (type.id === 'repair') {
        const hp = Math.min(bot.m.hp, bot.hp + Math.round(bot.m.hp * 0.22));
        return { hp, damageStage: damageLevel({ hp, m: bot.m }) };
    }
    if (type.id === 'coolant') {
        const heat = Math.max(0, (bot.heat ?? 0) - 32);
        return { heat, overheated: !!bot.overheated && heat > 42 };
    }
    if (type.id === 'capacitor')
        return { charge: Math.min(1, (bot.charge ?? 0) + .45) };
    const buffs = { ...bot.buffs, [type.id]: type.duration };
    return { buffs, energy: type.id === 'nitro' ? Math.min(100, bot.energy + 35) : bot.energy };
}
