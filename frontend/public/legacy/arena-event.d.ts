export interface ArenaSurge {phase:'idle'|'warning'|'active';cycle:number;energyMultiplier:number}
export declare function resolveArenaSurge(simTime:number,options?:{training?:boolean}):ArenaSurge;
export declare function arenaSurgeLabel(phase:ArenaSurge['phase']):string;
