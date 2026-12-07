export function resolveRoundWinner(a, b, stats, roundBase) {
    if (a.hp <= 0 && b.hp > 0)
        return 1;
    if (b.hp <= 0 && a.hp > 0)
        return 0;
    const points = (bot, opponent) => 5 * Math.min(1, (stats[bot.i].damage - roundBase[bot.i].damage) / opponent.m.hp) +
        3 * Math.min(1, (stats[bot.i].hits - roundBase[bot.i].hits) / 10) +
        3 * Math.min(1, (stats[bot.i].control - roundBase[bot.i].control) / 40);
    const aPoints = points(a, b);
    const bPoints = points(b, a);
    return Math.abs(aPoints - bPoints) < 0.001 ? -1 : aPoints > bPoints ? 0 : 1;
}
export function isChampionshipComplete(score, round) {
    return score.some(points => points >= 2) || round >= 3;
}
export function resolveMatchWinner(score) {
    return score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
}
/** Advance countdown/intermission timers without invoking presentation effects. */
export function advanceInactivePhase(state, dt) {
    if (state.phase === 'countdown') {
        const phaseTime = state.phaseTime - dt;
        const label = phaseTime > 0 ? String(Math.ceil(phaseTime)) : '¡COMBATE!';
        return {
            phase: phaseTime <= 0 ? 'active' : 'countdown',
            phaseTime,
            announcement: label !== state.lastAnnouncement ? label : null,
            enteredActive: phaseTime <= 0,
        };
    }
    if (state.phase === 'between') {
        const phaseTime = state.phaseTime - dt;
        return { phase: 'between', phaseTime, expired: phaseTime <= 0 };
    }
    return null;
}
