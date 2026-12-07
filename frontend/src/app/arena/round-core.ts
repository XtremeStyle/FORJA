export interface RoundBot {
  i: number;
  hp: number;
  m: { hp: number };
}

export interface RoundStats {
  damage: number;
  hits: number;
  control: number;
}

export interface InactivePhaseState {
  phase: string;
  phaseTime: number;
  lastAnnouncement?: string;
}

export type InactivePhaseResult =
  | { phase: 'active' | 'countdown'; phaseTime: number; announcement: string | null; enteredActive: boolean }
  | { phase: 'between'; phaseTime: number; expired: boolean }
  | null;

export function resolveRoundWinner(a: RoundBot, b: RoundBot, stats: RoundStats[], roundBase: RoundStats[]): 0 | 1 | -1 {
  if (a.hp <= 0 && b.hp > 0) return 1;
  if (b.hp <= 0 && a.hp > 0) return 0;
  const points = (bot: RoundBot, opponent: RoundBot) =>
    5 * Math.min(1, (stats[bot.i].damage - roundBase[bot.i].damage) / opponent.m.hp) +
    3 * Math.min(1, (stats[bot.i].hits - roundBase[bot.i].hits) / 10) +
    3 * Math.min(1, (stats[bot.i].control - roundBase[bot.i].control) / 40);
  const aPoints = points(a, b);
  const bPoints = points(b, a);
  return Math.abs(aPoints - bPoints) < 0.001 ? -1 : aPoints > bPoints ? 0 : 1;
}

export function isChampionshipComplete(score: number[], round: number): boolean {
  return score.some(points => points >= 2) || round >= 3;
}

export function resolveMatchWinner(score: number[]): 0 | 1 | -1 {
  return score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
}

/** Advance countdown/intermission timers without invoking presentation effects. */
export function advanceInactivePhase(state: InactivePhaseState, dt: number): InactivePhaseResult {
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
