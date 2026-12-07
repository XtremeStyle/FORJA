import type { Pilot, PilotControls, PilotPhysicsPort } from './pilot-simulation.js';
import type { Pickup } from './pickup-core.js';
import type { ArenaSurge } from './arena-event.js';

export interface GameCoreState {
 config:{mode:string};bots:Pilot[];score:[number,number];stats:{actions:number;hits:number;damage:number;control:number;pickups:number;bestCombo:number}[];
 round:number;roundBase:{damage:number;hits:number;control:number}[];phase:string;phaseTime:number;lastAnnouncement:string;announceTime:number;end:boolean;
 simTime:number;timer:number;trainingMoved:boolean;arenaSurge:ArenaSurge;pickups:Pickup[];pressed:Set<string>
}
export type GameCoreFrame =
 | {kind:'ended'}
 | {kind:'phase';phaseBefore:string;announcement:string|null;enteredActive:boolean;expired:false}
 | {kind:'next-round';phaseBefore:string}
 | {kind:'finish';result:{winner:number;score:number[];stats:GameCoreState['stats'];rounds:number}}
 | {kind:'active';events:unknown;announcementCleared:boolean};
export declare const GAME_CORE_STATE_FIELDS:readonly (keyof GameCoreState)[];
export declare class GameCore {
 constructor(mode?:string);
 readonly mode:string;
 readonly state:GameCoreState;
 advance(dt:number,options:{physics?:PilotPhysicsPort|null;arena:{obstacles:[number,number,number,number][]};getControls:(pilot:Pilot,other:Pilot)=>PilotControls}):GameCoreFrame;
 completeRound(winner:-1|0|1):boolean;
}
