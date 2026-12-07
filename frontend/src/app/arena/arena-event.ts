const PERIOD = 32;
const WARNING_AT = 16;
const ACTIVE_AT = 22;
const ACTIVE_UNTIL = 28;

export interface ArenaSurge {
  phase: 'idle' | 'warning' | 'active';
  cycle: number;
  energyMultiplier: number;
}

/** Resolve a predictable arena energy surge; its warning gives pilots six seconds to react. */
export function resolveArenaSurge(simTime: number, { training = false }: { training?: boolean } = {}): ArenaSurge {
  if (training) return { phase: 'idle', cycle: -1, energyMultiplier: 1 };
  const elapsedTime = Math.max(0, simTime);
  const cycle = Math.floor(elapsedTime / PERIOD);
  const elapsed = elapsedTime - cycle * PERIOD;
  const phase = elapsed >= WARNING_AT && elapsed < ACTIVE_AT ? 'warning' :
    elapsed >= ACTIVE_AT && elapsed < ACTIVE_UNTIL ? 'active' : 'idle';
  return { phase, cycle, energyMultiplier: phase === 'active' ? 1.6 : 1 };
}

export function arenaSurgeLabel(phase: ArenaSurge['phase']): string {
  return phase === 'warning' ? 'SOBRECARGA · PREPÁRATE' :
    phase === 'active' ? 'SOBRECARGA · ENERGÍA +60%' : '';
}
