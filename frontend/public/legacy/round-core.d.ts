export interface RoundBot {i:number;hp:number;m:{hp:number}}
export interface RoundStats {damage:number;hits:number;control:number}
export declare function resolveRoundWinner(a:RoundBot,b:RoundBot,stats:RoundStats[],roundBase:RoundStats[]):0|1|-1;
export declare function isChampionshipComplete(score:number[],round:number):boolean;
export declare function resolveMatchWinner(score:number[]):0|1|-1;
export declare function advanceInactivePhase(state:{phase:string;phaseTime:number;lastAnnouncement?:string},dt:number):{phase:string;phaseTime:number;announcement:string|null;enteredActive:boolean}|{phase:'between';phaseTime:number;expired:boolean}|null;
