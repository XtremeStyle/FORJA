import { advanceActiveMatch } from './match-step.js';
import { advanceInactivePhase, isChampionshipComplete, resolveMatchWinner } from './round-core.js';
export const GAME_CORE_STATE_FIELDS = Object.freeze([
    'bots', 'score', 'stats', 'round', 'roundBase', 'phase', 'phaseTime', 'lastAnnouncement',
    'announceTime', 'end', 'simTime', 'timer', 'trainingMoved', 'arenaSurge', 'pickups', 'projectiles', 'pressed',
]);
/** Renderer free owner of match state and round phase transitions. */
export class GameCore {
    mode;
    state;
    constructor(mode = 'local') {
        this.mode = mode;
        this.state = {
            config: { mode }, bots: [], score: [0, 0], stats: [], round: 1, roundBase: [], phase: 'countdown',
            phaseTime: 3, lastAnnouncement: '3', announceTime: 0, end: false, simTime: 0, timer: 90,
            trainingMoved: false, arenaSurge: { phase: 'idle', cycle: 0, energyMultiplier: 1 },
            pickups: [], projectiles: [], pressed: new Set(),
        };
    }
    advance(dt, { physics = null, arena, getControls }) {
        const state = this.state;
        if (state.end)
            return { kind: 'ended' };
        const phaseBefore = state.phase;
        const inactive = advanceInactivePhase(state, dt);
        if (inactive) {
            state.pressed.clear();
            state.phaseTime = inactive.phaseTime;
            if (phaseBefore === 'countdown') {
                const countdown = inactive;
                state.phase = countdown.phase;
                if (countdown.enteredActive)
                    state.announceTime = 0.8;
                return {
                    kind: 'phase', phaseBefore, announcement: countdown.announcement,
                    enteredActive: countdown.enteredActive, expired: false,
                };
            }
            const intermission = inactive;
            if (intermission.expired) {
                if (isChampionshipComplete(state.score, state.round)) {
                    state.end = true;
                    return {
                        kind: 'finish',
                        result: { winner: resolveMatchWinner(state.score), score: [...state.score], stats: state.stats, rounds: state.round },
                    };
                }
                return { kind: 'next-round', phaseBefore };
            }
            return { kind: 'phase', phaseBefore, announcement: null, enteredActive: false, expired: false };
        }
        const events = advanceActiveMatch(state, dt, { physics, arena, getControls, training: this.mode === 'training' });
        let announcementCleared = false;
        if (state.announceTime > 0) {
            state.announceTime = Math.max(0, state.announceTime - dt);
            announcementCleared = state.announceTime === 0;
        }
        return { kind: 'active', events, announcementCleared };
    }
    completeRound(winner) {
        const state = this.state;
        if (state.phase !== 'active' || ![-1, 0, 1].includes(winner))
            return false;
        if (winner === 0)
            state.score[0]++;
        else if (winner === 1)
            state.score[1]++;
        state.phase = 'between';
        state.phaseTime = 3;
        return true;
    }
}
